-- CrankHog's admin page (December 2026, after *_usage_stats.sql): the usage stats, readable in the app at /admin
-- (crankhog.app/admin opens it) by the accounts in usage_admins, and nobody else.
--
-- - usage_admins: who may read the report. Nobody is in it until the project owner adds their own account, once, in
--   the SQL editor (never in this repo, which is public):
--
--     insert into public.usage_admins (user_id) select id from auth.users where email = '<your email>';
--
-- - usage_report(): everything the page shows, as one JSON document worked out from the stats schema's views, or null
--   for anyone who isn't an admin (signed out included), so the page can say so. Like the views, it covers counted
--   riders only (stats.counted: an app with the switch asked, and it's on); the rest are one number, not_counted. The
--   riders list names each counted account by its profile's display name (never its email), with when it joined, was
--   last active and on which app version. A function owned by postgres, so neither the stats schema nor any table is
--   ever granted to a rider.
-- Run once over the schema; it can run again safely.

create table if not exists public.usage_admins (
  user_id  uuid        primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table public.usage_admins enable row level security;
revoke all on public.usage_admins from public, anon, authenticated;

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
    'daily', (select coalesce(jsonb_agg(to_jsonb(d) order by d.day), '[]'::jsonb) from stats.daily d where d.day > (now() - interval '60 days')::date),
    'versions', (select coalesce(jsonb_agg(to_jsonb(v)), '[]'::jsonb) from stats.versions v),
    'sittings', (select coalesce(jsonb_agg(to_jsonb(s)), '[]'::jsonb) from stats.sittings s),
    'screens', (select coalesce(jsonb_agg(to_jsonb(s)), '[]'::jsonb) from (select * from stats.screens limit 60) s),
    'events', (select coalesce(jsonb_agg(to_jsonb(e)), '[]'::jsonb) from stats.events e),
    'coaches', (select coalesce(jsonb_agg(to_jsonb(c)), '[]'::jsonb) from stats.coaches c),
    'not_counted', (select count(*) from auth.users u where not exists (select 1 from stats.counted c where c.user_id = u.id)),
    'props', (select coalesce(jsonb_agg(to_jsonb(p)), '[]'::jsonb) from (select * from stats.event_props limit 400) p),
    'rides', (
      select jsonb_build_object(
        'rides', count(*),
        'median_minutes', percentile_cont(0.5) within group (order by m.min),
        'p90_minutes', percentile_cont(0.9) within group (order by m.min))
      from (
        select case when jsonb_typeof(props -> 'min') = 'number' then (props ->> 'min')::numeric end as min
        from stats.counted_events
        where name = 'ride.end' and at > now() - interval '30 days'
      ) m
      where m.min is not null
    ),
    'hogbucks_weekly', (select coalesce(jsonb_agg(to_jsonb(h)), '[]'::jsonb) from stats.hogbucks_weekly h where h.week > (now() - interval '12 weeks')::date),
    'hogbucks_30d', (
      select jsonb_build_object(
        'earned', coalesce(sum(l.amount) filter (where l.earned), 0),
        'spent', coalesce(-sum(l.amount) filter (where l.amount < 0 and l.kind in ('buy', 'burn', 'send', 'stake', 'pool', 'dues', 'bighog')), 0),
        'in_bank', (select coalesce(sum(l2.amount), 0) from public.hogbucks_ledger l2 join stats.counted c2 using (user_id)))
      from public.hogbucks_ledger l join stats.counted c using (user_id)
      where l.at > now() - interval '30 days'
    ),
    'spending', (select coalesce(jsonb_agg(to_jsonb(s)), '[]'::jsonb) from (select * from stats.spending limit 60) s),
    'shop', (select coalesce(jsonb_agg(to_jsonb(s)), '[]'::jsonb) from stats.shop s where s.owners > 0 or s.buys > 0 or s.lookers_30d > 0),
    'worn', (select coalesce(jsonb_agg(to_jsonb(w)), '[]'::jsonb) from stats.worn w),
    'dares', (select coalesce(jsonb_agg(to_jsonb(d)), '[]'::jsonb) from stats.dares d where d.week > (now() - interval '12 weeks')::date),
    'watch', (select coalesce(jsonb_agg(to_jsonb(w)), '[]'::jsonb) from stats.watch w where w.week > (now() - interval '12 weeks')::date),
    'riders', (
      select coalesce(jsonb_agg(r order by r.last_active desc nulls last, r.joined desc), '[]'::jsonb)
      from (
        select
          coalesce(nullif(p.display_name, ''), 'Rider') as name,
          u.created_at as joined,
          greatest(e.at, s.synced) as last_active,
          e.platform,
          e.version,
          (select count(*) from public.usage_events x where x.user_id = u.id and x.at > now() - interval '7 days') as events_7d,
          (select coalesce(sum(l.amount), 0) from public.hogbucks_ledger l where l.user_id = u.id) as balance,
          (select coalesce(sum(l.amount), 0) from public.hogbucks_ledger l where l.user_id = u.id and l.earned) as earned
        from auth.users u
        join stats.counted k on k.user_id = u.id
        left join public.profiles p on p.user_id = u.id
        left join lateral (
          select x.at, x.platform, x.version from public.usage_events x
          where x.user_id = u.id and x.platform is not null
          order by x.at desc limit 1
        ) e on true
        left join lateral (select max(c.changed_at) as synced from public.records c where c.user_id = u.id) s on true
      ) r
    )
  );
end $$;

revoke execute on function public.usage_is_admin() from public, anon;
revoke execute on function public.usage_report() from public, anon;
grant execute on function public.usage_is_admin() to authenticated;
grant execute on function public.usage_report() to authenticated;
