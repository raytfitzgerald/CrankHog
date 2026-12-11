-- CrankHog community (December 2026): "On CrankHog" and "Active 2 h ago".
--
-- - While a rider is using the app (on screen and touched in the last ten
--   minutes, or a ride recording), their device stamps profiles.seen_at every
--   couple of minutes, by the database's clock (mark_seen). Friends read it
--   through friends_now(): "On CrankHog" while it's fresh, then how long ago,
--   up to a week (core/community/presence.ts). Nobody but friends sees it, as
--   with riding_at.
-- - A rider who turns it off (Settings → Community, "Show when you're on
--   CrankHog") has their stamp cleared (mark_seen(false)) and their devices
--   stop stamping.
-- - The stamp is written only through mark_seen, never the table: no column
--   grant for it, so nobody sets a time of their choosing.
-- Run once over the schema; it can run again safely.

alter table public.profiles add column if not exists seen_at timestamptz;

/** Stamps this rider as on CrankHog now (no more than once a minute), or, with false, clears it. */
create or replace function public.mark_seen(p_on boolean)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if coalesce(p_on, false) then
    update public.profiles set seen_at = now()
      where user_id = me and (seen_at is null or seen_at < now() - interval '1 minute');
  else
    update public.profiles set seen_at = null
      where user_id = me and seen_at is not null;
  end if;
end $$;

-- friends_now gains seen_at; a new column in what it returns means dropping it first (older apps read the columns
-- they know by name, so the extra one goes unnoticed)
drop function if exists public.friends_now();
create function public.friends_now()
returns table (user_id uuid, status text, riding_at timestamptz, hills jsonb, seen_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.user_id, case when public.held_back('rider', p.user_id) then null else p.status end, p.riding_at, p.card -> 'hills', p.seen_at
  from public.profiles p
  where p.user_id <> (select auth.uid()) and public.are_friends((select auth.uid()), p.user_id)
$$;

revoke execute on function public.mark_seen(boolean) from public, anon;
revoke execute on function public.friends_now() from public, anon;
grant execute on function public.mark_seen(boolean) to authenticated;
grant execute on function public.friends_now() to authenticated;
