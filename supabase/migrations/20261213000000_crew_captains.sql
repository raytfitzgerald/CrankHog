-- CrankHog crews, part five (December 2026): the captain and the invite link.
--
-- - Whoever starts a crew is its captain (crews.owner, as before): the one who
--   sets its race, picks the bookie, renames it, and now also takes people out
--   of it and hands the captaincy to a crew-mate. A captain who leaves hands it
--   to whoever has been in longest (leave_crew, as before).
-- - Every crew has a code (eight letters and digits nobody misreads), and a
--   link built from it (crankhog.app/join/?code=…): anyone in the crew can
--   pass it on, and anyone signed in who has it can join, no friendship
--   needed. Crew-mates who aren't friends see what's on the crew page (names,
--   photos, avatars, weekly totals and hours, posts and pictures, race cards
--   and results), never each other's rides. Nobody kept apart from anyone in
--   the crew (a block either way, a ban) gets in by the code or by saying yes
--   to an ask. The captain can make a new code, and the old one stops working.
--   Twenty in a crew at most, as before; twenty codes tried a day.
-- - Someone the captain takes out can't come back with the code (who took
--   whom out, and when, is kept). A friend of theirs in the crew can still ask
--   them back in, and the captain sees it on the board like any other ask;
--   saying yes clears it. Taking back an ask records nothing. Nobody with taken
--   bets on the crew's race (a party to one, or named in one) is taken out
--   until a month after race day (when the race can be cleared), so nobody
--   loses a bet by being made unable to give a result, or to settle up.
-- - Someone asked into a crew no longer reads the crew_members rows of anyone
--   kept apart from them.
-- Run once over the schema; it can run again safely.

-- a crew's code: read and changed only through the functions below, never the table
create table if not exists public.crew_codes (
  crew_id uuid        primary key references public.crews (id) on delete cascade,
  code    text        not null unique check (code ~ '^[A-HJKMNP-Z2-9]{8}$'),
  set_at  timestamptz not null default now()
);
alter table public.crew_codes enable row level security;
revoke all on public.crew_codes from public, anon, authenticated;

-- who the captain took out of a crew: the code won't let them back
create table if not exists public.crew_removals (
  crew_id    uuid        not null references public.crews (id) on delete cascade,
  user_id    uuid        not null references public.profiles (user_id) on delete cascade,
  removed_by uuid        references public.profiles (user_id) on delete set null,
  removed_at timestamptz not null default now(),
  primary key (crew_id, user_id)
);
alter table public.crew_removals enable row level security;
revoke all on public.crew_removals from public, anon, authenticated;

-- codes tried count towards a daily cap
alter table public.community_limits drop constraint if exists community_limits_what_check;
alter table public.community_limits add constraint community_limits_what_check
  check (what in ('crew', 'crew_invite', 'challenge', 'challenge_invite', 'duel', 'cheer', 'gift', 'wave', 'crew_post', 'crew_bet', 'crew_race', 'crew_list', 'crew_square', 'crew_join'));

create or replace function public.count_towards_limit(p_user uuid, p_what text, p_cap integer, p_n integer default 1)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_n <= 0 then
    return;
  end if;
  -- one at a time per rider, so two at once can't both squeeze under the cap
  perform pg_advisory_xact_lock(hashtext('crankhog.limits'), hashtext(p_user::text));
  delete from public.community_limits where user_id = p_user and at < now() - interval '2 days';
  if coalesce((select sum(l.n) from public.community_limits l where l.user_id = p_user and l.what = p_what and l.at > now() - interval '1 day'), 0) + p_n > p_cap then
    raise exception '%', case p_what
      when 'crew' then 'You''ve started ten crews today. Try again tomorrow.'
      when 'challenge' then 'You''ve set ten challenges today. Try again tomorrow.'
      when 'duel' then 'You''ve started ten duels today. Try again tomorrow.'
      when 'cheer' then 'That''s a lot of cheers for one day. Try again tomorrow.'
      when 'gift' then 'That''s a lot of workouts sent for one day. Try again tomorrow.'
      when 'wave' then 'That''s a lot of waving for one day. Try again tomorrow.'
      when 'crew_post' then 'That''s a lot of posts for one day. Try again tomorrow.'
      when 'crew_bet' then 'That''s a lot of bets for one day. Try again tomorrow.'
      when 'crew_race' then 'That''s a lot of races set for one day. Try again tomorrow.'
      when 'crew_list' then 'That''s a lot added to the lists for one day. Try again tomorrow.'
      when 'crew_square' then 'That''s a lot of settling up for one day. Try again tomorrow.'
      when 'crew_join' then 'That''s a lot of crew codes tried for one day. Try again tomorrow.'
      else 'That''s a lot of invitations for one day. Try again tomorrow.' end
      using errcode = '54000';
  end if;
  insert into public.community_limits (user_id, what, n) values (p_user, p_what, p_n);
