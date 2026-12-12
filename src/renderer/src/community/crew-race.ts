// A crew race on this device: after each sync, for every crew race this rider
// is in, their card goes up (core/crew-race/card.ts): the predicted bike split
// from their own FTP, weight and bike on the race's course, tuned by their own
// past races (core/crew-race/calibrate.ts), how sure it is, a word on their
// training; their line moves on Mondays, with their AI coach's take.
// Their rides, power, FTP and weight never leave the device. The race is kept
// on their calendar too, so Home counts it down and a plan can build to it.
import type { CrewRace, RaceEntry } from '@cloud/crew-race'
import { RaceOddsSchema } from '@core/ai/schemas'
import { boundTake, clipNote, daysOut, earlierWeeks, LINE_MODEL, lineDue, nextRaceCard, NOTE_MAX, retuneDue, sameWeek, takeDue, trainingStatus, weeksOut, withEarlierWeeks, type CoachTake, type RaceCard } from '@core/crew-race/card'
import { addedRaceAt, applyTuning, findPastRaces, importedRidesForRaces, isIndoorRide, mergePastRaces, onRaceDay, tuneFromRaces, tuningKey, type ImportedRide, type PastRace, type Tuning } from '@core/crew-race/calibrate'
import { courseRoute } from '@core/crew-race/course'
import { predictionSpread, predictSplit, raceFtp, usableEftp, usableEstimate, type Prediction, type RiderModel } from '@core/crew-race/predict'
import { estimateFtp, mergeMmp } from '@core/metrics'
import { activityGroup } from '@core/sport/group'
import { RACE_KIND_LABEL } from '@core/crew-race/types'
import { isSyncedRide } from '@core/community/activity'
import { cleanShoutOut } from '@core/community/shoutout'
import { hasBlockedWords } from '@core/community/filter'
import type { Route } from '@core/routes/model'
import { CREW_RACE_MARK, isCrewRaceMark, type DayMark } from '@core/workout/plan'
import { dateKey, dateKeyToMs } from '@core/workout/schedule'
import { coachContext, coachVoiceForFriends } from '../ai/client'
import { coachPack } from '../coach/custom'
import { aiReady } from '../coach/quips'
import { currentFtp, currentProfile, ftpHistory } from '../db/athlete-repo'
import { db } from '../db/db'
import { pmcSeries } from '../db/fitness'
import { removeMarks, restoreMark } from '../plan/day-marks-repo'
import { bridge } from '../platform/bridge'
import { isNative } from '../platform/native'
import { settingsStore } from '../stores/settings'
import { community } from './client'

const DAY = 86_400_000

/** The book is play money settled between riders: App Review could take it for gambling, so the iPhone build leaves it out. */
export const bookShown = (): boolean => !isNative()
/** The calendar mark a crew race keeps on this rider's calendar. */
export const raceMarkId = (raceId: string) => `${CREW_RACE_MARK}${raceId}`

/**
 * The FTP this rider's power of the 90 days up to `at` shows, when it's one to weigh against `setW`, or null: their best
 * efforts in CrankHog (a critical power fit, or a best 20 minutes near their FTP: `usableEstimate`), or intervals.icu's
 * eFTP as of their latest ride synced from there, which knows their rides done elsewhere, outdoors too (from 85 % of
 * their FTP: `usableEftp`); the higher of the two, since a low one says how hard they've gone lately, not what they can
 * do. `raceFtp` then weighs it against the FTP they set.
 *
 * For a past race (`race`), nothing from its own day counts: the race's own power (its FIT file in the history, or
 * intervals.icu's eFTP as of its bike leg, which takes in the race) would help set the FTP it's then graded against,
 * pulling its tuning toward no change. An added race's day is its whole date anywhere on Earth (`onRaceDay`); a found
 * one is its bike leg's start, so the 12 hours before it (the swim, a warm-up) go too.
 */
