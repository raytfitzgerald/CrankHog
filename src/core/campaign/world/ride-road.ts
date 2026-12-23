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
/** The hill's eight minutes, s, and the bottom of its band: ridden in the band or harder, Loin tops out. */
const HILL_S = 8 * 60
const HILL_LOW = 0.85
/** The lane's descents: every DIP_EVERY_M metres, DIP_DOWN_M at DIP_DOWN_PCT, then level to the next (a recovery). */
export const DIP_EVERY_M = 400
export const DIP_DOWN_M = 150
export const DIP_DOWN_PCT = -5
/** The bean rows: up the rows at ROWS_PCT for ROWS_M with the crate, then back down the same way. */
export const ROWS_M = 260
export const ROWS_PCT = 5
/**
 * The market haul's hills, ridden steady: up, a level stretch, down, a level stretch. 1,300 m round, a length no
 * kilometre or mile (or two) divides, so the next kilometre or mile ahead always says something about the hills.
 */
export const ROLLING: readonly Leg[] = [
  { m: 400, pct: 3 },
  { m: 250, pct: 0 },
  { m: 400, pct: -3 },
  { m: 250, pct: 0 },
]

const mod = (a: number, n: number): number => ((a % n) + n) % n

/**
 * A world of the valley's farmland all the way: one long meadow, so the scenery never turns to canyon or city. Up the
 * Sawtooth (`mountains`), the Pixel Road's mountains the same way, all the way.
 */
export function valleyWorld(seed: number, biome: 'meadow' | 'mountains' = 'meadow'): World {
  // segments as long as any ride could go (a whole day at 15 m/s is under 1,300 km), each the meadow
  const LONG = 2_000_000
  const segment = (index: number): Segment => ({ index, biome, startM: index * LONG, lengthM: LONG })
  return { seed, segment, segmentAt: (m) => segment(Math.floor(Math.max(0, m) / LONG)) }
}

/** The Sawtooth's switchbacks, set by set: a straight and a steeper turn, over and over, never level. */
export const SWITCHBACKS: readonly (readonly Leg[])[] = [
  [{ m: 260, pct: 5 }, { m: 90, pct: 7.5 }, { m: 200, pct: 5.5 }, { m: 90, pct: 8 }],
  [{ m: 240, pct: 6.5 }, { m: 90, pct: 9 }, { m: 180, pct: 7 }, { m: 90, pct: 9.5 }],
  [{ m: 220, pct: 7.5 }, { m: 90, pct: 10 }, { m: 160, pct: 8 }, { m: 90, pct: 10.5 }],
]

/** A stretch of a profile: this many metres at this grade, %. */
export interface Leg {
  m: number
  pct: number
}

