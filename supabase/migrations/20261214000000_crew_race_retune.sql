-- CrankHog crews, part six (December 2026): a line tuned to the rider's own past races.
--
-- - A rider's device tunes their line to their own past races
--   (src/core/crew-race/calibrate.ts): a few races found in their rides, or
--   added by hand, can move it a long way at once (connecting intervals.icu,
--   say). save_race_card holds every line to the week's band around its
--   anchor; retune_race_line takes the card the device sends when the races
--   that tune its line have changed, at any distance from the anchor, and
--   makes that line the new anchor. Ray's call (2026-12-10): no further guards
--   for now, it's a friendly game with no real money in the app. Nothing
--   moves after the start, as ever, and a rider a taken bet names still
--   can't stop sharing or put up a card without a line.
-- Run once over the schema; it can run again safely.

create or replace function public.retune_race_line(p_race uuid, p_card jsonb, p_shares boolean)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
  r public.crew_races;
  e public.crew_race_entries;
  new_c numeric;
  new_s numeric;
begin
  select * into r from public.crew_races x where x.id = p_race;
  if r.id is null then
    return;
  end if;
  if now() >= r.starts_at then
    raise exception 'The race has started, so lines stay as they are.';
  end if;
  select * into e from public.crew_race_entries x where x.race_id = p_race and x.user_id = me;
  if e.user_id is null then
    return;
  end if;
  new_c := case when jsonb_typeof(p_card #> '{line,centerS}') = 'number' then round((p_card #>> '{line,centerS}')::numeric) end;
  new_s := case when jsonb_typeof(p_card #> '{line,sigmaS}') = 'number' then round((p_card #>> '{line,sigmaS}')::numeric) end;
  if p_shares is false and public.crew_named_on_bets(p_race, me) then
    raise exception 'There are bets on you, so you stay in the book until the race.';
  end if;
  -- a retune is a line: the same line the app sets, as save_race_card checks it
  if new_c is null or new_c not between 60 and 172800 or new_s is null or new_s not between 1 and 172800
     or new_s < new_c * 0.02 - 0.5 or new_s > new_c * 0.16 + 0.5 then
    raise exception 'That line isn''t one the app sets.';
  end if;
  insert into public.crew_race_lines (race_id, user_id, center_s, sigma_s, set_at, anchor_center_s, anchor_sigma_s, anchor_at)
    values (p_race, me, new_c, new_s, now(), new_c, new_s, now())
    on conflict (race_id, user_id) do update set center_s = excluded.center_s, sigma_s = excluded.sigma_s, set_at = excluded.set_at,
      anchor_center_s = excluded.anchor_center_s, anchor_sigma_s = excluded.anchor_sigma_s, anchor_at = excluded.anchor_at;
  update public.crew_race_entries set card = p_card, shares = coalesce(p_shares, shares) where race_id = p_race and user_id = me;
end $$;

revoke execute on function public.retune_race_line(uuid, jsonb, boolean) from public, anon;
grant execute on function public.retune_race_line(uuid, jsonb, boolean) to authenticated;