export async function estimatedFtpAt(at: number, setW: number, race?: Pick<PastRace, 'at' | 'day'>): Promise<number | null> {
  const d = db()
  const [rides, others] = await Promise.all([
    d.rides.where('startedAt').between(at - 90 * DAY, at, true, true).toArray(),
    d.activities.where('startedAt').between(at - 90 * DAY, at, true, true).toArray(),
  ])
  const ownDay = (t: number) => !!race && (race.day ? onRaceDay(race.day, t) : t > race.at - RACE_DAY_BEFORE_MS)
  let mmp: { durationS: number; watts: number }[] = []
  for (const r of rides) if (!r.simulated && !ownDay(r.startedAt)) mmp = mergeMmp(mmp, r.mmp)
  const own = usableEstimate(estimateFtp(mmp), setW)
  const latest = others.filter((a) => a.eftpW && isSyncedRide(a) && !ownDay(a.startedAt)).sort((x, y) => y.startedAt - x.startedAt)[0]
  const icu = latest ? usableEftp(latest.eftpW, setW) : null
  const best = Math.max(own ?? 0, icu ?? 0)
  return best > 0 ? Math.round(best) : null
}

/** What a found race's day holds before its bike leg starts (the swim, a warm-up), for `estimatedFtpAt`. */
const RACE_DAY_BEFORE_MS = 12 * 3_600_000

/** A race up to this long before the first FTP in CrankHog is ridden with that FTP; older ones can't be. */
const FIRST_FTP_REACH_MS = 365 * DAY

/** The rider as the model rides them at `at`, with the FTPs it was worked out from. */
export interface RiderAt {
  rider: RiderModel
  /** The FTP set in CrankHog then, W. */
  setW: number
  /** What their best efforts showed then, W, or null. */
  estimatedW: number | null
}

/**
 * This rider at `at` for the model: their FTP then checked against their power then (`raceFtp`), their weight then,
 * and their bike and drag as set now. A past race (`past`) before their first FTP in CrankHog takes that first FTP if
 * it came within a year. A past race (`race`) leaves its own day out of the power (`estimatedFtpAt`). Null without a
 * real FTP and weight: a line from the app's defaults would be a guess the crew bets on.
 */
export async function riderAt(at: number, past = false, race?: Pick<PastRace, 'at' | 'day'>): Promise<RiderAt | null> {
  let ftp = await currentFtp(at)
  if (!ftp && past) {
    const first = await db().ftpHistory.orderBy('date').first()
    if (first && first.date - at <= FIRST_FTP_REACH_MS) ftp = first
  }
  const profile = (await currentProfile(at)) ?? (past ? await db().profile.orderBy('from').first() : null)
  if (!ftp?.ftpW || !profile?.weightKg) return null
  const estimatedW = await estimatedFtpAt(at, ftp.ftpW, race)
  const trainer = settingsStore.getState().trainer
  return { rider: { ftpW: raceFtp(ftp.ftpW, estimatedW), weightKg: profile.weightKg, bikeKg: trainer.bikeKg, cda: trainer.cda }, setW: ftp.ftpW, estimatedW }
}

/**
 * This rider's numbers for the model: never sent anywhere. Null without a real FTP and weight: a line from the app's
 * defaults would be a guess the crew bets on.
 */
export async function myRiderModel(now = Date.now()): Promise<RiderModel | null> {
  return (await riderAt(now))?.rider ?? null
}

/** How far back past races are looked for. */
const PAST_RACES_MS = 3 * 365 * DAY

/** The rider's past races: found in their synced rides, and the ones they added in the crew race (settings). */
export async function myPastRaces(now = Date.now()): Promise<PastRace[]> {
  const activities = (await db().activities.where('startedAt').between(now - PAST_RACES_MS, now).toArray()).map((a) => ({
    id: a.id,
    startedAt: a.startedAt,
    group: activityGroup(a),
    indoor: isIndoorRide(a.sport, a.subSport),
    name: a.label ?? a.name,
    movingS: a.movingS,
    elapsedS: a.elapsedS ?? null,
    distanceM: a.distanceM,
    climbM: a.climbM ?? null,
  }))
  // a race bike imported into the history from its FIT file is a ride there, not an activity
  const found = findPastRaces([...activities, ...importedRidesForRaces(await importedRides(now), activities)])
  const added: PastRace[] = settingsStore.getState().community.pastRaces.map((r) => ({
    id: r.id,
    name: r.name,
    // noon UTC on its day: the same time on every device, wherever it is
    at: addedRaceAt(r.on),
    day: r.on,
    kind: r.kind,
    distanceM: r.distanceM,
    climbM: r.climbM,
    splitS: r.splitS,
    from: 'added',
  }))
  return mergePastRaces(found, added)
}

/** A short hash of every ride's id: a ride added, deleted or pulled from another device, wherever in the history, changes it. */
async function ridesFingerprint(): Promise<string> {
  const ids = (await db().rides.toCollection().primaryKeys()).map(String).sort()
  let h = 2166136261
  for (const id of ids) for (let i = 0; i <= id.length; i++) h = Math.imul(h ^ (i < id.length ? id.charCodeAt(i) : 124), 16777619)
  return `${ids.length}:${(h >>> 0).toString(36)}`
}

