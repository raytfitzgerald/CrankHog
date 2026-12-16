-- AI set up for you (supabase/functions/ai, provider `crankhog`; supabase/functions/billing): a rider who doesn't want
-- to make an AI account and paste a key pays CrankHog what the AI costs, through Paddle, and the `ai` function calls
-- Claude with CrankHog's own key. CrankHog itself stays free; this only runs the AI for them.
--   ai_plans         each rider's subscription as Paddle last told it (the billing function's webhook writes it)
--   billing_events   every Paddle event taken, so one delivered twice is taken once
--   ai_hosted_spend  what the AI cost for each rider each UTC month, in millionths of a dollar: the allowance is
--                    counted against it (the `ai` function's AI_HOSTED_ALLOWANCE_USD and AI_HOSTED_CEILING_USD)
-- Only the functions (service_role) read or write any of it; the app learns its own plan through them.
-- Safe to run again (if not exists, or replace), as hosted may have run it before a fix.

create table if not exists public.ai_plans (
  user_id          uuid        primary key references auth.users (id) on delete cascade,
  status           text        not null check (status in ('active', 'trialing', 'past_due', 'paused', 'canceled')),
  period_end       timestamptz,
  customer_id      text,
  subscription_id  text        unique,
  -- when the event behind this row happened: an older event arriving late never undoes a newer one
  event_at         timestamptz not null,
  updated_at       timestamptz not null default now()
);

create table if not exists public.billing_events (
  id           text        primary key,
  received_at  timestamptz not null default now()
);

create table if not exists public.ai_hosted_spend (
  user_id    uuid    not null references auth.users (id) on delete cascade,
  month      date    not null,
  -- everything the month's calls cost, and the part of it on the small model past the allowance
  micro_usd  bigint  not null default 0,
  small_usd  bigint  not null default 0,
  calls      integer not null default 0,
  primary key (user_id, month)
);

alter table public.ai_plans enable row level security;
alter table public.billing_events enable row level security;
alter table public.ai_hosted_spend enable row level security;
revoke all on public.ai_plans from public, anon, authenticated;
revoke all on public.billing_events from public, anon, authenticated;
revoke all on public.ai_hosted_spend from public, anon, authenticated;

-- For the functions (service_role) -------------------------------------------------------------------------------

-- A Paddle subscription event for the rider: kept unless it was taken before (the same `p_event`) or is older than
-- what's kept. True when it changed the rider's plan. A rider who has since deleted their account is no one: nothing.
create or replace function public.ai_plan_set(
  p_user uuid, p_status text, p_period_end timestamptz, p_customer text, p_subscription text, p_event text, p_event_at timestamptz
)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  changed integer;
begin
  if p_user is null or p_event is null or p_event_at is null
     or p_status not in ('active', 'trialing', 'past_due', 'paused', 'canceled') then
    return false;
  end if;
  if not exists (select 1 from auth.users where id = p_user) then
    return false;
  end if;
  insert into public.billing_events (id) values (p_event) on conflict (id) do nothing;
  if not found then
    return false;
  end if;
  -- another account's subscription id (a rider who deleted their account and came back) is let go of first
  update public.ai_plans set subscription_id = null where subscription_id = p_subscription and user_id <> p_user;
  insert into public.ai_plans as p (user_id, status, period_end, customer_id, subscription_id, event_at, updated_at)
  values (p_user, p_status, p_period_end, p_customer, p_subscription, p_event_at, now())
  on conflict (user_id) do update set
    status = excluded.status,
    period_end = excluded.period_end,
    customer_id = coalesce(excluded.customer_id, p.customer_id),
    subscription_id = coalesce(excluded.subscription_id, p.subscription_id),
    event_at = excluded.event_at,
    updated_at = now()
  where p.event_at <= excluded.event_at;
  get diagnostics changed = row_count;
  return changed > 0;
end $$;

-- Whose subscription this is, for an event that doesn't say (Paddle copies the checkout's custom_data onto the
-- subscription, but an event about one made another way may carry none).
create or replace function public.ai_plan_owner(p_subscription text)
returns uuid
language sql stable security definer set search_path = '' as $$
  select user_id from public.ai_plans where subscription_id = p_subscription;
$$;

-- The rider's plan and this UTC month's spend: whether CrankHog runs AI for them, and which model it may use.
-- `active`: paid up (past_due too, while Paddle tries the card again). Never null: no plan is a row of nothing.
create or replace function public.ai_hosted_state(p_user uuid)
returns table (active boolean, status text, period_end timestamptz, customer_id text, subscription_id text, micro_usd bigint, small_usd bigint)
language sql stable security definer set search_path = '' as $$
  select
    coalesce(p.status in ('active', 'trialing', 'past_due'), false),
    p.status,
    p.period_end,
    p.customer_id,
    p.subscription_id,
    coalesce(s.micro_usd, 0),
    coalesce(s.small_usd, 0)
  from (select 1) as one
  left join public.ai_plans p on p.user_id = p_user
  left join public.ai_hosted_spend s on s.user_id = p_user and s.month = date_trunc('month', now() at time zone 'utc')::date;
$$;

-- What a call cost (`p_small`: on the small model, past the allowance), added to the rider's month. Months before
-- the last go as it counts.
create or replace function public.ai_hosted_add(p_user uuid, p_micro bigint, p_small boolean)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  this_month date := date_trunc('month', now() at time zone 'utc')::date;
  cost bigint := greatest(coalesce(p_micro, 0), 0);
begin
  if p_user is null then
    return;
  end if;
  delete from public.ai_hosted_spend where user_id = p_user and month < (this_month - interval '1 month')::date;
  insert into public.ai_hosted_spend as s (user_id, month, micro_usd, small_usd, calls)
  values (p_user, this_month, cost, case when p_small then cost else 0 end, 1)
  on conflict (user_id, month) do update set
    micro_usd = s.micro_usd + excluded.micro_usd,
    small_usd = s.small_usd + excluded.small_usd,
    calls = s.calls + 1;
end $$;

revoke execute on function public.ai_plan_set(uuid, text, timestamptz, text, text, text, timestamptz) from public, anon, authenticated;
revoke execute on function public.ai_plan_owner(text) from public, anon, authenticated;
revoke execute on function public.ai_hosted_state(uuid) from public, anon, authenticated;
revoke execute on function public.ai_hosted_add(uuid, bigint, boolean) from public, anon, authenticated;

grant execute on function public.ai_plan_set(uuid, text, timestamptz, text, text, text, timestamptz) to service_role;
grant execute on function public.ai_plan_owner(text) to service_role;
grant execute on function public.ai_hosted_state(uuid) to service_role;
grant execute on function public.ai_hosted_add(uuid, bigint, boolean) to service_role;
