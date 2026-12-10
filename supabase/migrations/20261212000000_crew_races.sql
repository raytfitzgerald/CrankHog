-- CrankHog crews, part two (December 2026): a race the crew trains for, a
-- smack board, and a betting book on the race's bike splits.
--
-- The crew race. Whoever runs the crew sets one race at a time: its name,
-- day and start, what kind of race, the facts about it (swim, terrain,
-- weather, cutoffs, aid stations: read from the race's own page by the
-- owner's AI, checked by them), and its swim, bike and run courses as the race
-- publishes them. A race course is a public route, so its points go up,
-- thinned and without times; a rider's own positions still never do.
-- Riders join it (their app puts it on their calendar), and each rider's own
-- device works out their predicted bike split from their training and puts
-- up a small card: the prediction, how it moved week to week, a word on how
-- training's going, and the line the book uses. Never their rides, power,
-- FTP or weight. A rider who doesn't share their prediction is in the race
-- but not in the book. After the race each rider gives their bike split.
-- Everyone in the race sees the hours each of them rode each UTC week up to
-- it, totals from shared rides as the crew board counts them. The race week
-- list and the packing list are made on each rider's device; whoever runs
-- the crew can add lines to them for everyone, and anyone else can ask to.
--
-- The book. Play money, settled between riders outside the app: CrankHog
-- never holds or moves money. A bet is placed with the crew's bookie (a
-- crew-mate the owner asks, who says yes or no) or offered to the crew for
-- anyone to take. Odds are worked out by the app from the riders' lines. One
-- rule here: nobody is ever paid by their own slow ride on a line that names
-- them (crew_bet_problem). Bets close when the race starts. The app grades
-- them from the results, nets what each pair owes, and whoever is owed marks
-- it settled.
--
-- The smack board. Short posts, stickers and ride pictures for the crew, and
-- lines the app adds when someone joins, bets, takes a bet, gives a result,
-- becomes the bookie or settles up. Everything riders write here goes through
-- the word filter in the app, can be reported (held back at once, as
-- everywhere else), and is reached by blocks and bans. Whoever runs the crew
-- can take a post down. A picture lives in its poster's own Storage folder,
-- readable by the crew while its post is there.
--
-- Every table here is read and written only through the functions below.
--
-- It can run again over itself, or over any earlier draft of itself (the
-- hosted project had one): tables and indexes only if missing, columns added
-- later added if missing, every function replaced, the picture policy made
-- again. It adds no rows.

-- Reports and limits: the new things riders write ----------------------------------------

alter table public.reports drop constraint if exists reports_kind_check;
alter table public.reports add constraint reports_kind_check
  check (kind in ('ride', 'comment', 'rider', 'cheer', 'gift', 'crew', 'challenge', 'crew_post', 'crew_race', 'crew_list_item'));

alter table public.community_limits drop constraint if exists community_limits_what_check;
alter table public.community_limits add constraint community_limits_what_check
  check (what in ('crew', 'crew_invite', 'challenge', 'challenge_invite', 'duel', 'cheer', 'gift', 'wave', 'crew_post', 'crew_bet', 'crew_race', 'crew_list'));

/** As before, with posts, bets and races, each said plainly when there have been too many. */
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
      else 'That''s a lot of invitations for one day. Try again tomorrow.' end
      using errcode = '54000';
  end if;
  insert into public.community_limits (user_id, what, n) values (p_user, p_what, p_n);
end $$;

-- Tables ---------------------------------------------------------------------------------

