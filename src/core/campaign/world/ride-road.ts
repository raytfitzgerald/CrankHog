// A story ride's road, as the app's Pixel Road draws a workout's: a valley world of farmland (the Pixel Road's meadow,
// never its other biomes), a road shaped by the ride's grade (the lane's short descents, the Fair's long hill) or, on a
// flat ride, the seed's made-up rolling hills that never reach the trainer, and the speed, cadence and climbing a
// rider on the stand-in's power would have. Pure: the renderer draws it (features/pokehog/ride-view.ts).

import type { Segment, World } from '../../pixel-road/biomes'
import { hillsRoad, reliefRoad, type RoadShape } from '../../pixel-road/road'
import { steadySpeedForPower } from '../../physics/bike'
import type { StoryRide } from './rides'

/** The watts a share of FTP is taken from on the stand-in: a story ride is ridden by share, so this only sets the pace. */
export const STAND_IN_FTP_W = 230
/** The long hill at the Fair, %. */
export const HILL_GRADE = 6
/** The lane's dips: every this many metres, a short descent at DIP_DOWN_PCT, then back up gently over the rest. */
export const DIP_EVERY_M = 400
export const DIP_DOWN_M = 100
export const DIP_DOWN_PCT = -6
const DIP_DROP_M = (-DIP_DOWN_PCT / 100) * DIP_DOWN_M

const mod = (a: number, n: number): number => ((a % n) + n) % n

/** A world of the valley's farmland all the way: one long meadow, so the scenery never turns to canyon or city. */
export function valleyWorld(seed: number): World {
  // segments as long as any ride could go (a whole day at 15 m/s is under 1,300 km), each the meadow
  const LONG = 2_000_000
  const segment = (index: number): Segment => ({ index, biome: 'meadow', startM: index * LONG, lengthM: LONG })
  return { seed, segment, segmentAt: (m) => segment(Math.floor(Math.max(0, m) / LONG)) }
}

/** The road's height above where it started, m, at `m` metres along a ride of this grade. */
export function elevationAt(grade: StoryRide['grade'], m: number): number {
  if (grade === 'climb') return (Math.max(0, m) * HILL_GRADE) / 100
  if (grade !== 'descents') return 0
  const u = mod(m, DIP_EVERY_M)
  // down the dip, then gently back up to where it started, so the lane never ends lower than it began
  return u < DIP_DOWN_M ? -(u / DIP_DOWN_M) * DIP_DROP_M : -DIP_DROP_M * (1 - (u - DIP_DOWN_M) / (DIP_EVERY_M - DIP_DOWN_M))
}

/** The real grade underfoot at `m`, % (0 on a flat ride: its drawn hills are for looks). */
export function gradeAt(grade: StoryRide['grade'], m: number): number {
  return (elevationAt(grade, m + 0.5) - elevationAt(grade, m - 0.5)) * 100
}

/** A stretch of road kept level (a bridge), with this many metres either side to ease in. */
export interface LevelSpan {
  fromM: number
  toM: number
}
const EASE_M = 25

/**
 * The road as the Pixel Road draws it, with the camera at `cameraM`: the real grade where the ride has one (the
 * Pixel Road's relief, which only ever rises where the road rises), otherwise the seed's rolling hills, laid level
 * over any bridge.
 */
export function rideRoad(grade: StoryRide['grade'], world: World, cameraM: number, level: readonly LevelSpan[] = []): RoadShape {
  if (grade) return reliefRoad((ahead) => elevationAt(grade, cameraM + ahead) - elevationAt(grade, cameraM), cameraM)
  const hills = hillsRoad(world)
  if (!level.length) return hills
  const keep = (m: number): number => {
    let k = 1
    for (const s of level) {
      const out = m < s.fromM ? s.fromM - m : m > s.toM ? m - s.toM : 0
      k = Math.min(k, Math.min(1, out / EASE_M))
    }
    return k * k * (3 - 2 * k)
  }
  return {
    height: (m) => hills.height(m) * keep(m),
    bridge: () => 0,
    poseGradePct: (m) => hills.poseGradePct(m) * keep(m),
  }
}

/** How fast the stand-in's rider goes at a share of FTP on a grade, m/s. */
export function speedFor(share: number, gradePct: number): number {
  const v = steadySpeedForPower(Math.max(0, share) * STAND_IN_FTP_W, gradePct)
  return Number.isFinite(v) ? Math.min(v, 22) : 22
}

/** The stand-in's cadence at a share of FTP, rpm: easy spinning in the 80s, quicker the harder it's ridden. */
export function cadenceFor(share: number): number {
  return Math.round(Math.max(60, Math.min(112, 72 + share * 22)))
}
