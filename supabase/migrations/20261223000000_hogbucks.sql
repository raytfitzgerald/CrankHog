-- CrankHog Hogbucks (December 2026, Ray's design): an earned currency.
--
-- - Every workout pays Hogbucks for its minutes, more for the harder zones (the
--   rider's seven Friel heart-rate zones, 1 to 7 a minute; rides without heart
--   rate by Coggan power zones; anything else at the Zone 2 rate). The rider's
--   own device works out the seconds in each zone (core/hogbucks/earn.ts) and
--   asks for them to be paid (hogbucks_earn); the database checks the workout
--   is one of the rider's own synced records (a ride or an activity, never a
--   simulated ride), dated on or after their start, with no more seconds than
--   it was long, and not the same workout already paid from somewhere else
--   (an overlap of more than half the shorter one), then pays it once, ever,
--   at the rates here. Fractions of a Hogbuck carry over to the next workout.
-- - Nobody earns for a workout from before their start: the later of when
--   Hogbucks began (hogbucks_config.epoch) and when their account was made.
--   No backpay and no welcome floor (Ray's call: everyone starts from zero).
--   A workout dated after the start pays whenever it arrives, so connecting
--   intervals.icu later still pays what was done since.
-- - The ledger is append-only: a balance is the sum of its rows. Rows from
--   minutes are `earned` and add up to the lifetime meter, which spending
--   never touches; everything else only moves the piggy bank.
-- - Deleting a workout (its record marked deleted) takes back what it paid:
--   from the meter in full, from the piggy bank down to zero and never below,
--   and it never pays again.
-- - An FTP test that raises the rider's FTP past their highest ever pays 10
--   for every watt (hogbucks_ftp).
-- - The hungry hog (Ray's rule): after 14 days with no workout it eats 1, then
--   2, 4, 8… a day, until a day's bite is 1 % of what the piggy bank held when
--   it woke, then 1 % a day, stopping once it has eaten half of that. A
--   workout puts it back to sleep, and one that turns up later, dated before
--   it woke, gives back what it ate since. Worked out when the rider's wallet
--   is next read (hogbucks_me), so no schedule is needed.
-- - Tables are read and written only through these security-definer
--   functions. A rider reads only their own piggy bank; friends see the meter
--   (hogbucks_card), never the balance.
-- Run once over the schema; it can run again safely.

create table if not exists public.hogbucks_config (
  id            boolean     primary key default true check (id),
  -- when Hogbucks began: nobody earns for a workout from before it
  epoch         timestamptz not null default now(),
  -- Hogbucks a minute in each of the seven zones
  rates         integer[]   not null default '{1,2,3,4,5,6,7}' check (array_length(rates, 1) = 7),
  -- Hogbucks for each watt an FTP test adds past the rider's highest
  ftp_per_watt  integer     not null default 10 check (ftp_per_watt >= 0)
);
insert into public.hogbucks_config (id) values (true) on conflict (id) do nothing;

create table if not exists public.hogbucks_wallets (
  user_id      uuid        primary key references auth.users (id) on delete cascade,
  -- the later of the epoch and when the account was made
  started_at   timestamptz not null,
  -- thousandths of a Hogbuck not yet paid, carried to the next workout
  carry_milli  integer     not null default 0 check (carry_milli between 0 and 999),
  -- the highest FTP paid for (or found when the first test came in)
  ftp_paid_w   integer,
  -- the hungry hog: the day it woke and what the piggy bank held then
  hungry_from  date,
  hungry_base  integer
);

create table if not exists public.hogbucks_ledger (
  id       bigint      generated always as identity primary key,
  user_id  uuid        not null references auth.users (id) on delete cascade,
  at       timestamptz not null default now(),
  kind     text        not null,
  amount   integer     not null,
  -- counts in the lifetime meter (minutes trained, never spending)
  earned   boolean     not null default false,
  -- the day the workout was, for this year's number and the hungry hog
  dated    timestamptz,
  -- a workout's start to its end (paid workouts only), to find one paid twice
  span     tstzrange,
  -- what it's for, so each thing happens once: workout:<kind>:<key>, clawback:…, ftp:<key>, hungry:<day>, fed:<day>
  ref      text        not null check (char_length(ref) between 1 and 1200),
  detail   jsonb       check (detail is null or octet_length(detail::text) <= 4096),
  unique (user_id, ref)
);
alter table public.hogbucks_ledger drop constraint if exists hogbucks_ledger_kind_check;
alter table public.hogbucks_ledger add constraint hogbucks_ledger_kind_check
  check (kind in ('earn', 'clawback', 'floor', 'ftp', 'hungry', 'fed', 'adjust'));

create index if not exists hogbucks_ledger_user on public.hogbucks_ledger (user_id, id desc);
create index if not exists hogbucks_ledger_earned on public.hogbucks_ledger (user_id, dated) where kind = 'earn';

alter table public.hogbucks_config enable row level security;
alter table public.hogbucks_wallets enable row level security;
alter table public.hogbucks_ledger enable row level security;
revoke all on public.hogbucks_config from public, anon, authenticated;
revoke all on public.hogbucks_wallets from public, anon, authenticated;
revoke all on public.hogbucks_ledger from public, anon, authenticated;

-- The wallet ----------------------------------------------------------------------------------

/** The rider's wallet, made the first time it's asked for. */
create or replace function public.hogbucks_wallet(p_user uuid) returns public.hogbucks_wallets
language plpgsql security definer set search_path = '' as $$
declare
  w public.hogbucks_wallets;
begin
  select * into w from public.hogbucks_wallets where user_id = p_user;
  if found then
    return w;
  end if;
  insert into public.hogbucks_wallets (user_id, started_at)
    select p_user, greatest((select c.epoch from public.hogbucks_config c), coalesce(u.created_at, now()))
      from auth.users u where u.id = p_user
    on conflict (user_id) do nothing;
  select * into w from public.hogbucks_wallets where user_id = p_user;
  return w;
end $$;

create or replace function public.hogbucks_balance(p_user uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(l.amount), 0)::integer from public.hogbucks_ledger l where l.user_id = p_user
$$;

/** The day of the rider's latest paid workout, or their start when they have none. */
create or replace function public.hogbucks_last_workout(p_user uuid) returns date
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select max(l.dated) from public.hogbucks_ledger l
      where l.user_id = p_user and l.kind = 'earn'
        and not exists (select 1 from public.hogbucks_ledger c where c.user_id = p_user and c.ref = 'clawback:' || l.ref)),
    (select w.started_at from public.hogbucks_wallets w where w.user_id = p_user)
  )::date
