-- CrankHog's admin page (December 2026, after *_usage_stats.sql): the usage stats, readable in the app at /admin
-- (crankhog.app/admin opens the web app's; the iPhone app has no such screen) by the accounts in usage_admins, and
-- nobody else.
--
-- - usage_admins: who may read the report. Nobody is in it until the project owner adds their own account, once, in
--   the SQL editor (never in this repo, which is public); it's safe to run again, and a row coming back means it took:
--
--     insert into public.usage_admins (user_id) select id from auth.users where lower(email) = lower('<your email>')
--       on conflict (user_id) do nothing returning user_id;
--
-- - usage_report(): everything the page shows, as one JSON document from the stats schema's views, or null for anyone
--   who isn't an admin (signed out included), so the page can say so. Every part of it is a view behind stats.counted
--   (an app with the switch asked, and it's on), so a rider who switched off, or whose app has no switch, is in none of
--   it; the rest are one number, not_counted. The riders list names each counted account by its profile's display name
--   (never its email), with when it joined, when it last used the app, which app and version, its week's events and
--   its lifetime Hogbucks earned (what friends already see), never its balance. Lists are capped, and every view reads
--   only as far back as it shows, inside hosted's statement timeout. A function owned by postgres, so neither the stats
--   schema nor any table is ever granted to a rider.
-- Run once over the schema; it can run again safely.

create table if not exists public.usage_admins (
  user_id  uuid        primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table public.usage_admins enable row level security;
revoke all on public.usage_admins from public, anon, authenticated;

-- The admin page's own views (counted riders only, like the rest) -------------------------------------------------

drop view if exists stats.rides_30d, stats.hogbucks_30d, stats.riders;

/** Real rides saved in 30 days, and how long they lasted (moving minutes). */
create view stats.rides_30d with (security_invoker = true) as
select
  count(*) as rides,
  percentile_cont(0.5) within group (order by m.min) as median_minutes,
  percentile_cont(0.9) within group (order by m.min) as p90_minutes
from (
  select case when jsonb_typeof(props -> 'min') = 'number' then (props ->> 'min')::numeric end as min
  from stats.counted_events
  where name = 'ride.end' and at > now() - interval '30 days'
) m
where m.min is not null;

/** Hogbucks earned and spent in 30 days, and what's in piggy banks now. */
create view stats.hogbucks_30d with (security_invoker = true) as
select
  (select coalesce(sum(l.amount), 0) from public.hogbucks_ledger l join stats.counted c using (user_id)
     where l.earned and l.at > now() - interval '30 days') as earned,
  (select coalesce(-sum(l.amount), 0) from public.hogbucks_ledger l join stats.counted c using (user_id)
     where l.amount < 0 and l.kind = any (stats.spend_kinds()) and l.at > now() - interval '30 days') as spent,
  (select coalesce(sum(l.amount), 0) from public.hogbucks_ledger l join stats.counted c using (user_id)) as in_bank;

/** Every counted rider: display name, when they joined, when they last used the app, which app and version, the week's events, lifetime Hogbucks earned. */
create view stats.riders with (security_invoker = true) as
select
  coalesce(nullif(p.display_name, ''), 'Rider') as name,
  u.created_at as joined,
  e.at as last_active,
  e.platform,
  e.version,
  (select count(*) from public.usage_events x where x.user_id = c.user_id and x.at > now() - interval '7 days') as events_7d,
  (select coalesce(sum(l.amount), 0) from public.hogbucks_ledger l where l.user_id = c.user_id and l.earned) as earned
from stats.counted c
join auth.users u on u.id = c.user_id
left join public.profiles p on p.user_id = c.user_id
-- the newest event an app sent (usage_events_user_at's index)
left join lateral (
  select x.at, x.platform, x.version from public.usage_events x
  where x.user_id = c.user_id and x.platform is not null
  order by x.at desc limit 1
) e on true
order by e.at desc nulls last, u.created_at desc;

-- The report ------------------------------------------------------------------------------------------------------

/** Whether the signed-in account may read the report. */
create or replace function public.usage_is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and exists (select 1 from public.usage_admins a where a.user_id = auth.uid())
$$;

/** The admin page's report; null for anyone who isn't an admin. */
create or replace function public.usage_report() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.usage_is_admin() then
    return null;
  end if;
  return jsonb_build_object(
    'at', now(),
    'overview', (select to_jsonb(o) from stats.overview o),
    'not_counted', (select count(*) from auth.users u where not exists (select 1 from stats.counted c where c.user_id = u.id)),
    'daily', (select coalesce(jsonb_agg(to_jsonb(d) order by d.day), '[]'::jsonb) from stats.daily d where d.day > (now() - interval '60 days')::date),
    'versions', (select coalesce(jsonb_agg(to_jsonb(v)), '[]'::jsonb) from (select * from stats.versions limit 100) v),
    'sittings', (select coalesce(jsonb_agg(to_jsonb(s)), '[]'::jsonb) from stats.sittings s),
    'screens', (select coalesce(jsonb_agg(to_jsonb(s)), '[]'::jsonb) from (select * from stats.screens limit 60) s),
    'events', (select coalesce(jsonb_agg(to_jsonb(e)), '[]'::jsonb) from (select * from stats.events limit 100) e),
    'coaches', (select coalesce(jsonb_agg(to_jsonb(c)), '[]'::jsonb) from (select * from stats.coaches limit 100) c),
    'props', (select coalesce(jsonb_agg(to_jsonb(p)), '[]'::jsonb) from (select * from stats.event_props limit 400) p),
    'rides', (select to_jsonb(r) from stats.rides_30d r),
    'hogbucks_weekly', (select coalesce(jsonb_agg(to_jsonb(h)), '[]'::jsonb) from stats.hogbucks_weekly h where h.week > (now() - interval '12 weeks')::date),
    'hogbucks_30d', (select to_jsonb(h) from stats.hogbucks_30d h),
    'spending', (select coalesce(jsonb_agg(to_jsonb(s)), '[]'::jsonb) from (select * from stats.spending limit 60) s),
    'shop', (select coalesce(jsonb_agg(to_jsonb(s)), '[]'::jsonb) from stats.shop s where s.owners > 0 or s.buys > 0 or s.lookers_30d > 0),
    'worn', (select coalesce(jsonb_agg(to_jsonb(w)), '[]'::jsonb) from stats.worn w),
    'dares', (select coalesce(jsonb_agg(to_jsonb(d)), '[]'::jsonb) from stats.dares d where d.week > (now() - interval '12 weeks')::date),
    'watch', (select coalesce(jsonb_agg(to_jsonb(w)), '[]'::jsonb) from stats.watch w where w.week > (now() - interval '12 weeks')::date),
    'riders', (select coalesce(jsonb_agg(to_jsonb(r)), '[]'::jsonb) from (select * from stats.riders limit 200) r)
  );
end $$;

revoke all on all tables in schema stats from public, anon, authenticated;
revoke execute on function public.usage_is_admin() from public, anon;
revoke execute on function public.usage_report() from public, anon;
grant execute on function public.usage_is_admin() to authenticated;
grant execute on function public.usage_report() to authenticated;
