-- Friend bouts asked under battle rules older than 5 (stats grow by level, 25 December 2026) can't be played out by
-- an app that has the new rules: the same turns would come out differently on each phone. They're closed for both
-- riders with no result (status 'cancelled', ended 'old_rules'), nobody wins, loses, tires or moves in the ratings, and
-- either rider can close one still open (core/battles/match.ts BATTLE_RULES). Safe to run again.

alter table public.pet_bouts drop constraint if exists pet_bouts_ended_check;
alter table public.pet_bouts add constraint pet_bouts_ended_check check (ended in ('won', 'timeout', 'resigned', 'old_rules'));

create or replace function public.pet_bout_retire(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.pet_bouts set status = 'cancelled', ended = 'old_rules', updated_at = now()
  where id = p_id and (a = auth.uid() or b = auth.uid()) and status in ('asked', 'on') and rules < 5;
end $$;
revoke all on function public.pet_bout_retire(uuid) from public, anon;
grant execute on function public.pet_bout_retire(uuid) to authenticated;

update public.pet_bouts set status = 'cancelled', ended = 'old_rules', updated_at = now()
where status in ('asked', 'on') and rules < 5;
