-- Pet battles, step 8 (pet-battles branch): the live hall. Who of a rider's
-- friends is standing in the hall right now, so they can be challenged there
-- and then on the quick clock. A rider's app says it's here every 20 s while
-- they're in the hall (pet_hall_here(true)) and that it's gone as they leave
-- (false); a stamp older than 45 s counts as gone, so an app that closed
-- without saying so drops out by itself. Only friends ever see each other, and
-- never anyone kept apart. Run once over the schema; it can run again safely.

create table if not exists public.pet_hall (
  user_id uuid        primary key references public.profiles (user_id) on delete cascade,
  at      timestamptz not null default now()
);
alter table public.pet_hall enable row level security;
revoke all on public.pet_hall from public, anon, authenticated;

create or replace function public.pet_hall_here(p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if coalesce(p_on, false) then
    insert into public.pet_hall (user_id, at) values (me, now())
    on conflict (user_id) do update set at = now() where public.pet_hall.at < now() - interval '5 seconds';
  else
    delete from public.pet_hall where user_id = me;
  end if;
end $$;

create or replace function public.pet_hall_now()
returns table (user_id uuid, at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  return query
  select h.user_id, h.at from public.pet_hall h
  where h.user_id <> me and h.at > now() - interval '45 seconds'
    and public.are_friends(me, h.user_id) and not public.kept_apart(me, h.user_id)
  order by h.at desc
  limit 50;
end $$;

revoke all on function public.pet_hall_here(boolean) from public, anon;
revoke all on function public.pet_hall_now() from public, anon;
grant execute on function public.pet_hall_here(boolean) to authenticated;
grant execute on function public.pet_hall_now() to authenticated;
