// A rider's own races tune their line. The model rides a course from FTP,
// weight and the road's physics, but every rider is off from it in ways a
// device can't see: a position slipperier or not than the settings say, how
// hard they really race, what a course's turns and aid stations cost them.
// Their past bike splits say how far off, for them: each is ridden again by
// the model, with the FTP and weight they had then, on a course of the same
// length and climbing, and the real time over the model's is that race's
// ratio. The line takes the usual ratio (recent races count more), pulled
// towards none at all while there are few.
//
// Past races are found in the outdoor rides synced from intervals.icu (a
// ride with a swim ending just before it and a run starting just after it is
// a triathlon's bike), or typed in by the rider. They never leave the device:
// only the line does.
import type { ProfilePoint } from '../routes/model'
import type { SportGroup } from '../sport/group'
import { dateKey, type DateKey } from '../workout/schedule'
import { predictSplit, type Prediction, type RiderModel } from './predict'
import type { RaceKind } from './types'

export interface PastRace {
  /** A found race is its activity's id; one the rider added, its own. */
  id: string
  name: string
  /** When it started, ms. */
  at: number
  kind: RaceKind
  distanceM: number
  /** The climbing, m. */
  climbM: number
  /** The bike split, s. */
  splitS: number
  /** Found in the rider's synced rides, or added by them. */
  from: 'found' | 'added'
  /** The day an added race was raced, as the rider gave it (its `at` is that day's noon UTC, `addedRaceAt`). */
  day?: DateKey
}

/** Why a past race doesn't count: the rider turned it off, CrankHog had no FTP for them then, or it's too far off the model to be a race effort. */
export type NotCounted = 'off' | 'no-ftp' | 'off-the-scale'

export interface TunedRace extends PastRace {
  /** The model's split for it, with the rider as they were then, s; null when it couldn't be ridden. */
  modelS: number | null
  /** The real split over the model's. */
  ratio: number | null
  /** Null when it counts. */
  notCounted: NotCounted | null
}

export interface Tuning {
  /** What the model's prediction is multiplied by: 1 with no races. */
  factor: number
  /** How many races count. */
  count: number
  /** Every past race, newest first. */
  races: TunedRace[]
}

/** How the races are weighed: a race is worth half as much a year on, and the model's own answer counts as half a race. */
export const TUNING = {
  priorWeight: 0.5,
  halfLifeDays: 365,
  /** The factor is never more than this far either way. */
  min: 0.8,
  max: 1.3,
  /** A ratio outside these isn't taken as a race effort (a ride mistaken for a race, a time typed wrong). */
  ratioLo: 0.75,
  ratioHi: 1.5,
} as const

/** The grade of a made-up course's climbs, %. The model comes within a few per cent of a real course with this. */
export const STAND_IN_GRADE = 3.5
/** About how tall each of a made-up course's climbs is, m. */
const STAND_IN_CLIMB_M = 60
const STEP_M = 25

/**
 * A course of this length and climbing, standing in for one whose shape isn't known: climbs of 3.5 % each followed
 * by the same descent, spread evenly with flat road between. Ridden by the model it comes within a few per cent of
 * the real thing.
 */
export function standInCourse(distanceM: number, climbM: number): ProfilePoint[] {
  const pts: ProfilePoint[] = []
  let d = 0
  let e = 0
  const push = () => pts.push({ distM: Math.round(d * 10) / 10, ele: Math.round(e * 100) / 100, gradePct: 0, lat: 0, lon: 0 })
  push()
  const step = (len: number, grade: number) => {
    const k = Math.max(1, Math.ceil(len / STEP_M))
    for (let i = 0; i < k; i++) {
      d += len / k
      e += ((len / k) * grade) / 100
      pts[pts.length - 1]!.gradePct = grade
      push()
    }
  }
  // no more climbing than the course has room for: half of it up, half down
  const climb = Math.max(0, Math.min(climbM, (distanceM / 2) * (STAND_IN_GRADE / 100)))
  if (climb < 1) {
    step(distanceM, 0)
    return pts
  }
  const n = Math.max(1, Math.round(climb / STAND_IN_CLIMB_M))
  const up = climb / (STAND_IN_GRADE / 100) / n
  const flat = Math.max(0, distanceM / n - 2 * up)
  for (let i = 0; i < n; i++) {
    step(flat / 2, 0)
    step(up, STAND_IN_GRADE)
    step(up, -STAND_IN_GRADE)
    step(flat / 2, 0)
  }
  return pts
}

