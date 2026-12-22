-- Pet battles, step 5 (pet-battles branch): live bouts on the bike, in the live hall. A live bout is on a clock of
-- 210 s a turn (core/battles/match.ts LIVE_TURN_S: 30 s easy, 15 s to pick, up to two minutes to ride the move), and
-- a move ridden live carries how it was ridden: its Clean (0.5 to 1.15), whether it was Overcooked, and the seconds
-- under the floor (0 to 120). These are the rider's app's word, as everything in a friendly bout is; both apps
-- replay the same turns, so they agree on the winner. Run once over the schema; it can run again safely.

alter table public.pet_bouts drop constraint if exists pet_bouts_turn_s_check;
alter table public.pet_bouts add constraint pet_bouts_turn_s_check check (turn_s in (60, 210, 3600, 86400));

create or replace function public.pet_turn_ok(t jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(t) = 'object' and octet_length(t::text) < 200 and case t ->> 'kind'
    when 'rest' then true
    when 'move' then jsonb_typeof(t -> 'moveId') = 'string'
      and (t -> 'clean' is null or (jsonb_typeof(t -> 'clean') = 'number' and (t ->> 'clean')::numeric between 0.5 and 1.15))
      and (t -> 'under' is null or (jsonb_typeof(t -> 'under') = 'number' and (t ->> 'under')::numeric between 0 and 120))
      and (t -> 'overcooked' is null or jsonb_typeof(t -> 'overcooked') = 'boolean')
    when 'swap' then jsonb_typeof(t -> 'to') = 'number' and (t ->> 'to') in ('0', '1', '2')
    else false end
$$;

create or replace function public.pet_bout_ask(p_friend uuid, p_team jsonb, p_ranked boolean default false, p_turn_s integer default 86400) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); new_id uuid;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  if not public.pet_team_ok(p_team) then raise exception 'Pick three pets.'; end if;
  if p_friend = me or not public.are_friends(me, p_friend) or public.kept_apart(me, p_friend)
     or public.is_banned(me) or public.is_banned(p_friend) then
    raise exception 'You can only fight a friend.';
  end if;
  if p_turn_s not in (60, 210, 3600, 86400) then raise exception 'That isn''t a clock.'; end if;
  if (select count(*) from public.pet_bouts where a = me and status = 'asked') >= 10 then
    raise exception 'Ten bouts are already waiting on an answer.';
  end if;
  if (select count(*) from public.pet_bouts where a = me and created_at > now() - interval '1 day') >= 20 then
    raise exception 'That''s twenty bouts today.';
  end if;
  insert into public.pet_bouts (a, b, a_team, ranked, turn_s) values (me, p_friend, p_team, coalesce(p_ranked, false), p_turn_s) returning id into new_id;
  return new_id;
end $$;
