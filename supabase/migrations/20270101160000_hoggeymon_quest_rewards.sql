-- Hoggeymon side quest rewards (pet-battles branch; Ray, 26 December 2026: "yes, and give some good XP for finishing
-- them"). A finished quest pays Hogbucks and Hog balls once an account; finishing all eight pays more. The amounts are
-- core/battles/hub/quest-rewards.ts's, which a test keeps in step with this table. XP is the app's (the pen), never here.
-- A quest's progress lives in the rider's synced kv, which the database can't read, so the claim is the app's word: it
-- pays only an account that has had a CrankHog ride paid (every quest ends in real riding), each quest once, and the
-- badge only once every quest has paid. Run once over the schema; it can run again safely.

create table if not exists public.hoggeymon_quest_rewards (
  quest    text    primary key check (quest ~ '^[a-z0-9.]{1,64}$'),
  hogbucks integer not null check (hogbucks between 0 and 5000),
  balls    integer not null check (balls between 0 and 20)
);
alter table public.hoggeymon_quest_rewards enable row level security;
revoke all on public.hoggeymon_quest_rewards from public, anon, authenticated;

insert into public.hoggeymon_quest_rewards (quest, hogbucks, balls) values
  ('quest.town.geese', 150, 2),
  ('quest.quay.lamp', 200, 2),
  ('quest.millbrook.wheel', 300, 2),
  ('quest.fern.ring', 200, 3),
  ('quest.crag.lamps', 200, 3),
  ('quest.saltpan.yacht', 250, 3),
  ('quest.peak.stove', 250, 4),
  ('quest.sky.bell', 300, 5),
  ('all', 1000, 5)
on conflict (quest) do update set hogbucks = excluded.hogbucks, balls = excluded.balls;

/**
 * Pays a finished quest's Hogbucks and Hog balls, once. Returns what it paid, or nulls when it had paid already.
 * 'all' is the badge, paid once every other quest has been.
 */
create or replace function public.hoggeymon_quest_reward(p_quest text)
returns table (hogbucks integer, balls integer)
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  r public.hoggeymon_quest_rewards;
  v_ref text := 'quest:' || coalesce(p_quest, '');
begin
  if me is null then raise exception 'Sign in first.'; end if;
  select * into r from public.hoggeymon_quest_rewards q where q.quest = p_quest;
  if r.quest is null then raise exception 'That isn''t a quest.'; end if;
  if not public.hogbucks_rode_here(me) then raise exception 'Quests pay once you''ve had a ride paid.'; end if;
  perform public.hogbucks_lock(array[me]);
  perform public.hogbucks_wallet(me);
  if p_quest = 'all' and exists (
    select 1 from public.hoggeymon_quest_rewards q
     where q.quest <> 'all' and not exists (select 1 from public.hogbucks_ledger l where l.user_id = me and l.ref = 'quest:' || q.quest)
  ) then
    raise exception 'Finish every quest first.';
  end if;
  insert into public.hogbucks_ledger (user_id, kind, amount, earned, dated, ref, detail)
    values (me, 'side', r.hogbucks, false, now(), v_ref, jsonb_build_object('quest', p_quest, 'balls', r.balls))
    on conflict (user_id, ref) do nothing;
  if not found then
    return query select null::integer, null::integer;
    return;
  end if;
  perform public.hogbucks_pay_owed(me, r.hogbucks, now(), v_ref);
  if r.balls > 0 then
    insert into public.hogbucks_owned (user_id, item, uses) values (me, 'hog-ball', r.balls)
      on conflict (user_id, item) do update set uses = public.hogbucks_owned.uses + excluded.uses;
  end if;
  return query select r.hogbucks, r.balls;
end $$;

revoke execute on function public.hoggeymon_quest_reward(text) from public, anon;
grant execute on function public.hoggeymon_quest_reward(text) to authenticated;