end $$;

/**
 * A fresh crew code: eight from 31 letters and digits (no 0, O, 1, I or L), from the random bytes of version 4 uuids
 * (their version and variant bytes left out), each byte used only below 248 (8 × 31) so every character is as likely,
 * not one any crew has.
 */
create or replace function public.crew_new_code() returns text
language plpgsql volatile set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  bits bytea;
  c text;
  i integer;
  b integer;
begin
  loop
    c := '';
    while length(c) < 8 loop
      bits := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
      foreach i in array array[0, 1, 2, 3, 4, 5, 9, 10, 11, 12, 13, 14, 15] loop
        b := get_byte(bits, i);
        if b < 248 and length(c) < 8 then
          c := c || substr(alphabet, 1 + b % 31, 1);
        end if;
      end loop;
    end loop;
    exit when not exists (select 1 from public.crew_codes where code = c);
  end loop;
  return c;
end $$;

-- every crew has a code: the ones there are now, and each one started from here on
insert into public.crew_codes (crew_id, code)
  select c.id, public.crew_new_code() from public.crews c
  where not exists (select 1 from public.crew_codes x where x.crew_id = c.id);

create or replace function public.crews_after_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.crew_codes (crew_id, code) values (new.id, public.crew_new_code()) on conflict (crew_id) do nothing;
  return null;
end $$;

drop trigger if exists crankhog_crew_code on public.crews;
create trigger crankhog_crew_code
  after insert on public.crews
  for each row execute function public.crews_after_insert();

