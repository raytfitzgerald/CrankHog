// A story ride's road, as the app's Pixel Road draws a workout's: a valley world of farmland (the Pixel Road's meadow,
// never its other biomes), a road shaped by the ride's grade (the haul's hills, the bean rows, the lane's short
// descents, the Fair's long hill) or level on a flat ride, never contradicting the grade box, and the speed, cadence
// and climbing a rider on the stand-in's power would have. Pure: the renderer draws it (features/pokehog/ride-view.ts).

import type { Segment, World } from '../../pixel-road/biomes'
import { FLAT_ROAD, reliefRoad, type RoadShape } from '../../pixel-road/road'
import { steadySpeedForPower } from '../../physics/bike'
import type { StoryRide } from './rides'

/** The watts a share of FTP is taken from on the stand-in: a story ride is ridden by share, so this only sets the pace. */
export const STAND_IN_FTP_W = 230
/** The long hill at the Fair, %: from its first metre to its last. */
export const HILL_GRADE = 6
/** The lane's descents: every DIP_EVERY_M metres, DIP_DOWN_M at DIP_DOWN_PCT, then level to the next (a recovery). */
export const DIP_EVERY_M = 400
export const DIP_DOWN_M = 150
export const DIP_DOWN_PCT = -5
/** The bean rows: up the rows at ROWS_PCT for ROWS_M with the crate, then back down the same way. */
export const ROWS_M = 260
export const ROWS_PCT = 5
/** The market haul's hills, ridden steady: up, a level stretch, down, a longer level stretch. */
export const ROLLING: readonly Leg[] = [
  { m: 400, pct: 3 },
  { m: 300, pct: 0 },
  { m: 400, pct: -3 },
  { m: 500, pct: 0 },
]

const mod = (a: number, n: number): number => ((a % n) + n) % n

/** A world of the valley's farmland all the way: one long meadow, so the scenery never turns to canyon or city. */
export function valleyWorld(seed: number): World {
  // segments as long as any ride could go (a whole day at 15 m/s is under 1,300 km), each the meadow
  const LONG = 2_000_000
  const segment = (index: number): Segment => ({ index, biome: 'meadow', startM: index * LONG, lengthM: LONG })
  return { seed, segment, segmentAt: (m) => segment(Math.floor(Math.max(0, m) / LONG)) }
}

/** A stretch of a profile: this many metres at this grade, %. */
export interface Leg {
  m: number
  pct: number
}

/** Every grade a story ride can have, as legs that repeat for as long as the ride goes. */
export type RideGrade = NonNullable<StoryRide['grade']>
const LEGS: Readonly<Record<RideGrade, readonly Leg[]>> = {
  climb: [{ m: 1000, pct: HILL_GRADE }],
  descents: [{ m: DIP_DOWN_M, pct: DIP_DOWN_PCT }, { m: DIP_EVERY_M - DIP_DOWN_M, pct: 0 }],
  rows: [{ m: ROWS_M, pct: ROWS_PCT }, { m: ROWS_M, pct: -ROWS_PCT }],
  rolling: ROLLING,
}
/** Metres a change of grade eases over, so the road bends into a slope rather than kinking. */
const EASE_M = 24

interface Profile {
  period: number
  /** Grade, %, at each metre of one period (eased). */
  grade: Float64Array
  /** Height above the period's start, m, at each metre (one more than the period). */
  ele: Float64Array
}
const profiles = new Map<RideGrade, Profile>()

function profileOf(kind: RideGrade): Profile {
  let p = profiles.get(kind)
  if (p) return p
  const legs = LEGS[kind]
  const period = legs.reduce((t, l) => t + l.m, 0)
  const raw = (u: number): number => {
    let x = mod(u, period)
    for (const l of legs) {
      if (x < l.m) return l.pct
      x -= l.m
    }
    return legs[0]!.pct
  }
  const grade = new Float64Array(period)
  for (let i = 0; i < period; i++) {
    // the raw grade averaged over EASE_M around this metre: a ramp from one leg's grade to the next
    let t = 0
    for (let k = 0; k < EASE_M; k++) t += raw(i - EASE_M / 2 + k + 0.5)
    grade[i] = t / EASE_M
  }
  const ele = new Float64Array(period + 1)
  for (let i = 0; i < period; i++) ele[i + 1] = ele[i]! + (((grade[i]! + grade[(i + 1) % period]!) / 2) / 100)
  p = { period, grade, ele }
  profiles.set(kind, p)
  return p
}

/** The road's height above where it started, m, at `m` metres along a ride of this grade (anywhere, before the start too). */
export function elevationAt(grade: StoryRide['grade'], m: number): number {
  if (!grade) return 0
  const p = profileOf(grade)
  const n = Math.floor(m / p.period)
  const u = m - n * p.period
  const i = Math.min(p.period - 1, Math.floor(u))
  const f = u - i
  return n * p.ele[p.period]! + p.ele[i]! + (p.ele[i + 1]! - p.ele[i]!) * f
}

/** The real grade underfoot at `m`, % (0 on a flat ride). */
export function gradeAt(grade: StoryRide['grade'], m: number): number {
  if (!grade) return 0
  const p = profileOf(grade)
  const u = mod(m, p.period)
  const i = Math.floor(u)
  const f = u - i
  return p.grade[i % p.period]! * (1 - f) + p.grade[(i + 1) % p.period]! * f
}

/** A stretch of road kept level (a bridge), with this many metres either side to ease in. */
export interface LevelSpan {
  fromM: number
  toM: number
}
const LEVEL_EASE_M = 25

/** A story ride's relief is drawn this much steeper than the Pixel Road's: its frame is cropped tight round the riders. */
export const STORY_RELIEF = 1.6

/**
 * The road as the Pixel Road draws it, with the camera at `cameraM`: the real grade where the ride has one (the
 * Pixel Road's relief, which only ever rises where the road rises), otherwise level, as the grade box says (never the
 * seed's made-up hills), and level over any bridge.
 */
export function rideRoad(grade: StoryRide['grade'], world: World, cameraM: number, level: readonly LevelSpan[] = []): RoadShape {
  void world
  if (!grade) return FLAT_ROAD
  const relief = reliefRoad((ahead) => STORY_RELIEF * (elevationAt(grade, cameraM + ahead) - elevationAt(grade, cameraM)), cameraM)
  if (!level.length) return relief
  const keep = (m: number): number => {
    let k = 1
    for (const s of level) {
      const out = m < s.fromM ? s.fromM - m : m > s.toM ? m - s.toM : 0
      k = Math.min(k, Math.min(1, out / LEVEL_EASE_M))
    }
    return k * k * (3 - 2 * k)
  }
  return { height: (m) => relief.height(m) * keep(m), bridge: () => 0, poseGradePct: (m) => relief.poseGradePct(m) * keep(m) }
}


/** How fast the stand-in's rider goes at a share of FTP on a grade, m/s. */
export function speedFor(share: number, gradePct: number): number {
  const v = steadySpeedForPower(Math.max(0, share) * STAND_IN_FTP_W, gradePct)
  return Number.isFinite(v) ? Math.min(v, 22) : 22
}

/** The stand-in's cadence at a share of FTP, rpm: easy spinning in the 80s, quicker the harder it's ridden. */
export function cadenceFor(share: number): number {
  if (!(share > 0)) return 0
  return Math.round(Math.max(60, Math.min(112, 72 + share * 22)))
}
