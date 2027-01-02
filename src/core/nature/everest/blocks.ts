import { pathAt, type RoadPath } from '../road-path'
import { noise, pick, smooth } from '../noise'
import { BALCONY_M, CAMPS, COL_M, CREVASSES, ICEFALL, SOUTH_SUMMIT_M, SPUR, STEP_M, TRAVERSE, YELLOW_BAND } from './sites'

// Everything on the way up that's broken off something bigger: the icefall's
// towers, the Yellow Band's slabs, the Geneva Spur's black ribs, the rocks of
// the last ridge, and the stones at Base Camp and the South Col. Where each
// lies is worked out from where it is, so it's the same on every climb, and
// none is ever in the way.

/** What a block's made of. */
export const ICE = 0
export const BLACK = 1
export const LIMESTONE = 2
export const GREY = 3
export const MORAINE = 4

export interface Block {
  x: number
  y: number
  /** Metres wide, and how long and high next to that. */
  size: number
  long: number
  high: number
  /** How far it's turned (radians), and leaning east and north. */
  turn: number
  leanX: number
  leanY: number
  /** How much of its height is over the ground. */
  out: number
  /** Which of the shapes it is. */
  shape: number
  of: number
  /** Metres over `from`, for what's stacked. */
  up: number
  /** The height it's stacked from, rather than the ground's. */
  from?: number
}

export const BLOCK_SHAPES = 16

interface Strew {
  from: number
  to: number
  size: number
  /** To every 100 m of the way, both sides together. */
  many: number
  /** How near the way, and how far off. */
  near: number
  far: number
  of: number
  /** -1 left of the way only, 1 right only. */
  side?: -1 | 1
  flat?: number
  tall?: number
  out?: number
  lean?: number
  /** Beds: all turned and leaning alike. */
  bedded?: boolean
}

const STREWN: readonly Strew[] = [
  // the towers, from as big as a house down to what's come off them
  { from: ICEFALL[0], to: ICEFALL[1], size: 15, many: 13, near: 13, far: 120, of: ICE, out: 0.7 },
  { from: ICEFALL[0] - 40, to: ICEFALL[1] + 30, size: 8, many: 30, near: 7, far: 92, of: ICE, out: 0.66 },
  { from: ICEFALL[0] - 60, to: ICEFALL[1] + 40, size: 3.6, many: 62, near: 3.4, far: 52, of: ICE, out: 0.62 },
  { from: ICEFALL[0] - 60, to: ICEFALL[1] + 40, size: 1.25, many: 95, near: 1.9, far: 22, of: ICE, out: 0.6 },
  // Base Camp's rubble
  { from: 4, to: ICEFALL[0], size: 2, many: 46, near: 3, far: 80, of: MORAINE, out: 0.6, flat: 0.8 },
  { from: 4, to: ICEFALL[0], size: 0.7, many: 330, near: 1.3, far: 34, of: MORAINE, out: 0.6, flat: 0.75 },
  // slabs of limestone, one over another, all dipping the same way
  { from: YELLOW_BAND[0], to: YELLOW_BAND[1], size: 7, many: 40, near: 6.5, far: 62, of: LIMESTONE, flat: 0.42, out: 0.5, bedded: true },
  { from: YELLOW_BAND[0], to: YELLOW_BAND[1], size: 3.6, many: 150, near: 3, far: 46, of: LIMESTONE, flat: 0.36, out: 0.6, bedded: true },
  { from: YELLOW_BAND[0], to: YELLOW_BAND[1], size: 1.3, many: 170, near: 1.3, far: 18, of: LIMESTONE, flat: 0.4, out: 0.75, bedded: true },
  // the Spur: black and standing on end
  { from: SPUR[0], to: SPUR[1], size: 7, many: 34, near: 6, far: 58, of: BLACK, tall: 1.5, out: 0.52, lean: 0.3 },
  { from: SPUR[0], to: SPUR[1], size: 3.2, many: 100, near: 2.6, far: 36, of: BLACK, tall: 1.4, out: 0.55, lean: 0.32 },
  { from: SPUR[0], to: SPUR[1], size: 1.2, many: 90, near: 1.3, far: 14, of: BLACK, out: 0.6, lean: 0.3 },
  // the South Col, blown bare
  { from: COL_M - 90, to: COL_M + 120, size: 0.55, many: 230, near: 1.1, far: 34, of: BLACK, flat: 0.55, out: 0.66 },
  { from: COL_M - 90, to: COL_M + 120, size: 1.5, many: 22, near: 3, far: 50, of: BLACK, flat: 0.6, out: 0.6 },
  // the last ridge, rock on the left of it
  { from: BALCONY_M - 50, to: BALCONY_M + 70, size: 3.4, many: 34, near: 3.6, far: 30, of: GREY, flat: 0.7, out: 0.5 },
  { from: BALCONY_M - 50, to: BALCONY_M + 70, size: 1.2, many: 60, near: 1.5, far: 16, of: GREY, flat: 0.6, out: 0.55 },
  { from: BALCONY_M + 160, to: SOUTH_SUMMIT_M - 30, size: 3.6, many: 17, near: 3.4, far: 28, of: GREY, flat: 0.7, out: 0.45, side: -1 },
  { from: SOUTH_SUMMIT_M - 30, to: TRAVERSE[1] + 30, size: 4.4, many: 62, near: 3.4, far: 26, of: GREY, tall: 1.35, out: 0.5, lean: 0.25, side: -1 },
  { from: SOUTH_SUMMIT_M - 30, to: TRAVERSE[1] + 30, size: 1.7, many: 95, near: 1.4, far: 10, of: GREY, tall: 1.1, out: 0.55, lean: 0.25, side: -1 },
  { from: STEP_M + 24, to: 12_640, size: 2.4, many: 34, near: 2.6, far: 16, of: GREY, flat: 0.7, out: 0.45, side: -1 },
]

