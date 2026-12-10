-- CrankHog community, part three (December 2026): the avatar friends see on
-- a profile page, and waves. Runs after *_community_profiles_fixes.sql. It
-- only adds things: no table, policy or function the app already uses
-- changes, so 1.8 works the same before and after it runs.
--
-- - The avatar is what the rider wears and their body, as item and colour
--   ids (src/core/avatar/card.ts). It holds none of their words, so a report
--   doesn't hold it back; a block does, like everything else.
-- - A wave is a friend saying hello while you ride: no words, just who and
--   when. One to the same friend every 20 seconds, 200 a day, by the
--   database's clock; kept two days.

-- The avatar ---------------------------------------------------------------------------------

alter table public.profiles
  add column avatar jsonb check (avatar is null or (jsonb_typeof(avatar) = 'object' and octet_length(avatar::text) <= 2048));

grant insert (avatar) on public.profiles to authenticated;
grant update (avatar) on public.profiles to authenticated;

/** A friend's avatar (or your own), for their profile page; null when there's none or they aren't a friend. */
create function public.rider_avatar(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select p.avatar from public.profiles p
  where p.user_id = p_user and (p.user_id = (select auth.uid()) or public.are_friends((select auth.uid()), p.user_id))
$$;

-- Waves ---------------------------------------------------------------------------------------

create table public.waves (
  id         uuid        primary key default gen_random_uuid(),
  from_user  uuid        not null default auth.uid() references public.profiles (user_id) on delete cascade,
  to_user    uuid        not null references public.profiles (user_id) on delete cascade,
  -- waving back at a wave
  back       boolean     not null default false,
  created_at timestamptz not null default now(),
  check (from_user <> to_user)
);

create index waves_to on public.waves (to_user, created_at desc);
create index waves_from on public.waves (from_user, created_at desc);

alter table public.waves enable row level security;

create policy waves_read on public.waves for select to authenticated
  using (from_user = (select auth.uid()) or (to_user = (select auth.uid()) and not public.kept_apart(from_user, to_user)));
create policy waves_send on public.waves for insert to authenticated
  with check (
    from_user = (select auth.uid())
    and not public.is_banned((select auth.uid()))
    and public.are_friends(from_user, to_user)
  );
create policy waves_delete on public.waves for delete to authenticated
  using ((select auth.uid()) in (from_user, to_user));

/**
 * A wave as it's sent: dated by the database's clock, one at a time per
 * sender, at most one to the same friend every 20 seconds and 200 a day,
 * said plainly when it's too many. The sender's waves from before yesterday
 * go as they send a new one. Anything the policy turns down is left to it.
 */
create function public.waves_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  new.created_at := now();
  if me is null or new.from_user is distinct from me then
    return new;
  end if;
  perform pg_advisory_xact_lock(hashtext('crankhog.waves'), hashtext(me::text));
  delete from public.waves w where w.from_user = me and w.created_at < now() - interval '2 days';
  if exists (select 1 from public.waves w where w.from_user = me and w.to_user = new.to_user and w.created_at > now() - interval '20 seconds') then
    raise exception 'You just waved. Give them a moment to see it.';
  end if;
  if (select count(*) from public.waves w where w.from_user = me and w.created_at > now() - interval '1 day') >= 200 then
    raise exception 'That''s a lot of waving for one day. Try again tomorrow.';
  end if;
  return new;
end $$;

create trigger crankhog_wave_insert
  before insert on public.waves
  for each row execute function public.waves_before_insert();

/**
 * Waves to this rider after `p_since` (and in the last half hour), oldest
 * first, with the sender's name and avatar: what the app shows as they come
 * in. A rider a report holds back shows as "Rider".
 */
create function public.waves_since(p_since timestamptz)
returns table (id uuid, from_user uuid, display_name text, avatar jsonb, back boolean, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select w.id, w.from_user,
         case when public.held_back('rider', w.from_user) then 'Rider' else p.display_name end,
         p.avatar, w.back, w.created_at
  from public.waves w
  join public.profiles p on p.user_id = w.from_user
  where w.to_user = (select auth.uid())
    -- to the millisecond, as the app keeps times: the newest one seen doesn't come back
    and date_trunc('milliseconds', w.created_at) > greatest(p_since, now() - interval '30 minutes')
    and public.are_friends(w.from_user, w.to_user)
  order by w.created_at
  limit 20
$$;

revoke execute on function public.rider_avatar(uuid) from public, anon;
revoke execute on function public.waves_since(timestamptz) from public, anon;
revoke execute on function public.waves_before_insert() from public, anon, authenticated;
grant execute on function public.rider_avatar(uuid) to authenticated;
grant execute on function public.waves_since(timestamptz) to authenticated;
