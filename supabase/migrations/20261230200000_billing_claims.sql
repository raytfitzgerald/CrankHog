-- Claims for the billing function's one-off actions (supabase/functions/billing; after *_ai_hosted_plans.sql): a key
-- is claimed once, so two deliveries of Paddle events at once (subscription.created and .activated close together, a
-- retry of a slow run) never both do it. Used for refunding a second subscription's payments (`refund:<txn>`), claimed
-- before the refund is asked for and let go of where asking failed, so a later delivery can try again.
-- The claims sit in billing_events (*_ai_hosted.sql), beside the event ids, which never look like them, and go after
-- 90 days with them. Service role only. Safe to run again (create or replace).

-- True for the call that claimed `p_key`, false for every one after (and for no key). A claim older than
-- `p_stale_seconds` (when given) is claimed afresh: its caller never got to finish or let it go (its worker stopped).
create or replace function public.billing_claim(p_key text, p_stale_seconds integer default null)
returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if p_key is null or p_key = '' then
    return false;
  end if;
  insert into public.billing_events as e (id) values (p_key)
  on conflict (id) do update set received_at = now()
    where p_stale_seconds is not null and e.received_at < now() - make_interval(secs => p_stale_seconds);
  return found;
end $$;

-- A claim let go of: what it was for didn't happen, and can be tried again.
create or replace function public.billing_release(p_key text)
returns void
language sql security definer set search_path = '' as $$
  delete from public.billing_events where id = p_key;
$$;

revoke execute on function public.billing_claim(text, integer) from public, anon, authenticated;
revoke execute on function public.billing_release(text) from public, anon, authenticated;
grant execute on function public.billing_claim(text, integer) to service_role;
grant execute on function public.billing_release(text) to service_role;
