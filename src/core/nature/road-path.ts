import type { RoutePoint } from '../routes/model'
import { toCountry, type Country } from './countries'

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
  const count = Math.round(lapM / STEP_M)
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
  const dx = go(0)
  const dy = go(1)
  return { x: on(0), y: on(1), z: on(2), heading: Math.atan2(dx, dy), gradePct: (go(2) / Math.hypot(dx, dy)) * 100 }
}
