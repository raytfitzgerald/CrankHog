-- Pet battles, the multiplayer ideas Ray said yes to on 26 December 2026 (pet-battles branch). Run once over the
-- schema; it can run again safely. Nothing on main calls any of it.
--
-- * Both riders in (idea 1): on a short clock (a minute a turn, or on the bike) the clock waits until both riders
--   have the bout open. The one who answers is in; the asker is in once their app says so (pet_bout_here) or they take
--   a turn. Until then due_at is how long they have to turn up, 15 minutes; a bout one side never came into goes
--   ('gone'), so nobody loses rating for a fight they never saw. Long clocks start as before.
-- * One missed turn forgiven (idea 2): a side that misses the clock has a rest put in for it (a turn of kind 'rest'
--   marked missed) and the round goes on; a second miss in a row loses. Taking a turn clears it. Both missing twice:
--   nobody wins.
-- * The rating swing a ranked bout made is kept on it (idea 6), and each rider's record against each friend is read
--   with pet_rivals (ideas 6 and 11): wins and losses, knockouts apart from wins on time.
-- * size and even (ideas 7 and 9): a bout of one Hoggeymon each (the first of each team), and one where every
--   Hoggeymon fights at the same level (core/battles/match.ts works it out from both teams).
-- * Effort (idea 3): during a live round each app says how hard its rider is going as a share of their own target,
--   and reads the other's (pet_bout_effort, pet_bout_efforts). Kept only for the round under way.
-- * Watching (idea 10): a rider's friends who are friends with both fighters can read a bout under way, its played
--   rounds only, never a turn not yet answered (pet_bouts_to_watch, pet_bout_watch), and cheer (pet_bout_cheer).
-- * Fight night (idea 12): Thursdays 8 to 9 PM US Eastern (Fridays 01:00 to 02:00 UTC), ranked bouts fought then count
--   for a belt among each rider and their friends (pet_belt).

alter table public.pet_bouts add column if not exists a_in boolean not null default true;
alter table public.pet_bouts add column if not exists b_in boolean not null default true;
alter table public.pet_bouts add column if not exists a_missed smallint not null default 0;
alter table public.pet_bouts add column if not exists b_missed smallint not null default 0;
alter table public.pet_bouts add column if not exists swing integer;
alter table public.pet_bouts add column if not exists size smallint not null default 3;
alter table public.pet_bouts add column if not exists even boolean not null default false;
alter table public.pet_bouts drop constraint if exists pet_bouts_size_check;
alter table public.pet_bouts add constraint pet_bouts_size_check check (size in (1, 3));

-- the fight-night hour a moment falls in (its start), or null outside one: Fridays 01:00 to 02:00 UTC
create or replace function public.pet_night_of(p_at timestamptz) returns timestamptz
language sql immutable set search_path = '' as $$
  select case when extract(isodow from p_at at time zone 'UTC') = 5 and extract(hour from p_at at time zone 'UTC') = 1
    then date_trunc('hour', p_at at time zone 'UTC') at time zone 'UTC' end
$$;
alter table public.pet_bouts add column if not exists night timestamptz;

-- Ratings: the swing goes on the bout ----------------------------------------------------------------------------

drop function if exists public.pet_rate(uuid, uuid);
create or replace function public.pet_rate(p_winner uuid, p_loser uuid) returns integer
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
  return swing;
end $$;

create or replace function public.pet_bout_rated() returns trigger
language plpgsql security definer set search_path = '' as $$
declare s integer;
begin
  if new.ranked and new.status = 'over' and new.winner is not null and old.status is distinct from 'over' then
    s := public.pet_rate(case new.winner when 'a' then new.a else new.b end, case new.winner when 'a' then new.b else new.a end);
    update public.pet_bouts set swing = s where id = new.id;
  end if;
  return null;
end $$;

-- Asking and answering -------------------------------------------------------------------------------------------