/**
 * What riderAt reads for a past race, as one string: every FTP and weight row (both tables are tiny), the rides by
 * their ids (the best efforts come from them), intervals.icu's eFTPs, and the bike and drag.
 */
async function ridersInputs(): Promise<string> {
  const d = db()
  const [ftps, weights, rides, eftps] = await Promise.all([
    d.ftpHistory.toArray(),
    d.profile.toArray(),
    ridesFingerprint(),
    d.activities.filter((a) => !!a.eftpW).toArray(),
  ])
  const { bikeKg, cda } = settingsStore.getState().trainer
  return JSON.stringify([
    ftps.map((f) => [f.id, f.date, f.ftpW]),
    weights.map((w) => [w.id, w.from, w.weightKg ?? null]),
    rides,
    eftps.map((a) => [a.id, a.startedAt, a.eftpW]).sort((x, y) => String(x[0]).localeCompare(String(y[0]))),
    bikeKg,
    cda,
  ])
}

/** The rides imported from FIT files in the three years past races are looked for, while the rides stay the same (whole rides are big to read every time). */
let imported: { key: string; rides: ImportedRide[] } = { key: '', rides: [] }

async function importedRides(now: number): Promise<ImportedRide[]> {
  const key = `${await ridesFingerprint()}|${dateKey(now)}`
  if (imported.key !== key) {
    const rows = await db().rides.where('startedAt').between(now - PAST_RACES_MS, now).toArray()
    const rides = rows
      .filter((r) => r.imported && !r.simulated && r.distanceM > 0)
      .map((r) => ({ id: r.id, name: r.name, startedAt: r.startedAt, movingS: r.movingS, elapsedS: r.elapsedS, distanceM: r.distanceM, elevationGainM: r.elevationGainM }))
    imported = { key, rides }
  }
  return imported.rides
}

/** The rider at each past race's time, while what that reads stays the same: the one costly part of tuning. */
let riders: { key: string; at: Map<number, RiderModel | null> } = { key: '', at: new Map() }

/** For tests: forget the riders worked out for past races. */
export const forgetRidersAtRaces = () => {
  riders = { key: '', at: new Map() }
  imported = { key: '', rides: [] }
}

/**
 * How this rider's past races tune their line (factor 1 with none that count). The races and their fingerprint are
 * read fresh every time, so every device works them out from what it holds now; only the rider at each race's time is
 * kept, while their FTPs, weights, rides, bike and drag stay as they were.
 */
export async function myTuning(now = Date.now()): Promise<Tuning> {
  const races = await myPastRaces(now)
  const key = await ridersInputs()
  if (riders.key !== key) riders = { key, at: new Map() }
  for (const r of races) if (!riders.at.has(r.at)) riders.at.set(r.at, (await riderAt(r.at, true, r))?.rider ?? null)
  return tuneFromRaces(races, (at) => riders.at.get(at) ?? null, now, new Set(settingsStore.getState().community.pastRacesOff))
}

const routes = new Map<string, Route>()
/** The race's bike course as a Route (cached per race and change). */
export function bikeRoute(race: CrewRace): Route | null {
  if (!race.bikeCourse) return null
  const key = `${race.id}|${race.updatedAt}|bike`
  let r = routes.get(key)
  if (!r) {
    r = courseRoute(race.bikeCourse, `crew-race-${race.id}-bike`)
    routes.set(key, r)
  }
  return r
}

/** The race's swim course as a Route (cached per race and change): no heights, just where it goes. */
export function swimRoute(race: CrewRace): Route | null {
  if (!race.swimCourse) return null
  const key = `${race.id}|${race.updatedAt}|swim`
  let r = routes.get(key)
  if (!r) {
    r = courseRoute(race.swimCourse, `crew-race-${race.id}-swim`)
    routes.set(key, r)
  }
  return r
}

export function runRoute(race: CrewRace): Route | null {
  if (!race.runCourse) return null
  const key = `${race.id}|${race.updatedAt}|run`
  let r = routes.get(key)
  if (!r) {
    r = courseRoute(race.runCourse, `crew-race-${race.id}-run`)
    routes.set(key, r)
  }
  return r
}

