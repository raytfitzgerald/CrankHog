-- Pet battles, ready for main (pet-battles branch): the parts of a bout that
-- could hang, be taken back or be given up, and a rating that's kept rather
-- than worked out again from every bout ever fought. Run once over the schema;
-- it can run again safely.
--
-- * rules: the version of the battle rules both apps replay with (core/battles/
--   match.ts BATTLE_RULES). An app with other rules can't take the bout.
-- * An ask on a short clock (a minute a turn, or on the bike) goes after 15
--   minutes; the others after a week. The asker can take one back
--   (pet_bout_cancel), and either side can give up a bout (pet_bout_resign).
-- * pet_bout_result: saying you lost settles it there and then. Saying you won
--   is a claim: the other app agrees, says otherwise (disputed), or says
--   nothing until the clock runs out, and then it stands (pet_bout_timeout).
--   Before, a bout whose loser never opened the app again stayed on for good.
-- * A live bout where one side never rode a round counts for nobody.
-- * pet_ratings: each rider's rating, moved as a ranked bout ends.

alter table public.pet_bouts add column if not exists rules integer not null default 1;
alter table public.pet_bouts drop constraint if exists pet_bouts_status_check;
alter table public.pet_bouts add constraint pet_bouts_status_check check (status in ('asked', 'on', 'over', 'declined', 'disputed', 'gone', 'cancelled'));
alter table public.pet_bouts drop constraint if exists pet_bouts_ended_check;
alter table public.pet_bouts add constraint pet_bouts_ended_check check (ended in ('won', 'timeout', 'resigned'));

-- Ratings ----------------------------------------------------------------------------------------------------------

create table if not exists public.pet_ratings (
  user_id uuid    primary key references public.profiles (user_id) on delete cascade,
  rating  integer not null default 1200,
  ranked  integer not null default 0
);
alter table public.pet_ratings enable row level security;
revoke all on public.pet_ratings from public, anon, authenticated;

