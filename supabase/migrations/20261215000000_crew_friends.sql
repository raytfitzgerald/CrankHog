-- CrankHog crews, part six (December 2026): crew-mates add each other as friends.
--
-- - Anyone in a crew can ask anyone else in it to be friends with one tap,
--   without their email or friend code (ask_crewmate). Both have to be in the
--   crew (not just asked in), and nobody kept apart from the other (a block
--   either way, a ban) can ask. It's the same request as add_friend: the other
--   rider says yes or no under Community → Friends, and until then nothing new
--   is shared. One that had already asked this rider becomes a friendship.
-- - my_crewmates() lists the crew-mates this rider isn't friends with and
--   hasn't asked (or been asked by) yet, with the crews they share, for the
--   Friends tab. Names a report holds back show as "Rider", with no photo, as
--   on the crew board.
-- - Fifty new requests a day this way (friend_ask in community_limits), so
--   joining crews by code can't become a way to ask everyone.
-- Run once over the schema; it can run again safely.

alter table public.community_limits drop constraint if exists community_limits_what_check;
alter table public.community_limits add constraint community_limits_what_check
  check (what in ('crew', 'crew_invite', 'challenge', 'challenge_invite', 'duel', 'cheer', 'gift', 'wave', 'crew_post', 'crew_bet', 'crew_race', 'crew_list', 'crew_square', 'crew_join', 'friend_ask'));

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
      when 'crew_post' then 'That''s a lot of posts for one day. Try again tomorrow.'
      when 'crew_bet' then 'That''s a lot of bets for one day. Try again tomorrow.'
      when 'crew_race' then 'That''s a lot of races set for one day. Try again tomorrow.'
      when 'crew_list' then 'That''s a lot added to the lists for one day. Try again tomorrow.'
      when 'crew_square' then 'That''s a lot of settling up for one day. Try again tomorrow.'
      when 'crew_join' then 'That''s a lot of crew codes tried for one day. Try again tomorrow.'
      when 'friend_ask' then 'That''s a lot of friend requests for one day. Try again tomorrow.'
      else 'That''s a lot of invitations for one day. Try again tomorrow.' end
      using errcode = '54000';
  end if;
  insert into public.community_limits (user_id, what, n) values (p_user, p_what, p_n);
end $$;

/** True when two riders are both in some crew (not just asked in). */
create or replace function public.share_a_crew(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.crew_members x
    join public.crew_members y on y.crew_id = x.crew_id
    where x.user_id = a and x.status = 'member'
      and y.user_id = b and y.status = 'member'
  )
$$;

/**
 * Asks a crew-mate to be friends, by who they are rather than their email or
 * code. The same answers as add_friend: 'not_found' for anyone this rider
 * isn't in a crew with, or is kept apart from, so it says nothing about who
 * exists.
 */
create or replace function public.ask_crewmate(p_other uuid)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  existing public.friendships;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles where user_id = me) then
    return 'no_profile';
  end if;
  if public.is_banned(me) then
    return 'banned';
  end if;
  if p_other is null then
    return 'not_found';
  end if;
  if p_other = me then
    return 'self';
  end if;
  if not public.share_a_crew(me, p_other) then
    return 'not_found';
  end if;
  if exists (select 1 from public.blocks where blocker = me and blocked = p_other) then
    return 'blocked';
  end if;
  if public.kept_apart(me, p_other) then
    return 'not_found';
  end if;
  -- one ask at a time per pair, so two crew-mates tapping at once make one friendship, not a refused second row
  perform pg_advisory_xact_lock(hashtext('crankhog.friend'), hashtext(least(me, p_other)::text || greatest(me, p_other)::text));
  select * into existing from public.friendships f
    where (f.requester = me and f.addressee = p_other) or (f.requester = p_other and f.addressee = me);
  if found then
    if existing.status = 'accepted' then
      return 'already';
    end if;
    if existing.requester = p_other then
      update public.friendships set status = 'accepted', accepted_at = now()
        where requester = p_other and addressee = me;
      return 'accepted';
    end if;
    return 'pending';
  end if;
  -- only a new request counts: saying yes to one, or asking again, never does; one made at the same moment by
  -- add_friend (which doesn't take the lock) wins, and this one reads as already asked, counting nothing
  begin
    perform public.count_towards_limit(me, 'friend_ask', 50);
    insert into public.friendships (requester, addressee) values (me, p_other);
  exception when unique_violation then
    return 'pending';
  end;
  return 'requested';
end $$;

/** Crew-mates this rider has no friendship or request with either way, and the crews they share. */
create or replace function public.my_crewmates()
returns table (user_id uuid, display_name text, photo text, crew_ids uuid[])
language sql stable security definer set search_path = '' as $$
  select p.user_id,
         case when public.held_back('rider', p.user_id) then 'Rider' else p.display_name end,
         case when public.held_back('rider', p.user_id) then null else p.photo end,
         array_agg(distinct x.crew_id order by x.crew_id)
  from public.crew_members x
  join public.crew_members y on y.crew_id = x.crew_id and y.status = 'member'
  join public.profiles p on p.user_id = y.user_id
  where x.user_id = (select auth.uid()) and x.status = 'member'
    and y.user_id <> (select auth.uid())
    and not public.is_banned(y.user_id)
    and not public.kept_apart((select auth.uid()), y.user_id)
    and not exists (
      select 1 from public.friendships f
      where (f.requester = (select auth.uid()) and f.addressee = y.user_id)
         or (f.requester = y.user_id and f.addressee = (select auth.uid()))
    )
  group by p.user_id, p.display_name, p.photo
  order by 2
$$;

revoke execute on function public.share_a_crew(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.ask_crewmate(uuid) from public, anon;
revoke execute on function public.my_crewmates() from public, anon;
grant execute on function public.ask_crewmate(uuid) to authenticated;
grant execute on function public.my_crewmates() to authenticated;