/**
 * The Hillary Step: a buttress of stacked rock on the left, highest beside the middle of it and falling away to the left
 * and at both ends, a lower one on the right, and broken ledges between the two to climb. Metres on from the step, left of
 * the way, up, size, high. All of it is founded well under the ridge, which drops away on both sides.
 */
const STEP: readonly (readonly [on: number, left: number, up: number, size: number, high: number])[] = (() => {
  const out: [number, number, number, number, number][] = []
  for (let row = 0; row < 5; row++) {
    for (let k = 0; k < 9; k++) {
      const r = (n: number) => pick(row * 41 + k * 7 + n, 313 + n * 3)
      const on = -11 + k * 3.1 + (r(1) - 0.5) * 1.4
      const left = 4.7 + row * 2.5 + (r(2) - 0.5) * 0.8
      const top = 7.4 * Math.exp(-(((on - 3.5) / 8) ** 2)) * (1 - 0.1 * row) - 0.8 * row + (r(3) - 0.5) * 1.5
      const size = 3.9 + 1.5 * r(4)
      // one on another from under the snow to as high as it goes there
      for (let up = -3.5 - 3.3 * row; up < top; up += size * 0.5) out.push([on + (r(up + 5) - 0.5), left + up * 0.1, up, size * (1 - 0.03 * Math.max(0, up)), 0.72])
    }
  }
  // the right of it, a shoulder over the drop
  for (let k = 0; k < 6; k++) {
    const r = (n: number) => pick(k * 19 + n, 631 + n * 7)
    const top = 2.3 * Math.exp(-(((k - 2.5) / 2) ** 2)) + (r(1) - 0.5) * 0.5
    for (let up = -4; up < top - 0.8; up += 1.5) out.push([-5 + k * 2.6 + (r(2) - 0.5), -4.2 - 0.6 * r(3), up, 2.6 + 0.8 * r(4), 0.72])
  }
  // ledges either side of where the boots go
  for (let k = 0; k < 15; k++) {
    const r = (n: number) => pick(k * 23 + n, 877 + n * 11)
    const side = k % 2 ? 1 : -1
    out.push([-5.5 + k * 0.85, side * (1.15 + 0.5 * r(1)), -0.42 + 0.2 * r(2), 1 + 0.55 * r(3), 0.5])
  }
  return out
})()

/** How far a place is from the way, looking `about` metres either side of `m`. */
export function offWay(path: RoadPath, x: number, y: number, m: number, about: number): number {
  const top = Math.floor(path.count / 2)
  const from = Math.max(0, Math.floor((m - about) / path.stepM))
  const to = Math.min(top, Math.ceil((m + about) / path.stepM))
  let best = Infinity
  for (let i = from; i < to; i++) {
    const [ax, ay] = [path.at[i * 3]!, path.at[i * 3 + 1]!]
    const [bx, by] = [path.at[i * 3 + 3]! - ax, path.at[i * 3 + 4]! - ay]
    const t = Math.min(1, Math.max(0, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1)))
    best = Math.min(best, Math.hypot(x - ax - bx * t, y - ay - by * t))
  }
  return best
}

/** Where the view is from: this far behind the climber and to the right (TileMap's chase on foot). */
const EYE_BACK_M = 4.2
const EYE_SIDE_M = 0.8
const EYE_ROOM_M = 0.5
/** Lower than this over the ground, a block is under the view whatever it does. */
const EYE_UNDER_M = 1.3