/** Every grade a story ride can have, as legs that repeat for as long as the ride goes. */
export type RideGrade = NonNullable<StoryRide['grade']>
const LEGS: Readonly<Record<RideGrade, readonly Leg[]>> = {
  climb: [{ m: 1000, pct: HILL_GRADE }],
  // the Sawtooth's three sets of switchbacks: up all the way, steeper in the turns, each set steeper than the last
  switchbacks: SWITCHBACKS[0]!,
  'switchbacks.steeper': SWITCHBACKS[1]!,
  'switchbacks.top': SWITCHBACKS[2]!,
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

/**
 * The top of the Fair's long hill, m from its foot: as far as eight minutes at the bottom of its band take the stand-in,
 * so a rider in the band (or harder) tops out and rides on level, and one ridden too easy is still climbing when the
 * time's up (the card says how far there is to go, never "Level" on a 6 % grade).
 */
export const HILL_TOP_M = Math.round(Math.min(22, steadySpeedForPower(HILL_LOW * STAND_IN_FTP_W, HILL_GRADE)) * HILL_S)
const TOP_EASE_M = 24

/** The hill's height at `m`: 6 % up to its top, easing over TOP_EASE_M to level, and level on past it. */
function hillElevation(m: number): number {
  const k = HILL_GRADE / 100, a = HILL_TOP_M - TOP_EASE_M / 2
  if (m <= a) return k * m
  if (m >= HILL_TOP_M + TOP_EASE_M / 2) return k * HILL_TOP_M
  return k * m - (k * (m - a) * (m - a)) / (2 * TOP_EASE_M)
}

/** The road's height above where it started, m, at `m` metres along a ride of this grade (anywhere, before the start too). */
export function elevationAt(grade: StoryRide['grade'], m: number): number {
  if (!grade) return 0
  if (grade === 'climb') return hillElevation(m)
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
  if (grade === 'climb') return HILL_GRADE * Math.max(0, Math.min(1, (HILL_TOP_M + TOP_EASE_M / 2 - m) / TOP_EASE_M))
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
export function cadenceFor(share: number, under?: number): number {
  if (!(share > 0)) return 0
  // a climb ridden in a low gear: under the ask in the band, and over it only ridden too hard
  if (under) return Math.round(Math.max(48, Math.min(under + 15, under - 30 + share * 30)))
  return Math.round(Math.max(60, Math.min(112, 72 + share * 22)))
}

/** A point on the road ahead: distance from here, height above here (m) and grade (%). */
export interface AheadPoint {
  d: number
  ele: number
  g: number
}

/**
 * The road ahead from `fromM`, every `stepM` for `spanM`, as far as the ride goes: past `endM` (where the ride ends at
 * the pace it's ridden now) the road is level, so the card never promises climbing the ride won't have.
 */
export function roadAheadOf(grade: StoryRide['grade'], fromM: number, spanM: number, stepM: number, endM = Infinity): AheadPoint[] {
  const out: AheadPoint[] = []
  const e0 = elevationAt(grade, fromM)
  const to = (m: number) => Math.min(m, Math.max(fromM, endM))
  for (let d = 0; d <= spanM + 1e-6; d += stepM) {
    const mid = fromM + d + stepM / 2
    out.push({ d, ele: elevationAt(grade, to(fromM + d)) - e0, g: mid > endM ? 0 : gradeAt(grade, mid) })
  }
  return out
}

/**
 * The words under the road ahead: what it climbs (or drops) over the span, or to the ride's end when that's nearer.
 * Never a sign on nothing: a rise that rounds to 0 is level.
 */
export function riseWords(riseM: number, imperial: boolean, toEnd: 'top' | 'finish' | null, near: { upM?: number; leftM?: number } = {}): string {
  const ft = (m: number) => Math.round(Math.abs(imperial ? m * 3.28084 : m))
  const n = ft(riseM)
  const where = toEnd ? `to the ${toEnd}` : `in 2 ${imperial ? 'mi' : 'km'}`
  // (the top of a hill, a few metres off, is simply the top: never "Level" with the grade box still on the climb)
  if (n === 0 && toEnd === 'top') return 'The top'
  // the finish a few metres off is the finish, whatever the grade under the wheels
  if (toEnd === 'finish' && near.leftM !== undefined && near.leftM < 50) return 'The finish'
  // up and down again is rolling, never level: the climbing is there, it only comes back down
  if (n === 0 && ft(near.upM ?? 0) > 0) return toEnd ? `Rolling to the ${toEnd}` : `Rolling for 2 ${imperial ? 'mi' : 'km'}`
  if (n === 0) return toEnd ? `Level to the ${toEnd}` : `Level for 2 ${imperial ? 'mi' : 'km'}`
  return `${riseM > 0 ? '+' : '\u2212'}${n} ${imperial ? 'ft' : 'm'} ${where}`
}

/**
 * Where riders set on your wheel (or further back) are headed, from how the last half minute was ridden against the
 * band: `ahead` 1 to go up the road past you (ridden a clear PASS_UNDER under the band), 0 to stay on your wheel, and
 * `back` 0 to 1 dropped a little further back (ridden too hard). Never anything between for `ahead`: a pass is a move,
 * not a place (passTarget and passPlace carry it out).
 */
export function wheelDrift(mean: number, low: number, high: number): { ahead: 0 | 1; back: number } {
  const over = Math.max(0, Math.min(1, (mean - high) / 0.25))
  return { ahead: mean < low - PASS_UNDER ? 1 : 0, back: Math.min(1, over * 3) }
}

/**
 * Where the riders are drawn on a story ride, grid x of each sprite's left edge: Loin, a rider on his wheel and up the
 * road ahead of him (Barnaby), and the one further back and up the road (Hester on the hill).
 */
export const RIDE_X = { loin: 180, wheel: 117, up: 360, alsoWheel: 60, alsoUp: 290 } as const
/** A rider and bike's box on the ride screen, grid px wide, from the sprite's left edge (the widest bike, rounded up). */
export const RIDER_BOX_W = 60

/** How far under the band, as a share of FTP, the last half minute is ridden before the wheel riders go by. */
export const PASS_UNDER = 0.03
/** Real seconds a pass takes, from on the wheel to up the road (or back). */
export const PASS_S = 3.5

/**
 * Where the wheel riders are going: up the road once ridden a clear PASS_UNDER under the band, back on the wheel once
 * ridden in it (or harder) again, and in between, wherever they were going already, so a power at the band's edge
 * never has them hover halfway.
 */
export function passTarget(was: 0 | 1, mean: number, low: number): 0 | 1 {
  if (mean < low - PASS_UNDER) return 1
  if (mean >= low) return 0
  return was
}

/** A pass's progress, 0 on the wheel to 1 up the road, moved toward `target` over `dt` real seconds (at once under Reduce Motion). */
export function stepPass(p: number, target: 0 | 1, dt: number, reduced = false): number {
  if (reduced) return target
  const step = dt / PASS_S
  return target > p ? Math.min(target, p + step) : Math.max(target, p - step)
}

/**
 * Where a rider is at pass progress `p`: first out into the far lane on the wheel (`lane` 0 near to 0.5 far), then
 * along the far lane from `fromX` to `toX`, past Loin, then in to the lane up the road (`lane` 0.5 to 1). So a rider in
 * the near lane is only ever at `fromX` or `toX`, never in Loin's outline.
 */
export function passPlace(p: number, fromX: number, toX: number): { x: number; lane: number } {
  const OUT = 0.25, IN = 0.8
  if (p <= OUT) return { x: fromX, lane: (p / OUT) * 0.5 }
  if (p >= IN) return { x: toX, lane: 0.5 + ((p - IN) / (1 - IN)) * 0.5 }
  const k = (p - OUT) / (IN - OUT)
  return { x: fromX + (toX - fromX) * k * k * (3 - 2 * k), lane: 0.5 }
}
