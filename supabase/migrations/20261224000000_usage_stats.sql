-- CrankHog usage stats (December 2026): how signed-in riders use the app, so updates go where riders are.
--
-- - usage_events: one row per thing a rider did, tied to their account. The apps send screens opened and a short list
--   of actions (src/core/usage/usage-events.ts) in batches through usage_track; the database adds watch-alongs itself
--   (triggers below), so riders on versions from before this one count too. Never a ride's numbers, never words
--   anyone wrote, never a name: an event is a name, a few short ids or numbers, the platform and the app's version.
-- - usage_prefs: the rider's switch (Settings → Account, "Share how you use CrankHog"). Off, nothing more is recorded
--   for them from any device, by the apps or the triggers.
-- - Kept 400 days (a nightly sweep), and deleted with the account (on delete cascade).
-- - Only the project owner reads them: the stats schema's views (bottom) and the table itself grant nothing to anon or
--   authenticated, and the API never serves the stats schema. Read them in the SQL editor:
--
--     select * from stats.overview;
--
--   docs/CLOUD.md (Usage stats) lists every view.
--
-- Everything Hogbucks, dares, the shop and what riders wear was already kept by the tables that run them
-- (hogbucks_ledger, hogbucks_dares, hogbucks_owned, profiles.avatar); the views read those directly. Run once over
-- the schema; it can run again safely.

-- The events ---------------------------------------------------------------------------------------------------------

create table if not exists public.usage_events (
  id       bigint      generated always as identity primary key,
  user_id  uuid        not null references auth.users (id) on delete cascade,
  at       timestamptz not null default now(),
  -- 'screen', 'ride.start', 'watch.join'…: lowercase words with dots
  name     text        not null check (name ~ '^[a-z][a-z0-9_]*(\.[a-z0-9_]+)*$' and char_length(name) <= 40),
  -- a few short ids, numbers or yes/no: { screen: '/community', tab: 'crews' }
  props    jsonb       not null default '{}'::jsonb check (jsonb_typeof(props) = 'object' and octet_length(props::text) <= 512),
  -- null for what the database recorded itself
  platform text        check (platform is null or platform in ('mac', 'web', 'iphone')),
  version  text        check (version is null or version ~ '^[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,4}([-+][0-9A-Za-z.-]{1,20})?$'),
  -- the app's launch, so a sitting's length can be told
  session  text        check (session is null or session ~ '^[A-Za-z0-9-]{8,40}$')
);
create index if not exists usage_events_user_at on public.usage_events (user_id, at);
create index if not exists usage_events_name_at on public.usage_events (name, at);
create index if not exists usage_events_at on public.usage_events (at);

alter table public.usage_events enable row level security;
revoke all on public.usage_events from public, anon, authenticated;

create table if not exists public.usage_prefs (
  user_id    uuid        primary key references auth.users (id) on delete cascade,
  off        boolean     not null default false,
  changed_at timestamptz not null default now()
);
alter table public.usage_prefs enable row level security;
revoke all on public.usage_prefs from public, anon, authenticated;

-- Internals ----------------------------------------------------------------------------------------------------------

/** Whether a rider turned usage stats off. */
create or replace function public.usage_is_off(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select u.off from public.usage_prefs u where u.user_id = p_user), false)
$$;

/**
 * Props as the table keeps them, or null when they aren't props: an object of at most eight keys (lowercase words), each
 * a string of at most 60 characters (no spaces at either end), a finite number, or yes/no.
 */
