import { clamp, smooth } from './noise'
import { pathAt, type RoadPath } from './road-path'
import { CONE, LAVA_LAKE, lavaRiver, place, RIVER_M, riverDeg } from './cindermaw-shape'

// Over the lava on Cindermaw Island (December 2026, Jackson: "If you hold a
// certain power, it takes the bike off the road and you ride over the actual
// lava. Hence lavawalker. Then you rejoin with the road"). Hold FTP beside the
// lake for WALK_HOLD_S and the bike turns off across it, goes out through the
// breach on the lava river, and comes back to the road below. Only where the
// rider is drawn changes: the ride's distance, its grade, the trainer and the
// FIT file stay on the road, so the two come together again by themselves.

export const LAVA_ROUTE = 'cindermaw-island'

/** The power that does it, as a share of FTP, and for how long. */
export const WALK_POWER = 1
export const WALK_HOLD_S = 15
/** Under it for this long and the hold starts again: a breath doesn't lose it. */
const GRACE_S = 3

/** Metres round the lap: where holding counts, where the bike may turn off, and where it's back on the road. */
export const WALK_FROM_M = 19_900
export const TURN_FROM_M = 20_260
export const TURN_BY_M = 20_500
export const WALK_BACK_M = 21_085
/** The way over the lava: across the lake, into the river's mouth, and down it. */
const LINE: readonly (readonly [x: number, y: number])[] = [
  [82, CONE.y - 138],
  [118, CONE.y - 70],
  [172, CONE.y - 24],
  ...[240, 300, 360, 420, 480, 540, 600, 640].map((r) => place(riverDeg(r), r)),
]

export interface WalkSpot {
  x: number
  y: number
  /** How high the wheels are, m: on the lava, or in the air on the way down to it. */
  z: number
  /** Rise over run. */
  grade: number
  /** Radians, as the road's (0 north, going east). */
  heading: number
}

type Ground = (x: number, y: number) => number
/** How far apart the way's points are, m. */
const APART_M = 3
/** How much of the road at each end is rounded in with it, m, and how round the bends come out. */
const LEAD_M = 60
const ROUNDS = 60
/** How a drop is taken, as a leap: the fall in metres is this times the square of how far out it is. */
const LEAP = 0.0105
const LEVELS = 6

type Point = readonly [x: number, y: number]
const between = (a: Point, b: Point): number => Math.hypot(b[0] - a[0], b[1] - a[1])

/** The same line in even steps of about `stepM`. */
function evenly(line: readonly Point[], stepM: number): Point[] {
  const far = [0]
  for (let i = 1; i < line.length; i++) far.push(far[i - 1]! + between(line[i - 1]!, line[i]!))
  const all = far.at(-1)!
  const n = Math.round(all / stepM)
  let i = 1
  return Array.from({ length: n + 1 }, (_, k) => {
    const at = (all * k) / n
    while (i < line.length - 1 && far[i]! < at) i++
    const [a, b] = [line[i - 1]!, line[i]!]
    const t = clamp((at - far[i - 1]!) / Math.max(1e-9, far[i]! - far[i - 1]!))
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] as const
  })
}

/** The height ridden over ground `g`, points `stepM` apart: never under it, and off an edge in a leap instead of down the face of it. */
function rideOver(g: readonly number[], stepM: number): Float64Array {
  const reach = Math.ceil(70 / stepM)
  let z = g.map((_, i) => {
    let top = g[i]!
    for (let j = Math.max(0, i - reach); j <= Math.min(g.length - 1, i + reach); j++) top = Math.max(top, g[j]! - LEAP * ((i - j) * stepM) ** 2)
    return top
  })
  for (let k = 0; k < LEVELS; k++) {
    const was = z
    z = was.map((h, i) => (i === 0 || i === was.length - 1 ? h : Math.max(g[i]!, (was[i - 1]! + 2 * h + was[i + 1]!) / 4)))
  }
  return Float64Array.from(z)
}

/** The way's points from where it leaves the road to where it's back on it. */
function layWay(path: RoadPath, turnM: number): Point[] {
  const road = (fromM: number): Point[] =>
    Array.from({ length: LEAD_M / 5 + 1 }, (_, k) => {
      const p = pathAt(path, fromM + k * 5)
      return [p.x, p.y] as const
    })
  const before = road(turnM - LEAD_M)
  const after = road(WALK_BACK_M)
  const from = before.at(-1)!
  // turned off late, it makes for what's left of the lava ahead of it
  const line = LINE.filter(([x, y]) => x > 200 || (x - from[0]) * 0.7 + (y - from[1]) * 0.7 > 60)
  let pts = evenly([...before, ...line, ...after], APART_M)
  // corners rounded off by drawing each point toward the middle of those round it
  for (let k = 0; k < ROUNDS; k++) {
    const was = pts
    pts = was.map((p, i) => (i === 0 || i === was.length - 1 ? p : [(was[i - 1]![0] + 2 * p[0] + was[i + 1]![0]) / 4, (was[i - 1]![1] + 2 * p[1] + was[i + 1]![1]) / 4]))
  }
  const lead = Math.round(LEAD_M / APART_M)
  pts = pts.slice(lead, -lead)
  // what rounding moved it off the road by at each end is made up over the first and last stretch
  const n = pts.length - 1
  const [p0, p1, back] = [pts[0]!, pts[n]!, after[0]!]
  pts = pts.map(([x, y], i) => {
    const a = 1 - smooth(0, lead, i)
    const b = smooth(n - lead, n, i)
    return [x + (from[0] - p0[0]) * a + (back[0] - p1[0]) * b, y + (from[1] - p0[1]) * a + (back[1] - p1[1]) * b]
  })
  return evenly(pts, APART_M)
}