/** An activity as the finder needs it: one of the rider's synced or imported ones. */
export interface ActivityForRaces {
  id: string
  startedAt: number
  group: SportGroup
  /** Ridden indoors: a trainer or a virtual ride. */
  indoor: boolean
  name: string
  movingS: number
  /** Start to finish, s, when known: a race split counts the stops. */
  elapsedS?: number | null
  distanceM: number | null
  climbM?: number | null
}

/** A ride imported into the history from its FIT file, as the finder needs it (core/ride/types.ts RideSummary). */
export interface ImportedRide {
  id: string
  name: string
  startedAt: number
  movingS: number
  elapsedS: number
  distanceM: number
  elevationGainM: number | null
}

/** Two activities starting this close together are one (as intervals.icu's sync takes them). */
const SAME_START_MS = 90_000

/**
 * The rides imported into the history from their FIT files (a race bike a Garmin rider dragged in, say), as bikes the
 * finder may pair with a swim and a run, unless an activity ride starting within 90 s already stands for the same ride.
 */
export function importedRidesForRaces(rides: readonly ImportedRide[], activities: readonly ActivityForRaces[]): ActivityForRaces[] {
  const activityRides = activities.filter((a) => a.group === 'ride')
  return rides
    .filter((r) => !activityRides.some((a) => Math.abs(a.startedAt - r.startedAt) < SAME_START_MS))
    .map((r) => ({ id: r.id, startedAt: r.startedAt, group: 'ride', indoor: false, name: r.name, movingS: r.movingS, elapsedS: r.elapsedS, distanceM: r.distanceM, climbM: r.elevationGainM }))
}

/** The kind of triathlon from its bike's length. */
export function triKindFor(distanceM: number): RaceKind {
  if (distanceM < 30_000) return 'tri-sprint'
  if (distanceM < 65_000) return 'tri-olympic'
  if (distanceM < 130_000) return 'tri-70.3'
  return 'tri-full'
}

const HOUR = 3_600_000
const MINUTE = 60_000

const INDOOR_SUB = new Set(['indoor_cycling', 'virtual_activity', 'spin', 'trainer'])
/** Whether an activity was ridden indoors: intervals.icu's VirtualRide, or a FIT file's indoor or virtual sub-sport. */
export const isIndoorRide = (sport: string, subSport?: string | null): boolean => /virtual/i.test(sport) || (!!subSport && INDOOR_SUB.has(subSport))

/** How long a transition may take: from the swim's end to the ride's start, and from the ride's end to the run's start. */
export const TRANSITION_MAX_MS = 30 * MINUTE
/** A clock or a watch started a moment late: a leg may seem to start a little before the last one ended. */
const OVERLAP_MS = 5 * MINUTE

const endOf = (a: ActivityForRaces) => a.startedAt + 1000 * (a.elapsedS && a.elapsedS >= a.movingS ? a.elapsedS : a.movingS)
const follows = (gapMs: number) => gapMs >= -OVERLAP_MS && gapMs <= TRANSITION_MAX_MS

/** A triathlon in the rider's activities: its swim, bike and run. */
export interface TriathlonLegs<A extends ActivityForRaces = ActivityForRaces> {
  swim: A
  ride: A
  run: A
}

