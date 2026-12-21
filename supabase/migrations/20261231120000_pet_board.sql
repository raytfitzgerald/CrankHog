-- Pet battles, step 4c (pet-battles branch): leaderboards among friends.
-- pet_cards: what each rider's app says about their pen (badges, pets caught,
-- kinds caught), put up after it changes, held to what's possible. The pen
-- lives in the rider's own synced kv, so these numbers are the app's word;
-- it's a friendly board, and nothing is paid on them.
-- pet_board(): the rider and their friends (never anyone kept apart), with
-- the rating from ranked bouts (Elo, every ranked bout ever played in order:
-- 1200 to start, 32 a bout, core/battles/rating.ts), wins and losses over
-- every bout played out or won on time, and the pet each brings most.
-- Run once over the schema; it can run again safely.

create table if not exists public.pet_cards (
  user_id    uuid        primary key references public.profiles (user_id) on delete cascade,
  badges     integer     not null default 0 check (badges between 0 and 8),
  caught     integer     not null default 0 check (caught between 0 and 10000),
  kinds      integer     not null default 0 check (kinds between 0 and 1000),
  updated_at timestamptz not null default now()
);
alter table public.pet_cards enable row level security;
revoke all on public.pet_cards from public, anon, authenticated;

create or replace function public.pet_card_save(p_badges integer, p_caught integer, p_kinds integer) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  insert into public.pet_cards (user_id, badges, caught, kinds, updated_at)
    values (me, least(greatest(coalesce(p_badges, 0), 0), 8), least(greatest(coalesce(p_caught, 0), 0), 10000),
            least(greatest(coalesce(p_kinds, 0), 0), least(greatest(coalesce(p_caught, 0), 0), 1000)), now())
  on conflict (user_id) do update set badges = excluded.badges, caught = excluded.caught, kinds = excluded.kinds, updated_at = now();
end $$;

create or replace function public.pet_board()
returns table (user_id uuid, rating integer, ranked integer, wins integer, losses integer, top_pet text, badges integer, caught integer, kinds integer)
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  r record;
  ratings jsonb := '{}'::jsonb;
  played jsonb := '{}'::jsonb;
  wr numeric;
  lr numeric;
  swing integer;
  w uuid;
  l uuid;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  for r in select bt.a, bt.b, bt.winner from public.pet_bouts bt where bt.ranked and bt.status = 'over' and bt.winner is not null order by bt.updated_at, bt.id loop
    w := case when r.winner = 'a' then r.a else r.b end;
    l := case when r.winner = 'a' then r.b else r.a end;
    wr := coalesce((ratings ->> w::text)::numeric, 1200);
    lr := coalesce((ratings ->> l::text)::numeric, 1200);
    swing := greatest(1, round(32 * (1 - 1 / (1 + power(10, (lr - wr) / 400)))));
    ratings := ratings || jsonb_build_object(w::text, wr + swing, l::text, lr - swing);
    played := played || jsonb_build_object(w::text, coalesce((played ->> w::text)::int, 0) + 1, l::text, coalesce((played ->> l::text)::int, 0) + 1);
  end loop;
  return query
  with riders as (
    select me as u
    union
    select x.u from (select bt.a as u from public.pet_bouts bt union select bt.b from public.pet_bouts bt union select c.user_id from public.pet_cards c) x
    where x.u <> me and public.are_friends(me, x.u) and not public.kept_apart(me, x.u)
  ),
  results as (
    select rr.u,
      count(*) filter (where bt.status = 'over' and bt.winner is not null and ((bt.winner = 'a') = (bt.a = rr.u)))::int as wins,
      count(*) filter (where bt.status = 'over' and bt.winner is not null and ((bt.winner = 'a') <> (bt.a = rr.u)))::int as losses
    from riders rr left join public.pet_bouts bt on bt.a = rr.u or bt.b = rr.u
    group by rr.u
  ),
  pets as (
    select rr.u, p ->> 'id' as pet, count(*) as n
    from riders rr
    join public.pet_bouts bt on (bt.a = rr.u or bt.b = rr.u) and bt.status in ('on', 'over')
    cross join lateral jsonb_array_elements(case when bt.a = rr.u then bt.a_team else coalesce(bt.b_team, '[]'::jsonb) end) p
    group by rr.u, p ->> 'id'
  ),
  top as (
    select distinct on (pets.u) pets.u, pets.pet from pets order by pets.u, pets.n desc, pets.pet
  )
  select rr.u, round(coalesce((ratings ->> rr.u::text)::numeric, 1200))::int, coalesce((played ->> rr.u::text)::int, 0),
    coalesce(res.wins, 0), coalesce(res.losses, 0), top.pet, coalesce(c.badges, 0), coalesce(c.caught, 0), coalesce(c.kinds, 0)
  from riders rr
  left join results res on res.u = rr.u
  left join top on top.u = rr.u
  left join public.pet_cards c on c.user_id = rr.u;
end $$;

revoke execute on function public.pet_card_save(integer, integer, integer), public.pet_board() from public, anon;
grant execute on function public.pet_card_save(integer, integer, integer), public.pet_board() to authenticated;
