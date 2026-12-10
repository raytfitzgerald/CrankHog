-- CrankHog crews, part four (December 2026): fixes from review, on top of
-- *_crew_races.sql and *_crew_race_lists.sql (both already on the hosted
-- project). It runs once over that schema, and again over itself.
--
-- - The database prices every bet itself. A leg is rebuilt from its checked
--   fields; odds are whole numbers from 100 to 5000 either way; an over/under
--   line is one on the rider's board, and every leg's odds are the fair price
--   from the riders' current lines, to the app's rounding step (the same normal
--   curves, and for the fastest bike split the same integral the app takes); a
--   parlay's odds are its legs' multiplied. A fastest bet goes on its own, and
--   never from a rider who is in the book themselves. A bet on yourself goes
--   person to person, never to the book: your own line is yours to set.
-- - The book (the bookie's money, matched without asking) pays $500 at most
--   on a bet and owes $1,000 at most on any one rider; past that a bet goes
--   person to person. Each bet stores the database's own fair price for its
--   legs, whatever the app asked.
-- - Lines move as the app moves them, and the database holds them to it
--   against the rider's anchor (crew_race_lines, kept through a card without
--   a line and through leaving and joining again): the line a week's move
--   set. Six days or more after it, a line may move a tenth from it, and that
--   sets a new anchor; before then, every line stays within a twentieth of it
--   and its spread within a quarter of the anchor's. A spread is always a
--   fiftieth to a sixth-ish (2 % to 16 %) of the centre. A change to what
--   lines ride on (day, kind, bunch, the bike course's points) makes every
--   older line stale, and the rider's next line sets a fresh anchor. A rider with taken
--   bets on them stays in the book and the race, keeps a line and keeps
--   sharing it, and is in the field at the gun with their last line.
-- - Once the race starts it's set: its day, start, kind and courses stay as
--   they are; nobody joins, leaves, stops sharing or puts up a new line; and
--   the field the book grades against is written down then (crew_race_field),
--   the same for every rider. Bets close at the start, or at the first result
--   if one comes in early; results go in from the start to a week after race
--   day, when a missing one counts as not starting. A race day is never in the
--   past when it's set, and its start is on it. The field is also written
--   down when a rider leaves the crew or is banned after the start, before
--   they've gone from it.
-- - A rider who leaves the crew drops out of its race: their card, hours and
--   result go from crew-mates' view, and nobody can bet on them.
-- - A rider joining from a device without the book (the iPhone) isn't put in
--   it: being in the book is its own choice (in_book).
-- - A smack board picture is readable only as it was when posted (not
--   replaced since), only as a JPEG of 2 MB or less; a report names its eTag.
--   my_crew_pictures lets a rider's app clear pictures whose posts are gone.
-- - The app's own lines on the smack board go up once each and count towards
--   a daily cap; settling up needs a taken bet between the two riders, for no
--   more than those bets could pay, and keeps blocked riders apart, as the
--   book does. The bookie's and the cancel functions take the book's lock.
-- - Reports: a rider's report carries only the coach's notes the reporter
--   could see; a race's report names its courses; held back or taken down, the
--   coach's take loses its note too, and course names go with the race's name.
-- - The race can't be cleared, taking its debts with it, for a month after
--   race day once bets were taken.

-- Tables -----------------------------------------------------------------------------------

-- when the field was written down: at the first look after the start (or a rider leaving the crew after it)
alter table public.crew_races add column if not exists field_closed_at timestamptz;
-- when the parts of the race a line rides on last changed (day, kind, bunch, bike course, heat): older lines are stale
alter table public.crew_races add column if not exists basis_at timestamptz;
-- each rider's last line in a race, and when it was set: kept through a card without a line and through leaving and
-- joining again, so every move is held to the weekly rule against it (save_race_card); the field at the gun takes it
-- for a rider named on a taken bet
create table if not exists public.crew_race_lines (
  race_id  uuid        not null references public.crew_races (id) on delete cascade,
  user_id  uuid        not null references public.profiles (user_id) on delete cascade,
  center_s integer     not null check (center_s between 60 and 172800),
  sigma_s  integer     not null check (sigma_s between 1 and 172800),
  set_at   timestamptz not null default now(),
  -- the anchor: the line a week's move (or the first line) set, which every line is held to until six days on
  anchor_center_s integer     check (anchor_center_s between 60 and 172800),
  anchor_sigma_s  integer     check (anchor_sigma_s between 1 and 172800),
  anchor_at       timestamptz,
  primary key (race_id, user_id)
);
-- (a local database that ran an earlier draft of this file has the table without the anchor)
alter table public.crew_race_lines add column if not exists anchor_center_s integer check (anchor_center_s between 60 and 172800);
alter table public.crew_race_lines add column if not exists anchor_sigma_s integer check (anchor_sigma_s between 1 and 172800);
alter table public.crew_race_lines add column if not exists anchor_at timestamptz;
update public.crew_race_lines set anchor_center_s = center_s, anchor_sigma_s = sigma_s, anchor_at = set_at where anchor_at is null;
alter table public.crew_race_lines alter column anchor_center_s set not null, alter column anchor_sigma_s set not null, alter column anchor_at set not null;

-- lines already up when this runs (hosted had races before it): each card's line becomes its rider's anchor, now, so
-- the first move after this is held to it like any other; its spread brought inside the band. Harmless on a database
-- with no races, and when run again (a rider who has a line keeps it). Everything is worked in numeric and clamped
-- before it's made an integer, so no number an early draft let in (any size at all) can stop the migration
insert into public.crew_race_lines (race_id, user_id, center_s, sigma_s, set_at, anchor_center_s, anchor_sigma_s, anchor_at)
  select y.race_id, y.user_id, y.c::integer, y.s::integer, now(), y.c::integer, y.s::integer, now()
  from (
    select x.race_id, x.user_id, x.c,
           least(greatest(coalesce(x.sn, 0), ceil(x.c * 0.02)), floor(x.c * 0.16)) as s
    from (
      select e.race_id, e.user_id,
             case when jsonb_typeof(e.card #> '{line,centerS}') = 'number' then round((e.card #>> '{line,centerS}')::numeric) end as c,
             case when jsonb_typeof(e.card #> '{line,sigmaS}') = 'number' then round((e.card #>> '{line,sigmaS}')::numeric) end as sn
      from public.crew_race_entries e
    ) x
    where x.c between 60 and 172800
  ) y
on conflict (race_id, user_id) do nothing;

alter table public.crew_race_lines enable row level security;
revoke all on public.crew_race_lines from public, anon, authenticated;

-- a rider's own lines, counted for the app's daily cap (crew_line)
create index if not exists crew_posts_author_time on public.crew_posts (author, created_at desc);

-- settling up has its own daily count, apart from bets
alter table public.community_limits drop constraint if exists community_limits_what_check;
alter table public.community_limits add constraint community_limits_what_check
  check (what in ('crew', 'crew_invite', 'challenge', 'challenge_invite', 'duel', 'cheer', 'gift', 'wave', 'crew_post', 'crew_bet', 'crew_race', 'crew_list', 'crew_square'));

/** As before, with settling up said plainly when there has been too much of it. */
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
      else 'That''s a lot of invitations for one day. Try again tomorrow.' end
      using errcode = '54000';
  end if;
  insert into public.community_limits (user_id, what, n) values (p_user, p_what, p_n);
end $$;

-- in the book: the rider's choice, apart from sharing their prediction (a device without the book never sets it)
alter table public.crew_race_entries add column if not exists in_book boolean not null default true;

-- a result is a split, or a did-not-finish or did-not-start without one (a null status with a time no longer passes)
alter table public.crew_race_entries drop constraint if exists crew_race_entries_check;
alter table public.crew_race_entries drop constraint if exists crew_race_entries_result_check;
alter table public.crew_race_entries add constraint crew_race_entries_result_check
  check ((result_status is null and result_s is null)
         or (result_status = 'finished' and result_s is not null)
         or (result_status in ('dnf', 'dns') and result_s is null));

-- the field the book grades against, written down when the race starts: everyone in the book then, with their line
create table if not exists public.crew_race_field (
  race_id  uuid    not null references public.crew_races (id) on delete cascade,
  user_id  uuid    not null references public.profiles (user_id) on delete cascade,
  center_s integer not null check (center_s between 60 and 172800),
  sigma_s  integer not null check (sigma_s between 1 and 172800),
  primary key (race_id, user_id)
);

alter table public.crew_race_field enable row level security;
revoke all on public.crew_race_field from public, anon, authenticated;

-- Pricing, as core/crew-race/odds.ts does it ------------------------------------------------

/** The standard normal CDF: Hart's algorithm 5666 as Graeme West gives it (core/crew-race/odds.ts normCdf). */
create or replace function public.crew_norm_cdf(z double precision) returns double precision
language plpgsql immutable set search_path = '' as $$
declare
  x double precision := abs(z);
  e double precision;
  tail double precision := 0;
begin
  if z is null then
    return null;
  end if;
  if x < 37 then
    e := exp(-x * x / 2);
    if x < 7.07106781186547 then
      tail := e * ((((((0.0352624965998911 * x + 0.700383064443688) * x + 6.37396220353165) * x + 33.912866078383) * x + 112.079291497871) * x + 221.213596169931) * x + 220.206867912376)
              / (((((((0.0883883476483184 * x + 1.75566716318264) * x + 16.064177579207) * x + 86.7807322029461) * x + 296.564248779674) * x + 637.333633378831) * x + 793.826512519948) * x + 440.413735824752);
    else
      tail := e / (x + 1 / (x + 2 / (x + 3 / (x + 4 / (x + 0.65))))) / 2.506628274631;
    end if;
  end if;
  return case when z > 0 then 1 - tail else tail end;
end $$;

/** Decimal odds (a $1 stake's return, stake included) from American odds. */
create or replace function public.crew_decimal(o numeric) returns double precision
language sql immutable set search_path = '' as $$
  select case when o > 0 then 1 + o / 100.0 else 1 + 100.0 / abs(o) end
$$;

/** The spacing of a rider's over/under lines, s (core/crew-race/odds.ts lineStepS). */
create or replace function public.crew_line_step(center double precision) returns integer
language sql immutable set search_path = '' as $$
  select case when center < 3600 then 60 when center < 7200 then 120 else 300 end
$$;

-- an earlier draft's loose band, no longer used
drop function if exists public.crew_near_price(numeric, double precision, double precision);

/**
 * Fair American odds for a chance, as core/crew-race/odds.ts americanFromProb gives them: rounded to the nearest 5,
 * never strictly between −100 and +100 (even money is +100), no longer than ±5000.
 */
create or replace function public.crew_american(p double precision) returns integer
language plpgsql immutable set search_path = '' as $$
declare
  raw double precision;
  o integer;
begin
  -- no chance to price is never a price
  if p is null or p = 'NaN'::double precision then
    raise exception 'That bet can''t be priced. Look again.';
  end if;
  if not p > 0 then
    return 5000;
  end if;
  if p >= 1 then
    return -5000;
  end if;
  raw := case when p >= 0.5 then -100 * p / (1 - p) else 100 * (1 - p) / p end;
  o := (sign(raw) * floor(abs(raw) / 5 + 0.5) * 5)::integer;
  if o = -100 then
    o := 100;
  end if;
  return least(5000, greatest(-5000, o));
end $$;

/**
 * A rider's chance of the fastest bike split among the book's field, as core/crew-race/odds.ts works it out: their
 * density times everyone else being slower, over their centre ± 6 sigma by Simpson's rule in 400 steps.
 */
create or replace function public.crew_fastest_chance(p_race uuid, p_rider uuid) returns double precision
language plpgsql stable security definer set search_path = '' as $$
declare
  rc double precision;
  rs double precision;
  centers double precision[];
  sigmas double precision[];
  h double precision;
  x double precision;
  z double precision;
  prod double precision;
  total double precision := 0;
  n integer;
  i integer;
  j integer;
begin
  select l.center_s, l.sigma_s into rc, rs from public.crew_book_line(p_race, p_rider) l;
  if rc is null then
    return 0;
  end if;
  select coalesce(array_agg(x2.center_s), '{}'), coalesce(array_agg(x2.sigma_s), '{}') into centers, sigmas
    from public.crew_race_entries e
    cross join lateral public.crew_book_line(p_race, e.user_id) x2
    where e.race_id = p_race and e.user_id <> p_rider and x2.center_s is not null;
  n := coalesce(array_length(centers, 1), 0);
  if n = 0 then
    return 1;
  end if;
  h := 12 * rs / 400;
  for i in 0..400 loop
    x := rc - 6 * rs + i * h;
    z := (x - rc) / rs;
    prod := exp(-z * z / 2) / (2.506628274631000502 * rs);
    for j in 1..n loop
      prod := prod * public.crew_norm_cdf((centers[j] - x) / sigmas[j]);
    end loop;
    total := total + prod * case when i = 0 or i = 400 then 1 when i % 2 = 1 then 4 else 2 end;
  end loop;
  return total * h / 3;
end $$;

/** A rider's line in the book now: in the race and the crew, sharing it, in the book, not out of Community, not stale. */
create or replace function public.crew_book_line(p_race uuid, p_user uuid, out center_s double precision, out sigma_s double precision)
language sql stable security definer set search_path = '' as $$
  -- the spread brought into the band the app keeps to (2 % to 16 % of the centre): a card from before the band is
  -- priced as if it were inside it, until its rider's app puts up a new one
  select x.c, greatest(least(x.s, x.c * 0.16), x.c * 0.02, 1)
  from public.crew_race_entries e
  -- read only when they're numbers of a sane size (an early draft took any card)
  cross join lateral (
    select case when jsonb_typeof(e.card #> '{line,centerS}') = 'number' and (e.card #>> '{line,centerS}')::numeric between 0 and 1e9
                then (e.card #>> '{line,centerS}')::double precision end as c,
           case when jsonb_typeof(e.card #> '{line,sigmaS}') = 'number' and (e.card #>> '{line,sigmaS}')::numeric between 0 and 1e9
                then (e.card #>> '{line,sigmaS}')::double precision end as s
  ) x
  join public.crew_races r on r.id = e.race_id
  left join public.crew_race_lines l on l.race_id = e.race_id and l.user_id = e.user_id
  where e.race_id = p_race and e.user_id = p_user and e.shares and e.in_book
    and public.in_crew(r.crew_id, p_user) and not public.is_banned(p_user)
    -- set since the race last changed what lines ride on (a line from before then is stale until the rider's app moves it)
    and (r.basis_at is null or l.set_at >= r.basis_at)
    and x.c is not null and x.s is not null
$$;

/** American odds from decimal odds, as core/crew-race/odds.ts americanFromDecimal gives them (whole numbers). */
create or replace function public.crew_american_from_decimal(d double precision) returns integer
language sql immutable set search_path = '' as $$
  select case when d >= 2 then floor((d - 1) * 100 + 0.5)::integer else -floor(100 / (d - 1) + 0.5)::integer end
$$;

-- priced once, inside crew_check_bet, so the check and the stored price are the same snapshot
drop function if exists public.crew_leg_chance(uuid, jsonb);

-- Bets -----------------------------------------------------------------------------------

-- the old check, which took a leg's odds as they came, and its draft that priced apart from the stored price
drop function if exists public.crew_bet_problem(uuid, jsonb, uuid, text, uuid);
drop function if exists public.crew_bet_problem(uuid, jsonb, integer, uuid, text, uuid, boolean);

/**
 * Why a bet can't stand, or null when it can (core/crew-race/book.ts checkBet says the same). Every leg is well formed
 * (whole odds from 100 to 5000 either way, an over/under on a whole second); every rider it names is in the book;
 * no rider twice; a fastest bike split goes on its own, never from a rider in the book; nobody is paid by their own
 * slow ride on a line that names them; a bet on yourself goes person to person, never to the book (your own line is
 * yours to set, so the book never takes it on); the bookie is in the crew and Community and not kept apart from the
 * bettor. Priced (placing a bet, not taking an offer someone placed earlier): an over/under is on the rider's board,
 * each leg's odds are the fair price from the current lines (to the nearest 5, as the app rounds), and the bet's odds
 * are its legs' multiplied. Priced, it also gives the bet as it's stored: each leg rebuilt from its checked fields at
 * the database's own price (the one just checked against: the function is stable, so it's one snapshot of the
 * lines), and the bet's odds from those.
 */
create or replace function public.crew_check_bet(p_race uuid, p_legs jsonb, p_odds integer, p_bettor uuid, p_via text, p_counter uuid, p_priced boolean,
                                                 out problem text, out priced_legs jsonb, out priced_odds integer)
language plpgsql stable security definer set search_path = '' as $$
declare
  leg jsonb;
  market text;
  side text;
  r uuid;
  o uuid;
  odds numeric;
  line_s numeric;
  rl record;
  ol record;
  fl record;
  p double precision;
  fair integer;
  named uuid[] := '{}';
  b uuid;
  b_status text;
  other_side uuid;
  n integer;
  dec double precision := 1;
  fair_dec double precision := 1;
  expected numeric;
  slack numeric;
begin
  priced_legs := '[]'::jsonb;
  if p_legs is null or jsonb_typeof(p_legs) is distinct from 'array' or jsonb_array_length(p_legs) not between 1 and 6 then
    problem := 'A bet has one to six legs.';
    return;
  end if;
  n := jsonb_array_length(p_legs);
  select x.bookie, x.bookie_status into b, b_status from public.crew_races x where x.id = p_race;
  if p_via = 'book' then
    if b is null or b_status is distinct from 'accepted' then
      problem := 'This crew has no bookie, so bets go person to person.';
      return;
    end if;
    if p_bettor = b then
      problem := 'The bookie bets person to person.';
      return;
    end if;
    if not public.in_crew((select x.crew_id from public.crew_races x where x.id = p_race), b) or public.is_banned(b) then
      problem := 'This crew has no bookie, so bets go person to person.';
      return;
    end if;
    if public.kept_apart(p_bettor, b) then
      problem := 'The bookie can''t take your bets. Offer it to the crew instead.';
      return;
    end if;
    for leg in select value from jsonb_array_elements(p_legs) loop
      if leg ->> 'rider' = p_bettor::text or leg ->> 'other' = p_bettor::text then
        problem := 'A bet on yourself goes person to person, not to the book.';
        return;
      end if;
    end loop;
    other_side := b;
  elsif p_via = 'offer' then
    other_side := p_counter;
  else
    problem := 'A bet goes to the bookie or to the crew.';
    return;
  end if;

  for leg in select value from jsonb_array_elements(p_legs) loop
    market := leg ->> 'market';
    if market is null or market not in ('ou', 'h2h', 'fastest')
       or coalesce(leg ->> 'rider', '') !~ '^[0-9a-f-]{36}$'
       or jsonb_typeof(leg -> 'odds') is distinct from 'number' then
      problem := 'One of those legs isn''t a bet the book offers.';
      return;
    end if;
    odds := (leg ->> 'odds')::numeric;
    if odds <> trunc(odds) or abs(odds) not between 100 and 5000 then
      problem := 'One of those legs isn''t a bet the book offers.';
      return;
    end if;
    r := (leg ->> 'rider')::uuid;
    o := null;
    side := leg ->> 'side';
    if market = 'ou' then
      if side is null or side not in ('under', 'over') or jsonb_typeof(leg -> 'lineS') is distinct from 'number' then
        problem := 'One of those legs isn''t a bet the book offers.';
        return;
      end if;
      line_s := (leg ->> 'lineS')::numeric;
      if line_s <> trunc(line_s) or line_s not between 60 and 172800 then
        problem := 'One of those legs isn''t a bet the book offers.';
        return;
      end if;
    elsif market = 'h2h' then
      if coalesce(leg ->> 'other', '') !~ '^[0-9a-f-]{36}$' then
        problem := 'One of those legs isn''t a bet the book offers.';
        return;
      end if;
      o := (leg ->> 'other')::uuid;
      if o = r then
        problem := 'A head to head is between two riders.';
        return;
      end if;
    elsif n > 1 then
      problem := 'A fastest bike split bet goes on its own, not in a parlay.';
      return;
    end if;
    select * into rl from public.crew_book_line(p_race, r);
    if rl.center_s is null then
      problem := 'One of those riders isn’t in the book.';
      return;
    end if;
    if o is not null then
      select * into ol from public.crew_book_line(p_race, o);
      if ol.center_s is null then
        problem := 'One of those riders isn’t in the book.';
        return;
      end if;
    end if;
    if r = any (named) or (o is not null and o = any (named)) then
      problem := 'Each leg of a parlay has to be about a different rider.';
      return;
    end if;
    named := named || r;
    if o is not null then
      named := named || o;
    end if;
    -- the bettor, paid by their own slow ride
    if (market = 'ou' and side = 'over' and r = p_bettor) or (market = 'h2h' and o = p_bettor) then
      problem := 'You can’t bet on yourself going slower.';
      return;
    end if;
    -- a rider in the book backing someone else to be fastest wins by riding slowly themselves
    if market = 'fastest' and (select x.center_s from public.crew_book_line(p_race, p_bettor) x) is not null then
      problem := 'You’re in the book yourself, so you can’t bet on who’s fastest.';
      return;
    end if;
    if p_priced then
      if market = 'ou' then
        if mod(line_s, public.crew_line_step(rl.center_s)) <> 0 or abs(line_s - rl.center_s) > greatest(3 * rl.sigma_s, public.crew_line_step(rl.center_s)) then
          problem := 'That line isn''t on the board any more. Look again.';
          return;
        end if;
        p := public.crew_norm_cdf((line_s - rl.center_s) / rl.sigma_s);
        if p < 0.03 or p > 0.97 then
          problem := 'That line isn''t on the board any more. Look again.';
          return;
        end if;
        if side = 'over' then
          p := 1 - p;
        end if;
      elsif market = 'h2h' then
        p := public.crew_norm_cdf((ol.center_s - rl.center_s) / sqrt(rl.sigma_s ^ 2 + ol.sigma_s ^ 2));
        if p < 0.03 or p > 0.97 then
          problem := 'That head to head isn''t on the board any more. Look again.';
          return;
        end if;
      else
        p := public.crew_fastest_chance(p_race, r);
        if p < 0.03 or p > 0.97 then
          problem := 'That rider isn''t on the fastest board any more. Look again.';
          return;
        end if;
      end if;
      -- the app's own price from the same curves, to the rounding step either way; and that price is the one stored
      fair := public.crew_american(p);
      if abs(odds - fair) > 5 then
        problem := 'The odds have moved. Look again.';
        return;
      end if;
      priced_legs := priced_legs || jsonb_build_array(case market
        when 'ou' then jsonb_build_object('market', 'ou', 'rider', r, 'side', side, 'lineS', line_s::integer, 'odds', fair)
        when 'h2h' then jsonb_build_object('market', 'h2h', 'rider', r, 'other', o, 'odds', fair)
        else jsonb_build_object('market', 'fastest', 'rider', r, 'odds', fair) end);
      fair_dec := fair_dec * public.crew_decimal(fair);
    end if;
    dec := dec * public.crew_decimal(odds);
  end loop;

  if p_odds is null or abs(p_odds) < 100 or abs(p_odds) > 100000 then
    problem := 'That pays more than the book takes. Take a leg off.';
    return;
  end if;
  if p_priced then
    expected := case when n = 1 then (p_legs -> 0 ->> 'odds')::numeric
                     when dec >= 2 then round((dec - 1) * 100)
                     else -round(100 / (dec - 1)) end;
    -- a parlay's price is rounded to whole numbers, which can land a point either way
    slack := case when n = 1 then 0 else 1 end;
    if abs(p_odds - expected) > slack then
      problem := 'The bet''s odds don''t match its legs. Look again.';
      return;
    end if;
  end if;

  if other_side is not null then
    if other_side = p_bettor then
      problem := 'You can’t take your own bet.';
      return;
    end if;
    for leg in select value from jsonb_array_elements(p_legs) loop
      if (leg ->> 'rider')::uuid = other_side and (leg ->> 'market' <> 'ou' or leg ->> 'side' = 'under') then
        problem := case when p_via = 'book' then 'That bet names the bookie, so it has to go person to person.'
                    else 'You can’t take a bet you’d win by riding slower.' end;
        return;
      end if;
    end loop;
  end if;
  if p_priced then
    priced_odds := case when n = 1 then (priced_legs -> 0 ->> 'odds')::integer else public.crew_american_from_decimal(fair_dec) end;
  end if;
  problem := null;
end $$;

/** Why a bet can't stand, or null (crew_check_bet without the priced bet). */
create or replace function public.crew_bet_problem(p_race uuid, p_legs jsonb, p_odds integer, p_bettor uuid, p_via text, p_counter uuid, p_priced boolean)
returns text
language sql stable security definer set search_path = '' as $$
  select x.problem from public.crew_check_bet(p_race, p_legs, p_odds, p_bettor, p_via, p_counter, p_priced) x
$$;

/** A bet's legs rebuilt from their checked fields only (after crew_bet_problem passed them). */
create or replace function public.crew_clean_legs(p_legs jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_agg(case l ->> 'market'
           when 'ou' then jsonb_build_object('market', 'ou', 'rider', l ->> 'rider', 'side', l ->> 'side', 'lineS', (l ->> 'lineS')::integer, 'odds', (l ->> 'odds')::integer)
           when 'h2h' then jsonb_build_object('market', 'h2h', 'rider', l ->> 'rider', 'other', l ->> 'other', 'odds', (l ->> 'odds')::integer)
           else jsonb_build_object('market', 'fastest', 'rider', l ->> 'rider', 'odds', (l ->> 'odds')::integer) end order by i)
  from jsonb_array_elements(p_legs) with ordinality as x(l, i)
$$;

/** Whether betting is closed: the race has started, or a result is in. */
create or replace function public.crew_betting_closed(p_race uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select now() >= r.starts_at or exists (select 1 from public.crew_race_entries e where e.race_id = r.id and e.result_status is not null)
  from public.crew_races r where r.id = p_race
$$;

/**
 * Places a bet before the race starts (and before any result): with the bookie (taken at once) or offered to the
 * crew. Priced by the database: the bettor's price is checked against the fair one from the riders' current lines
 * (crew_bet_problem), and the bet stores the database's own fair price for each leg, and their product, whatever the
 * app asked, so no rounding goes the bettor's way. The book (the bookie's money, matched without asking) pays $500 at
 * most on a bet and owes $1,000 at most on any one rider across its bets; past that, a bet goes person to person.
 * Play money, $1 to $100. It goes on the smack board.
 */
create or replace function public.place_bet(p_race uuid, p_via text, p_legs jsonb, p_odds integer, p_stake integer)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
  crew uuid := public.race_crew(p_race);
  problem text;
  legs jsonb;
  odds integer;
  wins numeric;
  named text;
  owed numeric;
  bet uuid;
  b uuid;
begin
  if p_stake is null or p_stake not between 1 and 100 then
    raise exception 'A bet is $1 to $100.';
  end if;
  -- counted before it's priced: a refused bet still counts, so pricing can't be asked for again and again
  perform public.count_towards_limit(me, 'crew_bet', 100);
  -- one at a time per race, so the bookie and the book's bets don't cross
  perform pg_advisory_xact_lock(hashtext('crankhog.book'), hashtext(p_race::text));
  if coalesce(public.crew_betting_closed(p_race), true) then
    raise exception 'Betting closed when the race started.';
  end if;
  -- checked and priced in one go: each leg's stored price is the one the app's was checked against
  select x.problem, x.priced_legs, x.priced_odds into problem, legs, odds
    from public.crew_check_bet(p_race, p_legs, p_odds, me, p_via, null, true) x;
  if problem is not null then
    raise exception '%', problem;
  end if;
  if p_via = 'book' then
    wins := p_stake * (public.crew_decimal(odds) - 1);
    if wins > 500 then
      raise exception 'The book pays $500 at most on a bet. Stake less, or offer it to the crew.';
    end if;
    -- what the book could owe on each rider this bet names, with it
    for named in select distinct v from jsonb_array_elements(legs) l, lateral (values (l ->> 'rider'), (l ->> 'other')) as n(v) where v is not null loop
      select coalesce(sum(x.stake * (public.crew_decimal(x.odds) - 1)), 0) into owed
        from public.crew_bets x
        where x.race_id = p_race and x.via = 'book'
          and exists (select 1 from jsonb_array_elements(x.legs) xl where xl ->> 'rider' = named or xl ->> 'other' = named);
      if owed + wins > 1000 then
        raise exception 'The book has taken all it will on one of those riders. Offer it to the crew.';
      end if;
    end loop;
  end if;
  select r.bookie into b from public.crew_races r where r.id = p_race;
  insert into public.crew_bets (race_id, bettor, counter, via, legs, odds, stake, taken_at)
    values (p_race, me, case when p_via = 'book' then b end, p_via, legs, odds, p_stake, case when p_via = 'book' then now() end)
    returning id into bet;
  perform public.crew_line(crew, me, 'bet', jsonb_build_object('race', p_race, 'bet', bet, 'via', p_via, 'legs', legs, 'odds', odds, 'stake', p_stake));
  return bet;
end $$;

/** Takes the other side of a crew-mate's offer, at its odds, before betting closes. */
create or replace function public.take_bet(p_bet uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
  b public.crew_bets;
  crew uuid;
  problem text;
begin
  select * into b from public.crew_bets where id = p_bet;
  if b.id is null then
    raise exception 'That bet isn''t there any more.';
  end if;
  crew := public.race_crew(b.race_id);
  perform pg_advisory_xact_lock(hashtext('crankhog.book'), hashtext(b.race_id::text));
  select * into b from public.crew_bets where id = p_bet;
  if b.id is null then
    raise exception 'That bet isn''t there any more.';
  end if;
  if b.via <> 'offer' or b.counter is not null then
    raise exception 'Someone took that bet already.';
  end if;
  if public.kept_apart(me, b.bettor) then
    raise exception 'That bet isn''t there any more.';
  end if;
  if coalesce(public.crew_betting_closed(b.race_id), true) then
    raise exception 'Betting closed when the race started.';
  end if;
  problem := public.crew_bet_problem(b.race_id, b.legs, b.odds, b.bettor, 'offer', me, false);
  if problem is not null then
    raise exception '%', problem;
  end if;
  update public.crew_bets set counter = me, taken_at = now() where id = p_bet;
  perform public.crew_line(crew, me, 'took', jsonb_build_object('race', b.race_id, 'bet', b.id, 'bettor', b.bettor, 'legs', b.legs, 'odds', b.odds, 'stake', b.stake));
end $$;

/** Withdraws an offer nobody has taken, under the book's lock so it can't cross a taker. */
create or replace function public.cancel_bet(p_bet uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
  race uuid;
begin
  select b.race_id into race from public.crew_bets b where b.id = p_bet and b.bettor = me;
  if race is null then
    return;
  end if;
  perform pg_advisory_xact_lock(hashtext('crankhog.book'), hashtext(race::text));
  delete from public.crew_bets where id = p_bet and bettor = me and counter is null;
end $$;

/**
 * Whoever is owed marks a crew-mate's debt from the race settled (paid outside the app), or takes the mark back. Only
 * for a crew-mate they have a taken bet with in this race, not kept apart, and for no more than those bets could pay.
 */
create or replace function public.mark_square(p_race uuid, p_payer uuid, p_amount numeric, p_on boolean)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
  crew uuid := public.race_crew(p_race);
  most numeric;
begin
  if not p_on then
    delete from public.crew_squares where race_id = p_race and payer = p_payer and payee = me;
    return;
  end if;
  if p_payer is null or p_payer = me or p_amount is null or p_amount <= 0 or not public.in_crew(crew, p_payer) or public.kept_apart(me, p_payer) then
    raise exception 'That isn''t a debt to settle.';
  end if;
  -- the most these two could owe each other: each bet's stake, or its winnings where they're more
  select sum(b.stake * greatest(1, b.odds / 100.0)) into most
    from public.crew_bets b
    where b.race_id = p_race and b.counter is not null
      and ((b.bettor = p_payer and b.counter = me) or (b.bettor = me and b.counter = p_payer));
  if most is null or p_amount > most then
    raise exception 'That isn''t a debt to settle.';
  end if;
  perform public.count_towards_limit(me, 'crew_square', 100);
  insert into public.crew_squares (race_id, payer, payee, amount) values (p_race, p_payer, me, round(p_amount, 2))
    on conflict (race_id, payer, payee) do update set amount = excluded.amount, at = now();
  perform public.crew_line(crew, me, 'square', jsonb_build_object('race', p_race, 'payer', p_payer, 'amount', round(p_amount, 2)));
end $$;

-- The smack board's app lines ----------------------------------------------------------------

/**
 * A line on the smack board about something a rider did: once each (the same line again, a flip back and forth, adds
 * nothing), and at most 200 a day per rider, quietly (what the rider did still happens).
 */
create or replace function public.crew_line(p_crew uuid, p_author uuid, p_kind text, p_data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.crew_posts p where p.crew_id = p_crew and p.author = p_author and p.kind = p_kind and p.data = p_data) then
    return;
  end if;
  if (select count(*) from public.crew_posts p where p.author = p_author and p.kind <> 'post' and p.created_at > now() - interval '1 day') >= 200 then
    return;
  end if;
  insert into public.crew_posts (crew_id, author, kind, data) values (p_crew, p_author, p_kind, p_data);
end $$;

-- The race -------------------------------------------------------------------------------

/**
 * Sets the crew's race (or changes it): whoever runs the crew. `p` has name, race_on (YYYY-MM-DD), starts_at, kind,
 * bunch, info, bike_course, run_course and swim_course; a key left out keeps what's there (a new race needs name,
 * race_on, starts_at and kind). A race day is never in the past (a day's grace for time zones), and once the race has
 * started its day, start, kind, bunch and courses stay as they are. A name the moderator took down can't come back.
 */
create or replace function public.set_crew_race(p_crew uuid, p jsonb)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
  r public.crew_races;
  race uuid;
begin
  if not exists (select 1 from public.crews c where c.id = p_crew and c.owner = me) then
    raise exception 'Only whoever runs the crew sets its race.';
  end if;
  if p ? 'race_on' and (p ->> 'race_on' is null or (p ->> 'race_on') !~ '^\d{4}-\d{2}-\d{2}$') then
    raise exception 'The race needs a day.';
  end if;
  -- a real calendar day, and a start that's a real time
  begin
    perform (p ->> 'race_on')::date, (p ->> 'starts_at')::timestamptz;
  exception when others then
    raise exception 'The race needs a real day and start.';
  end;
  select * into r from public.crew_races where crew_id = p_crew;
  if p ? 'race_on' and (r.id is null or (p ->> 'race_on')::date is distinct from r.race_on) and (p ->> 'race_on')::date < current_date - 1 then
    raise exception 'The race day has to be today or later.';
  end if;
  -- the start is on race day where the race is (a day either way for time zones), when either is being set
  if ((p ? 'starts_at' and (p ->> 'starts_at')::timestamptz is distinct from r.starts_at) or (p ? 'race_on' and (p ->> 'race_on')::date is distinct from r.race_on))
     and abs(coalesce((p ->> 'starts_at')::timestamptz, r.starts_at)::date - coalesce((p ->> 'race_on')::date, r.race_on)) > 1 then
    raise exception 'The start has to be on race day.';
  end if;
  if r.id is null then
    if coalesce(trim(p ->> 'name'), '') = '' or p ->> 'race_on' is null or p ->> 'starts_at' is null or p ->> 'kind' is null then
      raise exception 'A race needs a name, a day, a start and a kind.';
    end if;
    perform public.count_towards_limit(me, 'crew_race', 20);
    insert into public.crew_races (crew_id, name, race_on, starts_at, kind, bunch, info, bike_course, run_course, swim_course, set_by)
      values (p_crew, left(trim(p ->> 'name'), 80), (p ->> 'race_on')::date, (p ->> 'starts_at')::timestamptz, p ->> 'kind',
              coalesce((p ->> 'bunch')::boolean, false), p -> 'info', p -> 'bike_course', p -> 'run_course', p -> 'swim_course', me)
      returning id into race;
    return race;
  end if;
  if now() >= r.starts_at and (
       (p ? 'race_on' and (p ->> 'race_on')::date is distinct from r.race_on)
    or (p ? 'starts_at' and (p ->> 'starts_at')::timestamptz is distinct from r.starts_at)
    or (p ? 'kind' and p ->> 'kind' is distinct from r.kind)
    or (p ? 'bunch' and (p ->> 'bunch')::boolean is distinct from r.bunch)
    or (p ? 'bike_course' and nullif(p -> 'bike_course', 'null'::jsonb) is distinct from r.bike_course)
    or (p ? 'run_course' and nullif(p -> 'run_course', 'null'::jsonb) is distinct from r.run_course)
    or (p ? 'swim_course' and nullif(p -> 'swim_course', 'null'::jsonb) is distinct from r.swim_course)) then
    raise exception 'The race has started, so its day, start, kind and courses stay as they are.';
  end if;
  if p ? 'name' and coalesce(trim(p ->> 'name'), '') = '' then
    raise exception 'The race needs a name.';
  end if;
  if p ? 'name' and left(trim(p ->> 'name'), 80) <> r.name
     and exists (select 1 from public.reports x where x.kind = 'crew_race' and x.target_id = r.id and x.status = 'removed') then
    raise exception 'This race''s name was taken down for breaking the Community terms, so it stays as it is.';
  end if;
  update public.crew_races set
    name = case when p ? 'name' then left(trim(p ->> 'name'), 80) else name end,
    race_on = case when p ? 'race_on' then (p ->> 'race_on')::date else race_on end,
    starts_at = case when p ? 'starts_at' and p ->> 'starts_at' is not null then (p ->> 'starts_at')::timestamptz else starts_at end,
    kind = case when p ? 'kind' and p ->> 'kind' is not null then p ->> 'kind' else kind end,
    bunch = case when p ? 'bunch' then coalesce((p ->> 'bunch')::boolean, false) else bunch end,
    info = case when p ? 'info' then nullif(p -> 'info', 'null'::jsonb) else info end,
    bike_course = case when p ? 'bike_course' then nullif(p -> 'bike_course', 'null'::jsonb) else bike_course end,
    run_course = case when p ? 'run_course' then nullif(p -> 'run_course', 'null'::jsonb) else run_course end,
    swim_course = case when p ? 'swim_course' then nullif(p -> 'swim_course', 'null'::jsonb) else swim_course end,
    set_by = case when p ? 'name' or p ? 'info' or p ? 'bike_course' or p ? 'run_course' or p ? 'swim_course' then me else set_by end,
    -- what lines ride on (the app's raceBasis): a change makes every line set before it stale
    -- what lines ride on (the app's raceBasis): the day, the kind, a bunch, the bike course's points (not its name)
    basis_at = case when (p ? 'race_on' and (p ->> 'race_on')::date is distinct from r.race_on)
                      or (p ? 'kind' and p ->> 'kind' is distinct from r.kind)
                      or (p ? 'bunch' and coalesce((p ->> 'bunch')::boolean, false) is distinct from r.bunch)
                      or (p ? 'bike_course' and (nullif(p -> 'bike_course', 'null'::jsonb) -> 'pts') is distinct from (r.bike_course -> 'pts'))
                    then now() else basis_at end,
    updated_at = now()
  where id = r.id;
  return r.id;
end $$;

/**
 * Takes the crew's race away, with its entries, bets and settling up: whoever runs the crew. Not once bets were taken
 * and it has started, until a month after race day, so nobody's debts vanish before they could settle up.
 */
create or replace function public.clear_crew_race(p_crew uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
begin
  if not exists (select 1 from public.crews c where c.id = p_crew and c.owner = me) then
    raise exception 'Only whoever runs the crew sets its race.';
  end if;
  if exists (select 1 from public.crew_races r join public.crew_bets b on b.race_id = r.id
             where r.crew_id = p_crew and b.counter is not null and now() >= r.starts_at and current_date <= r.race_on + 30) then
    raise exception 'The race has bets on it, so it stays until a month after race day, for everyone to settle up.';
  end if;
  delete from public.crew_races where crew_id = p_crew;
end $$;

-- the race now says when what lines ride on last changed
drop function if exists public.crew_race(uuid);

/**
 * The crew's race, for a member: its name, facts and course names held back while reported (but from whoever set
 * them), and the bookie's name from anyone kept apart from them.
 */
create or replace function public.crew_race(p_crew uuid)
returns table (id uuid, name text, race_on date, starts_at timestamptz, kind text, bunch boolean, info jsonb,
               bike_course jsonb, run_course jsonb, swim_course jsonb, bookie uuid, bookie_status text, bookie_name text, set_by uuid, updated_at timestamptz,
               basis_at timestamptz, bets_taken boolean)
language sql stable security definer set search_path = '' as $$
  select r.id,
         case when h.held then 'Race' else r.name end,
         r.race_on, r.starts_at, r.kind, r.bunch,
         case when h.held then null else r.info end,
         case when h.held and r.bike_course is not null then jsonb_set(r.bike_course, '{name}', '"Bike course"') else r.bike_course end,
         case when h.held and r.run_course is not null then jsonb_set(r.run_course, '{name}', '"Run course"') else r.run_course end,
         case when h.held and r.swim_course is not null then jsonb_set(r.swim_course, '{name}', '"Swim course"') else r.swim_course end,
         r.bookie, r.bookie_status,
         (select case when public.held_back('rider', p.user_id) or (p.user_id <> (select auth.uid()) and public.kept_apart((select auth.uid()), p.user_id)) then 'Rider' else p.display_name end
            from public.profiles p where p.user_id = r.bookie),
         r.set_by, r.updated_at, r.basis_at,
         -- whether anyone took a bet: the race then stays a month (a device without the book needs only this)
         exists (select 1 from public.crew_bets b where b.race_id = r.id and b.counter is not null)
  from public.crew_races r
  cross join lateral (select r.set_by is distinct from (select auth.uid()) and (public.held_back('crew_race', r.id) or public.under_review('crew_race', r.id)) as held) h
  where r.crew_id = p_crew and public.in_crew(p_crew, (select auth.uid())) and not public.is_banned((select auth.uid()))
$$;

-- joining now says whether the rider is in the book too
drop function if exists public.join_crew_race(uuid, boolean);

/**
 * Joins the crew's race (or changes how): sharing the prediction or not, and in the book or not (a device without
 * the book never puts a rider in it). Not once the race has started.
 */
create or replace function public.join_crew_race(p_race uuid, p_shares boolean, p_in_book boolean)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
  crew uuid := public.race_crew(p_race);
  made boolean;
begin
  if now() >= (select r.starts_at from public.crew_races r where r.id = p_race) then
    raise exception 'The race has started, so the field is set.';
  end if;
  if not (coalesce(p_shares, false) and coalesce(p_in_book, false))
     and exists (select 1 from public.crew_race_entries e where e.race_id = p_race and e.user_id = me and e.shares and e.in_book)
     and public.crew_named_on_bets(p_race, me) then
    raise exception 'There are bets on you, so you stay in the book until the race.';
  end if;
  insert into public.crew_race_entries (race_id, user_id, shares, in_book) values (p_race, me, coalesce(p_shares, false), coalesce(p_in_book, false))
    on conflict (race_id, user_id) do update set shares = excluded.shares, in_book = excluded.in_book
    returning (xmax = 0) into made;
  if made then
    perform public.crew_line(crew, me, 'joined', jsonb_build_object('race', p_race));
  end if;
end $$;

/** Leaves the race, before it starts (once it has, a rider is in it until it's over), and not while bets name them. */
create or replace function public.leave_crew_race(p_race uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
begin
  if now() >= (select r.starts_at from public.crew_races r where r.id = p_race) then
    raise exception 'The race has started, so you''re in it until it''s over.';
  end if;
  if public.crew_named_on_bets(p_race, me) then
    raise exception 'There are bets on you, so you stay in the race.';
  end if;
  delete from public.crew_race_entries where race_id = p_race and user_id = me;
end $$;

/** Whether taken bets name this rider in this race: then they stay in the book and the race until the start. */
create or replace function public.crew_named_on_bets(p_race uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.crew_bets b where b.race_id = p_race and b.counter is not null
                   and exists (select 1 from jsonb_array_elements(b.legs) l where l ->> 'rider' = p_user::text or l ->> 'other' = p_user::text))
$$;

/**
 * This rider's card (src/core/crew-race/card.ts), from their own device, and whether the crew sees it: before the
 * start. A line moves as the app moves it, and the database holds it to that against the rider's anchor
 * (crew_race_lines, which a card without a line, or leaving and joining again, never clears): six days or more after
 * the anchor was set, a line may be a tenth from it, and sets a new anchor; before then every line is within a
 * twentieth of it (the coach's take), its spread within a quarter of the anchor's. A spread is always 2 % to 16 % of
 * the centre. The first line, or the first since the race changed what lines ride on, can be anything else (and sets
 * the anchor). With taken bets naming them, a rider can't stop sharing or put up a card without a line.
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

/**
 * Writes the field down the first time anyone looks after the start: everyone in the book then (and in the crew), with
 * their line.
 * Nothing about the race or its entries can change after the start, so this is the field as it was at the gun.
 */
create or replace function public.crew_close_field(p_race uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.crew_races set field_closed_at = now() where id = p_race and field_closed_at is null and now() >= starts_at;
  if found then
    insert into public.crew_race_field (race_id, user_id, center_s, sigma_s)
      select e.race_id, e.user_id,
             least(greatest(round((e.card #>> '{line,centerS}')::numeric), 60), 172800)::integer,
             least(greatest(round((e.card #>> '{line,sigmaS}')::numeric), 1), 172800)::integer
      from public.crew_race_entries e
      join public.crew_races r on r.id = e.race_id
      where e.race_id = p_race and e.shares and e.in_book
        -- still in the crew and in Community at the gun (a rider who leaves after it stays in the field)
        and public.in_crew(r.crew_id, e.user_id) and not public.is_banned(e.user_id)
        and jsonb_typeof(e.card #> '{line,centerS}') = 'number' and jsonb_typeof(e.card #> '{line,sigmaS}') = 'number'
    on conflict do nothing;
    -- and every rider a taken bet names, with their last line, whatever they did since (a bet on them stands)
    insert into public.crew_race_field (race_id, user_id, center_s, sigma_s)
      select l.race_id, l.user_id, l.center_s, l.sigma_s
      from public.crew_race_lines l
      where l.race_id = p_race and public.crew_named_on_bets(p_race, l.user_id)
    on conflict do nothing;
  end if;
end $$;

/** Closes the field of every started race in a crew a rider is leaving, before they've gone (crew_members). */
create or replace function public.crew_member_leaving() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  race uuid;
begin
  -- not while the crew itself, or the rider's whole account, is being deleted: nothing is left to grade then
  if not exists (select 1 from public.crews c where c.id = old.crew_id) or not exists (select 1 from public.profiles p where p.user_id = old.user_id) then
    return old;
  end if;
  for race in select r.id from public.crew_races r where r.crew_id = old.crew_id and now() >= r.starts_at and r.field_closed_at is null loop
    perform public.crew_close_field(race);
  end loop;
  return old;
end $$;

drop trigger if exists crew_member_leaving on public.crew_members;
create trigger crew_member_leaving before delete on public.crew_members
  for each row execute function public.crew_member_leaving();

/** Closes the field of every started race a rider is in, before a ban takes them out of it (community_bans). */
create or replace function public.crew_rider_banned() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  race uuid;
begin
  for race in select r.id from public.crew_races r join public.crew_race_entries e on e.race_id = r.id
              where e.user_id = new.user_id and now() >= r.starts_at and r.field_closed_at is null loop
    perform public.crew_close_field(race);
  end loop;
  return new;
end $$;

drop trigger if exists crew_rider_banned on public.community_bans;
create trigger crew_rider_banned before insert on public.community_bans
  for each row execute function public.crew_rider_banned();

/**
 * The field the book grades against, the same for everyone in the crew (riders' ids, lines and results, and nothing
 * else): before the start, everyone in the book now; from the start, the field written down then.
 */
create or replace function public.crew_race_field(p_race uuid)
returns table (user_id uuid, center_s integer, sigma_s integer, result_status text, result_s integer, closed boolean)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  me uuid := public.crew_me();
  crew uuid := public.race_crew(p_race);
begin
  perform public.crew_close_field(p_race);
  if exists (select 1 from public.crew_races r where r.id = p_race and r.field_closed_at is not null) then
    return query
      select f.user_id, f.center_s, f.sigma_s, e.result_status, e.result_s, true
      from public.crew_race_field f
      left join public.crew_race_entries e on e.race_id = f.race_id and e.user_id = f.user_id
      where f.race_id = p_race;
  else
    return query
      select e.user_id, round(x.center_s)::integer, round(x.sigma_s)::integer, e.result_status, e.result_s, false
      from public.crew_race_entries e
      cross join lateral public.crew_book_line(p_race, e.user_id) x
      where e.race_id = p_race and x.center_s is not null;
  end if;
end $$;

/**
 * This rider's bike split (or that they didn't finish or start), from the start to a week after race day, when a
 * missing one counts as not starting. The first one, and any change, goes on the smack board.
 */
create or replace function public.save_race_result(p_race uuid, p_status text, p_seconds integer)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
  crew uuid := public.race_crew(p_race);
  r public.crew_races;
  was public.crew_race_entries;
begin
  select * into r from public.crew_races x where x.id = p_race;
  if now() < r.starts_at or current_date > r.race_on + 7 then
    raise exception 'Results go in from the start to a week after race day.';
  end if;
  if p_status is null or p_status not in ('finished', 'dnf', 'dns') or (p_status = 'finished') <> (p_seconds is not null) then
    raise exception 'A result is a bike split, or that you didn''t finish or start.';
  end if;
  perform public.crew_close_field(p_race);
  select * into was from public.crew_race_entries where race_id = p_race and user_id = me;
  if was.user_id is null then
    raise exception 'You''re not in that race.';
  end if;
  if was.result_status is not distinct from p_status and was.result_s is not distinct from p_seconds then
    return;
  end if;
  update public.crew_race_entries set result_status = p_status, result_s = p_seconds, result_at = now() where race_id = p_race and user_id = me;
  perform public.crew_line(crew, me, 'result', jsonb_build_object('race', p_race, 'status', p_status, 'seconds', p_seconds, 'changed', was.result_status is not null));
end $$;

-- the entries now say who's in the book
drop function if exists public.crew_race_entries(uuid);

/**
 * Who's in the race, with their name, photo and avatar (as on the crew board), and their card when they share it.
 * Riders who have left the crew drop out; anyone kept apart from the rider asking is left out; a rider a report holds
 * back shows as "Rider", with no photo, avatar or coach's notes.
 */
create or replace function public.crew_race_entries(p_race uuid)
returns table (user_id uuid, display_name text, photo text, avatar jsonb, shares boolean, in_book boolean, card jsonb,
               result_status text, result_s integer, joined_at timestamptz, anchor_center_s integer, anchor_sigma_s integer, anchor_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select e.user_id,
         case when e.user_id <> (select auth.uid()) and public.held_back('rider', e.user_id) then 'Rider' else p.display_name end,
         case when e.user_id <> (select auth.uid()) and public.held_back('rider', e.user_id) then null else p.photo end,
         case when e.user_id <> (select auth.uid()) and public.held_back('rider', e.user_id) then null else p.avatar end,
         e.shares, e.in_book,
         case when e.user_id = (select auth.uid()) then e.card
              when not e.shares then null
              when public.held_back('rider', e.user_id) then e.card #- '{line,note}' #- '{coach,note}'
              else e.card end,
         e.result_status, e.result_s, e.joined_at,
         -- the rider's own anchor, which save_race_card holds their lines to (through a card with no line, and leaving
         -- and joining again), unless the race changed since
         case when e.user_id = (select auth.uid()) then l.anchor_center_s end,
         case when e.user_id = (select auth.uid()) then l.anchor_sigma_s end,
         case when e.user_id = (select auth.uid()) then l.anchor_at end
  from public.crew_race_entries e
  join public.crew_races r on r.id = e.race_id
  join public.profiles p on p.user_id = e.user_id
  left join public.crew_race_lines l on l.race_id = e.race_id and l.user_id = e.user_id and (r.basis_at is null or l.anchor_at >= r.basis_at)
  where e.race_id = p_race
    and public.in_crew(r.crew_id, (select auth.uid()))
    and public.in_crew(r.crew_id, e.user_id)
    and not public.is_banned((select auth.uid()))
    and not public.is_banned(e.user_id)
    and (e.user_id = (select auth.uid()) or not public.kept_apart((select auth.uid()), e.user_id))
  order by e.joined_at
$$;

/**
 * The hours everyone in the race rode each UTC week, from their shared rides as the crew board counts them, for the
 * twelve weeks up to the race (or up to this week while it's further off than that). Totals over whole UTC weeks, the
 * same for friends and crew-mates who aren't, so nothing narrows down to one ride; riders who have left the crew drop
 * out. A race day is never set in the past, so the weeks are always the ones before a race.
 */
create or replace function public.crew_race_hours(p_race uuid)
returns table (user_id uuid, week date, moving_s double precision)
language sql stable security definer set search_path = '' as $$
  with r as (
    select x.id, x.crew_id, date_trunc('week', least(x.race_on::timestamp, now() at time zone 'UTC')) as last_week
    from public.crew_races x
    where x.id = p_race and public.in_crew(x.crew_id, (select auth.uid())) and not public.is_banned((select auth.uid()))
  )
  select e.user_id, w.week::date,
         public.ride_total(e.user_id, 'time', w.week at time zone 'UTC', (w.week + interval '7 days') at time zone 'UTC')
  from r
  join public.crew_race_entries e on e.race_id = r.id
  cross join lateral generate_series(r.last_week - interval '11 weeks', r.last_week, interval '1 week') as w(week)
  where not public.is_banned(e.user_id)
    and public.in_crew(r.crew_id, e.user_id)
    and (e.user_id = (select auth.uid()) or not public.kept_apart((select auth.uid()), e.user_id))
  order by e.user_id, w.week
$$;

-- The bookie, under the book's lock -----------------------------------------------------------------

/** Whoever runs the crew asks a member to run the book (themselves: at once). Not once the book has bets. */
create or replace function public.ask_bookie(p_race uuid, p_user uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
  crew uuid := public.race_crew(p_race);
begin
  if not exists (select 1 from public.crews c where c.id = crew and c.owner = me) then
    raise exception 'Only whoever runs the crew picks the bookie.';
  end if;
  perform pg_advisory_xact_lock(hashtext('crankhog.book'), hashtext(p_race::text));
  if p_user is null or not public.in_crew(crew, p_user) or (p_user <> me and public.kept_apart(me, p_user)) then
    raise exception 'The bookie has to be in the crew.';
  end if;
  if exists (select 1 from public.crew_bets b where b.race_id = p_race and b.via = 'book') then
    raise exception 'The book has bets on it, so the bookie stays until the race is over.';
  end if;
  update public.crew_races set bookie = p_user, bookie_status = case when p_user = me then 'accepted' else 'asked' end where id = p_race;
  if p_user = me then
    perform public.crew_line(crew, me, 'bookie', jsonb_build_object('race', p_race));
  end if;
end $$;

/** The rider asked says yes (and runs the book) or no. */
create or replace function public.answer_bookie(p_race uuid, p_accept boolean)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
  crew uuid := public.race_crew(p_race);
begin
  perform pg_advisory_xact_lock(hashtext('crankhog.book'), hashtext(p_race::text));
  if not exists (select 1 from public.crew_races r where r.id = p_race and r.bookie = me and r.bookie_status = 'asked') then
    return;
  end if;
  if p_accept then
    update public.crew_races set bookie_status = 'accepted' where id = p_race;
    perform public.crew_line(crew, me, 'bookie', jsonb_build_object('race', p_race));
  else
    update public.crew_races set bookie = null, bookie_status = null where id = p_race;
  end if;
end $$;

/** No bookie any more (asked by whoever runs the crew, or the bookie): not once the book has bets. */
create or replace function public.drop_bookie(p_race uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
  crew uuid := public.race_crew(p_race);
begin
  if not exists (select 1 from public.crew_races r join public.crews c on c.id = r.crew_id where r.id = p_race and (c.owner = me or r.bookie = me)) then
    raise exception 'Only whoever runs the crew, or the bookie, can do that.';
  end if;
  perform pg_advisory_xact_lock(hashtext('crankhog.book'), hashtext(p_race::text));
  if exists (select 1 from public.crew_bets b where b.race_id = p_race and b.via = 'book') then
    raise exception 'The book has bets on it, so the bookie stays until the race is over.';
  end if;
  update public.crew_races set bookie = null, bookie_status = null where id = p_race;
end $$;

-- The lists: counted under a lock ------------------------------------------------------------------

/**
 * Adds a line to the race week list or the packing list: whoever runs the crew adds it for everyone at once; anyone
 * else asks, and it waits (seen by them and the owner) until the owner adds it or says no. The app refuses a listed
 * word. Sixty lines a list, ten asks waiting per rider, forty a day, counted under a lock.
 */
create or replace function public.add_race_list_item(p_race uuid, p_list text, p_slot text, p_body text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
  crew uuid := public.race_crew(p_race);
  owner boolean := public.runs_race_crew(p_race, me);
  words text := btrim(coalesce(p_body, ''));
  made uuid;
begin
  -- one at a time per race, so two asks at once can't both squeeze under the caps
  perform pg_advisory_xact_lock(hashtext('crankhog.lists'), hashtext(p_race::text));
  if p_list is null or p_list not in ('week', 'pack') then
    raise exception 'That list isn''t there.';
  end if;
  if char_length(words) not between 1 and 120 then
    raise exception 'Keep it to 120 characters.';
  end if;
  if (select count(*) from public.crew_race_list_items i where i.race_id = p_race and i.list = p_list) >= 60 then
    raise exception 'That list is full.';
  end if;
  if not owner and (select count(*) from public.crew_race_list_items i where i.race_id = p_race and i.author = me and i.status = 'asked') >= 10 then
    raise exception 'You''ve asked for ten things already. Wait for an answer first.';
  end if;
  perform public.count_towards_limit(me, 'crew_list', 40);
  insert into public.crew_race_list_items (race_id, list, slot, body, author, status)
    values (p_race, p_list, p_slot, words, me, case when owner then 'added' else 'asked' end)
    returning id into made;
  return made;
end $$;

-- Smack board pictures ---------------------------------------------------------------------

-- the policy goes first, then the old check it used
drop policy if exists crankhog_crew_read_pictures on storage.objects;
drop function if exists public.crew_picture_visible(text);

/**
 * A smack board picture may be read by the crew while its post is there and not held back, as it was when posted (not
 * replaced since: a picture goes up just before its post), and only as a JPEG of 2 MB or less.
 */
create or replace function public.crew_picture_visible(p_name text, p_updated timestamptz, p_meta jsonb) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(p_meta ->> 'mimetype', '') = 'image/jpeg'
     and coalesce((p_meta ->> 'size')::bigint, 0) between 1 and 2000000
     and exists (
       select 1 from public.crew_posts p
       where p.picture = p_name
         and p_updated <= p.created_at + interval '2 minutes'
         and public.in_crew(p.crew_id, (select auth.uid()))
         and (p.author = (select auth.uid()) or (not public.held_back('crew_post', p.id) and not public.kept_apart((select auth.uid()), p.author)))
     )
$$;

create policy crankhog_crew_read_pictures on storage.objects
  for select to authenticated
  using (bucket_id = 'crankhog' and name like '%/crew/%' and public.crew_picture_visible(name, updated_at, metadata));

/** This rider's pictures whose posts are still up: their app clears the rest from their folder. */
create or replace function public.my_crew_pictures()
returns setof text
language sql stable security definer set search_path = '' as $$
  select p.picture from public.crew_posts p where p.author = (select auth.uid()) and p.picture is not null
$$;

-- Reports ------------------------------------------------------------------------------------

/**
 * As before (*_crew_race_lists.sql), and: a smack board post's report names its picture's eTag, a race's names its
 * courses, and a rider's carries only the coach's notes the reporter could see.
 */
create or replace function public.reports_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  owner uuid;
  body text;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  new.reporter := me;
  new.status := 'open';
  new.created_at := now();
  new.resolved_at := null;
  -- one at a time per reporter, so the daily limit holds
  perform pg_advisory_xact_lock(hashtext('crankhog.reports'), hashtext(me::text));
  if exists (select 1 from public.reports where reporter = me and kind = new.kind and target_id = new.target_id and status = 'open') then
    return null;
  end if;
  if (select count(*) from public.reports where reporter = me and created_at > now() - interval '1 day') >= 30 then
    raise exception 'That''s a lot of reports for one day. Email crankhogapp@gmail.com instead.';
  end if;

  if new.kind = 'ride' then
    select a.user_id, 'Ride: ' || a.name || coalesce(E'\nNotes: ' || (a.detail ->> 'notes'), '')
        || coalesce(E'\nCoach shout-out: ' || (a.extras #>> '{shoutout,text}'), '')
      into owner, body
      from public.activities a
      where a.id = new.target_id and public.are_friends(me, a.user_id);
  elsif new.kind = 'comment' then
    select c.user_id, c.body
      into owner, body
      from public.comments c
      join public.activities a on a.id = c.activity_id
      where c.id = new.target_id and public.are_friends(me, a.user_id);
  elsif new.kind = 'cheer' then
    select c.from_user, 'Cheer: ' || c.body
      into owner, body
      from public.cheers c
      where c.id = new.target_id and c.to_user = me;
  elsif new.kind = 'gift' then
    -- the description, step names and cues are in the file, and the ride shows and speaks them
    select g.from_user, 'Gifted workout: ' || g.name || coalesce(E'\nNote: ' || g.note, '')
        || coalesce(E'\nThe workout file (its first 1,500 characters):\n' || left(g.workout ->> 'zwo', 1500), '')
      into owner, body
      from public.gifts g
      where g.id = new.target_id and g.to_user = me;
  elsif new.kind = 'crew' then
    select c.owner, 'Crew name: ' || c.name
      into owner, body
      from public.crews c
      where c.id = new.target_id and public.in_crew(c.id, me, true);
  elsif new.kind = 'challenge' then
    select c.owner, 'Challenge name: ' || c.title
      into owner, body
      from public.custom_challenges c
      where c.id = new.target_id and public.in_challenge(c.id, me, true);
  elsif new.kind = 'crew_post' then
    -- the picture's path: the moderator opens it in the Storage browser
    -- the picture's path and eTag: the moderator opens it in the Storage browser, and a picture swapped since is a new report
    select p.author, 'Smack board post: ' || coalesce(p.body, '(no words)') || coalesce(E'\nSticker: ' || p.sticker, '')
        || coalesce(E'\nPicture: crankhog/' || p.picture
                    || coalesce(' (eTag ' || (select o.metadata ->> 'eTag' from storage.objects o where o.bucket_id = 'crankhog' and o.name = p.picture) || ')', ''), '')
      into owner, body
      from public.crew_posts p
      where p.id = new.target_id and p.kind = 'post' and public.in_crew(p.crew_id, me);
  elsif new.kind = 'crew_race' then
    select r.set_by, 'Crew race: ' || r.name || coalesce(E'\nRace facts: ' || left(r.info::text, 1500), '')
        || coalesce(E'\nCourses: ' || nullif(concat_ws(' / ', r.swim_course ->> 'name', r.bike_course ->> 'name', r.run_course ->> 'name'), ''), '')
      into owner, body
      from public.crew_races r
      where r.id = new.target_id and public.in_crew(r.crew_id, me);
  elsif new.kind = 'crew_list_item' then
    select i.author, case i.list when 'week' then 'Race week list: ' else 'Packing list: ' end || i.body
      into owner, body
      from public.crew_race_list_items i
      join public.crew_races r on r.id = i.race_id
      where i.id = new.target_id and public.in_crew(r.crew_id, me);
  else
    -- a friend, a request either way, someone you blocked, someone whose comment you can see, or a crew-mate
    -- the photo's fingerprint, so a new photo isn't taken for the one the moderator already found fine
    select p.user_id, 'Name: ' || p.display_name || case when p.photo is not null then E'\nPhoto: yes (' || left(md5(p.photo), 8) || ')' else E'\nPhoto: none' end
        || coalesce(E'\nStatus: ' || p.status, '') || coalesce(E'\nRace: ' || (p.card #>> '{race,name}'), '')
        || coalesce(E'\nCoach: ' || (p.card #>> '{coach,name}'), '')
        -- only the notes the reporter could see: shared cards in races of their own crews
        || coalesce(E'\nCoach''s notes on their race lines: '
                    || (select string_agg(concat_ws(' / ', e.card #>> '{line,note}', e.card #>> '{coach,note}'), ' / ')
                          from public.crew_race_entries e join public.crew_races cr on cr.id = e.race_id
                          where e.user_id = p.user_id and e.shares and public.in_crew(cr.crew_id, me)
                            and public.in_crew(cr.crew_id, p.user_id) and not public.held_back('rider', p.user_id)
                            and coalesce(e.card #>> '{line,note}', e.card #>> '{coach,note}') is not null), '')
      into owner, body
      from public.profiles p
      where p.user_id = new.target_id
        and (
          exists (select 1 from public.friendships f where (f.requester = me and f.addressee = p.user_id) or (f.requester = p.user_id and f.addressee = me))
          or exists (select 1 from public.blocks b where b.blocker = me and b.blocked = p.user_id)
          or exists (select 1 from public.comments c join public.activities a on a.id = c.activity_id
                     where c.user_id = p.user_id and public.are_friends(me, a.user_id))
          or exists (select 1 from public.crew_members x join public.crew_members y on y.crew_id = x.crew_id
                     where x.user_id = me and y.user_id = p.user_id)
          or exists (select 1 from public.custom_challenge_members x join public.custom_challenge_members y on y.challenge_id = x.challenge_id
                     where x.user_id = me and y.user_id = p.user_id)
        );
  end if;
  if owner is null or owner = me then
    raise exception 'That isn''t there to report any more.';
  end if;
  -- only now, once it's something this rider can see: already taken down for good needs no new report
  if exists (select 1 from public.reports where kind = new.kind and target_id = new.target_id and status = 'removed') then
    return null;
  end if;
  -- the moderator already found this, as it is now, fine
  if exists (select 1 from public.reports where reporter = me and kind = new.kind and target_id = new.target_id
               and status = 'dismissed' and content = left(body, 2000)) then
    return null;
  end if;
  new.rider := owner;
  new.content := left(body, 2000);
  return new;
end $$;

/**
 * As before (*_crew_race_lists.sql), and: a crew race taken down loses its course names too, and a rider taken down
 * the coach's take's note as well as their lines' notes.
 */
create or replace function public.moderate(p_report uuid, p_action text)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  r public.reports;
begin
  select * into r from public.reports where id = p_report;
  if not found then
    return 'No report with that id.';
  end if;
  if p_action not in ('remove', 'dismiss', 'ban') then
    raise exception 'The action is remove, dismiss or ban.';
  end if;
  if p_action = 'dismiss' then
    update public.reports set status = 'dismissed', resolved_at = now()
      where kind = r.kind and target_id = r.target_id and status <> 'dismissed';
    return 'Dismissed: it shows again.';
  end if;
  if r.kind = 'comment' then
    delete from public.comments where id = r.target_id;
  elsif r.kind = 'cheer' then
    delete from public.cheers where id = r.target_id;
  elsif r.kind = 'gift' then
    delete from public.gifts where id = r.target_id;
  elsif r.kind = 'crew' then
    update public.crews set name = 'Crew' where id = r.target_id;
  elsif r.kind = 'challenge' then
    update public.custom_challenges set title = 'Challenge' where id = r.target_id;
  elsif r.kind = 'crew_post' then
    delete from public.crew_posts where id = r.target_id;
  elsif r.kind = 'crew_race' then
    update public.crew_races set name = 'Race', info = null,
      bike_course = case when bike_course is null then null else jsonb_set(bike_course, '{name}', '"Bike course"') end,
      run_course = case when run_course is null then null else jsonb_set(run_course, '{name}', '"Run course"') end,
      swim_course = case when swim_course is null then null else jsonb_set(swim_course, '{name}', '"Swim course"') end
      where id = r.target_id;
  elsif r.kind = 'crew_list_item' then
    delete from public.crew_race_list_items where id = r.target_id;
  elsif r.kind = 'rider' then
    update public.profiles set display_name = 'Rider', photo = null, status = null, card = card - 'race' - 'coach' - 'wrapped' where user_id = r.rider;
    update public.crew_race_entries set card = card #- '{line,note}' #- '{coach,note}' where user_id = r.rider and card is not null;
  end if;
  -- it stays down, even if an earlier report of it was dismissed; a crew or challenge shows again under its plain name
  update public.reports
    set status = 'removed', resolved_at = now()
    where kind = r.kind and target_id = r.target_id and status <> 'removed';
  if p_action = 'ban' and r.rider is not null then
    perform public.ban_rider(r.rider, 'report ' || r.id);
    return 'Taken down, and the rider is out of Community.';
  end if;
  return 'Taken down.';
end $$;

-- Who may call what --------------------------------------------------------------------------

revoke execute on function public.crew_norm_cdf(double precision) from public, anon, authenticated;
revoke execute on function public.crew_decimal(numeric) from public, anon, authenticated;
revoke execute on function public.crew_american(double precision) from public, anon, authenticated;
revoke execute on function public.crew_fastest_chance(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.crew_member_leaving() from public, anon, authenticated;
revoke execute on function public.crew_named_on_bets(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.crew_american_from_decimal(double precision) from public, anon, authenticated;
revoke execute on function public.crew_check_bet(uuid, jsonb, integer, uuid, text, uuid, boolean) from public, anon, authenticated;
revoke execute on function public.crew_rider_banned() from public, anon, authenticated;
revoke execute on function public.crew_line_step(double precision) from public, anon, authenticated;
revoke execute on function public.crew_book_line(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.crew_bet_problem(uuid, jsonb, integer, uuid, text, uuid, boolean) from public, anon, authenticated;
revoke execute on function public.crew_clean_legs(jsonb) from public, anon, authenticated;
revoke execute on function public.crew_betting_closed(uuid) from public, anon, authenticated;
revoke execute on function public.crew_close_field(uuid) from public, anon, authenticated;
revoke execute on function public.crew_line(uuid, uuid, text, jsonb) from public, anon, authenticated;
-- the Storage policy calls it as the rider
revoke execute on function public.crew_picture_visible(text, timestamptz, jsonb) from public, anon;
grant execute on function public.crew_picture_visible(text, timestamptz, jsonb) to authenticated;

revoke execute on function public.place_bet(uuid, text, jsonb, integer, integer) from public, anon;
revoke execute on function public.take_bet(uuid) from public, anon;
revoke execute on function public.cancel_bet(uuid) from public, anon;
revoke execute on function public.mark_square(uuid, uuid, numeric, boolean) from public, anon;
revoke execute on function public.set_crew_race(uuid, jsonb) from public, anon;
revoke execute on function public.clear_crew_race(uuid) from public, anon;
revoke execute on function public.crew_race(uuid) from public, anon;
revoke execute on function public.join_crew_race(uuid, boolean, boolean) from public, anon;
revoke execute on function public.leave_crew_race(uuid) from public, anon;
revoke execute on function public.save_race_card(uuid, jsonb, boolean) from public, anon;
revoke execute on function public.crew_race_field(uuid) from public, anon;
revoke execute on function public.save_race_result(uuid, text, integer) from public, anon;
revoke execute on function public.crew_race_entries(uuid) from public, anon;
revoke execute on function public.crew_race_hours(uuid) from public, anon;
revoke execute on function public.ask_bookie(uuid, uuid) from public, anon;
revoke execute on function public.answer_bookie(uuid, boolean) from public, anon;
revoke execute on function public.drop_bookie(uuid) from public, anon;
revoke execute on function public.add_race_list_item(uuid, text, text, text) from public, anon;
revoke execute on function public.my_crew_pictures() from public, anon;

grant execute on function public.place_bet(uuid, text, jsonb, integer, integer) to authenticated;
grant execute on function public.take_bet(uuid) to authenticated;
grant execute on function public.cancel_bet(uuid) to authenticated;
grant execute on function public.mark_square(uuid, uuid, numeric, boolean) to authenticated;
grant execute on function public.set_crew_race(uuid, jsonb) to authenticated;
grant execute on function public.clear_crew_race(uuid) to authenticated;
grant execute on function public.crew_race(uuid) to authenticated;
grant execute on function public.join_crew_race(uuid, boolean, boolean) to authenticated;
grant execute on function public.leave_crew_race(uuid) to authenticated;
grant execute on function public.save_race_card(uuid, jsonb, boolean) to authenticated;
grant execute on function public.crew_race_field(uuid) to authenticated;
grant execute on function public.save_race_result(uuid, text, integer) to authenticated;
grant execute on function public.crew_race_entries(uuid) to authenticated;
grant execute on function public.crew_race_hours(uuid) to authenticated;
grant execute on function public.ask_bookie(uuid, uuid) to authenticated;
grant execute on function public.answer_bookie(uuid, boolean) to authenticated;
grant execute on function public.drop_bookie(uuid) to authenticated;
grant execute on function public.add_race_list_item(uuid, text, text, text) to authenticated;
grant execute on function public.my_crew_pictures() to authenticated;
