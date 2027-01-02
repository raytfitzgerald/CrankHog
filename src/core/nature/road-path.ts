import type { RoutePoint } from '../routes/model'
import type { Country } from './countries'
import { toCountry } from './place'

// The road through a country as one smooth line, a point every few metres: what
// the ground is cut to, the road is laid on and the riders ride along, so the
// three never disagree.

export interface RoadPath {
  /** x, y, z of each point, one after another. */
  at: Float32Array
  count: number
  stepM: number
  /** Once round. The last point is a step short of the first. */
  lapM: number
}

const STEP_M = 6

/**
 * A loop's path from its line and its heights. `points` run once round, the last on the first; `eleAt` is the road's
 * height at a distance along the lap.
 */
export function roadPath(country: Country, points: readonly RoutePoint[], lapM: number, eleAt: (m: number) => number): RoadPath {
  const lap = points.filter((p, i) => p.distM < lapM - 0.5 && (i === 0 || p.distM > points[i - 1]!.distM))
  const n = lap.length
  const xy = lap.map((p) => toCountry(country, p.lat, p.lon))
  // on foot it's up and back down the same way, and an even number of points puts one on the summit itself
  const count = country.trodM ? 2 * Math.round(lapM / STEP_M / 2) : Math.round(lapM / STEP_M)
  const stepM = lapM / count
  const at = new Float32Array(count * 3)
  let k = 0
  for (let i = 0; i < count; i++) {
    const m = i * stepM
    while (k < n - 1 && lap[k + 1]!.distM <= m) k++
    const from = lap[k]!.distM
    const to = k < n - 1 ? lap[k + 1]!.distM : lapM
    const t = (m - from) / (to - from)
    const p = [xy[(k + n - 1) % n]!, xy[k]!, xy[(k + 1) % n]!, xy[(k + 2) % n]!] as const
    at[i * 3] = bend(p[0].x, p[1].x, p[2].x, p[3].x, t)
    at[i * 3 + 1] = bend(p[0].y, p[1].y, p[2].y, p[3].y, t)
    at[i * 3 + 2] = eleAt(m)
  }
  return { at, count, stepM, lapM }
}

/** Through b and c, leaning on their neighbours. */
export const bend = (a: number, b: number, c: number, d: number, t: number): number =>
  b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))

/**
 * The points either side of one closer than this many steps, and the way turns back on itself there. They're on top of each
 * other at Everest's summit and at Base Camp; the tightest bend of any road is Cindermaw's, at 0.94.
 */
export const TURNS_BACK = 0.5

export interface PathSpot {
  x: number
  y: number
  z: number
  /** Which way the road goes, radians clockwise from north. */
  heading: number
  gradePct: number
}

/** Where the road is `m` metres along the lap, any number of laps round either way. */
export function pathAt(path: RoadPath, m: number): PathSpot {
  const { at, count } = path
  const f = (((m % path.lapM) + path.lapM) % path.lapM) / path.stepM
  const i = Math.floor(f)
  const t = f - i
  const v = (j: number, axis: number) => at[((j + count) % count) * 3 + axis]!
  const on = (axis: number) => bend(v(i - 1, axis), v(i, axis), v(i + 1, axis), v(i + 2, axis), t)
  /** How fast it's going that way, by the metre. */
  const go = (axis: number) => {
    const a = v(i - 1, axis)
    const b = v(i, axis)
    const c = v(i + 1, axis)
    const d = v(i + 2, axis)
    return (0.5 * (c - a) + t * (2 * a - 5 * b + 4 * c - d) + 1.5 * t * t * (3 * (b - c) + d - a)) / path.stepM
  }
  // at a summit the way turns back on itself: a curve through that would stand over the ground, which is cut straight from
  // point to point, and right on the turn it goes nowhere at all
  const turnsAt = (j: number) => Math.hypot(v(j - 1, 0) - v(j + 1, 0), v(j - 1, 1) - v(j + 1, 1)) < path.stepM * TURNS_BACK
  const straight = turnsAt(i) || turnsAt(i + 1)
  const leg = (axis: number) => v(i + 1, axis) - v(i, axis)
  const spot = (axis: number) => (straight ? v(i, axis) + leg(axis) * t : on(axis))
  const dx = straight ? leg(0) / path.stepM : go(0)
  const dy = straight ? leg(1) / path.stepM : go(1)
  const dz = straight ? leg(2) / path.stepM : go(2)
  return { x: spot(0), y: spot(1), z: spot(2), heading: Math.atan2(dx, dy), gradePct: (dz / Math.hypot(dx, dy)) * 100 }
}