/** The crew's code, for anyone in it (not someone only asked in). */
create or replace function public.crew_code(p_crew uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if not public.in_crew(p_crew, me) or public.is_banned(me) then
    raise exception 'You''re not in that crew.';
  end if;
  return (select x.code from public.crew_codes x where x.crew_id = p_crew);
end $$;

/** A new code for the crew, from its captain: the old one (and its link) stops working. */
create or replace function public.reset_crew_code(p_crew uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  c text;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if not exists (select 1 from public.crews x where x.id = p_crew and x.owner = me) then
    raise exception 'Only the captain can make a new link.';
  end if;
  c := public.crew_new_code();
  insert into public.crew_codes (crew_id, code, set_at) values (p_crew, c, now())
    on conflict (crew_id) do update set code = excluded.code, set_at = excluded.set_at;
  return c;
end $$;

-- an earlier draft of this file raised its refusals, which rolled back the count with them
drop function if exists public.join_crew_by_code(text);

/**
 * Whether anyone in the crew (or asked into it) is kept apart from this rider: a block either way, or a ban. Asked
 * only about the rider calling (p_user is always auth.uid() where it's used); granted to nobody.
 */
create or replace function public.crew_keeps_apart(p_crew uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.crew_members m where m.crew_id = p_crew and m.user_id <> p_user and public.kept_apart(p_user, m.user_id))
$$;

/**
 * Joins the crew whose code this is (in any case, with or without its dash or spaces): no friendship needed.
 * Counted before it's looked up, so codes can't be guessed; a refusal comes back as `problem` rather than an error,
 * so the count stays (an error would roll it back). Someone already asked in joins as if they'd said yes; someone the
 * captain took out can't, until a friend of theirs in the crew asks them back. A code that isn't a crew's, or is the
 * crew of anyone kept apart from this rider, says the same.
 */
create or replace function public.join_crew_by_code(p_code text, out crew uuid, out problem text)
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  typed text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  found_crew uuid;
  st text;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if public.is_banned(me) then
    raise exception 'You can''t join a crew.';
  end if;
  perform public.count_towards_limit(me, 'crew_join', 20);
  select x.crew_id into found_crew from public.crew_codes x where x.code = typed;
  if found_crew is null then
    problem := 'That code isn''t a crew''s. Check it with whoever sent it.';
    return;
  end if;
  -- one join (or ask) at a time per crew, so two at once can't both squeeze in at twenty
  perform pg_advisory_xact_lock(hashtext('crankhog.crew_join'), hashtext(found_crew::text));
  if public.crew_keeps_apart(found_crew, me) then
    problem := 'That code isn''t a crew''s. Check it with whoever sent it.';
    return;
  end if;
  select m.status into st from public.crew_members m where m.crew_id = found_crew and m.user_id = me;
  if st = 'invited' then
    update public.crew_members set status = 'member', joined_at = now() where crew_id = found_crew and user_id = me and status = 'invited';
    if not found then
      problem := 'That code isn''t a crew''s. Check it with whoever sent it.';
      return;
    end if;
    delete from public.crew_removals where crew_id = found_crew and user_id = me;
  elsif st is null then
    if exists (select 1 from public.crew_removals r where r.crew_id = found_crew and r.user_id = me) then
      problem := 'The captain took you out of this crew. A friend of yours in it can ask you back in.';
      return;
    end if;
    if (select count(*) from public.crew_members m where m.crew_id = found_crew) >= 20 then
      problem := 'That crew is full: twenty is the most.';
      return;
    end if;
    insert into public.crew_members (crew_id, user_id, invited_by, status, joined_at) values (found_crew, me, null, 'member', now());
  end if;
  crew := found_crew;
end $$;

/**
 * Takes someone out of the crew, from its captain: the code won't let them back (crew_removals keeps who, by whom and
 * when), until a friend of theirs in the crew asks them back. Not while they have taken bets on the crew's race (a
 * party to one, or named in one) until a month after race day, when the race can be cleared: out of the crew they
 * couldn't give a result (and would lose every leg naming them) or settle up. In a race, it's as if they'd left the
 * crew (crew_member_leaving). Taking back an ask records nothing.
 */
create or replace function public.remove_from_crew(p_crew uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  st text;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  -- the crew's row held, as make_crew_captain holds it, so a hand-over can't cross a removal; "no key" so a join's
  -- foreign-key check on it (under the crew's join lock) isn't blocked, and the two can't deadlock
  perform 1 from public.crews x where x.id = p_crew and x.owner = me for no key update;
  if not found then
    raise exception 'Only the captain can take someone out of the crew.';
  end if;
  if p_user = me then
    raise exception 'Hand the captaincy on first, or leave the crew.';
  end if;
  perform pg_advisory_xact_lock(hashtext('crankhog.crew_join'), hashtext(p_crew::text));
  select m.status into st from public.crew_members m where m.crew_id = p_crew and m.user_id = p_user for update;
  if st is null then
    return;
  end if;
  if st = 'invited' then
    delete from public.crew_members where crew_id = p_crew and user_id = p_user and status = 'invited';
    return;
  end if;
  if exists (
    select 1 from public.crew_races r
    join public.crew_bets b on b.race_id = r.id
    where r.crew_id = p_crew and b.counter is not null and current_date <= r.race_on + 31
      and (b.bettor = p_user or b.counter = p_user
           or exists (select 1 from jsonb_array_elements(b.legs) l where l ->> 'rider' = p_user::text or l ->> 'other' = p_user::text))
  ) then
    raise exception 'They have bets on the crew''s race, so they stay in the crew until a month after race day.';
  end if;
  delete from public.crew_members where crew_id = p_crew and user_id = p_user;
  insert into public.crew_removals (crew_id, user_id, removed_by) values (p_crew, p_user, me)
    on conflict (crew_id, user_id) do update set removed_by = excluded.removed_by, removed_at = now();
end $$;

/** Makes a crew-mate the captain, from the captain: someone in the crew (not only asked), in Community, not kept apart. */
create or replace function public.make_crew_captain(p_crew uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  perform 1 from public.crews x where x.id = p_crew and x.owner = me for no key update;
  if not found then
    raise exception 'Only the captain can hand on the captaincy.';
  end if;
  if p_user = me then
    return;
  end if;
  -- held while the captaincy moves, so they can't leave in between
  perform 1 from public.crew_members m where m.crew_id = p_crew and m.user_id = p_user and m.status = 'member' for share;
  if not found or public.is_banned(p_user) or public.kept_apart(me, p_user) then
    raise exception 'The captain has to be someone in the crew.';
  end if;
  update public.crews set owner = p_user where id = p_crew;
end $$;

/**
 * Answers an ask into a crew (as before); saying yes clears a captain having taken them out. Nobody kept apart from
 * anyone in the crew says yes.
 */
create or replace function public.answer_crew(p_crew uuid, p_accept boolean)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_accept and not public.is_banned(me) then
    perform pg_advisory_xact_lock(hashtext('crankhog.crew_join'), hashtext(p_crew::text));
    if public.crew_keeps_apart(p_crew, me) then
      raise exception 'You can''t join this crew.';
    end if;
    update public.crew_members set status = 'member', joined_at = now()
      where crew_id = p_crew and user_id = me and status = 'invited';
    if found then
      delete from public.crew_removals where crew_id = p_crew and user_id = me;
    end if;
  else
    delete from public.crew_members where crew_id = p_crew and user_id = me and status = 'invited';
  end if;
end $$;

/** Asks a friend into a crew (as in *_community_profiles_fixes.sql), under the crew's lock, so an ask and a code can't make it twenty-one. */
create or replace function public.invite_to_crew(p_crew uuid, p_user uuid)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if not public.in_crew(p_crew, me) or public.is_banned(me) then
    raise exception 'You''re not in that crew.';
  end if;
  if not public.are_friends(me, p_user) or me = p_user then
    return 'not_friends';
  end if;
  -- the rider's limits first, then the crew's, the order join_crew_by_code takes them in
  perform pg_advisory_xact_lock(hashtext('crankhog.limits'), hashtext(me::text));
  perform pg_advisory_xact_lock(hashtext('crankhog.crew_join'), hashtext(p_crew::text));
  if exists (select 1 from public.crew_members where crew_id = p_crew and user_id = p_user) then
    return 'already';
  end if;
  if (select count(*) from public.crew_members where crew_id = p_crew) >= 20 then
    return 'full';
  end if;
  perform public.count_towards_limit(me, 'crew_invite', 60);
  insert into public.crew_members (crew_id, user_id, invited_by) values (p_crew, p_user, me);
  return 'invited';
end $$;

-- someone asked into a crew reads its rows, but not those of anyone kept apart from them
drop policy if exists crew_members_read on public.crew_members;
create policy crew_members_read on public.crew_members for select to authenticated
  using (user_id = (select auth.uid())
         or (public.in_crew(crew_id, (select auth.uid()), true) and not public.kept_apart((select auth.uid()), user_id)));

revoke execute on function public.crew_new_code() from public, anon, authenticated;
revoke execute on function public.crew_keeps_apart(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.crews_after_insert() from public, anon, authenticated;
revoke execute on function public.crew_code(uuid) from public, anon;
revoke execute on function public.reset_crew_code(uuid) from public, anon;
revoke execute on function public.join_crew_by_code(text) from public, anon;
revoke execute on function public.remove_from_crew(uuid, uuid) from public, anon;
revoke execute on function public.make_crew_captain(uuid, uuid) from public, anon;
revoke execute on function public.answer_crew(uuid, boolean) from public, anon;
grant execute on function public.crew_code(uuid) to authenticated;
grant execute on function public.reset_crew_code(uuid) to authenticated;
grant execute on function public.join_crew_by_code(text) to authenticated;
grant execute on function public.remove_from_crew(uuid, uuid) to authenticated;
grant execute on function public.make_crew_captain(uuid, uuid) to authenticated;
grant execute on function public.answer_crew(uuid, boolean) to authenticated;
