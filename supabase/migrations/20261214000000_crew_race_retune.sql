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
-- - Cards say which line model set them (card.ts LINE_MODEL). A card from an
--   older model than the one up is left out, by save_race_card as by
--   retune_race_line: an older app rebuilds a card in its own shape (without
--   the model, the races that tuned it, its recalculated weeks) and puts it
--   back at least daily, which a newer app would take for a change of races
--   and retune, every day. Now the older app's card is simply not taken.
-- Run once over the schema; it can run again safely.

/** The line model a card says set it (card.ts LINE_MODEL); a card from before models were written down is model 1. */
create or replace function public.crew_card_model(p_card jsonb) returns integer
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(p_card -> 'model') = 'number' and (p_card ->> 'model')::numeric between 1 and 1000
              then floor((p_card ->> 'model')::numeric)::integer else 1 end
$$;

/**
 * save_race_card as the review fixes left it (20261212020000), with the line model check added.
 */
create or replace function public.save_race_card(p_race uuid, p_card jsonb, p_shares boolean)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
  r public.crew_races;
  e public.crew_race_entries;
  last public.crew_race_lines;
  new_c numeric;
  new_s numeric;
  fresh boolean;
  weekly boolean;
  move_anchor boolean;
begin
  select * into r from public.crew_races x where x.id = p_race;
  if now() >= r.starts_at then
    raise exception 'The race has started, so lines stay as they are.';
  end if;
  select * into e from public.crew_race_entries x where x.race_id = p_race and x.user_id = me;
  if e.user_id is null then
    return;
  end if;
  -- a card from an older line model than the one up (an older app, rebuilding the card in its own shape) leaves both
  -- as they are: an older device never sets a newer model's line again, nor strips what the newer one keeps
  if public.crew_card_model(e.card) > public.crew_card_model(p_card) then
    return;
  end if;
  new_c := case when jsonb_typeof(p_card #> '{line,centerS}') = 'number' then round((p_card #>> '{line,centerS}')::numeric) end;
  new_s := case when jsonb_typeof(p_card #> '{line,sigmaS}') = 'number' then round((p_card #>> '{line,sigmaS}')::numeric) end;
  if (p_shares is false or new_c is null) and public.crew_named_on_bets(p_race, me) then
    raise exception 'There are bets on you, so you stay in the book until the race.';
  end if;
  if new_c is not null then
    if new_c not between 60 and 172800 or new_s is null or new_s not between 1 and 172800 then
      raise exception 'That line isn''t one the app sets.';
    end if;
    -- a spread the app gives: 2 % to 16 % of the centre (the whole second either way for its rounding)
    if new_s < new_c * 0.02 - 0.5 or new_s > new_c * 0.16 + 0.5 then
      raise exception 'That line isn''t one the app sets.';
    end if;
    select * into last from public.crew_race_lines l where l.race_id = p_race and l.user_id = me;
    -- the same race as the anchor: held to it (a little grace on the six days for the save's own lag and the clock)
    fresh := last.user_id is null or (r.basis_at is not null and last.anchor_at < r.basis_at);
    weekly := not fresh and now() - last.anchor_at >= interval '6 days' - interval '1 hour';
    if not fresh then
      if abs(new_c - last.anchor_center_s) > last.anchor_center_s * (case when weekly then 0.10 else 0.05 end) + 0.5 then
        raise exception 'A line moves by a tenth at most in a week, and by the coach''s take in between.';
      end if;
      if not weekly and (new_s < last.anchor_sigma_s * 0.75 - 0.5 or new_s > last.anchor_sigma_s * 1.25 + 0.5) then
        raise exception 'A line''s spread moves by a quarter at most in a week.';
      end if;
    end if;
    -- a first line, the first since the race changed, and a week's move set the anchor; a line in between doesn't
    move_anchor := fresh or (weekly and (new_c <> last.anchor_center_s or new_s <> last.anchor_sigma_s));
    if move_anchor or new_c <> last.center_s or new_s <> last.sigma_s then
      insert into public.crew_race_lines (race_id, user_id, center_s, sigma_s, set_at, anchor_center_s, anchor_sigma_s, anchor_at)
        values (p_race, me, new_c, new_s, now(), new_c, new_s, now())
        on conflict (race_id, user_id) do update set center_s = excluded.center_s, sigma_s = excluded.sigma_s, set_at = excluded.set_at,
          anchor_center_s = case when move_anchor then excluded.anchor_center_s else public.crew_race_lines.anchor_center_s end,
          anchor_sigma_s = case when move_anchor then excluded.anchor_sigma_s else public.crew_race_lines.anchor_sigma_s end,
          anchor_at = case when move_anchor then excluded.anchor_at else public.crew_race_lines.anchor_at end;
    end if;
  end if;
  update public.crew_race_entries set card = p_card, shares = coalesce(p_shares, shares) where race_id = p_race and user_id = me;
end $$;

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
  if public.crew_card_model(e.card) > public.crew_card_model(p_card) then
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

revoke execute on function public.crew_card_model(jsonb) from public, anon, authenticated;
revoke execute on function public.save_race_card(uuid, jsonb, boolean) from public, anon;
grant execute on function public.save_race_card(uuid, jsonb, boolean) to authenticated;
revoke execute on function public.retune_race_line(uuid, jsonb, boolean) from public, anon;
grant execute on function public.retune_race_line(uuid, jsonb, boolean) to authenticated;
