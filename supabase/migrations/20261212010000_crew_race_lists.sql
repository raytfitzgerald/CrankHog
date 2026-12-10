-- CrankHog crews, part three (December 2026): the race week list and the
-- packing list, everyone's training hours by week, and the swim course, on
-- top of *_crew_races.sql.
--
-- An earlier draft of *_crew_races.sql is on the hosted project already
-- (from the first, second or third commit of PR #141: with or without the
-- crew avatars and the swim course), so that file stays as it was and
-- everything since is here, written to run on top of any of those drafts, or
-- again over itself: tables, columns and indexes only if missing, every
-- function it touches replaced, constraints made again, grants restated. It
-- adds no rows. This is the one to run on hosted.
--
-- - Everyone in the race sees the hours each of them rode each UTC week up
--   to it: totals from shared rides as the crew board counts them.
-- - The race week list and the packing list are made on each rider's device;
--   whoever runs the crew adds lines to them for everyone, and anyone else
--   can ask to. A line can be reported (crew_list_item) and is limited to 40
--   a day (crew_list).
-- - The crew's avatars (for its banner), and a race's swim course, for a
--   draft from before them.

-- Reports and limits: lines on the lists ---------------------------------------------------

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

-- The swim course, for a draft from before it -------------------------------------------------

alter table public.crew_races add column if not exists swim_course jsonb
  check (swim_course is null or (jsonb_typeof(swim_course) = 'object' and octet_length(swim_course::text) <= 196608));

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

-- a draft's crew_race returns one column fewer, which "or replace" can't change
drop function if exists public.crew_race(uuid);
/** The crew's race, for a member: its name and facts held back while reported (but from whoever set them). */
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

-- The crew's avatars, for a draft from before them ---------------------------------------------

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

alter table public.crew_race_list_items enable row level security;
-- nobody reads or writes it directly: only through the functions below
revoke all on public.crew_race_list_items from public, anon, authenticated;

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

revoke execute on function public.runs_race_crew(uuid, uuid) from public, anon, authenticated;

revoke execute on function public.set_crew_race(uuid, jsonb) from public, anon;
revoke execute on function public.crew_race(uuid) from public, anon;
revoke execute on function public.crew_avatars(uuid) from public, anon;
revoke execute on function public.crew_race_hours(uuid) from public, anon;
revoke execute on function public.add_race_list_item(uuid, text, text, text) from public, anon;
revoke execute on function public.answer_race_list_item(uuid, boolean) from public, anon;
revoke execute on function public.drop_race_list_item(uuid) from public, anon;
revoke execute on function public.crew_race_list(uuid) from public, anon;
revoke execute on function public.my_race_list_asks() from public, anon;

grant execute on function public.set_crew_race(uuid, jsonb) to authenticated;
grant execute on function public.crew_race(uuid) to authenticated;
grant execute on function public.crew_avatars(uuid) to authenticated;
grant execute on function public.crew_race_hours(uuid) to authenticated;
grant execute on function public.add_race_list_item(uuid, text, text, text) to authenticated;
grant execute on function public.answer_race_list_item(uuid, boolean) to authenticated;
grant execute on function public.drop_race_list_item(uuid) to authenticated;
grant execute on function public.crew_race_list(uuid) to authenticated;
grant execute on function public.my_race_list_asks() to authenticated;