drop function if exists public.pet_bout_ask(uuid, jsonb, boolean, integer, integer);
create or replace function public.pet_bout_ask(p_friend uuid, p_team jsonb, p_ranked boolean default false, p_turn_s integer default 86400,
                                               p_rules integer default 1, p_size integer default 3, p_even boolean default false) returns uuid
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
  if p_size is null or p_size not in (1, 3) then raise exception 'One Hoggeymon each, or three.'; end if;
  perform pg_advisory_xact_lock(hashtextextended('pet_bout_ask:' || me::text, 0));
  if (select count(*) from public.pet_bouts where a = me and status = 'asked' and due_at > now()) >= 10 then
    raise exception 'Ten bouts are already waiting on an answer.';
  end if;
  if (select count(*) from public.pet_bouts where a = me and created_at > now() - interval '1 day') >= 20 then
    raise exception 'That''s twenty bouts today.';
  end if;
  insert into public.pet_bouts (a, b, a_team, ranked, turn_s, rules, size, even, due_at)
  values (me, p_friend, p_team, coalesce(p_ranked, false), p_turn_s, p_rules, p_size, coalesce(p_even, false) and not coalesce(p_ranked, false),
          now() + case when p_turn_s <= 210 then interval '15 minutes' else interval '7 days' end)
  returning id into new_id;
  return new_id;
end $$;

-- On a short clock the asker isn't in yet: they have 15 minutes to turn up before the clock starts.
create or replace function public.pet_bout_answer(p_id uuid, p_team jsonb, p_rules integer default 1) returns void
language plpgsql security definer set search_path = '' as $$
declare bt public.pet_bouts; short boolean;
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
  short := bt.turn_s <= 210;
  update public.pet_bouts set b_team = p_team, status = 'on', updated_at = now(), a_in = not short, b_in = true,
    night = case when bt.ranked then public.pet_night_of(now()) end,
    due_at = case when short then now() + interval '15 minutes' else now() + make_interval(secs => bt.turn_s) end
  where id = p_id;
end $$;

