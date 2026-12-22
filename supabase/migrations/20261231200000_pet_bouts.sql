-- Pet battles, step 3 (pet-battles branch; applied to the hosted project on
-- 18 Dec 2026 so Ray and Jackson can try bouts on pet-battles builds; nothing
-- on main calls it, and it touches no table of main's): head-to-head bouts with a friend, off the bike, turn
-- by turn. The database never plays a bout. It keeps who's fighting whom with
-- which pets (ids and levels, never stats: every phone works those out from its
-- own list, src/core/battles/pets.ts), each side's turn for each round hidden
-- from the other until both are in, the clock (the asker picks it: a minute,
-- an hour or a day a turn; Ray, 17 Dec), and the result
-- both phones agree on. Both replay the same turns with the same rules
-- (src/core/battles/match.ts), and nothing in a bout is random, so they agree.
--
-- Tables are reached only through the functions below.

create table public.pet_bouts (
  id          uuid        primary key default gen_random_uuid(),
  a           uuid        not null references public.profiles (user_id) on delete cascade,
  b           uuid        not null references public.profiles (user_id) on delete cascade,
  a_team      jsonb       not null,
  b_team      jsonb,
  ranked      boolean     not null default false,
  turn_s      integer     not null default 86400 check (turn_s in (60, 3600, 86400)),
  status      text        not null default 'asked' check (status in ('asked', 'on', 'over', 'declined', 'disputed', 'gone')),
  round       integer     not null default 1,
  due_at      timestamptz not null default now() + interval '7 days',
  winner      text        check (winner in ('a', 'b')),
  ended       text        check (ended in ('won', 'timeout')),
  a_says      text        check (a_says in ('a', 'b')),
  b_says      text        check (b_says in ('a', 'b')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (a <> b)
);
create index pet_bouts_a on public.pet_bouts (a, updated_at desc);
create index pet_bouts_b on public.pet_bouts (b, updated_at desc);

create table public.pet_bout_turns (
  bout_id  uuid        not null references public.pet_bouts (id) on delete cascade,
  round    integer     not null,
  side     text        not null check (side in ('a', 'b')),
  turn     jsonb       not null,
  at       timestamptz not null default now(),
  primary key (bout_id, round, side)
);

alter table public.pet_bouts enable row level security;
alter table public.pet_bout_turns enable row level security;
revoke all on public.pet_bouts, public.pet_bout_turns from public, anon, authenticated;

-- A team is three pets as [{ "id": "pet.dragon", "level": 30 }, ...].
create function public.pet_team_ok(t jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(t) = 'array' and jsonb_array_length(t) = 3 and octet_length(t::text) < 400
    and not exists (
      select 1 from jsonb_array_elements(t) p
      where jsonb_typeof(p -> 'id') is distinct from 'string' or length(p ->> 'id') > 40
         or jsonb_typeof(p -> 'level') is distinct from 'number'
         or (p ->> 'level')::numeric not between 1 and 100 or (p ->> 'level')::numeric <> floor((p ->> 'level')::numeric)
    )
$$;

-- A turn is { "kind": "move", "moveId": "..." }, { "kind": "rest" } or { "kind": "swap", "to": 0..2 }.
create function public.pet_turn_ok(t jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(t) = 'object' and octet_length(t::text) < 200 and case t ->> 'kind'
    when 'rest' then true
    when 'move' then jsonb_typeof(t -> 'moveId') = 'string'
    when 'swap' then jsonb_typeof(t -> 'to') = 'number' and (t ->> 'to') in ('0', '1', '2')
    else false end
$$;

create function public.pet_bout_side(p_bout public.pet_bouts) returns text
language sql stable set search_path = '' as $$
  select case auth.uid() when p_bout.a then 'a' when p_bout.b then 'b' end
$$;

-- Ask a friend for a bout, on a clock of a minute, an hour or a day a turn. Ten open asks at most, twenty new bouts a day.
create function public.pet_bout_ask(p_friend uuid, p_team jsonb, p_ranked boolean default false, p_turn_s integer default 86400) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); new_id uuid;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  if not public.pet_team_ok(p_team) then raise exception 'Pick three pets.'; end if;
  if p_friend = me or not public.are_friends(me, p_friend) or public.kept_apart(me, p_friend)
     or public.is_banned(me) or public.is_banned(p_friend) then
    raise exception 'You can only fight a friend.';
  end if;
  if p_turn_s not in (60, 3600, 86400) then raise exception 'That isn''t a clock.'; end if;
  if (select count(*) from public.pet_bouts where a = me and status = 'asked') >= 10 then
    raise exception 'Ten bouts are already waiting on an answer.';
  end if;
  if (select count(*) from public.pet_bouts where a = me and created_at > now() - interval '1 day') >= 20 then
    raise exception 'That''s twenty bouts today.';
  end if;
  insert into public.pet_bouts (a, b, a_team, ranked, turn_s) values (me, p_friend, p_team, coalesce(p_ranked, false), p_turn_s) returning id into new_id;
  return new_id;
end $$;

-- Take a bout with your own three, or turn it down (no team).
create function public.pet_bout_answer(p_id uuid, p_team jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare bt public.pet_bouts;
begin
  select * into bt from public.pet_bouts where id = p_id for update;
  if not found or bt.b is distinct from auth.uid() or bt.status <> 'asked' then raise exception 'That bout isn''t waiting on you.'; end if;
  if p_team is null then
    update public.pet_bouts set status = 'declined', updated_at = now() where id = p_id;
    return;
  end if;
  if not public.pet_team_ok(p_team) then raise exception 'Pick three pets.'; end if;
  if public.kept_apart(bt.a, bt.b) or not public.are_friends(bt.a, bt.b) then raise exception 'You can only fight a friend.'; end if;
  update public.pet_bouts set b_team = p_team, status = 'on', due_at = now() + make_interval(secs => bt.turn_s), updated_at = now() where id = p_id;
end $$;

-- Your turn for this round. Hidden from the other side until theirs is in;
-- then the round moves on and the clock starts again.
create function public.pet_bout_turn(p_id uuid, p_round integer, p_turn jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare bt public.pet_bouts; my text;
begin
  select * into bt from public.pet_bouts where id = p_id for update;
  my := public.pet_bout_side(bt);
  if not found or my is null or bt.status <> 'on' then raise exception 'That bout isn''t on.'; end if;
  if bt.a_says is not null or bt.b_says is not null then raise exception 'That bout is over.'; end if;
  if bt.due_at < now() then raise exception 'Time ran out on this turn.'; end if;
  if p_round <> bt.round then raise exception 'That round has been played.'; end if;
  if not public.pet_turn_ok(p_turn) then raise exception 'That isn''t a turn.'; end if;
  insert into public.pet_bout_turns (bout_id, round, side, turn) values (p_id, p_round, my, p_turn);
  if (select count(*) from public.pet_bout_turns where bout_id = p_id and round = p_round) = 2 then
    update public.pet_bouts set round = round + 1, due_at = now() + make_interval(secs => bt.turn_s), updated_at = now() where id = p_id;
  else
    update public.pet_bouts set updated_at = now() where id = p_id;
  end if;
exception when unique_violation then
  raise exception 'You''ve already gone this round.';
end $$;

-- Who won, as your phone's replay has it. When both agree the bout is over;
-- when they don't, it's disputed (a build with other rules) and counts for nobody.
create function public.pet_bout_result(p_id uuid, p_winner text) returns text
language plpgsql security definer set search_path = '' as $$
declare bt public.pet_bouts; my text;
begin
  if p_winner not in ('a', 'b') then raise exception 'That isn''t a side.'; end if;
  select * into bt from public.pet_bouts where id = p_id for update;
  my := public.pet_bout_side(bt);
  if not found or my is null or bt.status <> 'on' then return bt.status; end if;
  if my = 'a' then bt.a_says := p_winner; else bt.b_says := p_winner; end if;
  update public.pet_bouts set a_says = bt.a_says, b_says = bt.b_says,
    status = case when bt.a_says is null or bt.b_says is null then 'on' when bt.a_says = bt.b_says then 'over' else 'disputed' end,
    winner = case when bt.a_says = bt.b_says then bt.a_says end,
    ended = case when bt.a_says = bt.b_says then 'won' end,
    updated_at = now()
  where id = p_id;
  return (select status from public.pet_bouts where id = p_id);
end $$;

-- Past the clock: whoever went this round wins; if neither did, nobody does.
-- An ask nobody answered in a week just goes. Either side may call it.
create function public.pet_bout_timeout(p_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare bt public.pet_bouts; went text;
begin
  select * into bt from public.pet_bouts where id = p_id for update;
  if not found or public.pet_bout_side(bt) is null then raise exception 'No such bout.'; end if;
  if bt.status not in ('asked', 'on') or bt.due_at >= now() then return bt.status; end if;
  if bt.status = 'asked' then
    update public.pet_bouts set status = 'gone', updated_at = now() where id = p_id;
    return 'gone';
  end if;
  select string_agg(side, '') into went from public.pet_bout_turns where bout_id = p_id and round = bt.round;
  update public.pet_bouts set
    status = case when went in ('a', 'b') then 'over' else 'gone' end,
    winner = case when went in ('a', 'b') then went end,
    ended = case when went in ('a', 'b') then 'timeout' end,
    updated_at = now()
  where id = p_id;
  return (select status from public.pet_bouts where id = p_id);
end $$;

-- Your bouts, newest first: the rounds both sides have played, and your own
-- turn for the round under way (never theirs until it's in).
create function public.my_pet_bouts(p_since timestamptz default now() - interval '30 days')
returns table (id uuid, a uuid, b uuid, a_team jsonb, b_team jsonb, ranked boolean, turn_s integer, status text, round integer, due_at timestamptz,
               winner text, ended text, rounds jsonb, mine jsonb, theirs_in boolean, updated_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select bt.id, bt.a, bt.b, bt.a_team, bt.b_team, bt.ranked, bt.turn_s, bt.status, bt.round, bt.due_at, bt.winner, bt.ended,
    coalesce((select jsonb_agg(jsonb_build_array(ta.turn, tb.turn) order by ta.round)
              from public.pet_bout_turns ta join public.pet_bout_turns tb on tb.bout_id = ta.bout_id and tb.round = ta.round and tb.side = 'b'
              where ta.bout_id = bt.id and ta.side = 'a' and ta.round < bt.round), '[]'::jsonb),
    (select t.turn from public.pet_bout_turns t where t.bout_id = bt.id and t.round = bt.round and t.side = public.pet_bout_side(bt)),
    exists (select 1 from public.pet_bout_turns t where t.bout_id = bt.id and t.round = bt.round and t.side <> public.pet_bout_side(bt)),
    bt.updated_at
  from public.pet_bouts bt
  where (bt.a = auth.uid() or bt.b = auth.uid()) and bt.updated_at >= p_since
    and not public.kept_apart(bt.a, bt.b)
  order by bt.updated_at desc
  limit 50
$$;

revoke execute on function public.pet_team_ok(jsonb), public.pet_turn_ok(jsonb), public.pet_bout_side(public.pet_bouts) from public, anon;
revoke execute on function public.pet_bout_ask(uuid, jsonb, boolean, integer), public.pet_bout_answer(uuid, jsonb), public.pet_bout_turn(uuid, integer, jsonb),
  public.pet_bout_result(uuid, text), public.pet_bout_timeout(uuid), public.my_pet_bouts(timestamptz) from public, anon;
grant execute on function public.pet_bout_ask(uuid, jsonb, boolean, integer), public.pet_bout_answer(uuid, jsonb), public.pet_bout_turn(uuid, integer, jsonb),
  public.pet_bout_result(uuid, text), public.pet_bout_timeout(uuid), public.my_pet_bouts(timestamptz) to authenticated;