/** Whether the view would go through a block near `m`, on the way up or on the way down. */
export function inView(path: RoadPath, b: Pick<Block, 'x' | 'y' | 'size' | 'long' | 'turn'>, m: number): boolean {
  const [c, s] = [Math.cos(b.turn), Math.sin(b.turn)]
  const about = 30 + b.size
  for (let d = -about; d <= about; d++) {
    for (const at of [m + d, path.lapM - m + d]) {
      const p = pathAt(path, at)
      const [fx, fy] = [Math.sin(p.heading), Math.cos(p.heading)]
      const dx = p.x - fx * EYE_BACK_M + fy * EYE_SIDE_M - b.x
      const dy = p.y - fy * EYE_BACK_M - fx * EYE_SIDE_M - b.y
      if (Math.abs(dx * c - dy * s) < b.size / 2 + EYE_ROOM_M && Math.abs(dx * s + dy * c) < (b.size * b.long) / 2 + EYE_ROOM_M) return true
    }
  }
  return false
}

/** The blocks that belong to a stretch of the way, biggest first. */
export function blocksFrom(path: RoadPath, from: number, to: number): Block[] {
  const out: Block[] = []
  STREWN.forEach((s, kind) => {
    const gap = 100 / s.many
    const first = Math.ceil((Math.max(from, s.from) - s.from) / gap)
    for (let k = first; s.from + k * gap < Math.min(to, s.to); k++) {
      const r = (n: number) => pick(k * 13 + n * 7919, kind * 101 + n)
      const m = s.from + k * gap
      const side = s.side ?? (r(1) < 0.5 ? -1 : 1)
      const size = s.size * (0.62 + 0.75 * r(2))
      const off = s.near + (s.far - s.near) * r(3) ** 1.25
      const p = pathAt(path, m)
      const on = (r(4) - 0.5) * 20
      const [fx, fy] = [Math.sin(p.heading), Math.cos(p.heading)]
      const x = p.x + fy * side * off + fx * on
      const y = p.y - fx * side * off + fy * on
      const reach = size * 0.62
      if (offWay(path, x, y, m, 260) < Math.max(s.near * 0.8, reach + 0.75)) continue
      // no tower stands in a crack that's been crossed
      if (s.of === ICE && CREVASSES.some((c) => Math.abs(c.m - m) < 60 && crossed(path, c.m, x, y, c.wide / 2 + reach * 0.9, c.reach))) continue
      if (out.some((b) => Math.hypot(b.x - x, b.y - y) < 0.4 * (b.size + size) && b.size > size * 0.6)) continue
      const bed = 0.55 + noise(m / 70, 3) * 0.5
      const lean = s.lean ?? (s.of === ICE ? 0.2 : 0.16)
      const b: Block = {
        x,
        y,
        size,
        long: s.bedded ? 0.9 + 0.5 * r(5) : 0.8 + 0.5 * r(5),
        high: (s.flat ?? 1) * (s.tall ?? 1) * (0.8 + 0.5 * r(6)),
        turn: s.bedded ? bed + (r(7) - 0.5) * 0.9 : r(7) * Math.PI * 2,
        leanX: s.bedded ? 0.14 + (r(8) - 0.5) * 0.14 : (r(8) - 0.5) * 2 * lean,
        leanY: s.bedded ? -0.26 + (r(9) - 0.5) * 0.14 : (r(9) - 0.5) * 2 * lean,
        out: s.out ?? 0.6,
        shape: Math.floor(r(10) * BLOCK_SHAPES),
        of: s.of,
        up: 0,
      }
      if (off < size + 8 && size * b.high * b.out > EYE_UNDER_M && inView(path, b, m)) continue
      out.push(b)
    }
  })
  if (from <= STEP_M && STEP_M < to)
    STEP.forEach(([on, left, up, size, high], i) => {
      const p = pathAt(path, STEP_M + on)
      const r = (n: number) => pick(i * 31 + n, 77 + n * 5)
      out.push({
        x: p.x - Math.cos(p.heading) * (left + Math.sign(left) * size * 0.1),
        y: p.y + Math.sin(p.heading) * (left + Math.sign(left) * size * 0.1),
        from: p.z,
        size,
        long: 0.9 + 0.3 * r(1),
        high,
        turn: p.heading + (r(2) - 0.5) * 0.5,
        leanX: (r(3) - 0.5) * 0.14,
        leanY: (r(4) - 0.5) * 0.14,
        out: 1,
        shape: Math.floor(r(5) * BLOCK_SHAPES),
        of: GREY,
        up,
      })
    })
  return out
}

/** Whether a place is in the crack the way crosses at `m`. */
function crossed(path: RoadPath, m: number, x: number, y: number, half: number, reach: number): boolean {
  const p = pathAt(path, m)
  const [dx, dy] = [x - p.x, y - p.y]
  const [fx, fy] = [Math.sin(p.heading), Math.cos(p.heading)]
  return Math.abs(dx * fx + dy * fy) < half + 3 && Math.abs(dx * fy - dy * fx) < reach
}

