-- CrankHog community, part three's fixes (December 2026), from review, after
-- *_avatars_and_waves.sql was already on the hosted project, which never
-- changes. Every function the app calls keeps its signature, so the app works
-- the same before and after this runs.
--
-- - Waves: riders may read and send them, and nothing else. The table had
--   Supabase's default grants (every privilege, signed out too), and a sender
--   could delete their own waves, which handed back the 20-second gap and the
--   day's allowance. Nobody deletes a wave now; the day's 200 are counted in
--   community_limits, like duels and crews.
-- - Cheers and sent workouts: deleting one handed back the day's allowance
--   (sent_today counts the rows still there). They're counted in
--   community_limits too, so a delete gives nothing back.
-- - Waves are kept two days, everyone's: any wave sent clears the old ones.

-- What the daily limits count ---------------------------------------------------------------

alter table public.community_limits drop constraint community_limits_what_check;
alter table public.community_limits add constraint community_limits_what_check
  check (what in ('crew', 'crew_invite', 'challenge', 'challenge_invite', 'duel', 'cheer', 'gift', 'wave'));

/** As before, with cheers, sent workouts and waves, each said plainly when there have been too many. */
create or replace function public.count_towards_limit(p_user uuid, p_what text, p_cap integer, p_n integer default 1)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_n <= 0 then
    return;
  end if;
  -- one at a time per rider, so two at once can't both squeeze under the cap
  perform pg_advisory_xact_lock(hashtext('crankhog.limits'), hashtext(p_user::text));
  delete from public.community_limits where user_id = p_user and at < now() - interval '2 days';
  if coalesce((select sum(l.n) from public.community_limits l where l.user_id = p_user and l.what = p_what and l.at > now() - interval '1 day'), 0) + p_n > p_cap then
    raise exception '%', case p_what
      when 'crew' then 'You''ve started ten crews today. Try again tomorrow.'
      when 'challenge' then 'You''ve set ten challenges today. Try again tomorrow.'
      when 'duel' then 'You''ve started ten duels today. Try again tomorrow.'
      when 'cheer' then 'That''s a lot of cheers for one day. Try again tomorrow.'
      when 'gift' then 'That''s a lot of workouts sent for one day. Try again tomorrow.'
      when 'wave' then 'That''s a lot of waving for one day. Try again tomorrow.'
      else 'That''s a lot of invitations for one day. Try again tomorrow.' end
      using errcode = '54000';
  end if;
  insert into public.community_limits (user_id, what, n) values (p_user, p_what, p_n);
end $$;

-- Cheers and sent workouts ------------------------------------------------------------------

/** As before, but the day's cheers and workouts are counted where a delete can't take them back. */
create or replace function public.sends_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  new.created_at := now();
  if me is null or new.from_user is distinct from me then
    return new;
  end if;
  if tg_table_name = 'cheers' then
    perform public.count_towards_limit(me, 'cheer', 30);
  elsif tg_table_name = 'gifts' then
    perform public.count_towards_limit(me, 'gift', 20);
  end if;
  return new;
end $$;

-- Waves -------------------------------------------------------------------------------------

revoke all on public.waves from public, anon, authenticated;
grant select, insert on public.waves to authenticated;
drop policy waves_delete on public.waves;

create index waves_at on public.waves (created_at);

/**
 * As before (the database's clock, one at a time per sender, one to the same
 * friend every 20 seconds), with the day's 200 counted in community_limits,
 * and everyone's waves from before yesterday cleared.
 */
create or replace function public.waves_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  new.created_at := now();
  if me is null or new.from_user is distinct from me then
    return new;
  end if;
  perform pg_advisory_xact_lock(hashtext('crankhog.waves'), hashtext(me::text));
  delete from public.waves w where w.created_at < now() - interval '2 days';
  if exists (select 1 from public.waves w where w.from_user = me and w.to_user = new.to_user and w.created_at > now() - interval '20 seconds') then
    raise exception 'You just waved. Give them a moment to see it.';
  end if;
  perform public.count_towards_limit(me, 'wave', 200);
  return new;
end $$;
