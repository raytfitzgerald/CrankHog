-- AI set up for you, three plans (supabase/functions/billing, supabase/functions/ai; after *_ai_hosted.sql):
-- Standard, Plus and Max, each by the month or the year, at cost: a month's AI is what the price brings in once
-- Paddle's fee is taken (the ai function's planMicro). Each Paddle price says which it is in its custom data
-- (`crankhog`: standard, plus or max; `cycle`: month, year or extra), and the plan is kept with the subscription.
--   ai_plans          gains the plan, its cycle and its price
--   ai_hosted_month   a yearly plan's AI runs a month at a time, from the day it started; spend and holds are counted
--                     against that month (ai_hosted_state's period_start), as a monthly plan's are against its period
--   ai_hosted_extras  extra months bought (one-time purchases at the plan's monthly price), one row per Paddle
--                     transaction, so one delivered twice adds once
--   ai_hosted_bank    what's left of them: it keeps from month to month and is used only once the month's own AI is
--                     (a call's hold takes from the month first, the bank after; settling gives back to the bank first)
--   billing_checkouts gains the price a checkout is for
-- Hosted never ran *_ai_hosted.sql before this (nothing real is in it), so its functions are replaced here, and their
-- arguments and columns change. Run it after that one; running that one again afterwards would put its own functions
-- back, so run this one again after it. Safe to run again (if not exists, or replace).

alter table public.ai_plans add column if not exists plan text;
alter table public.ai_plans add column if not exists cycle text;
-- the price in cents (US dollars, as every price is set in Paddle)
alter table public.ai_plans add column if not exists price_cents integer;

-- the part of a hold taken from the bank (the rest is on the month)
alter table public.ai_hosted_holds add column if not exists bank bigint not null default 0;

create table if not exists public.ai_hosted_extras (
  txn        text        primary key,
  user_id    uuid        not null references auth.users (id) on delete cascade,
  micro_usd  bigint      not null,
  bought_at  timestamptz not null default now()
);
create index if not exists ai_hosted_extras_user on public.ai_hosted_extras (user_id);

create table if not exists public.ai_hosted_bank (
  user_id    uuid    primary key references auth.users (id) on delete cascade,
  micro_usd  bigint  not null default 0
);

alter table public.ai_hosted_extras enable row level security;
alter table public.ai_hosted_bank enable row level security;
revoke all on public.ai_hosted_extras from public, anon, authenticated;
revoke all on public.ai_hosted_bank from public, anon, authenticated;

-- the price a checkout is for: one for another plan isn't handed out again
alter table public.billing_checkouts add column if not exists price_id text;

drop function if exists public.ai_plan_set(uuid, text, timestamptz, timestamptz, text, text, text, timestamptz);
drop function if exists public.billing_checkout_recent(uuid);
drop function if exists public.billing_checkout_put(uuid, text, text);
drop function if exists public.ai_hosted_state(uuid);
drop function if exists public.ai_hosted_reserve(uuid, timestamptz, bigint, bigint, integer);

-- A Paddle subscription event for the rider, with its plan, cycle and price (the same answers and rules as before:
-- kept, duplicate, stale, other-subscription, no-user, bad). A plan, cycle or price the event doesn't give keeps what
-- was kept.
create or replace function public.ai_plan_set(
  p_user uuid, p_status text, p_period_start timestamptz, p_period_end timestamptz,
  p_customer text, p_subscription text, p_event text, p_event_at timestamptz,
  p_plan text, p_cycle text, p_price_cents integer
)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  kept public.ai_plans%rowtype;
  paid boolean := p_status in ('active', 'past_due');
begin
  if p_user is null or p_event is null or p_event_at is null or p_subscription is null
     or p_status is null or p_status not in ('active', 'trialing', 'past_due', 'paused', 'canceled') then
    return 'bad';
  end if;
  if not exists (select 1 from auth.users where id = p_user) then
    return 'no-user';
  end if;
  insert into public.billing_events (id) values (p_event) on conflict (id) do nothing;
  if not found then
    return 'duplicate';
  end if;
  -- events a long time back are no longer needed to spot a repeat (Paddle retries for days, not months)
  delete from public.billing_events where received_at < now() - interval '90 days';
  select * into kept from public.ai_plans where user_id = p_user for update;
  if found then
    if kept.event_at > p_event_at then
      return 'stale';
    end if;
    if kept.subscription_id is not null and kept.subscription_id <> p_subscription
       and kept.status in ('active', 'past_due') and not paid then
      return 'other-subscription';
    end if;
  end if;
  -- another account's hold on this subscription (a rider who deleted their account and came back) goes first
  update public.ai_plans set subscription_id = null where subscription_id = p_subscription and user_id <> p_user;
  insert into public.ai_plans as p (user_id, status, period_start, period_end, past_due_at, customer_id, subscription_id, event_at, updated_at, plan, cycle, price_cents)
  values (
    p_user, p_status, p_period_start, p_period_end, case when p_status = 'past_due' then p_event_at end, p_customer, p_subscription, p_event_at, now(),
    case when p_plan in ('standard', 'plus', 'max') then p_plan end,
    case when p_cycle in ('month', 'year') then p_cycle end,
    case when p_price_cents > 0 then p_price_cents end
  )
  on conflict (user_id) do update set
    status = excluded.status,
    period_start = coalesce(excluded.period_start, p.period_start),
    period_end = coalesce(excluded.period_end, p.period_end),
    -- the grace counts from when it first went past due, not from each retry's event
    past_due_at = case when excluded.status <> 'past_due' then null when p.status = 'past_due' then coalesce(p.past_due_at, excluded.past_due_at) else excluded.past_due_at end,
    customer_id = coalesce(excluded.customer_id, p.customer_id),
    subscription_id = excluded.subscription_id,
    event_at = excluded.event_at,
    updated_at = now(),
    plan = coalesce(excluded.plan, p.plan),
    cycle = coalesce(excluded.cycle, p.cycle),
    price_cents = coalesce(excluded.price_cents, p.price_cents);
  return 'kept';
end $$;

-- The month of a plan that `p_at` falls in. A monthly plan's is its billing period. A yearly plan's is one of the
-- period's twelve months, counted in UTC from its start (Jan 31 + 1 month is Feb 28, as Postgres adds months), the
-- twelfth running to the period's end. With no period, the calendar month.
create or replace function public.ai_hosted_month(p_start timestamptz, p_end timestamptz, p_cycle text, p_at timestamptz)
returns table (month_start timestamptz, month_end timestamptz)
language plpgsql stable set search_path = '' as $$
declare
  n integer := 0;
  s timestamp := p_start at time zone 'utc';
  a timestamp := p_at at time zone 'utc';
begin
  if p_start is null then
    month_start := date_trunc('month', a) at time zone 'utc';
    month_end := (date_trunc('month', a) + interval '1 month') at time zone 'utc';
  elsif p_cycle = 'year' then
    while n < 11 and s + make_interval(months => n + 1) <= a loop
      n := n + 1;
    end loop;
    month_start := (s + make_interval(months => n)) at time zone 'utc';
    month_end := case when n = 11 and p_end is not null then p_end else (s + make_interval(months => n + 1)) at time zone 'utc' end;
  else
    month_start := p_start;
    month_end := coalesce(p_end, (s + interval '1 month') at time zone 'utc');
  end if;
  return next;
end $$;

-- The rider's plan, this month's spend and what's in the bank: whether CrankHog runs AI for them, and on which models.
--   active      paid up; past due too for three days while Paddle tries the card again
--   small_only  past due: the small model only, meanwhile
--   period_start, period_end  this month of the plan (see ai_hosted_month): spend and holds are counted against it
--   plan, cycle, price_cents  the plan as Paddle last told it (null from before plans: the ai function takes the
--                             cheapest)
--   bank_usd    extra months bought and not used yet, in millionths of a dollar
-- Never null: no plan is a row of nothing (and the bank, which outlasts a plan).
create or replace function public.ai_hosted_state(p_user uuid)
returns table (
  active boolean, small_only boolean, status text, period_start timestamptz, period_end timestamptz,
  customer_id text, subscription_id text, micro_usd bigint, small_usd bigint,
  plan text, cycle text, price_cents integer, bank_usd bigint
)
language sql stable security definer set search_path = '' as $$
  with plan as (
    select p.*, m.month_start, m.month_end
    from public.ai_plans p
    cross join lateral public.ai_hosted_month(p.period_start, p.period_end, p.cycle, now()) m
    where p.user_id = p_user
  )
  select
    coalesce(plan.status = 'active' or (plan.status = 'past_due' and plan.past_due_at > now() - interval '3 days'), false),
    coalesce(plan.status = 'past_due', false),
    plan.status,
    plan.month_start,
    plan.month_end,
    plan.customer_id,
    plan.subscription_id,
    coalesce(s.micro_usd, 0),
    coalesce(s.small_usd, 0),
    plan.plan,
    plan.cycle,
    plan.price_cents,
    coalesce(b.micro_usd, 0)
  from (select 1) as one
  left join plan on true
  left join public.ai_hosted_spend s on s.user_id = p_user and s.period_start = plan.month_start
  left join public.ai_hosted_bank b on b.user_id = p_user;
$$;

-- Holds `p_micro` (what the call may cost at most) before the call goes: on the month as far as `p_month_ceiling`
-- allows, the rest from the bank, if there's that much in it, and fewer than `p_max_holds` calls are under way.
-- `reason`: ok (with the hold's id), busy, or over; `micro_usd` the month's spend and `bank_usd` the bank after.
-- A hold more than ten minutes old is let go of here, its cost kept: a call that never settled is paid in full.
create or replace function public.ai_hosted_reserve(p_user uuid, p_period_start timestamptz, p_micro bigint, p_month_ceiling bigint, p_max_holds integer)
returns table (hold uuid, reason text, micro_usd bigint, bank_usd bigint)
language plpgsql security definer set search_path = '' as $$
declare
  cur bigint;
  bank bigint;
  n integer;
  h uuid;
  cost bigint := greatest(coalesce(p_micro, 0), 0);
  on_month bigint;
  on_bank bigint;
begin
  if p_user is null or p_period_start is null or p_month_ceiling is null then
    return query select null::uuid, 'over'::text, 0::bigint, 0::bigint;
    return;
  end if;
  insert into public.ai_hosted_spend (user_id, period_start) values (p_user, p_period_start) on conflict do nothing;
  insert into public.ai_hosted_bank (user_id) values (p_user) on conflict do nothing;
  -- one at a time per rider, so calls at once each see the others' holds (the bank row is the rider's lock: a hold
  -- may take from it whichever month it's in)
  select b.micro_usd into bank from public.ai_hosted_bank b where b.user_id = p_user for update;
  select s.micro_usd into cur from public.ai_hosted_spend s where s.user_id = p_user and s.period_start = p_period_start for update;
  delete from public.ai_hosted_holds where user_id = p_user and made_at < now() - interval '10 minutes';
  select count(*) into n from public.ai_hosted_holds where user_id = p_user;
  if n >= coalesce(p_max_holds, 1) then
    return query select null::uuid, 'busy'::text, cur, bank;
    return;
  end if;
  on_month := least(cost, greatest(p_month_ceiling - cur, 0));
  on_bank := cost - on_month;
  if on_bank > bank then
    return query select null::uuid, 'over'::text, cur, bank;
    return;
  end if;
  update public.ai_hosted_spend s set micro_usd = s.micro_usd + on_month, calls = s.calls + 1 where s.user_id = p_user and s.period_start = p_period_start;
  update public.ai_hosted_bank b set micro_usd = b.micro_usd - on_bank where b.user_id = p_user;
  insert into public.ai_hosted_holds (user_id, period_start, micro, bank) values (p_user, p_period_start, cost, on_bank) returning id into h;
  -- months long gone go as it counts
  delete from public.ai_hosted_spend where user_id = p_user and ai_hosted_spend.period_start < p_period_start - interval '70 days';
  return query select h, 'ok'::text, cur + on_month, bank - on_bank;
end $$;

-- A call done: its hold swapped for what it cost (`p_small`: on the small model). What it held over the cost goes back
-- to the bank first (so the month is used before the bank), then the month; a cost over the hold goes on the month.
-- A hold already let go of keeps its cost as it was.
create or replace function public.ai_hosted_settle(p_hold uuid, p_micro bigint, p_small boolean)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  h public.ai_hosted_holds%rowtype;
  cost bigint := greatest(coalesce(p_micro, 0), 0);
  back bigint;
  to_bank bigint;
begin
  delete from public.ai_hosted_holds where id = p_hold returning * into h;
  if not found then
    return;
  end if;
  back := h.micro - cost;
  to_bank := least(greatest(back, 0), h.bank);
  if to_bank > 0 then
    update public.ai_hosted_bank b set micro_usd = b.micro_usd + to_bank where b.user_id = h.user_id;
  end if;
  update public.ai_hosted_spend s set
    micro_usd = greatest(s.micro_usd - (back - to_bank), 0),
    small_usd = s.small_usd + case when p_small then cost else 0 end
  where s.user_id = h.user_id and s.period_start = h.period_start;
end $$;

-- An extra month bought (a completed one-time Paddle transaction): `p_micro` into the rider's bank, once per
-- transaction. 'kept', 'duplicate', 'no-user' or 'bad'.
create or replace function public.ai_hosted_extra_add(p_user uuid, p_txn text, p_micro bigint)
returns text
language plpgsql security definer set search_path = '' as $$
begin
  if p_user is null or p_txn is null or coalesce(p_micro, 0) <= 0 then
    return 'bad';
  end if;
  if not exists (select 1 from auth.users where id = p_user) then
    return 'no-user';
  end if;
  insert into public.ai_hosted_extras (txn, user_id, micro_usd) values (p_txn, p_user, p_micro) on conflict (txn) do nothing;
  if not found then
    return 'duplicate';
  end if;
  insert into public.ai_hosted_bank as b (user_id, micro_usd) values (p_user, p_micro)
  on conflict (user_id) do update set micro_usd = b.micro_usd + excluded.micro_usd;
  return 'kept';
end $$;

-- The rider's checkout from the last half hour (with the price it's for), to hand out again rather than make another.
create or replace function public.billing_checkout_recent(p_user uuid)
returns table (txn text, url text, price_id text)
language sql stable security definer set search_path = '' as $$
  select c.txn, c.url, c.price_id from public.billing_checkouts c where c.user_id = p_user and c.made_at > now() - interval '30 minutes';
$$;

create or replace function public.billing_checkout_put(p_user uuid, p_txn text, p_url text, p_price text)
returns void
language sql security definer set search_path = '' as $$
  insert into public.billing_checkouts (user_id, txn, url, price_id, made_at) values (p_user, p_txn, p_url, p_price, now())
  on conflict (user_id) do update set txn = excluded.txn, url = excluded.url, price_id = excluded.price_id, made_at = excluded.made_at;
$$;

revoke execute on function public.ai_plan_set(uuid, text, timestamptz, timestamptz, text, text, text, timestamptz, text, text, integer) from public, anon, authenticated;
revoke execute on function public.ai_hosted_month(timestamptz, timestamptz, text, timestamptz) from public, anon, authenticated;
revoke execute on function public.ai_hosted_state(uuid) from public, anon, authenticated;
revoke execute on function public.ai_hosted_reserve(uuid, timestamptz, bigint, bigint, integer) from public, anon, authenticated;
revoke execute on function public.ai_hosted_settle(uuid, bigint, boolean) from public, anon, authenticated;
revoke execute on function public.ai_hosted_extra_add(uuid, text, bigint) from public, anon, authenticated;
revoke execute on function public.billing_checkout_recent(uuid) from public, anon, authenticated;
revoke execute on function public.billing_checkout_put(uuid, text, text, text) from public, anon, authenticated;

grant execute on function public.ai_plan_set(uuid, text, timestamptz, timestamptz, text, text, text, timestamptz, text, text, integer) to service_role;
grant execute on function public.ai_hosted_month(timestamptz, timestamptz, text, timestamptz) to service_role;
grant execute on function public.ai_hosted_state(uuid) to service_role;
grant execute on function public.ai_hosted_reserve(uuid, timestamptz, bigint, bigint, integer) to service_role;
grant execute on function public.ai_hosted_settle(uuid, bigint, boolean) to service_role;
grant execute on function public.ai_hosted_extra_add(uuid, text, bigint) to service_role;
grant execute on function public.billing_checkout_recent(uuid) to service_role;
grant execute on function public.billing_checkout_put(uuid, text, text, text) to service_role;