/**
 * Triathlons in the rider's activities: an outdoor ride of 15 km or more, with its climbing known, that started within
 * half an hour of a swim's end and ended within half an hour of a run's start, as a race's transitions do (a morning
 * swim, a ride with a café stop and a run at noon don't). Measured in time, not by the day on this device's clock, so
 * a race abroad is found wherever the device is. One race for each swim and run, the longest ride between them (two
 * uploads of the same ride count once).
 */
export function findTriathlons<A extends ActivityForRaces>(activities: readonly A[]): TriathlonLegs<A>[] {
  const swims = activities.filter((a) => a.group === 'swim')
  const runs = activities.filter((a) => a.group === 'run')
  const best = new Map<string, TriathlonLegs<A>>()
  for (const ride of activities) {
    if (ride.group !== 'ride' || ride.indoor || !ride.distanceM || ride.distanceM < 15_000 || ride.climbM == null || ride.movingS < 25 * 60) continue
    const swim = swims.filter((w) => follows(ride.startedAt - endOf(w))).sort((a, b) => endOf(b) - endOf(a))[0]
    const end = endOf(ride)
    const run = runs.filter((r) => follows(r.startedAt - end)).sort((a, b) => a.startedAt - b.startedAt)[0]
    if (!swim || !run) continue
    const pair = `${swim.id}|${run.id}`
    const had = best.get(pair)
    if (!had || ride.distanceM > (had.ride.distanceM ?? 0)) best.set(pair, { swim, ride, run })
  }
  return [...best.values()]
}

/** The triathlons in the rider's activities (`findTriathlons`) as past races: the bike split, its time start to finish (moving time when that's all there is, or when the stops look like more than a race's). */
export function findPastRaces(activities: readonly ActivityForRaces[]): PastRace[] {
  return findTriathlons(activities)
    .map(({ ride }): PastRace => {
      const distanceM = ride.distanceM!
      const elapsed = ride.elapsedS ?? null
      const splitS = elapsed !== null && elapsed >= ride.movingS && elapsed <= ride.movingS * 1.25 ? elapsed : ride.movingS
      return { id: ride.id, name: ride.name, at: ride.startedAt, kind: triKindFor(distanceM), distanceM, climbM: Math.max(0, ride.climbM!), splitS, from: 'found' }
    })
    .sort((a, b) => b.at - a.at)
}

/**
 * How the rider's past races tune the model: each ridden again with `riderAt` its day (null: no FTP then, so it
 * can't be), on a stand-in course of its length and climbing, and the real split over the model's taken as that
 * race's ratio. The factor is the weighted geometric mean of the ratios that count, each weighing half as much a year
 * on, with the model's own answer (a ratio of 1) counted as half a race, and kept within 0.8 to 1.3.
 */
export function tuneFromRaces(races: readonly PastRace[], riderAt: (at: number) => RiderModel | null, now: number, off: ReadonlySet<string> = new Set()): Tuning {
  let sumW = 0
  let sumLog = 0
  let count = 0
  const tuned = [...races]
    .sort((a, b) => b.at - a.at)
    .map((race): TunedRace => {
      const rider = riderAt(race.at)
      const p = rider ? predictSplit(standInCourse(race.distanceM, race.climbM), rider, { kind: race.kind, bunch: false, tempC: null }) : null
      const modelS = p ? p.seconds : null
      const ratio = modelS ? race.splitS / modelS : null
      const notCounted: NotCounted | null = off.has(race.id) ? 'off' : ratio === null ? 'no-ftp' : ratio < TUNING.ratioLo || ratio > TUNING.ratioHi ? 'off-the-scale' : null
      if (notCounted === null && ratio !== null) {
        const ageDays = Math.max(0, (now - race.at) / 86_400_000)
        const w = 0.5 ** (ageDays / TUNING.halfLifeDays)
        sumW += w
        sumLog += w * Math.log(ratio)
        count++
      }
      return { ...race, modelS, ratio, notCounted }
    })
  const raw = Math.exp(sumLog / (sumW + TUNING.priorWeight))
  const factor = Math.min(TUNING.max, Math.max(TUNING.min, raw))
  return { factor: count > 0 ? factor : 1, count, races: tuned }
}