export interface Tent {
  /** Metres along the way, how far right of it (under 0, left), and which way the door faces from it, radians. */
  m: number
  off: number
  turn: number
  /** Metres across. */
  size: number
  colour: 'yellow' | 'orange' | 'red' | 'blue' | 'white'
}

const YELLOW = ['yellow', 'yellow', 'orange', 'yellow', 'red', 'orange'] as const

function pitched(m: number, n: number, over: number, near: number, far: number, seed: number): Tent[] {
  return Array.from({ length: n }, (_, i) => {
    const r = (k: number) => pick(i * 17 + k, seed + k * 3)
    return { m: m + ((i + 0.5) / n - 0.5) * over + (r(1) - 0.5) * 6, off: (i % 2 ? 1 : -1) * (near + (far - near) * r(2)), turn: (r(3) - 0.5) * 1.4 + (i % 2 ? Math.PI / 2 : -Math.PI / 2), size: 2.5 + 0.9 * r(4), colour: YELLOW[Math.floor(r(5) * YELLOW.length)]! }
  })
}

export const TENTS: readonly Tent[] = [
  ...pitched(150, 26, 270, 5, 30, 1),
  { m: 96, off: 17, turn: -1.3, size: 5.6, colour: 'white' },
  { m: 210, off: -19, turn: 1.2, size: 5.2, colour: 'blue' },
  { m: 262, off: 21, turn: -1.7, size: 5.4, colour: 'white' },
  ...pitched(CAMPS[0] + 26, 12, 64, 4.5, 15, 2),
  ...pitched(CAMPS[1] + 30, 20, 96, 4.5, 20, 3),
  { m: CAMPS[1] + 36, off: 18, turn: -1.5, size: 4.8, colour: 'blue' },
  ...pitched(CAMPS[2] + 20, 10, 62, 4.4, 9, 4),
  ...pitched(COL_M + 24, 14, 74, 4.2, 17, 5),
]

/** Ground that's been cut or stamped level: under every tent, and the little shelf everyone rests on at the Balcony. */
export interface Ledge {
  x: number
  y: number
  /** Level this far out, m, and back to the slope a little further. */
  r: number
  /** The path's own height to be level with, where it's the way itself that's flat; else it's the slope's in the middle. */
  z?: number
}

const ledgesOn = new WeakMap<RoadPath, ReadonlyMap<string, readonly Ledge[]>>()
const LEDGE_CELL_M = 16
export const LEDGE_EDGE_M = 1.8

/** The ledges anywhere near a place. */
export function ledgesNear(path: RoadPath, x: number, y: number): readonly Ledge[] {
  let all = ledgesOn.get(path)
  if (!all) {
    const made = new Map<string, Ledge[]>()
    const add = (l: Ledge) => {
      const reach = l.r + LEDGE_EDGE_M
      for (let i = Math.floor((l.x - reach) / LEDGE_CELL_M); i <= Math.floor((l.x + reach) / LEDGE_CELL_M); i++)
        for (let j = Math.floor((l.y - reach) / LEDGE_CELL_M); j <= Math.floor((l.y + reach) / LEDGE_CELL_M); j++) {
          const k = `${i}/${j}`
          const had = made.get(k)
          if (had) had.push(l)
          else made.set(k, [l])
        }
    }
    for (const t of TENTS) add({ ...beside(path, t.m, t.off), r: t.size * 0.6 })
    for (const off of [3.6, -3.4]) add({ ...beside(path, BALCONY_M, off), r: 3.1, z: pathAt(path, BALCONY_M).z })
    ledgesOn.set(path, (all = made))
  }
  return all.get(`${Math.floor(x / LEDGE_CELL_M)}/${Math.floor(y / LEDGE_CELL_M)}`) ?? NONE
}
const NONE: readonly Ledge[] = []

/** A place `off` right of the way. */
export function beside(path: RoadPath, m: number, off: number): { x: number; y: number } {
  const p = pathAt(path, m)
  return { x: p.x + Math.cos(p.heading) * off, y: p.y - Math.sin(p.heading) * off }
}

/** How much of the way the wind has left a lip of snow over the drop on the right, 0 to 1. */
export const corniceAt = (m: number): number =>
  smooth(SOUTH_SUMMIT_M - 24, SOUTH_SUMMIT_M + 14, m) * smooth(12_690, 12_655, m) * (0.55 + 0.45 * noise(m / 17, 2)) * (1 - 0.55 * smooth(0.62, 0.78, noise(m / 31, 9)))
