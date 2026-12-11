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
// ride between a swim and a run on the same day is a triathlon's bike), or
// typed in by the rider. They never leave the device: only the line does.
import type { ProfilePoint } from '../routes/model'
import type { SportGroup } from '../sport/group'
import { dateKey } from '../workout/schedule'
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

/** The kind of triathlon from its bike's length. */
export function triKindFor(distanceM: number): RaceKind {
  if (distanceM < 30_000) return 'tri-sprint'
  if (distanceM < 65_000) return 'tri-olympic'
  if (distanceM < 130_000) return 'tri-70.3'
  return 'tri-full'
}

const HOUR = 3_600_000

const INDOOR_SUB = new Set(['indoor_cycling', 'virtual_activity', 'spin', 'trainer'])
/** Whether an activity was ridden indoors: intervals.icu's VirtualRide, or a FIT file's indoor or virtual sub-sport. */
export const isIndoorRide = (sport: string, subSport?: string | null): boolean => /virtual/i.test(sport) || (!!subSport && INDOOR_SUB.has(subSport))

/**
 * Triathlons in the rider's activities: an outdoor ride of 15 km or more, with its climbing known, between a swim
 * that started up to four hours before it and a run that started up to six hours after, on the same day. Its split is
 * its time start to finish (moving time when that's all there is, or when the stops look like more than a race's).
 */
export function findPastRaces(activities: readonly ActivityForRaces[]): PastRace[] {
  const byDay = new Map<string, ActivityForRaces[]>()
  for (const a of activities) {
    const k = dateKey(a.startedAt)
    byDay.set(k, [...(byDay.get(k) ?? []), a])
  }
  const out: PastRace[] = []
  for (const day of byDay.values()) {
    for (const ride of day) {
      if (ride.group !== 'ride' || ride.indoor || !ride.distanceM || ride.distanceM < 15_000 || ride.climbM == null || ride.movingS < 25 * 60) continue
      const swam = day.some((a) => a.group === 'swim' && a.startedAt < ride.startedAt && ride.startedAt - a.startedAt <= 4 * HOUR)
      const ran = day.some((a) => a.group === 'run' && a.startedAt > ride.startedAt && a.startedAt - ride.startedAt <= 6 * HOUR)
      if (!swam || !ran) continue
      const elapsed = ride.elapsedS ?? null
      const splitS = elapsed !== null && elapsed >= ride.movingS && elapsed <= ride.movingS * 1.25 ? elapsed : ride.movingS
      out.push({ id: ride.id, name: ride.name, at: ride.startedAt, kind: triKindFor(ride.distanceM), distanceM: ride.distanceM, climbM: Math.max(0, ride.climbM), splitS, from: 'found' })
    }
  }
  return out.sort((a, b) => b.at - a.at)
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
  const addedDays = new Set(added.map((r) => dateKey(r.at)))
  return [...added, ...found.filter((r) => !addedDays.has(dateKey(r.at)))].sort((a, b) => b.at - a.at)
}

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
 * A short fingerprint of the races that tune the line (each one counted, with its day, split, length and climbing):
 * when it changes (a race found, added, edited, turned off or on), the line is set again at once (card.ts
 * `retuneDue`). 'none' when no race counts.
 */
export function tuningKey(tuning: Tuning): string {
  const counted = tuning.races.filter((r) => r.notCounted === null)
  if (counted.length === 0) return 'none'
  const text = counted
    .map((r) => `${r.id}:${dateKey(r.at)}:${r.splitS}:${Math.round(r.distanceM)}:${Math.round(r.climbM)}`)
    .sort()
    .join('|')
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return `${counted.length}:${(h >>> 0).toString(36)}`
}