/**
 * The past races the rider has: the ones found in their rides and the ones they added, with an added race standing in
 * for a found one on the same day (they typed its real split, say).
 */
export function mergePastRaces(found: readonly PastRace[], added: readonly PastRace[]): PastRace[] {
  // on its day anywhere on Earth, and the same race: the same kind, or a bike within 15 % of its length (a Saturday
  // sprint isn't the Sunday Olympic added beside it)
  const alike = (a: PastRace, r: PastRace) => a.kind === r.kind || Math.abs(a.distanceM / r.distanceM - 1) <= 0.15
  const same = (r: PastRace) => added.some((a) => (a.day ? onRaceDay(a.day, r.at) : Math.abs(a.at - r.at) <= 20 * HOUR) && alike(a, r))
  return [...added, ...found.filter((r) => !same(r))].sort((a, b) => b.at - a.at)
}

const utcMidnight = (day: DateKey): number => {
  const [y, m, d] = day.split('-').map(Number)
  return Date.UTC(y!, m! - 1, d!)
}

/** An added race's time: noon UTC on the day the rider gave, the same on every device, wherever it is. */
export const addedRaceAt = (day: DateKey): number => utcMidnight(day) + 12 * HOUR

/**
 * Whether a race found starting at `at` was raced on `day` somewhere on Earth: from 14 hours before that day begins in
 * UTC (its start at UTC+14) to 12 hours after it ends (its end at UTC−12). The same answer on every device.
 */
export const onRaceDay = (day: DateKey, at: number): boolean => at >= utcMidnight(day) - 14 * HOUR && at < utcMidnight(day) + 36 * HOUR

/** A prediction tuned by `factor`: the split and every point of its timeline that much longer, the speed that much lower. The power is the model's, as the pacing plan has it. */
export function applyTuning(p: Prediction, factor: number): Prediction {
  if (factor === 1) return p
  return {
    ...p,
    seconds: Math.round(p.seconds * factor),
    speedMps: p.speedMps / factor,
    timeline: p.timeline.map((x) => ({ distM: x.distM, s: Math.round(x.s * factor * 10) / 10 })),
  }
}

/** What the past races say about the line, in a sentence, with the model's own split as `modelSplit` says it. */
export function tuningWords(tuning: Tuning, modelSplit: string): string {
  if (tuning.count === 0) return 'No race of yours tunes your line yet, so it’s the model’s alone, and the crew sees a wider spread on it.'
  const off = Math.round(Math.abs(tuning.factor - 1) * 1000) / 10
  const races = `${tuning.count} race${tuning.count === 1 ? '' : 's'} of yours`
  if (off < 0.5) return `Your line is the model’s (${modelSplit}): ${races} agree with it.`
  return `${races} ${tuning.count === 1 ? 'puts' : 'put'} your line ${off} % ${tuning.factor > 1 ? 'slower' : 'faster'} than the model’s ${modelSplit}.`
}

/**
 * A short fingerprint of the races that tune the line (each one counted, with when it was, its split, length and
 * climbing): when it changes (a race found, added, edited, turned off or on), the line is set again at once (card.ts
 * `retuneDue`). A found race goes by its start in ms and an added one by the day the rider gave, so every device
 * makes the same fingerprint whatever its time zone. 'none' when no race counts. Only a hash: the card the crew reads
 * says nothing of how many races there are.
 */
export function tuningKey(tuning: Tuning): string {
  const counted = tuning.races.filter((r) => r.notCounted === null)
  if (counted.length === 0) return 'none'
  const text = counted
    .map((r) => `${r.id}:${r.from === 'added' ? (r.day ?? dateKey(r.at)) : r.at}:${r.splitS}:${Math.round(r.distanceM)}:${Math.round(r.climbM)}`)
    .sort()
    .join('|')
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return (h >>> 0).toString(36)
}