/** This rider's prediction on a race, as the line and their pacing plan take it. */
export interface MyPrediction {
  /** Tuned by their past races: the split and timeline. The power is the model's. */
  prediction: Prediction
  /** The model's split before tuning, s. */
  modelS: number
  sigmaS: number
  tuning: Tuning
  /** The FTP set in CrankHog, what their best efforts show, and what the model rode with, W. */
  ftp: { setW: number; estimatedW: number | null; usedW: number }
}

/** This rider's prediction on the race's bike course, tuned by their past races (worked out here unless given), with its spread; null without a course. */
export async function myPrediction(race: CrewRace, now = Date.now(), tuned?: Tuning): Promise<MyPrediction | null> {
  const route = bikeRoute(race)
  if (!route) return null
  const me = await riderAt(now)
  if (!me) return null
  const model = predictSplit(route.profile, me.rider, { kind: race.kind, bunch: race.bunch, tempC: race.info.weather?.highC ?? null })
  if (!model) return null
  const tuning = tuned ?? (await myTuning(now))
  const prediction = applyTuning(model, tuning.factor)
  const ftps = await ftpHistory()
  const lastFtp = [...ftps].reverse().find((f) => f.date <= now)
  const ftpAgeWeeks = lastFtp ? (now - lastFtp.date) / (7 * DAY) : 99
  const sigmaS = predictionSpread(prediction.seconds, { weeksOut: weeksOut(dateKey(now), race.raceOn), ftpAgeWeeks, kind: race.kind, bunch: race.bunch, tunedBy: tuning.count })
  return { prediction, modelS: model.seconds, sigmaS, tuning, ftp: { setW: me.setW, estimatedW: me.estimatedW, usedW: me.rider.ftpW } }
}

/**
 * The line each of `weeks` would have had with what's known now: the rider as they were that Monday (FTP, weight and
 * best efforts then), tuned by their past races as now, on the race's course. Null for a week they can't be ridden
 * for (no FTP then). `reachBack` takes their first FTP and weight back to a week before them (a retune: weeks they had a
 * line, so a CrankHog FTP); without it such a week stays null (the weeks before they joined: no training to show).
 */
export async function rebuiltHistory(race: CrewRace, weeks: readonly { week: string }[], tuning: Tuning, reachBack = true): Promise<Record<string, number | null>> {
  const route = bikeRoute(race)
  const out: Record<string, number | null> = {}
  for (const { week } of weeks) {
    const me = route ? await riderAt(dateKeyToMs(week) + 12 * 3_600_000, reachBack) : null
    const p = me && route ? predictSplit(route.profile, me.rider, { kind: race.kind, bunch: race.bunch, tempC: race.info.weather?.highC ?? null }) : null
    out[week] = p ? applyTuning(p, tuning.factor).seconds : null
  }
  return out
}

/**
 * The card with the chart's weeks before its first line filled in, when they're due (`earlierWeeks`): a rider who
 * joined late, or a card from before this, still shows how their training moved the line.
 */
async function fillEarlierWeeks(race: CrewRace, card: RaceCard, tuning: Tuning, today: string): Promise<RaceCard> {
  const due = earlierWeeks(card, race.raceOn, today)
  if (!due) return card
  const history = await rebuiltHistory(race, due.weeks.map((week) => ({ week })), tuning, false)
  return withEarlierWeeks(card, history, due.from)
}

/** Whether this device can give the coach's take: AI set up and the coach on. */
async function canTake(): Promise<boolean> {
  return settingsStore.getState().coach.enabled && (await aiReady())
}

/**
 * Whether a coach's note is fit for crew-mates who aren't friends: no figures at all (no watts, kilos, FTP, dates or
 * times), whatever the prompt said, and no listed word.
 */
export function noteFit(note: string | null): note is string {
  return !!note && !/\d/.test(note) && !hasBlockedWords(note)
}

/** When each race's take last failed: tried again a day later, not every sync. */
const takeFailedAt = new Map<string, number>()
/** This week's take for each race: one AI call a week, whatever happens to the card it went on. */
const takes = new Map<string, CoachTake>()