$$;

/**
 * The hungry hog, brought up to today. It wakes on the 15th day after the last workout, with what the piggy bank
 * held then as its base, and eats 1, 2, 4… a day up to 1 % of the base, then 1 % a day, until it has eaten half.
 */
create or replace function public.hogbucks_feed_hog(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  w public.hogbucks_wallets;
  wake date;
  today date := (now() at time zone 'utc')::date;
  d date;
  n integer;
  base integer;
  step integer;
  bite integer;
  eaten integer;
  bal integer;
begin
  perform pg_advisory_xact_lock(hashtext('crankhog.hogbucks'), hashtext(p_user::text));
  w := public.hogbucks_wallet(p_user);
  wake := public.hogbucks_last_workout(p_user) + 15;
  if wake > today then
    -- awake no longer: a workout put it back to sleep
    if w.hungry_from is not null then
      update public.hogbucks_wallets set hungry_from = null, hungry_base = null where user_id = p_user;
    end if;
    return;
  end if;
  if w.hungry_from is distinct from wake then
    -- it wakes now, and remembers what the piggy bank held as it did
    base := greatest(public.hogbucks_balance(p_user), 0);
    update public.hogbucks_wallets set hungry_from = wake, hungry_base = base where user_id = p_user;
  else
    base := coalesce(w.hungry_base, 0);
  end if;
  if base <= 0 then
    return;
  end if;
  step := greatest(1, round(base * 0.01)::integer);
  eaten := coalesce((select -sum(l.amount) from public.hogbucks_ledger l
    where l.user_id = p_user and l.kind = 'hungry' and l.dated::date >= wake), 0);
  d := greatest(wake, coalesce((select max(l.dated)::date + 1 from public.hogbucks_ledger l
    where l.user_id = p_user and l.kind = 'hungry' and l.dated::date >= wake), wake));
  while d <= today loop
    n := d - wake;
    bite := least(case when n >= 30 then step else least(power(2, n)::integer, step) end, base / 2 - eaten);
    bal := public.hogbucks_balance(p_user);
    bite := least(bite, bal);
    exit when bite <= 0;
    insert into public.hogbucks_ledger (user_id, kind, amount, dated, ref, detail)
      values (p_user, 'hungry', -bite, d::timestamptz, 'hungry:' || d, jsonb_build_object('base', base))
      on conflict (user_id, ref) do nothing;
    eaten := eaten + bite;
    d := d + 1;
  end loop;
end $$;

/** Gives back what the hungry hog ate after a workout that has just turned up: days it shouldn't have been awake. */
create or replace function public.hogbucks_unfeed_hog(p_user uuid, p_dated timestamptz) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r record;
begin
  for r in
    select l.amount, l.dated from public.hogbucks_ledger l
      where l.user_id = p_user and l.kind = 'hungry' and l.dated::date < p_dated::date + 15 and l.dated::date > p_dated::date
        and not exists (select 1 from public.hogbucks_ledger f where f.user_id = p_user and f.ref = 'fed:' || l.dated::date)
  loop
    insert into public.hogbucks_ledger (user_id, kind, amount, dated, ref)
      values (p_user, 'fed', -r.amount, r.dated, 'fed:' || r.dated::date)
      on conflict (user_id, ref) do nothing;
  end loop;
end $$;

/** The rider's own Hogbucks: the piggy bank, the lifetime meter, this year's, the start, the hog, and the rates. */
create or replace function public.hogbucks_me() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  w public.hogbucks_wallets;
  c public.hogbucks_config;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  perform public.hogbucks_feed_hog(me);
  w := public.hogbucks_wallet(me);
  select * into c from public.hogbucks_config;
  return jsonb_build_object(
    'started_at', w.started_at,
    'balance', public.hogbucks_balance(me),
    'earned', (select coalesce(sum(l.amount), 0) from public.hogbucks_ledger l where l.user_id = me and l.earned),
    'earned_year', (select coalesce(sum(l.amount), 0) from public.hogbucks_ledger l
      where l.user_id = me and l.earned and l.dated >= date_trunc('year', now() at time zone 'utc') at time zone 'utc'),
    'last_workout', public.hogbucks_last_workout(me),
    'hungry_from', w.hungry_from,
    'hungry_base', w.hungry_base,
    'carry_milli', w.carry_milli,
    'ftp_paid_w', w.ftp_paid_w,
    'rates', to_jsonb(c.rates),
    'ftp_per_watt', c.ftp_per_watt
  );
end $$;

/** The piggy bank's list, newest first, a page at a time (rows older than `p_before`, when given). */
create or replace function public.hogbucks_ledger_page(p_before bigint default null, p_limit integer default 50)
returns table (id bigint, at timestamptz, kind text, amount integer, earned boolean, dated timestamptz, ref text, detail jsonb)
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  return query
    select l.id, l.at, l.kind, l.amount, l.earned, l.dated, l.ref, l.detail
      from public.hogbucks_ledger l
      where l.user_id = me and (p_before is null or l.id < p_before)
      order by l.id desc
      limit least(greatest(coalesce(p_limit, 50), 1), 200);
end $$;

/** Which workouts have been paid (or taken back): the device asks before working out what's left to pay. */
create or replace function public.hogbucks_paid_refs(p_since timestamptz)
returns table (ref text)
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  return query
    select l.ref from public.hogbucks_ledger l
      where l.user_id = me and l.kind = 'earn' and l.dated >= p_since;
end $$;

-- Earning -------------------------------------------------------------------------------------

/**
 * Pays a workout for its seconds in each of the seven zones, once ever. `p_kind` is the cloud record's kind
 * ('db:rides' or 'db:activities') and `p_key` its key. Says what it paid, or why it paid nothing:
 * { paid, ref } or { paid: 0, reason: 'paid' | 'before' | 'twin' | 'gone' | 'simulated' }.
 */
create or replace function public.hogbucks_earn(p_kind text, p_key text, p_zone_s integer[], p_basis text default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  w public.hogbucks_wallets;
  c public.hogbucks_config;
  rec jsonb;
  start_ms numeric;
  moving numeric;
  started timestamptz;
  ending timestamptz;
  v_ref text := 'workout:' || p_kind || ':' || p_key;
  total integer := 0;
  milli numeric := 0;
  carry integer;
  paid integer;
  i integer;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_kind not in ('db:rides', 'db:activities') or p_key is null or char_length(p_key) not between 1 and 200 then
    raise exception 'Not a workout.' using errcode = '22023';
  end if;
  if p_zone_s is null or array_length(p_zone_s, 1) is distinct from 7 then
    raise exception 'Seven zones, please.' using errcode = '22023';
  end if;
  if p_basis is not null and p_basis !~ '^[a-z][a-z0-9-]{0,23}$' then
    raise exception 'Not a basis.' using errcode = '22023';
  end if;
  for i in 1..7 loop
    if p_zone_s[i] is null or p_zone_s[i] < 0 then
      raise exception 'Not a time in a zone.' using errcode = '22023';
    end if;
    total := total + p_zone_s[i];
  end loop;

  perform pg_advisory_xact_lock(hashtext('crankhog.hogbucks'), hashtext(me::text));
  w := public.hogbucks_wallet(me);
  select * into c from public.hogbucks_config;

  if exists (select 1 from public.hogbucks_ledger l where l.user_id = me and l.ref = v_ref) then
    return jsonb_build_object('paid', 0, 'reason', 'paid', 'ref', v_ref);
  end if;
  select r.data into rec from public.records r
    where r.user_id = me and r.scope = 'data' and r.kind = p_kind and r.key = p_key and not r.deleted;
  if rec is null then
    return jsonb_build_object('paid', 0, 'reason', 'gone', 'ref', v_ref);
  end if;
  if coalesce(rec ->> 'simulated', 'false') = 'true' then
    return jsonb_build_object('paid', 0, 'reason', 'simulated', 'ref', v_ref);
  end if;
  begin
    start_ms := (rec ->> 'startedAt')::numeric;
    moving := (rec ->> 'movingS')::numeric;
  exception when others then
    start_ms := null;
  end;
  if start_ms is null or moving is null or moving <= 0 then
    return jsonb_build_object('paid', 0, 'reason', 'gone', 'ref', v_ref);
  end if;
  started := to_timestamp(start_ms / 1000.0);
  ending := started + make_interval(secs => moving);
  if started < w.started_at then
    return jsonb_build_object('paid', 0, 'reason', 'before', 'ref', v_ref);
  end if;
  -- a minute's give for rounding; never more seconds in zones than the workout was long
  if total > moving + 60 then
    raise exception 'More time in zones than the workout was long.' using errcode = '22023';
  end if;
  -- the same workout already paid from somewhere else (a ride and its watch's copy): more than half the shorter
  if exists (
    select 1 from public.hogbucks_ledger l
      where l.user_id = me and l.kind = 'earn' and l.span && tstzrange(started, ending)
        and not exists (select 1 from public.hogbucks_ledger x where x.user_id = me and x.ref = 'clawback:' || l.ref)
        and extract(epoch from (least(upper(l.span), ending) - greatest(lower(l.span), started)))
          > 0.5 * least(extract(epoch from (upper(l.span) - lower(l.span))), moving)
  ) then
    return jsonb_build_object('paid', 0, 'reason', 'twin', 'ref', v_ref);
  end if;

  for i in 1..7 loop
    milli := milli + p_zone_s[i]::numeric * c.rates[i] * 1000 / 60;
  end loop;
  carry := w.carry_milli + floor(milli)::integer;
  paid := carry / 1000;
  update public.hogbucks_wallets set carry_milli = carry % 1000 where user_id = me;
  insert into public.hogbucks_ledger (user_id, kind, amount, earned, dated, span, ref, detail)
    values (me, 'earn', paid, true, started, tstzrange(started, ending), v_ref,
      jsonb_build_object('zone_s', to_jsonb(p_zone_s), 'basis', p_basis, 'rates', to_jsonb(c.rates)));
  perform public.hogbucks_unfeed_hog(me, started);
  return jsonb_build_object('paid', paid, 'ref', v_ref);
end $$;

/**
 * Takes back what a deleted workout paid: the meter loses all of it, the piggy bank down to zero and no further
 * (a 'floor' row makes up the difference). Never paid again (its ref stays).
 */
create or replace function public.hogbucks_clawback(p_user uuid, p_kind text, p_key text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_ref text := 'workout:' || p_kind || ':' || p_key;
  e public.hogbucks_ledger;
  bal integer;
begin
  perform pg_advisory_xact_lock(hashtext('crankhog.hogbucks'), hashtext(p_user::text));
  select * into e from public.hogbucks_ledger l where l.user_id = p_user and l.ref = v_ref and l.kind = 'earn';
  if not found or e.amount <= 0 then
    return;
  end if;
  if exists (select 1 from public.hogbucks_ledger l where l.user_id = p_user and l.ref = 'clawback:' || v_ref) then
    return;
  end if;
  bal := public.hogbucks_balance(p_user);
  insert into public.hogbucks_ledger (user_id, kind, amount, earned, dated, ref)
    values (p_user, 'clawback', -e.amount, true, e.dated, 'clawback:' || v_ref);
  if bal - e.amount < 0 then
    insert into public.hogbucks_ledger (user_id, kind, amount, dated, ref)
      values (p_user, 'floor', least(e.amount, e.amount - bal), e.dated, 'floor:' || v_ref);
  end if;
end $$;

create or replace function public.hogbucks_records_after_delete() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.deleted and not old.deleted and new.kind in ('db:rides', 'db:activities') then
    perform public.hogbucks_clawback(new.user_id, new.kind, new.key);
  end if;
  return null;
end $$;

drop trigger if exists hogbucks_clawback on public.records;
create trigger hogbucks_clawback after update of deleted on public.records
  for each row when (new.deleted and not old.deleted and new.kind in ('db:rides', 'db:activities'))
  execute function public.hogbucks_records_after_delete();

/**
 * The FTP jackpot: a test (source test-…) dated on or after the rider's start that raises their FTP past the
 * highest they've had pays ftp_per_watt for every watt above it. The first time, the highest FTP from before this
 * test is the mark, and a rider with none earlier gets nothing for their first. `p_key` is the ftpHistory record.
 */
create or replace function public.hogbucks_ftp(p_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  w public.hogbucks_wallets;
  c public.hogbucks_config;
  rec jsonb;
  watts integer;
  at_ms numeric;
  mark integer;
  paid integer := 0;
  v_ref text := 'ftp:' || p_key;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_key is null or char_length(p_key) not between 1 and 200 then
    raise exception 'Not an FTP.' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('crankhog.hogbucks'), hashtext(me::text));
  w := public.hogbucks_wallet(me);
  select * into c from public.hogbucks_config;
  if exists (select 1 from public.hogbucks_ledger l where l.user_id = me and l.ref = v_ref) then
    return jsonb_build_object('paid', 0, 'reason', 'paid');
  end if;
  select r.data into rec from public.records r
    where r.user_id = me and r.scope = 'data' and r.kind = 'db:ftpHistory' and r.key = p_key and not r.deleted;
  if rec is null then
    return jsonb_build_object('paid', 0, 'reason', 'gone');
  end if;
  begin
    watts := round((rec ->> 'ftpW')::numeric)::integer;
    at_ms := (rec ->> 'date')::numeric;
  exception when others then
    watts := null;
  end;
  if watts is null or at_ms is null or coalesce(rec ->> 'source', '') not like 'test-%' then
    return jsonb_build_object('paid', 0, 'reason', 'not-a-test');
  end if;
  if to_timestamp(at_ms / 1000.0) < w.started_at then
    return jsonb_build_object('paid', 0, 'reason', 'before');
  end if;
  mark := w.ftp_paid_w;
  if mark is null then
    select max(round((r.data ->> 'ftpW')::numeric)::integer) into mark from public.records r
      where r.user_id = me and r.scope = 'data' and r.kind = 'db:ftpHistory' and not r.deleted and r.key <> p_key
        and jsonb_typeof(r.data -> 'ftpW') = 'number' and jsonb_typeof(r.data -> 'date') = 'number'
        and (r.data ->> 'date')::numeric < at_ms;
    mark := coalesce(mark, watts);
  end if;
  if watts > mark then
    paid := (watts - mark) * c.ftp_per_watt;
  end if;
  update public.hogbucks_wallets set ftp_paid_w = greatest(mark, watts) where user_id = me;
  insert into public.hogbucks_ledger (user_id, kind, amount, dated, ref, detail)
    values (me, 'ftp', paid, to_timestamp(at_ms / 1000.0), v_ref, jsonb_build_object('from', mark, 'to', watts));
  return jsonb_build_object('paid', paid, 'from', mark, 'to', watts);
end $$;

-- What friends see ----------------------------------------------------------------------------

/** A rider's lifetime meter and this year's, for their profile: themselves and friends only, never the piggy bank. */
create or replace function public.hogbucks_card(p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  w public.hogbucks_wallets;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if not public.are_friends(me, p_user) then
    return null;
  end if;
  select * into w from public.hogbucks_wallets where user_id = p_user;
  if not found then
    return null;
  end if;
  return jsonb_build_object(
    'started_at', w.started_at,
    'earned', (select coalesce(sum(l.amount), 0) from public.hogbucks_ledger l where l.user_id = p_user and l.earned),
    'earned_year', (select coalesce(sum(l.amount), 0) from public.hogbucks_ledger l
      where l.user_id = p_user and l.earned and l.dated >= date_trunc('year', now() at time zone 'utc') at time zone 'utc')
  );
end $$;

-- Who may call what ---------------------------------------------------------------------------

revoke execute on function public.hogbucks_wallet(uuid) from public, anon, authenticated;
revoke execute on function public.hogbucks_balance(uuid) from public, anon, authenticated;
revoke execute on function public.hogbucks_last_workout(uuid) from public, anon, authenticated;
revoke execute on function public.hogbucks_feed_hog(uuid) from public, anon, authenticated;
revoke execute on function public.hogbucks_unfeed_hog(uuid, timestamptz) from public, anon, authenticated;
revoke execute on function public.hogbucks_clawback(uuid, text, text) from public, anon, authenticated;
revoke execute on function public.hogbucks_records_after_delete() from public, anon, authenticated;
revoke execute on function public.hogbucks_me() from public, anon;
revoke execute on function public.hogbucks_ledger_page(bigint, integer) from public, anon;
revoke execute on function public.hogbucks_paid_refs(timestamptz) from public, anon;
revoke execute on function public.hogbucks_earn(text, text, integer[], text) from public, anon;
revoke execute on function public.hogbucks_ftp(text) from public, anon;
revoke execute on function public.hogbucks_card(uuid) from public, anon;
grant execute on function public.hogbucks_me() to authenticated;
grant execute on function public.hogbucks_ledger_page(bigint, integer) to authenticated;
grant execute on function public.hogbucks_paid_refs(timestamptz) to authenticated;
grant execute on function public.hogbucks_earn(text, text, integer[], text) to authenticated;
grant execute on function public.hogbucks_ftp(text) to authenticated;
grant execute on function public.hogbucks_card(uuid) to authenticated;
