-- Pet battles (pet-battles branch): everyone out in the town. While a rider
-- has the game's town open, their app says where they stand (map, tile,
-- facing) each time they step, at most a few times a second, and every 8 s
-- standing still; pet_world_here(null, ...) says they've gone. Everyone else
-- on the same map sees them walking there, by name, friends marked as friends
-- (Ray, 24 Dec 2026: "the entire world should be everyone"). A place older
-- than 20 s counts as gone, so an app that closed without saying so drops out
-- by itself. Never anyone kept apart, banned or held back by a report; a rider
-- who turned off being found by name (profiles.findable) is seen only by
-- friends. Nothing but a game map's id and a tile is kept, never anything from
-- a ride or the real world.
-- Run once over the schema; it can run again safely.

create table if not exists public.pet_world (
  user_id uuid        primary key references public.profiles (user_id) on delete cascade,
  map     text        not null,
  x       smallint    not null,
  y       smallint    not null,
  dir     text        not null,
  at      timestamptz not null default now()
);
alter table public.pet_world enable row level security;
revoke all on public.pet_world from public, anon, authenticated;

create or replace function public.pet_world_here(p_map text, p_x integer, p_y integer, p_dir text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_map is null then
    delete from public.pet_world where user_id = me;
    return;
  end if;
  if p_map !~ '^[a-z0-9._-]{1,40}$' or p_x is null or p_y is null or p_x not between 0 and 255 or p_y not between 0 and 255
     or p_dir not in ('up', 'down', 'left', 'right') then
    raise exception 'not a place' using errcode = '22023';
  end if;
  insert into public.pet_world (user_id, map, x, y, dir, at) values (me, p_map, p_x, p_y, p_dir, now())
  on conflict (user_id) do update set map = excluded.map, x = excluded.x, y = excluded.y, dir = excluded.dir, at = now();
end $$;

drop function if exists public.pet_world_now();
create or replace function public.pet_world_now(p_map text)
returns table (user_id uuid, name text, friend boolean, x smallint, y smallint, dir text, at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if public.is_banned(me) then
    return;
  end if;
  return query
  select w.user_id, p.display_name, public.are_friends(me, w.user_id), w.x, w.y, w.dir, w.at
  from public.pet_world w
  join public.profiles p on p.user_id = w.user_id
  where w.map = p_map and w.user_id <> me and w.at > now() - interval '20 seconds'
    and not public.is_banned(w.user_id)
    and not public.kept_apart(me, w.user_id)
    and not public.held_back('rider', w.user_id)
    and (p.findable or public.are_friends(me, w.user_id))
  order by public.are_friends(me, w.user_id) desc, w.at desc
  limit 60;
end $$;

revoke all on function public.pet_world_here(text, integer, integer, text) from public, anon;
revoke all on function public.pet_world_now(text) from public, anon;
grant execute on function public.pet_world_here(text, integer, integer, text) to authenticated;
grant execute on function public.pet_world_now(text) to authenticated;