-- The bout is open on this rider's screen. When that makes both in, round 1's clock starts (on the bike with five
-- minutes more, to get on and warm up). Says whether both are in.
create or replace function public.pet_bout_mark_in(p_id uuid, p_side text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare bt public.pet_bouts;
begin
  select * into bt from public.pet_bouts where id = p_id for update;
  if bt.id is null or bt.status <> 'on' then return false; end if;
  if (p_side = 'a' and bt.a_in) or (p_side = 'b' and bt.b_in) then return bt.a_in and bt.b_in; end if;
  update public.pet_bouts set a_in = a_in or p_side = 'a', b_in = b_in or p_side = 'b', updated_at = now(),
    due_at = case when (bt.a_in or p_side = 'a') and (bt.b_in or p_side = 'b')
      then now() + make_interval(secs => bt.turn_s + case when bt.turn_s = 210 then 300 else 0 end) else bt.due_at end
  where id = p_id;
  return (bt.a_in or p_side = 'a') and (bt.b_in or p_side = 'b');
end $$;

create or replace function public.pet_bout_here(p_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare bt public.pet_bouts; my text;
begin
  select * into bt from public.pet_bouts where id = p_id;
  my := public.pet_bout_side(bt);
  if bt.id is null or my is null then raise exception 'No such bout.'; end if;
  return public.pet_bout_mark_in(p_id, my);
end $$;

-- Turns, the clock -----------------------------------------------------------------------------------------------

create or replace function public.pet_bout_turn(p_id uuid, p_round integer, p_turn jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare bt public.pet_bouts; my text; had jsonb;
begin
  select * into bt from public.pet_bouts where id = p_id for update;
  my := public.pet_bout_side(bt);
  if bt.id is null or my is null or bt.status <> 'on' then raise exception 'That bout isn''t on.'; end if;
  if not coalesce(public.pet_turn_ok(p_turn), false) then raise exception 'That isn''t a turn.'; end if;
  select turn into had from public.pet_bout_turns where bout_id = p_id and round = p_round and side = my;
  if had is not null then
    if had = p_turn then return; end if;
    raise exception 'You''ve already gone this round.';
  end if;
  if p_round is distinct from bt.round then raise exception 'That round has been played.'; end if;
  if bt.due_at < now() then raise exception 'Time ran out on this turn.'; end if;
  if bt.a_says is not null or bt.b_says is not null then
    if (case my when 'a' then bt.a_says else bt.b_says end) is not null then raise exception 'That bout is over.'; end if;
    update public.pet_bouts set status = 'disputed', updated_at = now() where id = p_id;
    return;
  end if;
  -- taking a turn is turning up
  if not (case my when 'a' then bt.a_in else bt.b_in end) then
    perform public.pet_bout_mark_in(p_id, my);
  end if;
  insert into public.pet_bout_turns (bout_id, round, side, turn) values (p_id, p_round, my, p_turn - 'missed');
  if (select count(*) from public.pet_bout_turns where bout_id = p_id and round = p_round) = 2 then
    update public.pet_bouts set round = round + 1, due_at = now() + make_interval(secs => bt.turn_s), updated_at = now(),
      a_missed = case my when 'a' then 0 else a_missed end, b_missed = case my when 'b' then 0 else b_missed end
    where id = p_id;
  else
    update public.pet_bouts set updated_at = now(),
      a_missed = case my when 'a' then 0 else a_missed end, b_missed = case my when 'b' then 0 else b_missed end
    where id = p_id;
  end if;
end $$;

-- Past the clock. A claim of a win nobody answered stands. A bout one side never came into goes. Otherwise a side
-- that missed the round has a rest put in and the round goes on, unless it missed the round before too: then it
-- loses (both of them: nobody wins).
create or replace function public.pet_bout_timeout(p_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare bt public.pet_bouts; went text; a_out boolean; b_out boolean;
begin
  select * into bt from public.pet_bouts where id = p_id for update;
  if bt.id is null or public.pet_bout_side(bt) is null then raise exception 'No such bout.'; end if;
  if bt.status not in ('asked', 'on') or bt.due_at >= now() then return bt.status; end if;
  if bt.status = 'asked' or not (bt.a_in and bt.b_in) then
    update public.pet_bouts set status = 'gone', updated_at = now() where id = p_id;
    return 'gone';
  end if;
  if bt.a_says is not null or bt.b_says is not null then
    update public.pet_bouts set status = 'over', winner = coalesce(bt.a_says, bt.b_says), ended = 'won', updated_at = now() where id = p_id;
    return 'over';
  end if;
  select coalesce(string_agg(side, '' order by side), '') into went from public.pet_bout_turns where bout_id = p_id and round = bt.round;
  a_out := position('a' in went) = 0 and bt.a_missed >= 1;
  b_out := position('b' in went) = 0 and bt.b_missed >= 1;
  if a_out and b_out then
    update public.pet_bouts set status = 'gone', updated_at = now() where id = p_id;
    return 'gone';
  end if;
  if a_out or b_out then
    update public.pet_bouts set status = 'over', winner = case when a_out then 'b' else 'a' end, ended = 'timeout', updated_at = now() where id = p_id;
    return 'over';
  end if;
  -- the first miss is a rest
  insert into public.pet_bout_turns (bout_id, round, side, turn)
  select p_id, bt.round, s, '{"kind": "rest", "missed": true}'::jsonb from unnest(array['a', 'b']) s where position(s in went) = 0;
  update public.pet_bouts set round = round + 1, due_at = now() + make_interval(secs => bt.turn_s), updated_at = now(),
    a_missed = case when position('a' in went) = 0 then a_missed + 1 else a_missed end,
    b_missed = case when position('b' in went) = 0 then b_missed + 1 else b_missed end
  where id = p_id;
  return 'on';
end $$;

drop function if exists public.my_pet_bouts(timestamptz);
create or replace function public.my_pet_bouts(p_since timestamptz default now() - interval '30 days')
returns table (id uuid, a uuid, b uuid, a_team jsonb, b_team jsonb, ranked boolean, turn_s integer, status text, round integer, due_at timestamptz,
               winner text, ended text, rounds jsonb, mine jsonb, theirs_in boolean, updated_at timestamptz, rules integer, claim text, now_at timestamptz,
               a_in boolean, b_in boolean, a_missed smallint, b_missed smallint, swing integer, size smallint, even boolean, night timestamptz)
language sql stable security definer set search_path = '' as $$
  select bt.id, bt.a, bt.b, bt.a_team, bt.b_team, bt.ranked, bt.turn_s, bt.status, bt.round, bt.due_at, bt.winner, bt.ended,
    coalesce((select jsonb_agg(jsonb_build_array(ta.turn, tb.turn) order by ta.round)
              from public.pet_bout_turns ta join public.pet_bout_turns tb on tb.bout_id = ta.bout_id and tb.round = ta.round and tb.side = 'b'
              where ta.bout_id = bt.id and ta.side = 'a' and ta.round < bt.round), '[]'::jsonb),
    (select t.turn from public.pet_bout_turns t where t.bout_id = bt.id and t.round = bt.round and t.side = public.pet_bout_side(bt)),
    exists (select 1 from public.pet_bout_turns t where t.bout_id = bt.id and t.round = bt.round and t.side <> public.pet_bout_side(bt)),
    bt.updated_at, bt.rules, coalesce(bt.a_says, bt.b_says), now(),
    bt.a_in, bt.b_in, bt.a_missed, bt.b_missed, bt.swing, bt.size, bt.even, bt.night
  from public.pet_bouts bt
  where (bt.a = auth.uid() or bt.b = auth.uid()) and (bt.updated_at >= p_since or bt.status in ('asked', 'on'))
    and not public.kept_apart(bt.a, bt.b)
  order by (bt.status in ('asked', 'on')) desc, bt.updated_at desc
  limit 50
$$;

-- Records against friends ----------------------------------------------------------------------------------------

-- The signed-in rider's record against each friend they've fought, all time: wins and losses, and of the wins and
-- losses those by knockout (played to the end) apart from those on time or given up.
create or replace function public.pet_rivals()
returns table (friend uuid, wins integer, losses integer, ko_wins integer, ko_losses integer, last_at timestamptz)
language sql stable security definer set search_path = '' as $$
  with mine as (
    select case when bt.a = auth.uid() then bt.b else bt.a end as friend,
      (bt.winner = case when bt.a = auth.uid() then 'a' else 'b' end) as won, bt.ended = 'won' as ko, bt.updated_at
    from public.pet_bouts bt
    where (bt.a = auth.uid() or bt.b = auth.uid()) and bt.status = 'over' and bt.winner is not null
  )
  select m.friend, count(*) filter (where m.won)::int, count(*) filter (where not m.won)::int,
    count(*) filter (where m.won and m.ko)::int, count(*) filter (where not m.won and m.ko)::int, max(m.updated_at)
  from mine m
  where public.are_friends(auth.uid(), m.friend) and not public.kept_apart(auth.uid(), m.friend)
  group by m.friend
$$;

-- Effort in a live round -----------------------------------------------------------------------------------------

create table if not exists public.pet_bout_efforts (
  bout_id uuid        not null references public.pet_bouts (id) on delete cascade,
  side    text        not null check (side in ('a', 'b')),
  round   integer     not null,
  pct     smallint    not null check (pct between 0 and 250),
  at      timestamptz not null default now(),
  primary key (bout_id, side)
);
alter table public.pet_bout_efforts enable row level security;
revoke all on public.pet_bout_efforts from public, anon, authenticated;

-- How hard this rider is going this round, as a share of their own target (0 to 250). Once a second at most.
create or replace function public.pet_bout_effort(p_id uuid, p_round integer, p_pct integer) returns void
language plpgsql security definer set search_path = '' as $$
declare bt public.pet_bouts; my text;
begin
  select * into bt from public.pet_bouts where id = p_id;
  my := public.pet_bout_side(bt);
  if bt.id is null or my is null or bt.status <> 'on' or bt.turn_s <> 210 or p_round is distinct from bt.round then return; end if;
  insert into public.pet_bout_efforts (bout_id, side, round, pct) values (p_id, my, p_round, greatest(0, least(250, coalesce(p_pct, 0))))
  on conflict (bout_id, side) do update set round = excluded.round, pct = excluded.pct, at = now()
    where public.pet_bout_efforts.at < now() - interval '900 milliseconds' or public.pet_bout_efforts.round <> excluded.round;
end $$;

-- Both sides' effort this round, each only if said in the last 5 seconds.
create or replace function public.pet_bout_efforts(p_id uuid)
returns table (side text, pct smallint)
language sql stable security definer set search_path = '' as $$
  select e.side, e.pct from public.pet_bout_efforts e join public.pet_bouts bt on bt.id = e.bout_id
  where e.bout_id = p_id and e.round = bt.round and e.at > now() - interval '5 seconds' and public.pet_bout_side(bt) is not null
$$;

-- Watching friends' bouts ----------------------------------------------------------------------------------------

create or replace function public.pet_can_watch(bt public.pet_bouts) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and auth.uid() not in (bt.a, bt.b)
    and public.are_friends(auth.uid(), bt.a) and public.are_friends(auth.uid(), bt.b)
    and not public.kept_apart(auth.uid(), bt.a) and not public.kept_apart(auth.uid(), bt.b)
$$;

-- Friends' bouts under way that this rider may watch (friends with both fighters), newest first.
create or replace function public.pet_bouts_to_watch()
returns table (id uuid, a uuid, b uuid, ranked boolean, turn_s integer, round integer, size smallint, updated_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select bt.id, bt.a, bt.b, bt.ranked, bt.turn_s, bt.round, bt.size, bt.updated_at
  from public.pet_bouts bt
  where bt.status = 'on' and bt.a_in and bt.b_in and bt.updated_at > now() - interval '1 day' and public.pet_can_watch(bt)
  order by bt.updated_at desc
  limit 20
$$;

-- One bout to watch: its teams and the rounds both sides have played, never a turn still hidden.
create or replace function public.pet_bout_watch(p_id uuid)
returns table (id uuid, a uuid, b uuid, a_team jsonb, b_team jsonb, ranked boolean, turn_s integer, status text, round integer, due_at timestamptz,
               winner text, ended text, rounds jsonb, rules integer, size smallint, even boolean, now_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select bt.id, bt.a, bt.b, bt.a_team, bt.b_team, bt.ranked, bt.turn_s, bt.status, bt.round, bt.due_at, bt.winner, bt.ended,
    coalesce((select jsonb_agg(jsonb_build_array(ta.turn, tb.turn) order by ta.round)
              from public.pet_bout_turns ta join public.pet_bout_turns tb on tb.bout_id = ta.bout_id and tb.round = ta.round and tb.side = 'b'
              where ta.bout_id = bt.id and ta.side = 'a' and ta.round < bt.round), '[]'::jsonb),
    bt.rules, bt.size, bt.even, now()
  from public.pet_bouts bt
  where bt.id = p_id and bt.updated_at > now() - interval '1 day' and public.pet_can_watch(bt)
$$;

-- Cheers: a sticker from the smack board's set (core/crew-race/stickers.ts ids), from a watcher or a fighter, once
-- every 5 seconds a rider a bout, kept a day.
create table if not exists public.pet_bout_cheers (
  id       bigint      generated always as identity primary key,
  bout_id  uuid        not null references public.pet_bouts (id) on delete cascade,
  from_id  uuid        not null references public.profiles (user_id) on delete cascade,
  sticker  text        not null check (sticker ~ '^[a-z0-9-]{1,32}$'),
  at       timestamptz not null default now()
);
create index if not exists pet_bout_cheers_bout on public.pet_bout_cheers (bout_id, id);
alter table public.pet_bout_cheers enable row level security;
revoke all on public.pet_bout_cheers from public, anon, authenticated;

create or replace function public.pet_bout_cheer(p_id uuid, p_sticker text) returns void
language plpgsql security definer set search_path = '' as $$
declare bt public.pet_bouts;
begin
  select * into bt from public.pet_bouts where id = p_id;
  if bt.id is null or bt.status <> 'on' or not (public.pet_bout_side(bt) is not null or public.pet_can_watch(bt)) then
    raise exception 'That bout can''t be cheered.';
  end if;
  if p_sticker is null or p_sticker !~ '^[a-z0-9-]{1,32}$' then raise exception 'That isn''t a sticker.'; end if;
  perform pg_advisory_xact_lock(hashtextextended('pet_bout_cheer:' || auth.uid()::text, 0));
  if exists (select 1 from public.pet_bout_cheers where bout_id = p_id and from_id = auth.uid() and at > now() - interval '5 seconds') then
    raise exception 'One cheer every few seconds.';
  end if;
  delete from public.pet_bout_cheers where at < now() - interval '1 day';
  insert into public.pet_bout_cheers (bout_id, from_id, sticker) values (p_id, auth.uid(), p_sticker);
end $$;

-- Cheers on a bout after the one with id p_after: for its fighters and those who may watch it, minus anyone kept
-- apart from the reader.
create or replace function public.pet_bout_cheers_since(p_id uuid, p_after bigint default 0)
returns table (id bigint, from_id uuid, sticker text, at timestamptz)
language sql stable security definer set search_path = '' as $$
  select c.id, c.from_id, c.sticker, c.at
  from public.pet_bout_cheers c join public.pet_bouts bt on bt.id = c.bout_id
  where c.bout_id = p_id and c.id > coalesce(p_after, 0) and (public.pet_bout_side(bt) is not null or public.pet_can_watch(bt))
    and (c.from_id = auth.uid() or not public.kept_apart(auth.uid(), c.from_id))
  order by c.id
  limit 50
$$;

-- Fight night ----------------------------------------------------------------------------------------------------

-- The belt among the signed-in rider and their friends: whoever won the most ranked bouts at the last fight night
-- where anyone among them won one, both fighters among them (ties to the higher rating, then the earlier win).
create or replace function public.pet_belt()
returns table (holder uuid, wins integer, night timestamptz)
language sql stable security definer set search_path = '' as $$
  with circle as (
    select auth.uid() as u
    union
    select p.user_id from public.profiles p
    where p.user_id <> auth.uid() and public.are_friends(auth.uid(), p.user_id) and not public.kept_apart(auth.uid(), p.user_id)
  ),
  won as (
    select bt.night, case bt.winner when 'a' then bt.a else bt.b end as u, bt.updated_at
    from public.pet_bouts bt
    where bt.night is not null and bt.status = 'over' and bt.ranked and bt.winner is not null
      and bt.a in (select u from circle) and bt.b in (select u from circle)
  ),
  last as (select max(w.night) as night from won w)
  select w.u, count(*)::int, w.night
  from won w join last l on w.night = l.night
  left join public.pet_ratings r on r.user_id = w.u
  group by w.u, w.night, r.rating
  order by count(*) desc, coalesce(r.rating, 1200) desc, min(w.updated_at)
  limit 1
$$;

revoke execute on function public.pet_night_of(timestamptz), public.pet_rate(uuid, uuid), public.pet_bout_rated(), public.pet_bout_mark_in(uuid, text),
  public.pet_can_watch(public.pet_bouts) from public, anon, authenticated;
revoke execute on function public.pet_bout_ask(uuid, jsonb, boolean, integer, integer, integer, boolean), public.pet_bout_answer(uuid, jsonb, integer),
  public.pet_bout_here(uuid), public.pet_bout_turn(uuid, integer, jsonb), public.pet_bout_timeout(uuid), public.my_pet_bouts(timestamptz),
  public.pet_rivals(), public.pet_bout_effort(uuid, integer, integer), public.pet_bout_efforts(uuid), public.pet_bouts_to_watch(),
  public.pet_bout_watch(uuid), public.pet_bout_cheer(uuid, text), public.pet_bout_cheers_since(uuid, bigint), public.pet_belt() from public, anon;
grant execute on function public.pet_bout_ask(uuid, jsonb, boolean, integer, integer, integer, boolean), public.pet_bout_answer(uuid, jsonb, integer),
  public.pet_bout_here(uuid), public.pet_bout_turn(uuid, integer, jsonb), public.pet_bout_timeout(uuid), public.my_pet_bouts(timestamptz),
  public.pet_rivals(), public.pet_bout_effort(uuid, integer, integer), public.pet_bout_efforts(uuid), public.pet_bouts_to_watch(),
  public.pet_bout_watch(uuid), public.pet_bout_cheer(uuid, text), public.pet_bout_cheers_since(uuid, bigint), public.pet_belt() to authenticated;