create table if not exists public.crew_races (
  id             uuid        primary key default gen_random_uuid(),
  -- one race at a time per crew
  crew_id        uuid        not null unique references public.crews (id) on delete cascade,
  name           text        not null check (char_length(name) between 1 and 80),
  race_on        date        not null,
  -- when the race starts: betting closes then
  starts_at      timestamptz not null,
  kind           text        not null check (kind in ('road', 'gran-fondo', 'gravel', 'time-trial', 'tri-sprint', 'tri-olympic', 'tri-70.3', 'tri-full', 'other')),
  -- ridden in a bunch (drafting), not alone
  bunch          boolean     not null default false,
  -- the facts about the race (src/core/crew-race/info.ts)
  info           jsonb       check (info is null or (jsonb_typeof(info) = 'object' and octet_length(info::text) <= 16384)),
  -- the race's own courses, thinned, without times (src/core/crew-race/course.ts)
  bike_course    jsonb       check (bike_course is null or (jsonb_typeof(bike_course) = 'object' and octet_length(bike_course::text) <= 196608)),
  run_course     jsonb       check (run_course is null or (jsonb_typeof(run_course) = 'object' and octet_length(run_course::text) <= 196608)),
  swim_course    jsonb       check (swim_course is null or (jsonb_typeof(swim_course) = 'object' and octet_length(swim_course::text) <= 196608)),
  -- the crew-mate the owner asked to run the book, and whether they said yes
  bookie         uuid        references public.profiles (user_id) on delete set null,
  bookie_status  text        check (bookie_status is null or bookie_status in ('asked', 'accepted')),
  -- who last set the name and facts (a report about them is about this rider)
  set_by         uuid        references public.profiles (user_id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check ((bookie is null) = (bookie_status is null))
);

-- added after the first draft
alter table public.crew_races add column if not exists swim_course jsonb
  check (swim_course is null or (jsonb_typeof(swim_course) = 'object' and octet_length(swim_course::text) <= 196608));

create table if not exists public.crew_race_entries (
  race_id        uuid        not null references public.crew_races (id) on delete cascade,
  user_id        uuid        not null references public.profiles (user_id) on delete cascade,
  -- the prediction (and so the book) shown to the crew
  shares         boolean     not null default true,
  -- written by the rider's own device (src/core/crew-race/card.ts)
  card           jsonb       check (card is null or (jsonb_typeof(card) = 'object' and octet_length(card::text) <= 16384)),
  result_status  text        check (result_status is null or result_status in ('finished', 'dnf', 'dns')),
  -- the bike split, s
  result_s       integer     check (result_s is null or result_s between 60 and 172800),
  result_at      timestamptz,
  joined_at      timestamptz not null default now(),
  primary key (race_id, user_id),
  check ((result_status = 'finished') = (result_s is not null) or result_status is null and result_s is null)
);

create index if not exists crew_race_entries_user on public.crew_race_entries (user_id);

create table if not exists public.crew_bets (
  id         uuid        primary key default gen_random_uuid(),
  race_id    uuid        not null references public.crew_races (id) on delete cascade,
  bettor     uuid        not null references public.profiles (user_id) on delete cascade,
  -- the bookie (via book), or whoever took the offer; null while nobody has
  counter    uuid        references public.profiles (user_id) on delete cascade,
  via        text        not null check (via in ('book', 'offer')),
  -- src/core/crew-race/types.ts Leg
  legs       jsonb       not null check (jsonb_typeof(legs) = 'array' and jsonb_array_length(legs) between 1 and 6 and octet_length(legs::text) <= 4096),
  -- American odds of the whole bet
  odds       integer     not null check (odds between -100000 and 100000 and abs(odds) >= 100),
  -- play money, whole dollars
  stake      integer     not null check (stake between 1 and 100),
  created_at timestamptz not null default now(),
  taken_at   timestamptz,
  check (counter is null or counter <> bettor)
);

create index if not exists crew_bets_race on public.crew_bets (race_id);

-- what one rider owed another after a race, marked settled by the one owed
create table if not exists public.crew_squares (
  race_id uuid          not null references public.crew_races (id) on delete cascade,
  payer   uuid          not null references public.profiles (user_id) on delete cascade,
  payee   uuid          not null references public.profiles (user_id) on delete cascade,
  amount  numeric(10,2) not null check (amount > 0 and amount < 10000000),
  at      timestamptz   not null default now(),
  primary key (race_id, payer, payee),
  check (payer <> payee)
);

create table if not exists public.crew_posts (
  id         uuid        primary key default gen_random_uuid(),
  crew_id    uuid        not null references public.crews (id) on delete cascade,
  author     uuid        not null references public.profiles (user_id) on delete cascade,
  -- a post, or a line the app adds about something the author did
  kind       text        not null default 'post' check (kind in ('post', 'joined', 'bet', 'took', 'result', 'bookie', 'square')),
  body       text        check (body is null or char_length(body) between 1 and 280),
  -- src/core/crew-race/stickers.ts
  sticker    text        check (sticker is null or sticker ~ '^[a-z0-9-]{1,40}$'),
  -- '<author>/crew/<id>.jpg' in the author's Storage folder
  picture    text        check (picture is null or char_length(picture) <= 200),
  mentions   uuid[]      not null default '{}' check (cardinality(mentions) <= 10),
  -- what an app line is about (the bet, the result...), as it was then
  data       jsonb       check (data is null or (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 6144)),
  created_at timestamptz not null default now(),
  check (kind <> 'post' or body is not null or sticker is not null or picture is not null),
  check (picture is null or picture = author::text || '/crew/' || id::text || '.jpg')
);

create index if not exists crew_posts_crew on public.crew_posts (crew_id, created_at desc);
create index if not exists crew_posts_mentions on public.crew_posts using gin (mentions);

create table if not exists public.crew_post_reactions (
  post_id uuid not null references public.crew_posts (id) on delete cascade,
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  kind    text not null check (kind in ('fire', 'strong', 'chapeau', 'hog')),
  primary key (post_id, user_id, kind)
);

-- a line on the race week list or the packing list, added by whoever runs the crew or asked for by anyone in it
create table if not exists public.crew_race_list_items (
  id         uuid        primary key default gen_random_uuid(),
  race_id    uuid        not null references public.crew_races (id) on delete cascade,
  list       text        not null check (list in ('week', 'pack')),
  -- where it goes: a day (YYYY-MM-DD) on the race week list, a part of the packing list, or nowhere in particular
  slot       text        check (slot is null or slot ~ '^(\d{4}-\d{2}-\d{2}|swim|bike|run|morning)$'),
  body       text        not null check (char_length(body) between 1 and 120),
  author     uuid        not null references public.profiles (user_id) on delete cascade,
  status     text        not null check (status in ('asked', 'added')),
  created_at timestamptz not null default now()
);

create index if not exists crew_race_list_items_race on public.crew_race_list_items (race_id);

alter table public.crew_races enable row level security;
alter table public.crew_race_entries enable row level security;
alter table public.crew_bets enable row level security;
alter table public.crew_squares enable row level security;
alter table public.crew_posts enable row level security;
alter table public.crew_post_reactions enable row level security;
alter table public.crew_race_list_items enable row level security;
-- nobody reads or writes these tables directly: only through the functions below
revoke all on public.crew_races, public.crew_race_entries, public.crew_bets, public.crew_squares, public.crew_posts, public.crew_post_reactions,
  public.crew_race_list_items
  from public, anon, authenticated;

-- Helpers --------------------------------------------------------------------------------

/** The rider asking, refused when signed out or out of Community. */
create or replace function public.crew_me() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if public.is_banned(me) then
    raise exception 'Your Community account was closed for breaking the Community terms.';
  end if;
  return me;
end $$;

/** The race's crew, when the rider asking is a member of it; refused otherwise. */
create or replace function public.race_crew(p_race uuid) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare
  crew uuid;
begin
  select r.crew_id into crew from public.crew_races r where r.id = p_race;
  if crew is null or not public.in_crew(crew, auth.uid()) then
    raise exception 'That race isn''t there any more.';
  end if;
  return crew;
end $$;

/** A line on the smack board about something a rider did. */
create or replace function public.crew_line(p_crew uuid, p_author uuid, p_kind text, p_data jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into public.crew_posts (crew_id, author, kind, data) values (p_crew, p_author, p_kind, p_data)
$$;

-- The race -------------------------------------------------------------------------------

/**
 * Sets the crew's race (or changes it): whoever runs the crew. `p` has name, race_on (YYYY-MM-DD), starts_at, kind,
 * bunch, info, bike_course, run_course and swim_course; a key left out keeps what's there (a new race needs name, race_on,
 * starts_at and kind). A name the moderator took down can't come back.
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
  select * into r from public.crew_races where crew_id = p_crew;
  if r.id is null then
    perform public.count_towards_limit(me, 'crew_race', 20);
    insert into public.crew_races (crew_id, name, race_on, starts_at, kind, bunch, info, bike_course, run_course, swim_course, set_by)
      values (p_crew, left(trim(p ->> 'name'), 80), (p ->> 'race_on')::date, (p ->> 'starts_at')::timestamptz, p ->> 'kind',
              coalesce((p ->> 'bunch')::boolean, false), p -> 'info', p -> 'bike_course', p -> 'run_course', p -> 'swim_course', me)
      returning id into race;
    return race;
  end if;
  if p ? 'name' and left(trim(p ->> 'name'), 80) <> r.name
     and exists (select 1 from public.reports x where x.kind = 'crew_race' and x.target_id = r.id and x.status = 'removed') then
    raise exception 'This race''s name was taken down for breaking the Community terms, so it stays as it is.';
  end if;
  update public.crew_races set
    name = case when p ? 'name' then left(trim(p ->> 'name'), 80) else name end,
    race_on = case when p ? 'race_on' then (p ->> 'race_on')::date else race_on end,
    starts_at = case when p ? 'starts_at' then (p ->> 'starts_at')::timestamptz else starts_at end,
    kind = case when p ? 'kind' then p ->> 'kind' else kind end,
    bunch = case when p ? 'bunch' then (p ->> 'bunch')::boolean else bunch end,
    info = case when p ? 'info' then nullif(p -> 'info', 'null'::jsonb) else info end,
    bike_course = case when p ? 'bike_course' then nullif(p -> 'bike_course', 'null'::jsonb) else bike_course end,
    run_course = case when p ? 'run_course' then nullif(p -> 'run_course', 'null'::jsonb) else run_course end,
    swim_course = case when p ? 'swim_course' then nullif(p -> 'swim_course', 'null'::jsonb) else swim_course end,
    set_by = case when p ? 'name' or p ? 'info' then me else set_by end,
    updated_at = now()
  where id = r.id;
  return r.id;
end $$;

/** Takes the crew's race away, with its entries, bets and settling up: whoever runs the crew. */
create or replace function public.clear_crew_race(p_crew uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
begin
  if not exists (select 1 from public.crews c where c.id = p_crew and c.owner = me) then
    raise exception 'Only whoever runs the crew sets its race.';
  end if;
  delete from public.crew_races where crew_id = p_crew;
end $$;

/** The crew's race, for a member: its name and facts held back while reported (but from whoever set them). */
-- (a draft returned one column fewer, which "or replace" can't change)
drop function if exists public.crew_race(uuid);
create or replace function public.crew_race(p_crew uuid)
returns table (id uuid, name text, race_on date, starts_at timestamptz, kind text, bunch boolean, info jsonb,
               bike_course jsonb, run_course jsonb, swim_course jsonb, bookie uuid, bookie_status text, bookie_name text, set_by uuid, updated_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select r.id,
         case when r.set_by is distinct from (select auth.uid()) and (public.held_back('crew_race', r.id) or public.under_review('crew_race', r.id)) then 'Race' else r.name end,
         r.race_on, r.starts_at, r.kind, r.bunch,
         case when r.set_by is distinct from (select auth.uid()) and (public.held_back('crew_race', r.id) or public.under_review('crew_race', r.id)) then null else r.info end,
         r.bike_course, r.run_course, r.swim_course, r.bookie, r.bookie_status,
         (select case when public.held_back('rider', p.user_id) then 'Rider' else p.display_name end from public.profiles p where p.user_id = r.bookie),
         r.set_by, r.updated_at
  from public.crew_races r
  where r.crew_id = p_crew and public.in_crew(p_crew, (select auth.uid())) and not public.is_banned((select auth.uid()))
$$;

/** Joins the crew's race, sharing the prediction (and so being in the book) or not. */
create or replace function public.join_crew_race(p_race uuid, p_shares boolean)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
  crew uuid := public.race_crew(p_race);
begin
  if exists (select 1 from public.crew_race_entries where race_id = p_race and user_id = me) then
    update public.crew_race_entries set shares = p_shares where race_id = p_race and user_id = me;
    return;
  end if;
  insert into public.crew_race_entries (race_id, user_id, shares) values (p_race, me, p_shares);
  perform public.crew_line(crew, me, 'joined', jsonb_build_object('race', p_race));
end $$;

/** Leaves the race. Bets that name this rider are void once results are due. */
create or replace function public.leave_crew_race(p_race uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
begin
  delete from public.crew_race_entries where race_id = p_race and user_id = me;
end $$;

/** This rider's card (src/core/crew-race/card.ts), from their own device, and whether the crew sees it. */
create or replace function public.save_race_card(p_race uuid, p_card jsonb, p_shares boolean)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
begin
  update public.crew_race_entries set card = p_card, shares = p_shares where race_id = p_race and user_id = me;
end $$;

/**
 * This rider's bike split (or that they didn't finish or start), from the day before the race (a day's grace for time
 * zones) to two weeks after it. The first one, and any change, goes on the smack board.
 */
create or replace function public.save_race_result(p_race uuid, p_status text, p_seconds integer)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
  crew uuid := public.race_crew(p_race);
  day date;
  was public.crew_race_entries;
begin
  select r.race_on into day from public.crew_races r where r.id = p_race;
  if current_date < day - 1 or current_date > day + 14 then
    raise exception 'Results go in on race day and for two weeks after.';
  end if;
  if p_status not in ('finished', 'dnf', 'dns') or (p_status = 'finished') <> (p_seconds is not null) then
    raise exception 'A result is a bike split, or that you didn''t finish or start.';
  end if;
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

/**
 * Who's in the race, with their name, photo and avatar (as on the crew board), and their card when they share it.
 * Anyone kept apart from the rider asking is left out; a rider a report holds back shows as "Rider", with no photo,
 * avatar or coach's note.
 */
create or replace function public.crew_race_entries(p_race uuid)
returns table (user_id uuid, display_name text, photo text, avatar jsonb, shares boolean, card jsonb,
               result_status text, result_s integer, joined_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select e.user_id,
         case when e.user_id <> (select auth.uid()) and public.held_back('rider', e.user_id) then 'Rider' else p.display_name end,
         case when e.user_id <> (select auth.uid()) and public.held_back('rider', e.user_id) then null else p.photo end,
         case when e.user_id <> (select auth.uid()) and public.held_back('rider', e.user_id) then null else p.avatar end,
         e.shares,
         case when e.user_id = (select auth.uid()) then e.card
              when not e.shares then null
              when public.held_back('rider', e.user_id) then e.card #- '{line,note}'
              else e.card end,
         e.result_status, e.result_s, e.joined_at
  from public.crew_race_entries e
  join public.crew_races r on r.id = e.race_id
  join public.profiles p on p.user_id = e.user_id
  where e.race_id = p_race
    and public.in_crew(r.crew_id, (select auth.uid()))
    and not public.is_banned((select auth.uid()))
    and not public.is_banned(e.user_id)
    and (e.user_id = (select auth.uid()) or not public.kept_apart((select auth.uid()), e.user_id))
  order by e.joined_at
$$;

-- The bookie -----------------------------------------------------------------------------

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
  if not public.in_crew(crew, p_user) or (p_user <> me and public.kept_apart(me, p_user)) then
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
  if exists (select 1 from public.crew_bets b where b.race_id = p_race and b.via = 'book') then
    raise exception 'The book has bets on it, so the bookie stays until the race is over.';
  end if;
  update public.crew_races set bookie = null, bookie_status = null where id = p_race;
end $$;

/** Races whose owner asked this rider to run the book, waiting for an answer. */
create or replace function public.my_bookie_asks()
returns table (race_id uuid, crew_id uuid, crew_name text, race_name text, race_on date)
language sql stable security definer set search_path = '' as $$
  select r.id, c.id,
         case when public.held_back('crew', c.id) or public.under_review('crew', c.id) then 'Crew' else c.name end,
         case when public.held_back('crew_race', r.id) or public.under_review('crew_race', r.id) then 'Race' else r.name end,
         r.race_on
  from public.crew_races r
  join public.crews c on c.id = r.crew_id
  where r.bookie = (select auth.uid()) and r.bookie_status = 'asked'
    and public.in_crew(c.id, (select auth.uid())) and not public.is_banned((select auth.uid()))
$$;

-- Bets -----------------------------------------------------------------------------------

/**
 * Why a bet can't stand, or null when it can (src/core/crew-race/book.ts checkBet says the same). Every rider a leg
 * names is in the book (in the race, sharing their prediction), no rider twice, and nobody is paid by their own slow
 * ride on a line that names them: the bettor can't have an over on themselves, or bet a rival to beat them; the
 * other side (the bookie, or whoever takes an offer) can't be the rider an under, a head to head or a fastest backs.
 */
create or replace function public.crew_bet_problem(p_race uuid, p_legs jsonb, p_bettor uuid, p_via text, p_counter uuid)
returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  leg jsonb;
  market text;
  r uuid;
  o uuid;
  named uuid[] := '{}';
  b uuid;
  b_status text;
  other_side uuid;
begin
  if jsonb_typeof(p_legs) <> 'array' or jsonb_array_length(p_legs) not between 1 and 6 then
    return 'A bet has one to six legs.';
  end if;
  select x.bookie, x.bookie_status into b, b_status from public.crew_races x where x.id = p_race;
  if p_via = 'book' then
    if b is null or b_status <> 'accepted' then
      return 'This crew has no bookie, so bets go person to person.';
    end if;
    if p_bettor = b then
      return 'The bookie bets person to person.';
    end if;
    other_side := b;
  elsif p_via = 'offer' then
    other_side := p_counter;
  else
    return 'A bet goes to the bookie or to the crew.';
  end if;
  for leg in select value from jsonb_array_elements(p_legs) loop
    market := leg ->> 'market';
    if market not in ('ou', 'h2h', 'fastest') or (leg ->> 'rider') !~ '^[0-9a-f-]{36}$' or jsonb_typeof(leg -> 'odds') <> 'number' then
      return 'One of those legs isn''t a bet the book offers.';
    end if;
    r := (leg ->> 'rider')::uuid;
    o := null;
    if market = 'ou' and ((leg ->> 'side') not in ('under', 'over') or jsonb_typeof(leg -> 'lineS') <> 'number' or (leg ->> 'lineS')::numeric not between 60 and 172800) then
      return 'One of those legs isn''t a bet the book offers.';
    end if;
    if market = 'h2h' then
      if (leg ->> 'other') !~ '^[0-9a-f-]{36}$' then
        return 'One of those legs isn''t a bet the book offers.';
      end if;
      o := (leg ->> 'other')::uuid;
      if o = r then
        return 'A head to head is between two riders.';
      end if;
    end if;
    if not exists (select 1 from public.crew_race_entries e where e.race_id = p_race and e.user_id = r and e.shares)
       or (o is not null and not exists (select 1 from public.crew_race_entries e where e.race_id = p_race and e.user_id = o and e.shares)) then
      return 'One of those riders isn’t in the book.';
    end if;
    if r = any (named) or (o is not null and o = any (named)) then
      return 'Each leg of a parlay has to be about a different rider.';
    end if;
    named := named || r;
    if o is not null then
      named := named || o;
    end if;
    -- the bettor, paid by their own slow ride
    if (market = 'ou' and leg ->> 'side' = 'over' and r = p_bettor) or (market = 'h2h' and o = p_bettor) then
      return 'You can’t bet on yourself going slower.';
    end if;
  end loop;
  if other_side is not null then
    if other_side = p_bettor then
      return 'You can’t take your own bet.';
    end if;
    for leg in select value from jsonb_array_elements(p_legs) loop
      if (leg ->> 'rider')::uuid = other_side and (leg ->> 'market' <> 'ou' or leg ->> 'side' = 'under') then
        return case when p_via = 'book' then 'That bet names the bookie, so it has to go person to person.'
                    else 'You can’t take a bet you’d win by riding slower.' end;
      end if;
    end loop;
  end if;
  return null;
end $$;

/**
 * Places a bet before the race starts: with the bookie (taken at once) or offered to the crew. The app works out the
 * odds from the riders' lines; play money, $1 to $100. It goes on the smack board.
 */
create or replace function public.place_bet(p_race uuid, p_via text, p_legs jsonb, p_odds integer, p_stake integer)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
  crew uuid := public.race_crew(p_race);
  problem text;
  bet uuid;
  b uuid;
begin
  if now() >= (select r.starts_at from public.crew_races r where r.id = p_race) then
    raise exception 'Betting closed when the race started.';
  end if;
  if p_stake is null or p_stake not between 1 and 100 then
    raise exception 'A bet is $1 to $100.';
  end if;
  -- one at a time per race, so the bookie and the book's bets don't cross
  perform pg_advisory_xact_lock(hashtext('crankhog.book'), hashtext(p_race::text));
  problem := public.crew_bet_problem(p_race, p_legs, me, p_via, null);
  if problem is not null then
    raise exception '%', problem;
  end if;
  perform public.count_towards_limit(me, 'crew_bet', 100);
  select r.bookie into b from public.crew_races r where r.id = p_race;
  insert into public.crew_bets (race_id, bettor, counter, via, legs, odds, stake, taken_at)
    values (p_race, me, case when p_via = 'book' then b end, p_via, p_legs, p_odds, p_stake, case when p_via = 'book' then now() end)
    returning id into bet;
  perform public.crew_line(crew, me, 'bet', jsonb_build_object('race', p_race, 'bet', bet, 'via', p_via, 'legs', p_legs, 'odds', p_odds, 'stake', p_stake));
  return bet;
end $$;

/** Takes the other side of a crew-mate's offer, before the race starts. */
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
  if b.via <> 'offer' or b.counter is not null then
    raise exception 'Someone took that bet already.';
  end if;
  if public.kept_apart(me, b.bettor) then
    raise exception 'That bet isn''t there any more.';
  end if;
  if now() >= (select r.starts_at from public.crew_races r where r.id = b.race_id) then
    raise exception 'Betting closed when the race started.';
  end if;
  problem := public.crew_bet_problem(b.race_id, b.legs, b.bettor, 'offer', me);
  if problem is not null then
    raise exception '%', problem;
  end if;
  update public.crew_bets set counter = me, taken_at = now() where id = p_bet;
  perform public.crew_line(crew, me, 'took', jsonb_build_object('race', b.race_id, 'bet', b.id, 'bettor', b.bettor, 'legs', b.legs, 'odds', b.odds, 'stake', b.stake));
end $$;

/** Withdraws an offer nobody has taken. */
create or replace function public.cancel_bet(p_bet uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
begin
  delete from public.crew_bets where id = p_bet and bettor = me and counter is null;
end $$;

/** The race's bets, but any between the rider asking and someone kept apart from them. */
create or replace function public.crew_race_bets(p_race uuid)
returns table (id uuid, bettor uuid, counter uuid, via text, legs jsonb, odds integer, stake integer, created_at timestamptz, taken_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select b.id, b.bettor, b.counter, b.via, b.legs, b.odds, b.stake, b.created_at, b.taken_at
  from public.crew_bets b
  join public.crew_races r on r.id = b.race_id
  where b.race_id = p_race
    and public.in_crew(r.crew_id, (select auth.uid())) and not public.is_banned((select auth.uid()))
    and (b.bettor = (select auth.uid()) or not public.kept_apart((select auth.uid()), b.bettor))
    and (b.counter is null or b.counter = (select auth.uid()) or not public.kept_apart((select auth.uid()), b.counter))
  order by b.created_at
$$;

/** Whoever is owed marks a crew-mate's debt from the race settled (paid outside the app), or takes the mark back. */
create or replace function public.mark_square(p_race uuid, p_payer uuid, p_amount numeric, p_on boolean)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
  crew uuid := public.race_crew(p_race);
begin
  if not p_on then
    delete from public.crew_squares where race_id = p_race and payer = p_payer and payee = me;
    return;
  end if;
  if p_payer = me or p_amount is null or p_amount <= 0 then
    raise exception 'That isn''t a debt to settle.';
  end if;
  insert into public.crew_squares (race_id, payer, payee, amount) values (p_race, p_payer, me, round(p_amount, 2))
    on conflict (race_id, payer, payee) do update set amount = excluded.amount, at = now();
  perform public.crew_line(crew, me, 'square', jsonb_build_object('race', p_race, 'payer', p_payer, 'amount', round(p_amount, 2)));
end $$;

create or replace function public.crew_race_squares(p_race uuid)
returns table (payer uuid, payee uuid, amount numeric, at timestamptz)
language sql stable security definer set search_path = '' as $$
  select s.payer, s.payee, s.amount, s.at
  from public.crew_squares s
  join public.crew_races r on r.id = s.race_id
  where s.race_id = p_race and public.in_crew(r.crew_id, (select auth.uid())) and not public.is_banned((select auth.uid()))
$$;

/**
 * What each crew-mate wears (their avatar: item and colour ids, as on a friend's profile), for the crew's banner and
 * the smack board. Anyone kept apart from the rider asking is left out; a rider a report holds back has none.
 */
create or replace function public.crew_avatars(p_crew uuid)
returns table (user_id uuid, avatar jsonb)
language sql stable security definer set search_path = '' as $$
  select m.user_id, case when m.user_id <> (select auth.uid()) and public.held_back('rider', m.user_id) then null else p.avatar end
  from public.crew_members m
  join public.profiles p on p.user_id = m.user_id
  where m.crew_id = p_crew and m.status = 'member'
    and public.in_crew(p_crew, (select auth.uid())) and not public.is_banned((select auth.uid()))
    and not public.is_banned(m.user_id)
    and (m.user_id = (select auth.uid()) or not public.kept_apart((select auth.uid()), m.user_id))
$$;

-- Training hours -------------------------------------------------------------------------

/**
 * The hours everyone in the race rode each UTC week, from their shared rides as the crew board counts them, for the
 * twelve weeks up to the race (or up to this week while it's further off than that). Totals over whole UTC weeks,
 * the same for friends and crew-mates who aren't, so nothing narrows down to one ride: the crew board's own rule.
 */
create or replace function public.crew_race_hours(p_race uuid)
returns table (user_id uuid, week date, moving_s double precision)
language sql stable security definer set search_path = '' as $$
  with r as (
    select x.id, date_trunc('week', least(x.race_on::timestamp, now() at time zone 'UTC')) as last_week
    from public.crew_races x
    where x.id = p_race and public.in_crew(x.crew_id, (select auth.uid())) and not public.is_banned((select auth.uid()))
  )
  select e.user_id, w.week::date,
         public.ride_total(e.user_id, 'time', w.week at time zone 'UTC', (w.week + interval '7 days') at time zone 'UTC')
  from r
  join public.crew_race_entries e on e.race_id = r.id
  cross join lateral generate_series(r.last_week - interval '11 weeks', r.last_week, interval '1 week') as w(week)
  where not public.is_banned(e.user_id)
    and (e.user_id = (select auth.uid()) or not public.kept_apart((select auth.uid()), e.user_id))
  order by e.user_id, w.week
$$;

-- Race week and the packing list -----------------------------------------------------------

/** Whether this rider runs the race's crew. */
create or replace function public.runs_race_crew(p_race uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.crew_races r join public.crews c on c.id = r.crew_id where r.id = p_race and c.owner = p_user)
$$;

/**
 * Adds a line to the race week list or the packing list: whoever runs the crew adds it for everyone at once; anyone
 * else asks, and it waits (seen by them and the owner) until the owner adds it or says no. The app refuses a listed
 * word. Sixty lines a list, ten asks waiting per rider, forty a day.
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
  if p_list not in ('week', 'pack') then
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

/** Whoever runs the crew adds a line someone asked for, or says no and it goes. */
create or replace function public.answer_race_list_item(p_item uuid, p_accept boolean)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
  race uuid;
begin
  select i.race_id into race from public.crew_race_list_items i where i.id = p_item and i.status = 'asked';
  if race is null then
    return;
  end if;
  if not public.runs_race_crew(race, me) then
    raise exception 'Only whoever runs the crew adds to the lists.';
  end if;
  if p_accept then
    update public.crew_race_list_items set status = 'added' where id = p_item;
  else
    delete from public.crew_race_list_items where id = p_item;
  end if;
end $$;

/** Takes a line off: whoever runs the crew, any line; anyone else, their own ask while it waits. */
create or replace function public.drop_race_list_item(p_item uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
begin
  delete from public.crew_race_list_items i
  where i.id = p_item and (public.runs_race_crew(i.race_id, me) or (i.author = me and i.status = 'asked'));
end $$;

/** The lines on the race's lists: those added, and asks waiting (to whoever asked and whoever runs the crew). */
create or replace function public.crew_race_list(p_race uuid)
returns table (id uuid, list text, slot text, body text, author uuid, author_name text, status text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select i.id, i.list, i.slot, i.body, i.author,
         case when i.author <> (select auth.uid()) and public.held_back('rider', i.author) then 'Rider' else p.display_name end,
         i.status, i.created_at
  from public.crew_race_list_items i
  join public.crew_races r on r.id = i.race_id
  join public.profiles p on p.user_id = i.author
  where i.race_id = p_race
    and public.in_crew(r.crew_id, (select auth.uid()))
    and not public.is_banned((select auth.uid()))
    and not public.is_banned(i.author)
    and (i.author = (select auth.uid()) or not public.kept_apart((select auth.uid()), i.author))
    and (i.author = (select auth.uid()) or not public.held_back('crew_list_item', i.id))
    and (i.status = 'added' or i.author = (select auth.uid()) or public.runs_race_crew(i.race_id, (select auth.uid())))
  order by i.created_at
$$;

/** Lines crew-mates asked to add to the lists of races in crews this rider runs, waiting for an answer. */
create or replace function public.my_race_list_asks()
returns table (id uuid, race_id uuid, crew_id uuid, crew_name text, race_name text, list text, body text, author uuid, author_name text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select i.id, r.id, c.id,
         case when public.held_back('crew', c.id) or public.under_review('crew', c.id) then 'Crew' else c.name end,
         case when public.held_back('crew_race', r.id) or public.under_review('crew_race', r.id) then 'Race' else r.name end,
         i.list, i.body, i.author,
         case when public.held_back('rider', i.author) then 'Rider' else p.display_name end,
         i.created_at
  from public.crew_race_list_items i
  join public.crew_races r on r.id = i.race_id
  join public.crews c on c.id = r.crew_id
  join public.profiles p on p.user_id = i.author
  where c.owner = (select auth.uid()) and i.status = 'asked'
    and not public.is_banned((select auth.uid()))
    and not public.is_banned(i.author)
    and not public.kept_apart((select auth.uid()), i.author)
    and not public.held_back('crew_list_item', i.id)
  order by i.created_at
$$;

-- The smack board ------------------------------------------------------------------------

/**
 * Posts to the crew's smack board: words (the app refuses a listed word), a sticker, a picture already put in the
 * poster's own folder as '<them>/crew/<id>.jpg', or any of them, mentioning crew-mates. 200 a day.
 */
create or replace function public.post_to_crew(p_crew uuid, p_id uuid, p_body text, p_sticker text, p_picture boolean, p_mentions uuid[])
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
  post uuid := coalesce(p_id, gen_random_uuid());
begin
  if not public.in_crew(p_crew, me) then
    raise exception 'You''re not in that crew.';
  end if;
  perform public.count_towards_limit(me, 'crew_post', 200);
  insert into public.crew_posts (id, crew_id, author, kind, body, sticker, picture, mentions)
    values (post, p_crew, me, 'post', nullif(trim(p_body), ''), p_sticker,
            case when p_picture then me::text || '/crew/' || post::text || '.jpg' end,
            coalesce((select array_agg(distinct u) from unnest(coalesce(p_mentions, '{}')) u
                        where u <> me and public.in_crew(p_crew, u) and not public.kept_apart(me, u)), '{}'));
  return post;
end $$;

/** Takes a post down: its author, or whoever runs the crew. */
create or replace function public.delete_crew_post(p_post uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
begin
  delete from public.crew_posts p
    where p.id = p_post
      and (p.author = me or exists (select 1 from public.crews c where c.id = p.crew_id and c.owner = me));
end $$;

create or replace function public.react_crew_post(p_post uuid, p_kind text, p_on boolean)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.crew_me();
begin
  if not p_on then
    delete from public.crew_post_reactions where post_id = p_post and user_id = me and kind = p_kind;
    return;
  end if;
  if not exists (select 1 from public.crew_posts p where p.id = p_post and public.in_crew(p.crew_id, me)
                   and not public.held_back('crew_post', p.id) and not public.kept_apart(me, p.author)) then
    raise exception 'That post isn''t there any more.';
  end if;
  insert into public.crew_post_reactions (post_id, user_id, kind) values (p_post, me, p_kind) on conflict do nothing;
end $$;

/**
 * The smack board, newest first, before `p_before`: each post with its author's name and photo and its reactions.
 * A reported post is held back from everyone but its author; anyone kept apart from the rider asking is left out.
 */
create or replace function public.crew_posts_page(p_crew uuid, p_before timestamptz, p_limit integer)
returns table (id uuid, author uuid, display_name text, photo text, kind text, body text, sticker text, picture text,
               mentions uuid[], data jsonb, reactions jsonb, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.id, p.author,
         case when p.author <> (select auth.uid()) and public.held_back('rider', p.author) then 'Rider' else pr.display_name end,
         case when p.author <> (select auth.uid()) and public.held_back('rider', p.author) then null else pr.photo end,
         p.kind, p.body, p.sticker, p.picture, p.mentions, p.data,
         coalesce((select jsonb_agg(jsonb_build_object('u', x.user_id, 'k', x.kind))
                     from public.crew_post_reactions x
                     where x.post_id = p.id and (x.user_id = (select auth.uid()) or not public.kept_apart((select auth.uid()), x.user_id))), '[]'::jsonb),
         p.created_at
  from public.crew_posts p
  join public.profiles pr on pr.user_id = p.author
  where p.crew_id = p_crew
    and public.in_crew(p_crew, (select auth.uid())) and not public.is_banned((select auth.uid()))
    and p.created_at < coalesce(p_before, 'infinity')
    and (p.author = (select auth.uid()) or (not public.held_back('crew_post', p.id) and not public.kept_apart((select auth.uid()), p.author)
                                             and not public.is_banned(p.author)))
  order by p.created_at desc
  limit least(greatest(coalesce(p_limit, 50), 1), 100)
$$;

/** Posts from the last two weeks that mention this rider, for the Inbox. */
create or replace function public.my_crew_mentions(p_since timestamptz)
returns table (id uuid, crew_id uuid, crew_name text, author uuid, display_name text, body text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.id, p.crew_id,
         case when public.held_back('crew', c.id) or public.under_review('crew', c.id) then 'Crew' else c.name end,
         p.author,
         case when public.held_back('rider', p.author) then 'Rider' else pr.display_name end,
         p.body, p.created_at
  from public.crew_posts p
  join public.crews c on c.id = p.crew_id
  join public.profiles pr on pr.user_id = p.author
  where (select auth.uid()) = any (p.mentions)
    and p.created_at > greatest(coalesce(p_since, '-infinity'), now() - interval '14 days')
    and public.in_crew(p.crew_id, (select auth.uid())) and not public.is_banned((select auth.uid()))
    and not public.held_back('crew_post', p.id) and not public.kept_apart((select auth.uid()), p.author)
  order by p.created_at desc
  limit 50
$$;

/** A smack board picture may be read by the crew while its post is there and not held back. */
create or replace function public.crew_picture_visible(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.crew_posts p
    where p.picture = p_name
      and public.in_crew(p.crew_id, (select auth.uid()))
      and (p.author = (select auth.uid()) or (not public.held_back('crew_post', p.id) and not public.kept_apart((select auth.uid()), p.author)))
  )
$$;

drop policy if exists crankhog_crew_read_pictures on storage.objects;
create policy crankhog_crew_read_pictures on storage.objects
  for select to authenticated
  using (bucket_id = 'crankhog' and name like '%/crew/%' and public.crew_picture_visible(name));

-- Reports ------------------------------------------------------------------------------------

/**
 * As before (*_community_profiles_fixes.sql), and posts on a smack board, a crew race's name and facts, and the lines
 * on its race week and packing lists can be reported by anyone in the crew; a rider's report also carries the coach's notes on their race lines.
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
    select p.author, 'Smack board post: ' || coalesce(p.body, '(no words)') || coalesce(E'\nSticker: ' || p.sticker, '')
        || coalesce(E'\nPicture: crankhog/' || p.picture, '')
      into owner, body
      from public.crew_posts p
      where p.id = new.target_id and p.kind = 'post' and public.in_crew(p.crew_id, me);
  elsif new.kind = 'crew_race' then
    select r.set_by, 'Crew race: ' || r.name || coalesce(E'\nRace facts: ' || left(r.info::text, 1500), '')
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
        || coalesce(E'\nCoach''s notes on their race lines: '
                    || (select string_agg(e.card #>> '{line,note}', ' / ') from public.crew_race_entries e where e.user_id = p.user_id and e.card #>> '{line,note}' is not null), '')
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
 * As before, and: a smack board post taken down is deleted (its picture can't be read once the post is gone), and so
 * is a line on a race's lists; a crew race's name taken down becomes "Race" and its facts go; a rider taken down loses the coach's notes on their lines.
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
    update public.crew_races set name = 'Race', info = null where id = r.target_id;
  elsif r.kind = 'crew_list_item' then
    delete from public.crew_race_list_items where id = r.target_id;
  elsif r.kind = 'rider' then
    update public.profiles set display_name = 'Rider', photo = null, status = null, card = card - 'race' - 'coach' - 'wrapped' where user_id = r.rider;
    update public.crew_race_entries set card = card #- '{line,note}' where user_id = r.rider and card is not null;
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

revoke execute on function public.crew_me() from public, anon, authenticated;
revoke execute on function public.race_crew(uuid) from public, anon, authenticated;
revoke execute on function public.crew_line(uuid, uuid, text, jsonb) from public, anon, authenticated;
revoke execute on function public.crew_bet_problem(uuid, jsonb, uuid, text, uuid) from public, anon, authenticated;
revoke execute on function public.runs_race_crew(uuid, uuid) from public, anon, authenticated;
-- the Storage policy calls it as the rider
revoke execute on function public.crew_picture_visible(text) from public, anon;
grant execute on function public.crew_picture_visible(text) to authenticated;

revoke execute on function public.set_crew_race(uuid, jsonb) from public, anon;
revoke execute on function public.clear_crew_race(uuid) from public, anon;
revoke execute on function public.crew_race(uuid) from public, anon;
revoke execute on function public.join_crew_race(uuid, boolean) from public, anon;
revoke execute on function public.leave_crew_race(uuid) from public, anon;
revoke execute on function public.save_race_card(uuid, jsonb, boolean) from public, anon;
revoke execute on function public.save_race_result(uuid, text, integer) from public, anon;
revoke execute on function public.crew_race_entries(uuid) from public, anon;
revoke execute on function public.ask_bookie(uuid, uuid) from public, anon;
revoke execute on function public.answer_bookie(uuid, boolean) from public, anon;
revoke execute on function public.drop_bookie(uuid) from public, anon;
revoke execute on function public.my_bookie_asks() from public, anon;
revoke execute on function public.place_bet(uuid, text, jsonb, integer, integer) from public, anon;
revoke execute on function public.take_bet(uuid) from public, anon;
revoke execute on function public.cancel_bet(uuid) from public, anon;
revoke execute on function public.crew_race_bets(uuid) from public, anon;
revoke execute on function public.mark_square(uuid, uuid, numeric, boolean) from public, anon;
revoke execute on function public.crew_race_squares(uuid) from public, anon;
revoke execute on function public.post_to_crew(uuid, uuid, text, text, boolean, uuid[]) from public, anon;
revoke execute on function public.delete_crew_post(uuid) from public, anon;
revoke execute on function public.react_crew_post(uuid, text, boolean) from public, anon;
revoke execute on function public.crew_posts_page(uuid, timestamptz, integer) from public, anon;
revoke execute on function public.my_crew_mentions(timestamptz) from public, anon;
revoke execute on function public.crew_avatars(uuid) from public, anon;
revoke execute on function public.crew_race_hours(uuid) from public, anon;
revoke execute on function public.add_race_list_item(uuid, text, text, text) from public, anon;
revoke execute on function public.answer_race_list_item(uuid, boolean) from public, anon;
revoke execute on function public.drop_race_list_item(uuid) from public, anon;
revoke execute on function public.crew_race_list(uuid) from public, anon;
revoke execute on function public.my_race_list_asks() from public, anon;

grant execute on function public.set_crew_race(uuid, jsonb) to authenticated;
grant execute on function public.clear_crew_race(uuid) to authenticated;
grant execute on function public.crew_race(uuid) to authenticated;
grant execute on function public.join_crew_race(uuid, boolean) to authenticated;
grant execute on function public.leave_crew_race(uuid) to authenticated;
grant execute on function public.save_race_card(uuid, jsonb, boolean) to authenticated;
grant execute on function public.save_race_result(uuid, text, integer) to authenticated;
grant execute on function public.crew_race_entries(uuid) to authenticated;
grant execute on function public.ask_bookie(uuid, uuid) to authenticated;
grant execute on function public.answer_bookie(uuid, boolean) to authenticated;
grant execute on function public.drop_bookie(uuid) to authenticated;
grant execute on function public.my_bookie_asks() to authenticated;
grant execute on function public.place_bet(uuid, text, jsonb, integer, integer) to authenticated;
grant execute on function public.take_bet(uuid) to authenticated;
grant execute on function public.cancel_bet(uuid) to authenticated;
grant execute on function public.crew_race_bets(uuid) to authenticated;
grant execute on function public.mark_square(uuid, uuid, numeric, boolean) to authenticated;
grant execute on function public.crew_race_squares(uuid) to authenticated;
grant execute on function public.post_to_crew(uuid, uuid, text, text, boolean, uuid[]) to authenticated;
grant execute on function public.delete_crew_post(uuid) to authenticated;
grant execute on function public.react_crew_post(uuid, text, boolean) to authenticated;
grant execute on function public.crew_posts_page(uuid, timestamptz, integer) to authenticated;
grant execute on function public.my_crew_mentions(timestamptz) to authenticated;
grant execute on function public.crew_avatars(uuid) to authenticated;
grant execute on function public.crew_race_hours(uuid) to authenticated;
grant execute on function public.add_race_list_item(uuid, text, text, text) to authenticated;
grant execute on function public.answer_race_list_item(uuid, boolean) to authenticated;
grant execute on function public.drop_race_list_item(uuid) to authenticated;
grant execute on function public.crew_race_list(uuid) to authenticated;
grant execute on function public.my_race_list_asks() to authenticated;
