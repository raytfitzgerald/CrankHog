-- CrankHog Hogbucks (December 2026): pets that grow with every treat.
--
-- - Each treat makes the pet the rider has with them a little bigger, from its
--   size today at 0 to four times it at 50, when it's full and wears a crown
--   (core/wardrobe/pet-growth.ts draws it; Ray's design). Each pet keeps its own
--   count, a row of hogbucks_pet_fed, held to 0..50.
-- - hogbucks_feed_pet(pet, key) gives the pet a treat: one the rider has
--   (hogbucks_owned `pet-treat`), or one bought first at the list's price
--   (hogbucks_buy, with all its refusals), spent once per tap like any use.
--   A full pet is refused before anything is bought or spent. No daily limit
--   (Ray's call).
-- - hogbucks_diet_pet(pet, key) puts it on a diet: one treat's size off, free,
--   once per tap, never below 0, and nothing comes back (getting the size back
--   takes another treat; Ray's design).
-- - The counts come back with the piggy bank (hogbucks_me's `pet_fed`).
-- - Watchers toss the rider's pet a treat (Ray: "yes, and make sure the
--   animation for it is funny"): hogbucks_toss_treat(rider, amount, key), from
--   the Watch page's tray, the same guards as hogbucks_send (a guest of the
--   rider's room, the rider riding with Dares not Off, the pace, the list's
--   price as shown, nothing owed, never below zero, once per tap), for the pet
--   on the rider's avatar card (`profiles.avatar`, what their friends see),
--   refused when it's full or there's none. It counts toward the 50. The
--   watcher pays (a `send` row, spent, nobody paid), and the room hears
--   `treat`: { id, from, pet, fed }. Only an app that plays the toss gets one:
--   the rider's app says so for each room as it opens (hogbucks_watch_treats,
--   which keeps a hash of the room's key), and a new room forgets it.
-- Run once over the schema; it can run again safely.

create table if not exists public.hogbucks_pet_fed (
  user_id uuid    not null references auth.users (id) on delete cascade,
  pet     text    not null,
  fed     integer not null default 0 check (fed between 0 and 50),
  at      timestamptz not null default now(),
  primary key (user_id, pet)
);
alter table public.hogbucks_pet_fed enable row level security;
revoke all on public.hogbucks_pet_fed from public, anon, authenticated;

/** Whether `p` is one of the wardrobe's pets (core/wardrobe/look.ts PetKind, less `none`; a test keeps them the same). */
create or replace function public.hogbucks_pet_ok(p text) returns boolean
language sql immutable set search_path = '' as $$
  select p in ('pigeon', 'dog', 'crab', 'goose', 'ducks', 'drone', 'ghost', 'hatchling', 'ufo', 'drake', 'geese',
    'dragon', 'elder', 'phoenix', 'shark', 'croc')
$$;

/** A pet's treats, 0 when it has had none. */
create or replace function public.hogbucks_pet_count(p_user uuid, p_pet text) returns integer
language sql stable security definer set search_path = '' as $$
  select coalesce((select f.fed from public.hogbucks_pet_fed f where f.user_id = p_user and f.pet = p_pet), 0)
$$;

/**
 * Gives the pet `p_pet` a treat, once per tap (`p_key`: the same key again gives nothing more and says how fed it is):
 * one the rider has, or one bought first (hogbucks_buy refuses in words: how far to go, owed, below zero). Refused at
 * 50 before anything is bought or spent. Says { pet, fed, again? }.
 */
create or replace function public.hogbucks_feed_pet(p_pet text, p_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  n integer;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_key is null or p_key !~ '^[A-Za-z0-9-]{8,64}$' then
    raise exception 'Not a treat.' using errcode = '22023';
  end if;
  if not public.hogbucks_pet_ok(p_pet) then
    raise exception 'That isn''t a pet.' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('crankhog.hogbucks'), hashtext(me::text));
  -- this tap went through already: say how fed it is now, and give nothing more
  if exists (select 1 from public.hogbucks_use_keys k where k.user_id = me and k.key = p_key and k.item = 'pet-treat') then
    return jsonb_build_object('pet', p_pet, 'fed', public.hogbucks_pet_count(me, p_pet), 'again', true);
  end if;
  n := public.hogbucks_pet_count(me, p_pet);
  -- full: nothing is bought or spent
  if n >= 50 then
    raise exception 'Can''t eat another bite.' using errcode = 'P0001';
  end if;
  if coalesce((select o.uses from public.hogbucks_owned o where o.user_id = me and o.item = 'pet-treat'), 0) <= 0 then
    perform public.hogbucks_buy('pet-treat', p_key);
  end if;
  if not public.hogbucks_use('pet-treat', p_key) then
    raise exception 'No treats left. Buy one in the Trough.' using errcode = 'P0001';
  end if;
  insert into public.hogbucks_pet_fed (user_id, pet, fed, at) values (me, p_pet, 1, now())
    on conflict (user_id, pet) do update set fed = least(50, public.hogbucks_pet_fed.fed + 1), at = now()
    returning fed into n;
  return jsonb_build_object('pet', p_pet, 'fed', n);
end $$;

/**
 * Puts the pet `p_pet` on a diet, once per tap (`p_key`): one treat's size off, free, never below 0, and nothing comes
 * back. Says { pet, fed }.
 */
create or replace function public.hogbucks_diet_pet(p_pet text, p_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  n integer;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_key is null or p_key !~ '^[A-Za-z0-9-]{8,64}$' then
    raise exception 'Not a diet.' using errcode = '22023';
  end if;
  if not public.hogbucks_pet_ok(p_pet) then
    raise exception 'That isn''t a pet.' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('crankhog.hogbucks'), hashtext(me::text));
  if exists (select 1 from public.hogbucks_use_keys k where k.user_id = me and k.key = p_key) then
    return jsonb_build_object('pet', p_pet, 'fed', public.hogbucks_pet_count(me, p_pet), 'again', true);
  end if;
  update public.hogbucks_pet_fed set fed = greatest(0, fed - 1), at = now() where user_id = me and pet = p_pet and fed > 0
    returning fed into n;
  if n is not null then
    insert into public.hogbucks_use_keys (user_id, key, item) values (me, p_key, 'pet-diet');
  end if;
  return jsonb_build_object('pet', p_pet, 'fed', coalesce(n, 0));
end $$;

/** As in *_hogbucks_garmin_zones.sql, and the treats each pet has had (`pet_fed`: { pet: count }, only those fed). */
create or replace function public.hogbucks_me(p_feed boolean default true) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  w public.hogbucks_wallets;
  c public.hogbucks_config;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  -- the rider's own lock first, then what's been left too long (tidy never waits)
  perform pg_advisory_xact_lock(hashtext('crankhog.hogbucks'), hashtext(me::text));
  perform public.hogbucks_dares_tidy(me);
  if coalesce(p_feed, true) then
    perform public.hogbucks_feed_hog(me);
  end if;
  w := public.hogbucks_wallet(me);
  select * into c from public.hogbucks_config;
  return jsonb_build_object(
    'started_at', w.started_at,
    'balance', public.hogbucks_balance(me),
    'earned', (select coalesce(sum(l.amount::bigint), 0) from public.hogbucks_ledger l where l.user_id = me and l.earned),
    'earned_year', (select coalesce(sum(l.amount::bigint), 0) from public.hogbucks_ledger l
      where l.user_id = me and l.earned and l.dated >= date_trunc('year', now() at time zone 'utc') at time zone 'utc'),
    'owed', w.owed,
    'last_workout', public.hogbucks_last_workout(me),
    'hungry_from', w.hungry_from,
    'hungry_base', w.hungry_base,
    'carry_milli', w.carry_milli,
    'ftp_paid_w', w.ftp_paid_w,
    'rates', to_jsonb(c.rates),
    'rates5', to_jsonb(c.rates5),
    'ftp_per_watt', c.ftp_per_watt,
    'held', (select coalesce(sum(-l.amount::bigint), 0) from public.hogbucks_ledger l
      where l.user_id = me and l.kind in ('stake', 'pool')
        and exists (select 1 from public.hogbucks_dares x where x.id::text = l.detail ->> 'dare' and x.status in ('pool', 'held', 'running'))),
    'pet_fed', (select coalesce(jsonb_object_agg(f.pet, f.fed), '{}'::jsonb) from public.hogbucks_pet_fed f where f.user_id = me and f.fed > 0)
  );
end $$;

-- Watchers' treats ----------------------------------------------------------------------------

-- the room whose app plays a tossed treat, by a hash of its key (16 hex); written only through hogbucks_watch_treats
alter table public.profiles add column if not exists watch_treats text;

/** The rider's app plays tossed treats in the room it has open now (said each time a room opens; a new room forgets it). */
create or replace function public.hogbucks_watch_treats() returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  update public.profiles set watch_treats = left(md5(watch_key), 16) where user_id = me and watch_key is not null;
end $$;

/**
 * Tosses the rider `p_rider`'s pet a treat from the Watch page's tray, once per tap (`p_key`: the same key again tosses
 * nothing more and says what it did). `p_amount` is the price the watcher saw (null takes the list's). The pet is the
 * one on the rider's avatar card. Refused in words unless the watcher is in the rider's room, the rider is riding with
 * Dares not Off on an app that plays it, they have a pet and it isn't full, the pace allows, nothing is owed and the
 * piggy bank has it. Says { id, pet, fed, amount, balance }.
 */
create or replace function public.hogbucks_toss_treat(p_rider uuid, p_amount integer, p_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  done public.hogbucks_ledger;
  cost integer;
  bal bigint;
  owes integer;
  last_at timestamptz;
  today integer;
  sid uuid := gen_random_uuid();
  pr public.profiles;
  pet text;
  room text;
  n integer;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_key is null or p_key !~ '^[A-Za-z0-9-]{8,64}$' then
    raise exception 'Not a send.' using errcode = '22023';
  end if;
  if p_rider is null or p_rider = me or not public.watch_guest(p_rider) then
    raise exception 'You''re not watching that ride any more.' using errcode = 'P0001';
  end if;
  -- the watcher's lock and the rider's (the pet's count is theirs), always in the same order
  perform pg_advisory_xact_lock(hashtext('crankhog.hogbucks'), hashtext(least(me::text, p_rider::text)));
  perform pg_advisory_xact_lock(hashtext('crankhog.hogbucks'), hashtext(greatest(me::text, p_rider::text)));
  select * into done from public.hogbucks_ledger where user_id = me and ref = 'send:' || p_key;
  if found then
    return jsonb_build_object('id', done.detail ->> 'id', 'pet', done.detail ->> 'pet', 'amount', -done.amount,
      'fed', public.hogbucks_pet_count(p_rider, done.detail ->> 'pet'), 'balance', public.hogbucks_balance(me), 'again', true);
  end if;

  select * into pr from public.profiles p where p.user_id = p_rider;
  if pr.watch_dares is null or pr.watch_dares = 'off' then
    raise exception 'They''ve turned gifts and pranks off.' using errcode = 'P0001';
  end if;
  if pr.riding_at is null or pr.riding_at <= now() - interval '25 minutes' then
    raise exception 'They''re not riding right now.' using errcode = 'P0001';
  end if;
  room := left(md5(coalesce(pr.watch_key, '')), 16);
  if pr.watch_treats is distinct from room then
    raise exception 'Their app can''t catch treats yet.' using errcode = 'P0001';
  end if;
  pet := substring(pr.avatar -> 'outfit' ->> 'pet' from '^pet\.([a-z]+)$');
  if pet is null or not public.hogbucks_pet_ok(pet) then
    raise exception 'They don''t have a pet with them.' using errcode = 'P0001';
  end if;
  if public.hogbucks_pet_count(p_rider, pet) >= 50 then
    raise exception 'Their pet can''t eat another bite.' using errcode = 'P0001';
  end if;
  select p.price into cost from public.hogbucks_prices p where p.item = 'pet-treat' and p.active;
  if cost is null then
    raise exception 'That isn''t on the tray.' using errcode = '22023';
  end if;
  if p_amount is not null and p_amount <> cost then
    raise exception 'That costs % now.', to_char(cost, 'FM999,999,999') using errcode = '22023';
  end if;

  select max(l.at), count(*) into last_at, today from public.hogbucks_ledger l
    where l.user_id = me and l.kind = 'send' and l.at > now() - interval '1 day';
  if last_at is not null and last_at > now() - interval '2 seconds' then
    raise exception 'Slow down a little.' using errcode = '54000';
  end if;
  if today >= 300 then
    raise exception 'That''s a lot of sending for one day. Try again tomorrow.' using errcode = '54000';
  end if;

  perform public.hogbucks_wallet(me);
  perform public.hogbucks_feed_hog(me);
  bal := public.hogbucks_balance(me);
  if bal < 0 then
    raise exception 'You lost a dare. Earn it back before you send anything.' using errcode = '22023';
  end if;
  select w.owed into owes from public.hogbucks_wallets w where w.user_id = me;
  if coalesce(owes, 0) > 0 then
    raise exception 'You owe % from a deleted workout. Your next workouts pay it off first.', to_char(owes, 'FM999,999,999') using errcode = '22023';
  end if;
  if bal < cost then
    raise exception '% to go.', to_char(cost - bal, 'FM999,999,999') using errcode = '22023';
  end if;

  insert into public.hogbucks_ledger (user_id, kind, amount, ref, detail)
    values (me, 'send', -cost, 'send:' || p_key, jsonb_build_object('id', sid, 'item', 'pet-treat', 'rider', p_rider, 'pet', pet, 'amount', cost, 'room', room));
  insert into public.hogbucks_pet_fed (user_id, pet, fed, at) values (p_rider, pet, 1, now())
    on conflict (user_id, pet) do update set fed = least(50, public.hogbucks_pet_fed.fed + 1), at = now()
    returning fed into n;

  perform realtime.send(jsonb_build_object('id', sid, 'from', me, 'pet', pet, 'fed', n),
    'treat', public.watch_topic(p_rider) || ':stands', true);
  return jsonb_build_object('id', sid, 'pet', pet, 'fed', n, 'amount', cost, 'balance', bal - cost);
end $$;

-- Who may call what ---------------------------------------------------------------------------

revoke execute on function public.hogbucks_pet_count(uuid, text) from public, anon, authenticated;
revoke execute on function public.hogbucks_feed_pet(text, text) from public, anon;
revoke execute on function public.hogbucks_diet_pet(text, text) from public, anon;
revoke execute on function public.hogbucks_me(boolean) from public, anon;
revoke execute on function public.hogbucks_watch_treats() from public, anon;
revoke execute on function public.hogbucks_toss_treat(uuid, integer, text) from public, anon;
grant execute on function public.hogbucks_feed_pet(text, text) to authenticated;
grant execute on function public.hogbucks_diet_pet(text, text) to authenticated;
grant execute on function public.hogbucks_me(boolean) to authenticated;
grant execute on function public.hogbucks_watch_treats() to authenticated;
grant execute on function public.hogbucks_toss_treat(uuid, integer, text) to authenticated;