/** The coach's take on the line (AI), or null without AI or when it fails. The rider's name never goes. */
async function coachTake(race: CrewRace, model: { seconds: number; sigmaS: number; tunedBy: number }, now: number): Promise<CoachTake | null> {
  const prefs = settingsStore.getState()
  if (!(await canTake())) return null
  const had = takes.get(race.id)
  // (a new coach chosen since gets their own say)
  if (had && sameWeek(had.at, now) && (!had.note || had.coachId === prefs.coach.personaId)) return had
  if (now - (takeFailedAt.get(race.id) ?? -Infinity) < DAY) return null
  const failed = (): null => (takeFailedAt.set(race.id, now), null)
  const route = bikeRoute(race)
  const h = (s: number) => {
    const m = Math.round(s / 60)
    return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`
  }
  const input = [
    coachVoiceForFriends(),
    `The race: ${RACE_KIND_LABEL[race.kind]}, on ${race.raceOn} (${daysOut(dateKey(now), race.raceOn)} days away)${race.bunch ? ', ridden in a bunch' : ''}.`,
    route ? `The bike course: ${(route.distanceM / 1000).toFixed(1)} km with ${Math.round(route.elevationGainM)} m of climbing.` : '',
    race.info.weather?.highC != null ? `Usual high: ${race.info.weather.highC} °C.` : '',
    `CrankHog's model predicts a bike split of ${h(model.seconds)}, give or take ${Math.round(model.sigmaS / 60)} minutes${model.tunedBy ? `, tuned by ${model.tunedBy} past race${model.tunedBy === 1 ? '' : 's'} of the rider's own` : ''}.`,
    '',
    'The rider’s training:',
    await coachContext(now, undefined, 6000),
  ]
    .filter(Boolean)
    .join('\n')
  try {
    const r = await bridge().invoke('ai.structured', { purpose: 'race-odds', input: input.slice(0, 38_000) })
    const parsed = r.ok ? RaceOddsSchema.safeParse(r.value) : null
    if (!parsed?.success) return failed()
    const bounded = boundTake(parsed.data)
    const tidy = cleanShoutOut(parsed.data.note)
    const note = noteFit(tidy) ? clipNote(tidy, NOTE_MAX) : null
    const take: CoachTake = { ...bounded, note, coachName: note ? coachPack(prefs.coach.personaId).meta.name : null, coachId: note ? prefs.coach.personaId : null, at: now }
    takes.set(race.id, take)
    return take
  } catch {
    return failed()
  }
}

/** Whether a fresh card says anything the one up doesn't. */
const changed = (a: RaceCard | null, b: RaceCard) =>
  !a ||
  a.line?.centerS !== b.line?.centerS ||
  a.line?.sigmaS !== b.line?.sigmaS ||
  a.line?.note !== b.line?.note ||
  a.status !== b.status ||
  a.weeks.length !== b.weeks.length ||
  (a.tuned ?? null) !== (b.tuned ?? null) ||
  (a.filledFrom ?? null) !== (b.filledFrom ?? null) ||
  b.at - a.at > DAY

/** A short fingerprint of a whole course: any change to any point changes it. */
function courseHash(pts: readonly (number | null)[]): string {
  let h = 2166136261
  for (const p of pts) {
    const s = String(p)
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
    h = Math.imul(h ^ 44, 16777619)
  }
  return (h >>> 0).toString(36)
}

/**
 * What a rider's line is set against: the parts of the race the prediction rides on, as the database counts them
 * (day, kind, bunch, the bike course's points), and when it last saw one change (`basisAt`, which makes older lines
 * stale). Changing any sets a fresh line at once; the heat moves the model but waits for Monday, as the database does.
 */
export const raceBasis = (race: CrewRace): string =>
  [race.kind, race.bunch ? 'bunch' : 'alone', race.raceOn, race.bikeCourse ? `${race.bikeCourse.pts.length}:${courseHash(race.bikeCourse.pts)}` : 'none', race.basisAt ?? ''].join('|')

/**
 * Works out this rider's card for one race and puts it up when it changed. The line moves on Mondays (with the
 * coach's take, when they have AI; a device without AI keeps the last take, and one with AI can still give this week's
 * later in the week) or when the race changes. Nothing goes up once the race has started: the field is set and bets
 * stand on it.
 */