-- One ranked bout's swing: 32 a bout, the Elo way (core/battles/rating.ts).
create or replace function public.pet_rate(p_winner uuid, p_loser uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare wr integer; lr integer; swing integer;
begin
  insert into public.pet_ratings (user_id) select u from unnest(array[p_winner, p_loser]) u order by u on conflict (user_id) do nothing;
  perform 1 from public.pet_ratings where user_id in (p_winner, p_loser) order by user_id for update;
  select rating into wr from public.pet_ratings where user_id = p_winner;
  select rating into lr from public.pet_ratings where user_id = p_loser;
  swing := greatest(1, round(32 * (1 - 1 / (1 + power(10::numeric, (lr - wr)::numeric / 400)))));
  update public.pet_ratings set rating = rating + swing, ranked = ranked + 1 where user_id = p_winner;
  update public.pet_ratings set rating = rating - swing, ranked = ranked + 1 where user_id = p_loser;
end $$;

create or replace function public.pet_bout_rated() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.ranked and new.status = 'over' and new.winner is not null and old.status is distinct from 'over' then
    perform public.pet_rate(case new.winner when 'a' then new.a else new.b end, case new.winner when 'a' then new.b else new.a end);
  end if;
  return null;
end $$;
drop trigger if exists pet_bout_rated on public.pet_bouts;
create trigger pet_bout_rated after update of status on public.pet_bouts for each row execute function public.pet_bout_rated();

-- the ranked bouts already fought, in order, once
do $$
declare r record;
begin
  if exists (select 1 from public.pet_ratings) then return; end if;
  for r in select a, b, winner from public.pet_bouts where ranked and status = 'over' and winner is not null order by updated_at, id loop
    perform public.pet_rate(case r.winner when 'a' then r.a else r.b end, case r.winner when 'a' then r.b else r.a end);
  end loop;
end $$;

create or replace function public.pet_board()
returns table (user_id uuid, rating integer, ranked integer, wins integer, losses integer, top_pet text, badges integer, caught integer, kinds integer)
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  return query
  with riders as (
    select me as u
    union
    select p.user_id from public.profiles p
    where p.user_id <> me and public.are_friends(me, p.user_id) and not public.kept_apart(me, p.user_id)
      and (exists (select 1 from public.pet_cards c where c.user_id = p.user_id)
        or exists (select 1 from public.pet_bouts bt where bt.a = p.user_id or bt.b = p.user_id))
  ),
  bouts as (
    select rr.u, bt.status, bt.winner, (bt.a = rr.u) as is_a, case when bt.a = rr.u then bt.a_team else coalesce(bt.b_team, '[]'::jsonb) end as team
    from riders rr join public.pet_bouts bt on bt.a = rr.u or bt.b = rr.u
    where bt.status in ('on', 'over')
  ),
  results as (
    select x.u, count(*) filter (where (x.winner = 'a') = x.is_a)::int as wins, count(*) filter (where (x.winner = 'a') <> x.is_a)::int as losses
    from bouts x where x.status = 'over' and x.winner is not null group by x.u
  ),
  pets as (
    select x.u, p ->> 'id' as pet, count(*) as n from bouts x cross join lateral jsonb_array_elements(x.team) p group by x.u, p ->> 'id'
  ),
  top as (
    select distinct on (pets.u) pets.u, pets.pet from pets order by pets.u, pets.n desc, pets.pet
  )
  select rr.u, coalesce(rt.rating, 1200), coalesce(rt.ranked, 0), coalesce(res.wins, 0), coalesce(res.losses, 0), top.pet,
    coalesce(c.badges, 0), coalesce(c.caught, 0), coalesce(c.kinds, 0)
  from riders rr
  left join public.pet_ratings rt on rt.user_id = rr.u
  left join results res on res.u = rr.u
  left join top on top.u = rr.u
  left join public.pet_cards c on c.user_id = rr.u;
end $$;

-- Asking, answering, taking back, giving up ------------------------------------------------------------------------

-- An older app calls this without p_rules: it plays by version 1.
drop function if exists public.pet_bout_ask(uuid, jsonb, boolean, integer);
create or replace function public.pet_bout_ask(p_friend uuid, p_team jsonb, p_ranked boolean default false, p_turn_s integer default 86400, p_rules integer default 1) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); new_id uuid;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  if not coalesce(public.pet_team_ok(p_team), false) then raise exception 'Pick three pets.'; end if;
  if p_friend = me or not public.are_friends(me, p_friend) or public.kept_apart(me, p_friend)
     or public.is_banned(me) or public.is_banned(p_friend) then
    raise exception 'You can only fight a friend.';
  end if;
  if p_turn_s is null or p_turn_s not in (60, 210, 3600, 86400) then raise exception 'That isn''t a clock.'; end if;
  if p_rules is null or p_rules not between 1 and 10000 then raise exception 'Those aren''t rules.'; end if;
  -- one at a time, so two presses at once can't both pass the counts below
  perform pg_advisory_xact_lock(hashtextextended('pet_bout_ask:' || me::text, 0));
  if (select count(*) from public.pet_bouts where a = me and status = 'asked' and due_at > now()) >= 10 then
    raise exception 'Ten bouts are already waiting on an answer.';
  end if;
  if (select count(*) from public.pet_bouts where a = me and created_at > now() - interval '1 day') >= 20 then
    raise exception 'That''s twenty bouts today.';
  end if;
  insert into public.pet_bouts (a, b, a_team, ranked, turn_s, rules, due_at)
  values (me, p_friend, p_team, coalesce(p_ranked, false), p_turn_s, p_rules,
          now() + case when p_turn_s <= 210 then interval '15 minutes' else interval '7 days' end)
  returning id into new_id;
  return new_id;
end $$;

-- The first round of a bout on the bike has five minutes more, to get on and warm up.
drop function if exists public.pet_bout_answer(uuid, jsonb);
create or replace function public.pet_bout_answer(p_id uuid, p_team jsonb, p_rules integer default 1) returns void
language plpgsql security definer set search_path = '' as $$
declare bt public.pet_bouts;
begin
  select * into bt from public.pet_bouts where id = p_id for update;
  if not found or bt.b is distinct from auth.uid() or bt.status <> 'asked' then raise exception 'That bout isn''t waiting on you.'; end if;
  if p_team is null then
    update public.pet_bouts set status = 'declined', updated_at = now() where id = p_id;
    return;
  end if;
  if bt.due_at < now() then raise exception 'That challenge has run out. Ask them for another.'; end if;
  if p_rules is distinct from bt.rules then raise exception 'You''re on different versions of CrankHog. Update both, then fight.'; end if;
  if not coalesce(public.pet_team_ok(p_team), false) then raise exception 'Pick three pets.'; end if;
  if public.kept_apart(bt.a, bt.b) or not public.are_friends(bt.a, bt.b) then raise exception 'You can only fight a friend.'; end if;
  update public.pet_bouts set b_team = p_team, status = 'on', updated_at = now(),
    due_at = now() + make_interval(secs => bt.turn_s + case when bt.turn_s = 210 then 300 else 0 end)
  where id = p_id;