/** Whether there's lava underfoot. */
export const overLava = (x: number, y: number): boolean => Math.hypot(x - LAVA_LAKE.x, y - LAVA_LAKE.y) < LAVA_LAKE.r - 4 || lavaRiver(x, y) < RIVER_M

/** The way over the lava for one turning: off the road the way it's going there, and onto it again the way it's going. */
export class LavaWay {
  private readonly pts: Point[]
  private z: Float64Array
  /** How long the way is, and the road it goes round. */
  readonly longM: number
  private readonly roadM: number

  constructor(
    private readonly path: RoadPath,
    readonly turnM: number,
    ground: Ground,
  ) {
    this.pts = layWay(path, turnM)
    this.longM = this.pts.reduce((m, p, i) => (i ? m + between(this.pts[i - 1]!, p) : 0), 0)
    this.roadM = WALK_BACK_M - turnM
    this.z = this.heights(ground)
  }

  /** Its heights again: the ground drawn gets finer as the rider comes up to it. */
  level(ground: Ground): void {
    this.z = this.heights(ground)
  }

  private heights(ground: Ground): Float64Array {
    const g = this.pts.map(([x, y]) => ground(x, y))
    const n = g.length - 1
    const z = rideOver(g, this.longM / n)
    // the road's own height at each end, whatever the ground beside it does
    const [up, down] = [pathAt(this.path, this.turnM).z - z[0]!, pathAt(this.path, WALK_BACK_M).z - z[n]!]
    const lead = LEAD_M / APART_M
    for (let i = 0; i <= lead; i++) {
      z[i]! += up * (1 - smooth(0, lead, i))
      z[n - i]! += down * (1 - smooth(0, lead, i))
    }
    for (let i = 1; i < n; i++) z[i] = Math.max(z[i]!, g[i]!)
    return z
  }

  /** Where the bike is `m` metres round the lap (or laps). Null: on the road. */
  at(m: number): WalkSpot | null {
    const lap = lapOf(m, this.path.lapM)
    if (lap <= this.turnM || lap >= WALK_BACK_M) return null
    const { pts, z, roadM } = this
    const n = pts.length - 1
    // at the ride's own speed as it leaves and as it comes back, and a little quicker between, as it's the longer way
    const u = (lap - this.turnM) / roadM
    const gone = u + (this.longM / roadM - 1) * u * u * (3 - 2 * u)
    const f = clamp((gone * roadM) / this.longM) * n
    const i = Math.min(n - 1, Math.floor(f))
    const t = f - i
    /** Past either end it carries straight on. */
    const v = (j: number, axis: 0 | 1): number => (j < 0 ? 2 * pts[0]![axis] - pts[1]![axis] : j > n ? 2 * pts[n]![axis] - pts[n - 1]![axis] : pts[j]![axis])
    const spot = (axis: 0 | 1, k: number) => bend(v(i - 1, axis), v(i, axis), v(i + 1, axis), v(i + 2, axis), k)
    const [x, y] = [spot(0, t), spot(1, t)]
    const high = (j: number): number => z[Math.min(n, Math.max(0, j))]!
    return {
      x,
      y,
      z: high(i) + (high(i + 1) - high(i)) * t,
      grade: ((high(i + 1) - high(i - 1)) * (1 - t) + (high(i + 2) - high(i)) * t) / ((2 * this.longM) / n),
      heading: Math.atan2(spot(0, t + 0.01) - x, spot(1, t + 0.01) - y),
    }
  }
}

const lapOf = (m: number, lapM: number): number => ((m % lapM) + lapM) % lapM

/** A smooth line through four points, between the middle two. */
const bend = (a: number, b: number, c: number, d: number, t: number): number => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * (b - c) + d - a) * t * t * t)

export interface Walk {
  /** Seconds held so far, and seconds under it since. */
  heldS: number
  underS: number
  /** Where round the lap the bike turned off; null on the road. */
  turnM: number | null
}

export const ON_ROAD: Walk = { heldS: 0, underS: 0, turnM: null }

/** How near the hold is to done, 0 to 1. */
export const holdOf = (w: Walk): number => (w.turnM === null ? clamp(w.heldS / WALK_HOLD_S) : 1)

/**
 * The hold after `dtS` more seconds at `share` of FTP (null: no reading), `m` metres round the lap or laps. Held early,
 * the bike waits for the place it can turn off; it never turns too late to reach the lava.
 */
export function stepWalk(w: Walk, o: { m: number; lapM: number; dtS: number; share: number | null }): Walk {
  const lap = lapOf(o.m, o.lapM)
  if (w.turnM !== null) return lap < w.turnM || lap >= WALK_BACK_M ? ON_ROAD : w
  if (lap < WALK_FROM_M || lap > TURN_BY_M) return w.heldS === 0 && w.underS === 0 ? w : ON_ROAD
  const strong = o.share !== null && o.share >= WALK_POWER
  const underS = strong ? 0 : w.underS + o.dtS
  const heldS = strong ? Math.min(WALK_HOLD_S, w.heldS + o.dtS) : underS > GRACE_S ? 0 : w.heldS
  if (heldS >= WALK_HOLD_S && lap >= TURN_FROM_M) return { heldS, underS, turnM: lap }
  return { heldS, underS, turnM: null }
}