export async function publishRaceCard(race: CrewRace, mine: RaceEntry, now = Date.now()): Promise<RaceCard | null> {
  if (now >= race.startsAt) return mine.card
  // a card a newer version of the app set (another of the rider's devices, updated first) is that version's to move
  if ((mine.card?.model ?? 1) > LINE_MODEL) return mine.card
  const today = dateKey(now)
  const pmc = await pmcSeries(60).catch(() => [])
  const status = trainingStatus(pmc, daysOut(today, race.raceOn))
  const basis = raceBasis(race)
  // the past races tuning the line: when they change, the line is set again at once, at any distance (retune_race_line)
  const tuning = await myTuning(now)
  const tuned = tuningKey(tuning)
  const retune = retuneDue(mine.card, basis, tuned)
  const retake = mine.shares && takeDue(mine.card, now) && mine.card?.basis === basis && (await canTake())
  // the chart's weeks before the first line, ridden again once (a late joiner's training before they joined counts too)
  const filled = (c: RaceCard) => fillEarlierWeeks(race, c, tuning, today)
  let card: RaceCard
  if (mine.card?.line && !retake && !retune && !lineDue(mine.card, now, basis)) {
    card = await filled({ ...mine.card, at: now, status })
  } else {
    const model = await myPrediction(race, now, tuning)
    const seconds = model ? { seconds: model.prediction.seconds, sigmaS: model.sigmaS } : null
    const coach = model && seconds && mine.shares ? await coachTake(race, { ...seconds, tunedBy: model.tuning.count }, now) : null
    const at: Parameters<typeof nextRaceCard>[4] = { today, now, basis, retake, last: mine.lastLine, tuned }
    if (retune && seconds) {
      // the weeks before it recalculated as well, so the chart shows the training, not the correction
      const history = await rebuiltHistory(race, mine.card?.weeks ?? [], tuning)
      const fresh = await filled(nextRaceCard(mine.card, seconds, status, coach, { ...at, retune: true, history }))
      try {
        await community.retuneRaceLine(race.id, fresh, mine.shares)
        return fresh
      } catch {
        // a database without retune_race_line yet: this week's band, keeping the old fingerprint so it's tried again
        at.tuned = mine.card?.tuned ?? undefined
      }
    }
    card = await filled(nextRaceCard(mine.card, seconds, status, coach, at))
    if (changed(mine.card, card)) {
      try {
        await community.saveRaceCard(race.id, card, mine.shares)
      } catch (e) {
        // a week's move the database says came too soon (this device's clock ahead of it): the in-week band instead
        if (!/tenth at most|spread moves/.test(e instanceof Error ? e.message : String(e))) throw e
        card = await filled(nextRaceCard(mine.card, seconds, status, coach, { ...at, tight: true }))
        if (changed(mine.card, card)) await community.saveRaceCard(race.id, card, mine.shares)
      }
    }
    return card
  }
  if (changed(mine.card, card)) await community.saveRaceCard(race.id, card, mine.shares)
  return card
}

/** Puts the race on this rider's calendar (an A race unless they've marked it otherwise), or moves it with the race. */
export async function keepRaceOnCalendar(race: CrewRace, priority?: DayMark['priority']): Promise<void> {
  const id = raceMarkId(race.id)
  const had = await db().dayMarks.get(id)
  const mark: DayMark = { id, date: race.raceOn, kind: 'event', name: race.name, priority: priority ?? had?.priority ?? 'A' }
  if (had && had.date === mark.date && had.name === mark.name && had.priority === mark.priority) return
  await restoreMark(mark)
}

/** After each sync: every crew race this rider is in gets their fresh card, and stays on their calendar. */
export async function publishCrewRaces(me: string, crewIds: readonly string[], now = Date.now()): Promise<void> {
  const inRaces = new Set<string>()
  let heardAll = true
  for (const crewId of crewIds) {
    try {
      const race = await community.crewRace(crewId)
      if (!race) continue
      const entries = await community.raceEntries(race.id)
      const mine = entries.find((e) => e.userId === me)
      if (!mine) continue
      inRaces.add(raceMarkId(race.id))
      await keepRaceOnCalendar(race)
      // a week after the race the card has nothing more to say
      if (now > race.startsAt + 7 * DAY) continue
      // a card the database won't take this time (a line held while bets name the rider, say) tries again next sync,
      // and never keeps the calendar from being tidied
      await publishRaceCard(race, mine, now).catch(() => undefined)
    } catch {
      // one crew's race failing (an older database, say) leaves the others, and every calendar mark as it is
      heardAll = false
    }
  }
  // a race cleared, left elsewhere or in a crew this rider left comes off the calendar, once every crew answered
  if (!heardAll) return
  const today = dateKey(now)
  const gone = (await db().dayMarks.toArray()).filter((m) => isCrewRaceMark(m) && !inRaces.has(m.id) && m.date >= today)
  if (gone.length > 0) await removeMarks(gone.map((m) => m.id))
}