end $$;

create or replace function public.pet_bout_cancel(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.pet_bouts set status = 'cancelled', updated_at = now() where id = p_id and a = auth.uid() and status = 'asked';
  if not found then raise exception 'They''ve already answered.'; end if;
end $$;

-- Give up a bout under way: the other side wins it.
create or replace function public.pet_bout_resign(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare bt public.pet_bouts; my text;
begin
  select * into bt from public.pet_bouts where id = p_id for update;
  my := public.pet_bout_side(bt);
  if bt.id is null or my is null or bt.status <> 'on' then raise exception 'That bout isn''t on.'; end if;
  update public.pet_bouts set status = 'over', winner = case my when 'a' then 'b' else 'a' end, ended = 'resigned', updated_at = now() where id = p_id;
end $$;

-- Turns, results and the clock -------------------------------------------------------------------------------------

create or replace function public.pet_bout_turn(p_id uuid, p_round integer, p_turn jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare bt public.pet_bouts; my text; had jsonb;
begin
  select * into bt from public.pet_bouts where id = p_id for update;
  my := public.pet_bout_side(bt);
  if bt.id is null or my is null or bt.status <> 'on' then raise exception 'That bout isn''t on.'; end if;
  if not coalesce(public.pet_turn_ok(p_turn), false) then raise exception 'That isn''t a turn.'; end if;
  -- the same turn sent again (the answer to the first was lost on the way) is already in
  select turn into had from public.pet_bout_turns where bout_id = p_id and round = p_round and side = my;
  if had is not null then
    if had = p_turn then return; end if;
    raise exception 'You''ve already gone this round.';
  end if;
  if p_round is distinct from bt.round then raise exception 'That round has been played.'; end if;
  if bt.due_at < now() then raise exception 'Time ran out on this turn.'; end if;
  -- one app says it's won and the other is still fighting: they disagree, and it counts for nobody
  if bt.a_says is not null or bt.b_says is not null then
    if (case my when 'a' then bt.a_says else bt.b_says end) is not null then raise exception 'That bout is over.'; end if;
    update public.pet_bouts set status = 'disputed', updated_at = now() where id = p_id;
    return;
  end if;
  insert into public.pet_bout_turns (bout_id, round, side, turn) values (p_id, p_round, my, p_turn);
  if (select count(*) from public.pet_bout_turns where bout_id = p_id and round = p_round) = 2 then
    update public.pet_bouts set round = round + 1, due_at = now() + make_interval(secs => bt.turn_s), updated_at = now() where id = p_id;
  else
    update public.pet_bouts set updated_at = now() where id = p_id;
  end if;
end $$;

create or replace function public.pet_bout_result(p_id uuid, p_winner text) returns text
language plpgsql security definer set search_path = '' as $$
declare bt public.pet_bouts; my text; theirs text;
begin
  if p_winner is null or p_winner not in ('a', 'b') then raise exception 'That isn''t a side.'; end if;
  select * into bt from public.pet_bouts where id = p_id for update;
  my := public.pet_bout_side(bt);
  if bt.id is null or my is null then raise exception 'No such bout.'; end if;
  if bt.status <> 'on' then return bt.status; end if;
  -- nobody wins a bout nobody has played a round of
  if bt.round < 2 then raise exception 'That bout has only just started.'; end if;
  theirs := case my when 'a' then bt.b_says else bt.a_says end;
  if p_winner <> my or theirs = p_winner then
    -- you say you lost (or you both name the same side): that settles it
    update public.pet_bouts set status = 'over', winner = p_winner, ended = 'won', updated_at = now() where id = p_id;
    return 'over';
  end if;
  if theirs is not null then
    update public.pet_bouts set a_says = case my when 'a' then p_winner else a_says end, b_says = case my when 'b' then p_winner else b_says end,
      status = 'disputed', updated_at = now() where id = p_id;
    return 'disputed';
  end if;
  if (case my when 'a' then bt.a_says else bt.b_says end) is null then
    update public.pet_bouts set a_says = case my when 'a' then p_winner else a_says end, b_says = case my when 'b' then p_winner else b_says end,
      due_at = now() + case when bt.turn_s <= 210 then interval '5 minutes' else interval '1 day' end, updated_at = now() where id = p_id;
  end if;
  return 'on';
end $$;

create or replace function public.pet_bout_timeout(p_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare bt public.pet_bouts; went text; new_status text; w text; how text;
begin
  select * into bt from public.pet_bouts where id = p_id for update;
  if bt.id is null or public.pet_bout_side(bt) is null then raise exception 'No such bout.'; end if;
  if bt.status not in ('asked', 'on') or bt.due_at >= now() then return bt.status; end if;
  new_status := 'gone';
  if bt.status = 'on' then
    if bt.a_says is not null or bt.b_says is not null then
      new_status := 'over'; w := coalesce(bt.a_says, bt.b_says); how := 'won';
    else
      select string_agg(side, '') into went from public.pet_bout_turns where bout_id = p_id and round = bt.round;
      -- a friend who never got on the bike hasn't lost
      if went in ('a', 'b') and not (bt.turn_s = 210 and bt.round = 1) then
        new_status := 'over'; w := went; how := 'timeout';
      end if;
    end if;
  end if;
  update public.pet_bouts set status = new_status, winner = w, ended = how, updated_at = now() where id = p_id;
  return new_status;
end $$;

drop function if exists public.my_pet_bouts(timestamptz);
create or replace function public.my_pet_bouts(p_since timestamptz default now() - interval '30 days')
returns table (id uuid, a uuid, b uuid, a_team jsonb, b_team jsonb, ranked boolean, turn_s integer, status text, round integer, due_at timestamptz,
               winner text, ended text, rounds jsonb, mine jsonb, theirs_in boolean, updated_at timestamptz, rules integer, claim text, now_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select bt.id, bt.a, bt.b, bt.a_team, bt.b_team, bt.ranked, bt.turn_s, bt.status, bt.round, bt.due_at, bt.winner, bt.ended,
    coalesce((select jsonb_agg(jsonb_build_array(ta.turn, tb.turn) order by ta.round)
              from public.pet_bout_turns ta join public.pet_bout_turns tb on tb.bout_id = ta.bout_id and tb.round = ta.round and tb.side = 'b'
              where ta.bout_id = bt.id and ta.side = 'a' and ta.round < bt.round), '[]'::jsonb),
    (select t.turn from public.pet_bout_turns t where t.bout_id = bt.id and t.round = bt.round and t.side = public.pet_bout_side(bt)),
    exists (select 1 from public.pet_bout_turns t where t.bout_id = bt.id and t.round = bt.round and t.side <> public.pet_bout_side(bt)),
    bt.updated_at, bt.rules, coalesce(bt.a_says, bt.b_says), now()
  from public.pet_bouts bt
  where (bt.a = auth.uid() or bt.b = auth.uid()) and (bt.updated_at >= p_since or bt.status in ('asked', 'on'))
    and not public.kept_apart(bt.a, bt.b)
  order by (bt.status in ('asked', 'on')) desc, bt.updated_at desc
  limit 50
$$;

revoke execute on function public.pet_rate(uuid, uuid), public.pet_bout_rated() from public, anon, authenticated;
revoke execute on function public.pet_bout_ask(uuid, jsonb, boolean, integer, integer), public.pet_bout_answer(uuid, jsonb, integer), public.pet_bout_cancel(uuid),
  public.pet_bout_resign(uuid), public.pet_bout_turn(uuid, integer, jsonb), public.pet_bout_result(uuid, text), public.pet_bout_timeout(uuid),
  public.my_pet_bouts(timestamptz), public.pet_board() from public, anon;
grant execute on function public.pet_bout_ask(uuid, jsonb, boolean, integer, integer), public.pet_bout_answer(uuid, jsonb, integer), public.pet_bout_cancel(uuid),
  public.pet_bout_resign(uuid), public.pet_bout_turn(uuid, integer, jsonb), public.pet_bout_result(uuid, text), public.pet_bout_timeout(uuid),
  public.my_pet_bouts(timestamptz), public.pet_board() to authenticated;