create or replace function public.usage_clean_props(p jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare
  k text;
  v jsonb;
  n integer := 0;
begin
  if p is null then
    return '{}'::jsonb;
  end if;
  if jsonb_typeof(p) <> 'object' or octet_length(p::text) > 512 then
    return null;
  end if;
  for k, v in select * from jsonb_each(p) loop
    n := n + 1;
    if n > 8 or k !~ '^[a-z][a-z0-9_]{0,23}$' then
      return null;
    end if;
    if jsonb_typeof(v) = 'string' then
      if char_length(v #>> '{}') not between 1 and 60 or (v #>> '{}') ~ '^\s|\s$' then
        return null;
      end if;
    elsif jsonb_typeof(v) not in ('number', 'boolean') then
      return null;
    end if;
  end loop;
  return p;
end $$;

/** Records something the database saw a rider do, unless they turned usage stats off. Never fails what called it. */
create or replace function public.usage_log(p_user uuid, p_name text, p_props jsonb default '{}'::jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_user is null or public.usage_is_off(p_user) then
    return;
  end if;
  insert into public.usage_events (user_id, name, props) values (p_user, p_name, coalesce(public.usage_clean_props(p_props), '{}'::jsonb));
exception when others then
  raise warning 'crankhog: usage event % not kept: %', p_name, sqlerrm;
end $$;

-- What the apps call -------------------------------------------------------------------------------------------------

/**
 * A batch of the rider's own events from one app: at most 50, each { name, at (ms), props }. An event that isn't one
 * (a bad name or props) is skipped, never an error, so one odd event never loses the batch. Nothing is kept while the
 * rider has usage stats off, or past 3,000 events in a day. Returns how many were kept.
 */
create or replace function public.usage_track(p_platform text, p_version text, p_session text, p_events jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  e jsonb;
  props jsonb;
  t timestamptz;
  kept integer := 0;
  room integer;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if public.usage_is_off(me) or p_events is null or jsonb_typeof(p_events) <> 'array' then
    return 0;
  end if;
  if p_platform is null or p_platform not in ('mac', 'web', 'iphone') then
    return 0;
  end if;
  if p_version is not null and p_version !~ '^[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,4}([-+][0-9A-Za-z.-]{1,20})?$' then
    p_version := null;
  end if;
  if p_session is not null and p_session !~ '^[A-Za-z0-9-]{8,40}$' then
    p_session := null;
  end if;
  select 3000 - count(*) into room from public.usage_events u where u.user_id = me and u.at > now() - interval '1 day';
  for e in select value from jsonb_array_elements(p_events) with ordinality as x(value, n) where n <= 50 loop
    exit when room <= 0;
    if jsonb_typeof(e) <> 'object' or jsonb_typeof(e -> 'name') <> 'string'
       or (e ->> 'name') !~ '^[a-z][a-z0-9_]*(\.[a-z0-9_]+)*$' or char_length(e ->> 'name') > 40 then
      continue;
    end if;
    props := public.usage_clean_props(e -> 'props');
    if props is null then
      continue;
    end if;
    -- the app's own clock, for a batch that waited offline; anything far off (or not a time) is now
    t := now();
    if jsonb_typeof(e -> 'at') = 'number' then
      begin
        t := to_timestamp((e ->> 'at')::double precision / 1000);
        if t < now() - interval '3 days' or t > now() + interval '5 minutes' then
          t := now();
        end if;
      exception when others then
        t := now();
      end;
    end if;
    insert into public.usage_events (user_id, at, name, props, platform, version, session)
      values (me, t, e ->> 'name', props, p_platform, p_version, p_session);
    kept := kept + 1;
    room := room - 1;
  end loop;
  return kept;
end $$;

/** Whether the rider shares usage stats (on until they turn it off). */
create or replace function public.usage_on() returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  return not public.usage_is_off(me);
end $$;

/** Turns the rider's usage stats on or off, for every device. */
create or replace function public.usage_set(p_on boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  insert into public.usage_prefs (user_id, off, changed_at) values (me, not coalesce(p_on, true), now())
    on conflict (user_id) do update set off = excluded.off, changed_at = now();
  return coalesce(p_on, true);
end $$;

-- Watch-alongs, from the database's own rows -------------------------------------------------------------------------
-- watch_guests keeps only who is watching now (a guest's row goes when they leave or the ride ends, and after a day at
-- most), and watch_cheers keeps two days, so neither can say whether riders watch each other week to week. These record
-- each join, how long each stay lasted (from joining to the last "here", every ten seconds while the page is open) and
-- each cheer's kind, never who was watched or what was said.

create or replace function public.usage_watch_guests() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op in ('UPDATE', 'DELETE') and (tg_op = 'DELETE' or new.joined_at is distinct from old.joined_at) then
    perform public.usage_log(old.watcher, 'watch.left', jsonb_build_object('s', greatest(0, extract(epoch from old.seen_at - old.joined_at))::integer));
  end if;
  if tg_op = 'INSERT' or (tg_op = 'UPDATE' and new.joined_at is distinct from old.joined_at) then
    perform public.usage_log(new.watcher, 'watch.join');
  end if;
  return null;
end $$;

drop trigger if exists usage_watch_guests on public.watch_guests;
-- an update only counts when it's a join again (watch_join sets joined_at; the ten-second "here" never does)
create trigger usage_watch_guests after insert or delete or update of joined_at on public.watch_guests
  for each row execute function public.usage_watch_guests();

create or replace function public.usage_watch_cheers() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.usage_log(new.from_user, 'watch.cheer', jsonb_build_object('kind', case when new.emote is not null then 'emote' else 'words' end));
  return null;
end $$;

drop trigger if exists usage_watch_cheers on public.watch_cheers;
create trigger usage_watch_cheers after insert on public.watch_cheers
  for each row execute function public.usage_watch_cheers();

-- Kept 400 days ------------------------------------------------------------------------------------------------------

create extension if not exists pg_cron;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'usage-sweep') then
    perform cron.unschedule('usage-sweep');
  end if;
end $$;
select cron.schedule('usage-sweep', '41 4 * * *', $$delete from public.usage_events where at < now() - interval '400 days'$$);

-- The reports --------------------------------------------------------------------------------------------------------
-- Counts only, never a rider's name or id. Usage events start the day this migration ran; Hogbucks, dares, the shop and
-- what riders wear go back to the start of those tables.

create schema if not exists stats;
revoke all on schema stats from public, anon, authenticated;

/** The headline numbers. */
create or replace view stats.overview with (security_invoker = true) as
select
  (select count(*) from auth.users) as riders,
  (select count(*) from auth.users where created_at > now() - interval '30 days') as new_30d,
  (select count(distinct user_id) from public.usage_events where at > now() - interval '1 day') as active_1d,
  (select count(distinct user_id) from public.usage_events where at > now() - interval '7 days') as active_7d,
  (select count(distinct user_id) from public.usage_events where at > now() - interval '30 days') as active_30d,
  -- riders whose devices synced anything (a ride, a setting) in the week: counts riders on versions without usage stats
  (select count(distinct user_id) from public.records where changed_at > now() - interval '7 days') as synced_7d,
  (select count(*) from public.usage_prefs where off) as stats_off,
  (select count(*) from public.hogbucks_wallets) as hogbucks_wallets,
  (select count(distinct user_id) from public.hogbucks_ledger
     where amount < 0 and kind in ('buy', 'burn', 'send', 'stake', 'pool', 'dues', 'bighog') and at > now() - interval '30 days') as spenders_30d,
  (select count(*) from public.hogbucks_owned) as items_owned,
  (select count(*) from public.hogbucks_dares where sent_at > now() - interval '30 days') as dares_30d,
  (select count(distinct user_id) from public.usage_events where name = 'watch.join' and at > now() - interval '30 days') as watchers_30d,
  (select count(*) from public.usage_events where name = 'watch.cheer' and at > now() - interval '30 days') as cheers_30d;

/** Riders and events a day, by platform. */
create or replace view stats.daily with (security_invoker = true) as
select
  date_trunc('day', at)::date as day,
  count(distinct user_id) as riders,
  count(distinct user_id) filter (where platform = 'mac') as mac,
  count(distinct user_id) filter (where platform = 'web') as web,
  count(distinct user_id) filter (where platform = 'iphone') as iphone,
  count(distinct session) as sittings,
  count(*) filter (where name = 'screen') as screens,
  count(*) as events
from public.usage_events
group by 1
order by 1 desc;

/** Which versions riders are on: each platform's versions seen in the last 30 days, newest first. */
create or replace view stats.versions with (security_invoker = true) as
with latest as (
  select distinct on (user_id, platform) user_id, platform, version, at
  from public.usage_events
  where platform is not null and at > now() - interval '30 days'
  order by user_id, platform, at desc
)
select platform, version, count(*) as riders, max(at) as last_seen
from latest
group by platform, version
order by platform, string_to_array(regexp_replace(coalesce(version, '0'), '[-+].*$', ''), '.')::integer[] desc;

/** How long a sitting lasts (first to last event of a launch), by platform, over 30 days. */
create or replace view stats.sittings with (security_invoker = true) as
with s as (
  select platform, session, extract(epoch from max(at) - min(at)) / 60 as minutes, count(*) filter (where name = 'screen') as screens
  from public.usage_events
  where session is not null and at > now() - interval '30 days'
  group by platform, session
)
select platform, count(*) as sittings,
  round((percentile_cont(0.5) within group (order by minutes))::numeric, 1) as median_minutes,
  round((percentile_cont(0.9) within group (order by minutes))::numeric, 1) as p90_minutes,
  round(avg(screens), 1) as avg_screens
from s
group by platform
order by sittings desc;

/** Screens and tabs: how many riders opened each, and how often. */
create or replace view stats.screens with (security_invoker = true) as
select
  props ->> 'screen' as screen,
  props ->> 'tab' as tab,
  count(distinct user_id) filter (where at > now() - interval '7 days') as riders_7d,
  count(*) filter (where at > now() - interval '7 days') as visits_7d,
  count(distinct user_id) filter (where at > now() - interval '30 days') as riders_30d,
  count(*) filter (where at > now() - interval '30 days') as visits_30d
from public.usage_events
where name = 'screen'
group by 1, 2
order by riders_30d desc, visits_30d desc;

/** Every event by name (the apps' and the database's), last 7 and 30 days. */
create or replace view stats.events with (security_invoker = true) as
select
  name,
  count(distinct user_id) filter (where at > now() - interval '7 days') as riders_7d,
  count(*) filter (where at > now() - interval '7 days') as events_7d,
  count(distinct user_id) filter (where at > now() - interval '30 days') as riders_30d,
  count(*) filter (where at > now() - interval '30 days') as events_30d,
  max(at) as last_at
from public.usage_events
group by name
order by riders_30d desc, events_30d desc;

/** An event's props, counted: which ride views, which slots, which coaches… (`where name = 'ride.start'`). */
create or replace view stats.event_props with (security_invoker = true) as
select e.name, p.key, p.value #>> '{}' as value,
  count(distinct e.user_id) as riders_30d,
  count(*) as events_30d
from public.usage_events e, jsonb_each(e.props) p
where e.at > now() - interval '30 days' and e.name <> 'screen' and jsonb_typeof(p.value) in ('string', 'boolean')
group by 1, 2, 3
order by 1, 2, events_30d desc;

/** Hogbucks in and out each week, by kind of entry (earn, buy, send, stake, burn…). */
create or replace view stats.hogbucks_weekly with (security_invoker = true) as
select
  date_trunc('week', at)::date as week,
  kind,
  count(distinct user_id) as riders,
  count(*) as entries,
  sum(amount) as hogbucks
from public.hogbucks_ledger
group by 1, 2
order by 1 desc, abs(sum(amount)) desc;

/** What Hogbucks were spent on, by item: the shop, gifts and pranks sent, dares staked. */
create or replace view stats.spending with (security_invoker = true) as
select
  detail ->> 'item' as item,
  kind,
  count(distinct user_id) as riders,
  count(*) as times,
  -sum(amount) as hogbucks,
  count(*) filter (where at > now() - interval '30 days') as times_30d,
  max(at) as last_at
from public.hogbucks_ledger
where amount < 0 and detail ? 'item'
group by 1, 2
order by riders desc, times desc;

/** The shop's items: price, owners now, buys, and how often riders looked at each in the shop (from 2.3.x's events). */
create or replace view stats.shop with (security_invoker = true) as
select
  p.item,
  p.price,
  (select count(*) from public.hogbucks_owned o where o.item = p.item) as owners,
  (select count(*) from public.hogbucks_ledger l where l.kind = 'buy' and l.detail ->> 'item' = p.item) as buys,
  (select coalesce(sum(o.uses), 0) from public.hogbucks_owned o where o.item = p.item) as uses_left,
  (select count(distinct u.user_id) from public.usage_events u where u.name = 'shop.look' and u.props ->> 'item' = p.item and u.at > now() - interval '30 days') as lookers_30d
from public.hogbucks_prices p
order by owners desc, buys desc, lookers_30d desc, p.item;

/** What riders wear now, slot by slot (their profile's avatar, which every rider in Community has). */
create or replace view stats.worn with (security_invoker = true) as
select o.key as slot, o.value #>> '{}' as item, count(*) as riders
from public.profiles p, jsonb_each(case when jsonb_typeof(p.avatar -> 'outfit') = 'object' then p.avatar -> 'outfit' else '{}'::jsonb end) o
where jsonb_typeof(o.value) = 'string'
group by 1, 2
union all
select 'petHat', p.avatar ->> 'petHat', count(*)
from public.profiles p
where p.avatar ? 'petHat'
group by 2
order by 1, 3 desc;

/** Dares each week: what was sent, how they went, and how many riders sent and got them. */
create or replace view stats.dares with (security_invoker = true) as
select
  date_trunc('week', sent_at)::date as week,
  item,
  status,
  count(*) as dares,
  count(*) filter (where double) as doubles,
  count(distinct sender) as senders,
  count(distinct rider) as riders_dared,
  sum(stake) as staked
from public.hogbucks_dares
group by 1, 2, 3
order by 1 desc, dares desc;

/** Watch-alongs each week: joins, watchers, how long they stayed, cheers. */
create or replace view stats.watch with (security_invoker = true) as
select
  date_trunc('week', at)::date as week,
  count(*) filter (where name = 'watch.join') as joins,
  count(distinct user_id) filter (where name = 'watch.join') as watchers,
  round((percentile_cont(0.5) within group (order by (props ->> 's')::numeric) filter (where name = 'watch.left') / 60)::numeric, 1) as median_minutes,
  count(*) filter (where name = 'watch.cheer') as cheers,
  count(distinct user_id) filter (where name = 'watch.cheer') as cheerers
from public.usage_events
where name in ('watch.join', 'watch.left', 'watch.cheer')
group by 1
order by 1 desc;

-- Who may call what --------------------------------------------------------------------------------------------------

revoke all on all tables in schema stats from public, anon, authenticated;
revoke execute on function public.usage_is_off(uuid) from public, anon, authenticated;
revoke execute on function public.usage_clean_props(jsonb) from public, anon, authenticated;
revoke execute on function public.usage_log(uuid, text, jsonb) from public, anon, authenticated;
revoke execute on function public.usage_watch_guests() from public, anon, authenticated;
revoke execute on function public.usage_watch_cheers() from public, anon, authenticated;
revoke execute on function public.usage_track(text, text, text, jsonb) from public, anon;
revoke execute on function public.usage_on() from public, anon;
revoke execute on function public.usage_set(boolean) from public, anon;
grant execute on function public.usage_track(text, text, text, jsonb) to authenticated;
grant execute on function public.usage_on() to authenticated;
grant execute on function public.usage_set(boolean) to authenticated;
