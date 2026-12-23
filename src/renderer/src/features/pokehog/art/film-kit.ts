// The night's film kit (Chapter 4's full version): a camera over a set drawn side on in the stills' style, and the cast
// as jointed puppets. Each puppet is the cast's own sprite drawn big (stills.ts `figure`), cut at the neck and the hips:
// the head and the body turn on their own, and the arms and legs are drawn as limbs with knees and elbows, so anyone
// can walk, drag, strike, stab, haul, thrash and fall. Everything is placed in world pixels on a set (the ground at
// y 0, up negative) and drawn through the camera at whole pixels at any zoom, so a push-in stays crisp.

import { C, sprite, withGrid, type CastDef, type SpriteDir } from '../../world-art/cast'
import { H, W } from '../../world-art/grid'
import { bayer, BLOOD, BURN, canvas, FLESH, GLOVE, IRON, MITT, rnd, SCALD, scald, stained, WOOD } from './stills'

export type G = CanvasRenderingContext2D
export type Tint = readonly [number, number, number]
export const NIGHT = '#111d36'
/** A figure's pixels to the unit with the camera at 1: a rider about 78 pixels tall, the stills' closer scale. */
export const U0 = 2.6
/** The thin black bars of the film's frame, top and bottom. */
export const BAR = 30

export const RM = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** A cached thing by its key, the most recently used kept last (so `trim` lets the oldest go first). */
export function used<K, V>(m: Map<K, V>, key: K): V | undefined {
  const v = m.get(key)
  if (v !== undefined) { m.delete(key); m.set(key, v) }
  return v
}
/** A cache held to `max` things, the least recently used let go (film round 11: never all at once, which made the next
 * shot build every picture again in one frame). */
export function trim<K, V>(m: Map<K, V>, max: number): void {
  for (const k of m.keys()) { if (m.size <= max) break; m.delete(k) }
}

export const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v))
export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k
export const ease = (k: number): number => { const c = clamp(k); return c * c * (3 - 2 * c) }
export const easeIn = (k: number): number => { const c = clamp(k); return c * c }
export const easeOut = (k: number): number => { const c = clamp(k); return 1 - (1 - c) * (1 - c) }

/** A value through keys [t, v], eased between them; held before the first and after the last. */
export function kf(t: number, keys: readonly (readonly [number, number])[], fn: (k: number) => number = ease): number {
  if (!keys.length) return 0
  const first = keys[0]!
  if (t <= first[0]) return first[1]
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1]!, b = keys[i]!
    if (t <= b[0]) return lerp(a[1], b[1], fn((t - a[0]) / (b[0] - a[0] || 1)))
  }
  return keys[keys.length - 1]![1]
}

/** A point along keys [t, x, y], eased between them, and how far it has come (for a walk's steps). */
export function path(t: number, keys: readonly (readonly [number, number, number])[], fn: (k: number) => number = ease): { x: number; y: number; moving: boolean; dist: number; dir: number } {
  const first = keys[0]!
  if (t <= first[0]) return { x: first[1], y: first[2], moving: false, dist: 0, dir: 0 }
  let dist = 0
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1]!, b = keys[i]!
    const seg = Math.hypot(b[1] - a[1], b[2] - a[2])
    if (t <= b[0]) {
      const k = fn((t - a[0]) / (b[0] - a[0] || 1))
      return { x: lerp(a[1], b[1], k), y: lerp(a[2], b[2], k), moving: seg > 0.5 && k > 0 && k < 1, dist: dist + seg * k, dir: Math.sign(b[1] - a[1]) }
    }
    dist += seg
  }
  const last = keys[keys.length - 1]!
  return { x: last[1], y: last[2], moving: false, dist, dir: 0 }
}

// ---------------- the camera ----------------

/** Where the camera is: the world x at the middle of the screen, the zoom, and the screen row the ground is on. */
export interface Cam { x: number; z: number; gy: number }

/** Zooms come in steps of a twentieth, so the set's cached picture at that zoom lines up with everything drawn over it. */
export const zStep = (z: number): number => Math.round(z * 20) / 20

/** Drawing in world pixels through a camera, at whole screen pixels. */
export class View {
  ox = 0
  oy = 0
  constructor(public g: G, public cam: Cam) {}
  X(x: number): number { return (x - this.cam.x) * this.cam.z + W / 2 + this.ox }
  Y(y: number): number { return this.cam.gy + y * this.cam.z + this.oy }
  /** A length in world pixels, on the screen. */
  s(v: number): number { return v * this.cam.z }
  rect(x: number, y: number, w: number, h: number, col: string): void {
    const X0 = Math.round(this.X(x)), Y0 = Math.round(this.Y(y))
    const X1 = Math.round(this.X(x + w)), Y1 = Math.round(this.Y(y + h))
    this.g.fillStyle = col
    this.g.fillRect(X0, Y0, Math.max(1, X1 - X0), Math.max(1, Y1 - Y0))
  }
  line(x0: number, y0: number, x1: number, y1: number, col: string, w = 1): void {
    sline(this.g, this.X(x0), this.Y(y0), this.X(x1), this.Y(y1), col, Math.max(1, Math.round(w * this.cam.z)))
  }
  oval(cx: number, cy: number, rx: number, ry: number, col: string): void {
    soval(this.g, this.X(cx), this.Y(cy), Math.max(0.5, rx * this.cam.z), Math.max(0.5, ry * this.cam.z), col)
  }
  tri(pts: readonly (readonly [number, number])[], col: string): void {
    spoly(this.g, pts.map(([x, y]) => [this.X(x), this.Y(y)] as const), col)
  }
  dith(x: number, y: number, w: number, h: number, col: string, lvl: number): void {
    const X0 = Math.round(this.X(x)), Y0 = Math.round(this.Y(y))
    sdith(this.g, X0, Y0, Math.round(this.X(x + w)) - X0, Math.round(this.Y(y + h)) - Y0, col, lvl)
  }
  glow(cx: number, cy: number, rx: number, ry: number, col: string, lvl: number): void {
    sglow(this.g, this.X(cx), this.Y(cy), rx * this.cam.z, ry * this.cam.z, col, lvl)
  }
}

/** A line on the screen, `w` pixels wide, on whole pixels. */
export function sline(g: G, x0: number, y0: number, x1: number, y1: number, col: string, w = 1): void {
  g.fillStyle = col
  const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))
  const o = (w - 1) / 2
  for (let i = 0; i <= n; i++) {
    const t = n ? i / n : 0
    g.fillRect(Math.round(x0 + (x1 - x0) * t - o), Math.round(y0 + (y1 - y0) * t - o), w, w)
  }
}

export function soval(g: G, cx: number, cy: number, rx: number, ry: number, col: string): void {
  g.fillStyle = col
  for (let Y = Math.floor(cy - ry); Y <= Math.ceil(cy + ry); Y++) {
    const dy = (Y + 0.5 - cy) / ry
    if (dy * dy > 1) continue
    const half = rx * Math.sqrt(1 - dy * dy)
    const a = Math.ceil(cx - half - 0.5), b = Math.floor(cx + half - 0.5)
    if (b >= a) g.fillRect(a, Y, b - a + 1, 1)
  }
}

export function spoly(g: G, pts: readonly (readonly [number, number])[], col: string): void {
  g.fillStyle = col
  let y0 = Infinity, y1 = -Infinity
  for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]) }
  for (let Y = Math.floor(y0); Y < Math.ceil(y1); Y++) {
    const yc = Y + 0.5, xs: number[] = []
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i]!, b = pts[(i + 1) % pts.length]!
      if ((a[1] <= yc) !== (b[1] <= yc)) xs.push(a[0] + ((yc - a[1]) / (b[1] - a[1])) * (b[0] - a[0]))
    }
    xs.sort((a, b) => a - b)
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const X0 = Math.ceil(xs[k]! - 0.5), X1 = Math.floor(xs[k + 1]! - 0.5)
      if (X1 >= X0) g.fillRect(X0, Y, X1 - X0 + 1, 1)
    }
  }
}

const patterns = new Map<string, CanvasPattern | null>()
/** A 4 x 4 tile of the dither at a level (in sixteenths), in a colour: filling with it dithers a whole box at once. */
function pattern(g: G, col: string, lvl: number): CanvasPattern | null {
  const q = Math.round(clamp(lvl) * 16)
  const key = `${col}|${q}`
  if (patterns.has(key)) return patterns.get(key) ?? null
  const [c, cg] = canvas(4, 4)
  cg.fillStyle = col
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (bayer(x, y) < q / 16) cg.fillRect(x, y, 1, 1)
  const p = g.createPattern(c, 'repeat')
  patterns.set(key, p)
  return p
}

/** A box of dither on the screen, the pattern fixed to the canvas. */
export function sdith(g: G, x: number, y: number, w: number, h: number, col: string, lvl: number): void {
  if (w <= 0 || h <= 0 || lvl <= 0) return
  const p = pattern(g, col, lvl)
  if (!p) return
  g.fillStyle = p
  g.fillRect(x, y, w, h)
}

/** An oval of dither fading to nothing at its edge, in rings. */
export function sglow(g: G, cx: number, cy: number, rx: number, ry: number, col: string, lvl: number): void {
  if (rx < 0.5 || ry < 0.5 || lvl <= 0) return
  const rings = 4
  for (let i = 0; i < rings; i++) {
    const k = 1 - i / rings
    const p = pattern(g, col, lvl * (i + 1) / rings)
    if (!p) continue
    g.fillStyle = p
    const RX = rx * k, RY = ry * k
    for (let Y = Math.floor(cy - RY); Y <= Math.ceil(cy + RY); Y++) {
      const dy = (Y + 0.5 - cy) / RY
      if (dy * dy > 1) continue
      const half = RX * Math.sqrt(1 - dy * dy)
      const a = Math.ceil(cx - half - 0.5), b = Math.floor(cx + half - 0.5)
      if (b >= a) g.fillRect(a, Y, b - a + 1, 1)
    }
  }
}

// ---------------- light ----------------

export interface Lamp {
  x: number; y: number; r: number; tint: Tint; power?: number
  /** A lantern's cone: its light reaches this many times further down than its radius, and less far up. */
  down?: number
}

/** A box of the screen left as drawn by the light (the night through a door), except where a person is in it. */
export interface Keep { x0: number; y0: number; x1: number; y1: number }

/**
 * The light over the frame: each pixel times the light reaching it, stepped in fifths and dithered between at night
 * (`smooth` 0), smoothly in the grey (1). The lamps are in world pixels; the dither keeps to the world as the camera
 * moves, so the bands never crawl over the faces. `keep` leaves a screen box as drawn (the night through a door), but
 * not whoever is in it (a person on the rim's canvas), who is lit as the rest is.
 *
 * (film round 11: done a lamp at a time over each row's reach, into buffers kept from frame to frame, rather than every
 * lamp asked at every pixel; the sums are made in the same order, so the picture is the same to the bit. The barn's
 * dozen lamps, zoomed in, had made it 20 ms a frame.)
 */
export function lightPass(v: View, lamps: readonly Lamp[], amb: Tint, smooth = 0, keep?: Keep | null, rim?: HTMLCanvasElement | null, post?: ((a: Uint8ClampedArray) => void) | null): void {
  const g = v.g
  const w = g.canvas.width, h = g.canvas.height
  const img = g.getImageData(0, 0, w, h)
  const a = img.data
  // the people as drawn (their own copy): where one is still in sight, its edge toward the light is lit, as in the stills
  const m = rim && rim.width === w && rim.height === h ? rim.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h).data : null
  const ox = Math.round(v.X(0)), oy = Math.round(v.Y(0))
  const n = lamps.length
  if (!lampF || lampF.length < n * 12) lampF = new Float64Array(Math.max(64, n * 12) * 2)
  const L = lampF
  // per lamp: x, y, r, tint r g b, power, down, and its box y0 y1 x0 x1
  for (let j = 0; j < n; j++) {
    const l = lamps[j]!, o = j * 12
    const x = v.X(l.x), y = v.Y(l.y), r = Math.max(1, l.r * v.cam.z), dn = l.down ?? 1
    L[o] = x; L[o + 1] = y; L[o + 2] = r; L[o + 3] = l.tint[0]; L[o + 4] = l.tint[1]; L[o + 5] = l.tint[2]; L[o + 6] = l.power ?? 1; L[o + 7] = dn
    L[o + 8] = y - (dn === 1 ? r : r / 1.6); L[o + 9] = y + (dn === 1 ? r : r * dn); L[o + 10] = x - r; L[o + 11] = x + r
  }
  if (!rowR || rowR.length !== w) { rowR = new Float64Array(w); rowG = new Float64Array(w); rowB = new Float64Array(w); rowBest = new Float64Array(w); rowDx = new Float64Array(w); rowDy = new Float64Array(w); rowT = new Int32Array(w) }
  const RR = rowR!, GG = rowG!, BB = rowB!, BEST = rowBest!, DX = rowDx!, DY = rowDy!, TT = rowT!
  const kx0 = keep ? keep.x0 : 0, kx1 = keep ? keep.x1 : 0, ky0 = keep ? keep.y0 : 0, ky1 = keep ? keep.y1 : 0
  for (let y = 0; y < h; y++) {
    RR.fill(amb[0]); GG.fill(amb[1]); BB.fill(amb[2]); BEST.fill(0); TT.fill(-1)
    const by = (y - oy) & 3
    for (let j = 0; j < n; j++) {
      const o = j * 12
      if (!(y >= L[o + 8]! && y <= L[o + 9]!)) continue
      const lx = L[o]!, ly = L[o + 1]!, r = L[o + 2]!, p = L[o + 6]!, dn = L[o + 7]!
      const t0 = L[o + 3]!, t1 = L[o + 4]!, t2 = L[o + 5]!
      const dy = y - ly
      const ey = dn === 1 ? dy : dy > 0 ? dy / dn : dy * 1.6
      // only the pixels in the lamp's box and its circle on this row (a pixel either side of it, for the rounding; a
      // power below nothing lights outside the circle instead, so it keeps the whole box)
      let xa = Math.max(0, Math.ceil(L[o + 10]!)), xb = Math.min(w - 1, Math.floor(L[o + 11]!))
      if (p >= 0) {
        if (ey * ey >= r * r) continue
        const half = Math.sqrt(r * r - ey * ey)
        xa = Math.max(xa, Math.floor(lx - half) - 1)
        xb = Math.min(xb, Math.ceil(lx + half) + 1)
      }
      for (let x = xa; x <= xb; x++) {
        const dx = x - lx
        const f = (1 - Math.sqrt(dx * dx + ey * ey) / r) * p
        if (f <= 0) continue
        const t5 = f * 5, k = Math.floor(t5)
        const qs = (k + (t5 - k > BAYER4[by * 4 + ((x - ox) & 3)]! ? 1 : 0)) / 5
        const q = qs + (f - qs) * smooth
        RR[x] = RR[x]! + t0 * q; GG[x] = GG[x]! + t1 * q; BB[x] = BB[x]! + t2 * q
        if (f > BEST[x]!) { BEST[x] = f; DX[x] = dx; DY[x] = dy; TT[x] = j }
      }
    }
    const inKeep = !!keep && y >= ky0 && y < ky1
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      if (inKeep && x >= kx0 && x < kx1 && !(m && m[i + 3]! > 128)) { a[i + 3] = 255; continue }
      let R = a[i]! * RR[x]!, Gc = a[i + 1]! * GG[x]!, Bc = a[i + 2]! * BB[x]!
      const best = BEST[x]!
      if (m && best > 0.06 && m[i + 3]! > 128 && m[i] === a[i] && m[i + 1] === a[i + 1] && m[i + 2] === a[i + 2]) {
        // one pixel toward the lamp: off the figure there, this is its lit edge
        const bdx = DX[x]!, bdy = DY[x]!
        const sx = Math.abs(bdx) > Math.abs(bdy) * 0.45 ? -Math.sign(bdx) : 0
        const sy = Math.abs(bdy) > Math.abs(bdx) * 0.45 ? -Math.sign(bdy) : 0
        const nx = x + sx, ny = y + sy
        if (nx >= 0 && ny >= 0 && nx < w && ny < h && m[(ny * w + nx) * 4 + 3]! <= 128) {
          const k = Math.min(1, best * 2) * 210, o = TT[x]! * 12
          R += k * L[o + 3]!; Gc += k * L[o + 4]!; Bc += k * L[o + 5]!
        }
      }
      a[i] = R; a[i + 1] = Gc; a[i + 2] = Bc; a[i + 3] = 255
    }
  }
  post?.(a)
  g.putImageData(img, 0, 0)
}
let lampF: Float64Array | null = null
let rowR: Float64Array | null = null, rowG: Float64Array | null = null, rowB: Float64Array | null = null
let rowBest: Float64Array | null = null, rowDx: Float64Array | null = null, rowDy: Float64Array | null = null, rowT: Int32Array | null = null
/** The stills' 4 x 4 dither (stills.ts `bayer`) as a table, for the light's inner loop. */
const BAYER4 = Float64Array.from({ length: 16 }, (_, i) => bayer(i & 3, i >> 2))

// ---------------- the cast as puppets ----------------

export type View3 = 'side' | 'front' | 'back'

/** A joint pair: the upper limb's angle from straight down (+ forward, or out to the side face on) and the bend. */
export interface Limb { a: number; b: number }

export interface Pose {
  /** Feet on the ground at (x, y), world pixels. */
  x: number
  y: number
  view: View3
  /** Side on: 1 faces right, -1 left. */
  face: 1 | -1
  /** The body tipped forward (+) or back from the hips, radians. */
  lean?: number
  /** The head tipped forward (+, down) or back, on the body. */
  head?: number
  /** The hips lower by this many units (a crouch, a kneel), legs bending to suit unless set. */
  sink?: number
  /** The whole figure turned about its hips (+ forward), radians: falling, lying, upside down. */
  rot?: number
  /** Near and far leg; near and far arm (face on: right and left of the picture). */
  legs?: readonly [Limb, Limb]
  arms?: readonly [Limb, Limb]
  /** World points the near and far hands are put on (an arm reaching, holding, gripping), over `arms`. */
  reach?: readonly [{ x: number; y: number } | null, { x: number; y: number } | null]
  /** What's in the near and far hands. */
  hold?: readonly [Item | null, Item | null]
  /** The angle an item is held at, from the forearm, radians. */
  grip?: number
  /** A world point the near hand's item points at (a brand put to a shoulder), over `grip`. */
  aim?: { x: number; y: number }
  /** Marks on the body (blood, wounds): see `paintMarks`. */
  marks?: readonly string[]
  /** The mouth: open in a scream, a roar, a laugh; the eyes shut or wide. */
  mouth?: 'scream' | 'roar' | 'laugh' | 'open' | null
  eyes?: 'shut' | 'wide' | null
  /** Drawn only above this world y (a waterline). */
  cut?: number
  /**
   * Drawn only between these world x (film round 9): someone out past a doorway, the wall either side of it hiding all
   * of them but what shows through the door, as they step in through it or out.
   */
  door?: readonly [number, number]
  /** Scale on top of the set's (someone smaller, further off). */
  scale?: number
  /** Darker (in the shadow, the far side of a group). */
  dim?: number
  /** Kneeling: the shins flat on the ground behind. */
  kneel?: boolean
  /**
   * Sat down (0 standing to 1 sat): the hips at `seat` units over the feet, the coat taken in at the waist, the legs
   * drawn as thigh and shin (`legs` their angles: the thigh's `a` forward from straight down, the shin `b` back from it).
   * A stool's seat is about 6 units, a crouch on the heels about 3.
   */
  sit?: number
  seat?: number
  /** Wet through (out of the river or the tub). */
  wet?: number
}

export type Item = 'knife' | 'knife.wet' | 'cleaver' | 'cleaver.wet' | 'club' | 'iron' | 'iron.hot' | 'lamp' | 'rope' | 'hanky' | 'gloves' | 'stool' | 'share' | 'share.wet'

/** Where a body's joints are in its sprite, in the sprite's own units (24 x 30; the leader's canvas 32 x 40). */
interface Rig { w: number; h: number; neck: number; hip: number; sh: number; shx: number; leg: number; arm: number; hand: number; legW: number; armW: number; foot: number }
const RIG_FAMILY: Rig = { w: 24, h: 30, neck: 15.6, hip: 24, sh: 18.2, shx: 0, leg: 3.2, arm: 3.8, hand: 1.6, legW: 2.6, armW: 2.4, foot: 2.6 }
const RIG_RIDER: Rig = { ...RIG_FAMILY, neck: 16.4, hip: 24.4, sh: 18.6 }
const RIG_LEADER: Rig = { w: 32, h: 40, neck: 19.6, hip: 37, sh: 22, shx: 0, leg: 1.6, arm: 5, hand: 1.8, legW: 2.8, armW: 2.8, foot: 3 }

function defOf(who: string | CastDef): CastDef {
  return typeof who === 'string' ? ((C[who] ?? C.loin) as CastDef) : who
}
const rigOf = (d: CastDef): Rig => (d.lead ? RIG_LEADER : d.mask ? RIG_RIDER : RIG_FAMILY)
const str = (v: unknown, or: string): string => (typeof v === 'string' ? v : or)

interface Parts { head: HTMLCanvasElement; body: HTMLCanvasElement; k: number; rig: Rig; by: number }
const partsCache = new Map<string, Parts>()

/** The colour of a picture at a point, as a hex string (transparent: null). */
function pick(c: HTMLCanvasElement, x: number, y: number): string | null {
  const d = c.getContext('2d')!.getImageData(Math.round(x), Math.round(y), 1, 1).data
  if ((d[3] ?? 0) < 128) return null
  return '#' + [0, 1, 2].map((i) => (d[i] ?? 0).toString(16).padStart(2, '0')).join('')
}

/** A Night outline round whatever's drawn in a picture, on its transparent pixels next to drawn ones. */
function outlined(c: HTMLCanvasElement, y0 = 0, y1 = c.height): void {
  const g = c.getContext('2d')!
  const w = c.width, h = c.height
  const img = g.getImageData(0, 0, w, h)
  const a = img.data
  const solid = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < w && y < h && (a[(y * w + x) * 4 + 3] ?? 0) > 128
  const mark: number[] = []
  for (let y = Math.max(0, y0); y < Math.min(h, y1); y++)
    for (let x = 0; x < w; x++) if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) mark.push(x, y)
  g.fillStyle = NIGHT
  for (let i = 0; i < mark.length; i += 2) g.fillRect(mark[i]!, mark[i + 1]!, 1, 1)
}

/**
 * The head and the body of someone's sprite, at `u` pixels to the unit, facing right side on (or face on, or from
 * behind): the legs cut off at the hips (drawn as limbs), the sprite's own arms painted out (drawn as limbs too), and
 * the night's marks painted in.
 */
export function partsOf(who: string | CastDef, view: View3, u: number, marks: readonly string[]): Parts {
  const d = defOf(who)
  const key = `${typeof who === 'string' ? who : d.name}|${view}|${u.toFixed(2)}|${marks.join(',')}`
  const hit = used(partsCache, key)
  if (hit) return hit
  trim(partsCache, 1600)
  const rig = rigOf(d)
  const dir: SpriteDir = view === 'front' ? 0 : view === 'back' ? 2 : 1
  let base = withGrid(u, () => sprite(d, dir, 0))
  const k = base.width / rig.w
  if (marks.includes('scald')) base = scald(base, d, 7)
  // the hips and the neck sit lower or higher with the sprite's own offset (a tall one stands a unit higher)
  const by = d.lead || d.mask ? 0 : (d.tall ? -1 : 0) + (d.hunch ? 1 : 0)
  // the sprite's arms painted out: side on, the one at the body's middle filled with the body's own colour; face on and
  // from behind, the two out at its sides cut away
  const [b0, bg] = canvas(base.width, base.height)
  // side on, the picture faces left: turned to face right
  if (view === 'side') { bg.translate(base.width, 0); bg.scale(-1, 1) }
  bg.drawImage(base, 0, 0)
  bg.setTransform(1, 0, 0, 1, 0, 0)
  // the leader's polished mask taken down to dark steel on film, so at this size it never reads as a bare face
  if (d.lead) recolour(b0, LEAD_MASK)
  const ty = (d.lead ? 0 : 16) + by
  if (d.lead) {
    // his own arm and gloves painted out in the coat's colour (his arms are limbs)
    bg.fillStyle = '#2c3040'
    if (view === 'side') bg.fillRect(Math.round(12.6 * k), Math.round(19.6 * k), Math.round(3.4 * k), Math.round(9.6 * k))
    else if (view === 'front') { bg.fillRect(Math.round(15.6 * k), Math.round(18.6 * k), Math.round(3.8 * k), Math.round(10 * k)); bg.fillRect(Math.round(4.8 * k), Math.round(18.6 * k), Math.round(2.6 * k), Math.round(5 * k)) }
  } else {
    if (view === 'side') {
      const col = pick(b0, 8 * k, (ty + 4.4) * k) ?? str(d.shirt, '#444')
      const fill = (cx: number, cy: number, rx: number, ry: number) => {
        bg.fillStyle = col
        for (let y = Math.floor((cy - ry) * k); y <= (cy + ry) * k; y++) {
          const dy = (y / k - cy) / ry
          const half = rx * Math.sqrt(Math.max(0, 1 - dy * dy)) * k
          bg.fillRect(Math.round(cx * k - half), y, Math.round(half * 2), 1)
        }
      }
      fill(12, ty + (d.mask ? 4.6 : 4), 2.8, d.mask ? 3.6 : 3.2)
    } else {
      const bw = d.mask ? 6.6 : 6 + (d.heavy ? 1 : 0) + (d.thin ? -1 : 0)
      bg.clearRect(0, (ty - 0.5) * k, Math.round((12 - bw + 0.2) * k), (rig.hip - ty + 1) * k)
      bg.clearRect(Math.round((12 + bw - 0.2) * k), (ty - 0.5) * k, base.width, (rig.hip - ty + 1) * k)
    }
  }
  // cut: the head down to the neck (and a little more, over the collar), the body from the neck to the hips
  const neck = (rig.neck + by) * k, hip = rig.hip * k
  const [hc, hg] = canvas(base.width, Math.round(neck + k * 1.2))
  hg.drawImage(b0, 0, 0)
  const [bc, bcg] = canvas(base.width, Math.round(hip - neck + k * 2.5))
  bcg.drawImage(b0, 0, Math.round(-neck + k * 2.5))
  // the cut edges get their outline back where the picture was opened
  if (view !== 'side' && !d.lead) outlined(bc)
  outlined(bc, bc.height - 3, bc.height)
  const marked = marks.length ? paintMarks(hc, bc, d, view, k, marks) : { head: hc, body: bc }
  const out: Parts = { head: marked.head, body: marked.body, k, rig, by }
  partsCache.set(key, out)
  return out
}

/** The leader's mask's steels (cast.js `LS`) and the darker ones the film gives them. */
const LEAD_MASK: Readonly<Record<string, string>> = { '#cdd3dd': '#5c6270', '#9aa2b0': '#3c414c', '#f4f8ff': '#8c94a2', '#ffffff': '#a8b0bc' }

/** Every pixel of one colour in a picture made another (exact matches only). */
function recolour(c: HTMLCanvasElement, map: Readonly<Record<string, string>>): void {
  const g = c.getContext('2d')!
  const img = g.getImageData(0, 0, c.width, c.height)
  const a = img.data
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const pairs = Object.entries(map).map(([f, t]) => [rgb(f), rgb(t)] as const)
  for (let i = 0; i < a.length; i += 4) {
    if ((a[i + 3] ?? 0) < 128) continue
    for (const [f, t] of pairs) if (a[i] === f[0] && a[i + 1] === f[1] && a[i + 2] === f[2]) { a[i] = t[0]!; a[i + 1] = t[1]!; a[i + 2] = t[2]!; break }
  }
  g.putImageData(img, 0, 0)
}

/**
 * What the night does to someone, painted onto their head and body: `mouth` (hit in the mouth), `ribs`, `brow` (split
 * and running), `bleed` (nose and mouth, down the front), `throat` (cut across), `gore` (soaked), `brand` (the burnt
 * mark on the shoulder), `wet` (dark with water).
 */
function paintMarks(head: HTMLCanvasElement, body: HTMLCanvasElement, d: CastDef, view: View3, k: number, marks: readonly string[]): { head: HTMLCanvasElement; body: HTMLCanvasElement } {
  const side = view === 'side'
  // where the snout's foot and the chin are, on the head picture: face on in the middle, side on out at the front
  const hy = 8 + (d.tall ? -1 : 0)
  const mx = side ? 24 - 5 : 12, my = hy + 4
  const h2 = stained(head, (g) => {
    for (const m of marks) {
      if (view === 'back') continue
      if (m === 'mouth' || m === 'bleed') {
        g.fillStyle = BLOOD.deep
        g.fillRect(Math.round((mx - 2) * k), Math.round(my * k), Math.round(4 * k), Math.max(2, Math.round(k * 0.8)))
        for (const fx of [-1.2, 0, 1.1]) { g.fillStyle = BLOOD.mid; g.fillRect(Math.round((mx + fx) * k), Math.round((my + 0.6) * k), Math.max(1, Math.round(k * 0.6)), Math.round(k * (3 + Math.abs(fx)))) }
      }
      if (m === 'brow' || m === 'beaten' || m === 'bleed') {
        const bx = side ? 24 - 9.5 : 16
        g.fillStyle = BLOOD.bright
        g.fillRect(Math.round((bx - 1.5) * k), Math.round((hy - 4.2) * k), Math.round(3.4 * k), Math.max(2, Math.round(k * 0.7)))
        g.fillStyle = BLOOD.mid
        g.fillRect(Math.round((bx + 0.6) * k), Math.round((hy - 3.6) * k), Math.max(1, Math.round(k * 0.6)), Math.round(k * 7))
      }
      if (m === 'gore' || m === 'throat') {
        g.fillStyle = BLOOD.mid
        for (let i = 0; i < 9; i++) g.fillRect(Math.round((4 + ((i * 7) % 16)) * k), Math.round((hy + 2 + ((i * 3) % 6)) * k), Math.max(1, Math.round(k * 0.7)), Math.max(1, Math.round(k * 0.7)))
      }
    }
  })
  const b2 = stained(body, (g) => {
    const w = body.width, h = body.height
    for (const m of marks) {
      if (m === 'mouth' || m === 'bleed' || m === 'throat') {
        // runs down the front from the chin, and the cloth dark round them
        const fx = side ? w * 0.74 : w * 0.5
        const R = rnd(m.length * 13 + 5)
        const n = m === 'throat' ? 6 : 3
        for (let i = 0; i < n; i++) {
          const x = Math.round(fx + (i - (n - 1) / 2) * k * (side ? 0.9 : 1.3))
          const len = h * (m === 'throat' ? 0.55 + R() * 0.4 : 0.25 + R() * 0.3)
          g.fillStyle = BLOOD.mid
          g.fillRect(x, 0, Math.max(1, Math.round(k * 0.6)), Math.round(len))
          g.fillStyle = BLOOD.bright
          g.fillRect(x, 0, 1, Math.round(len * 0.7))
        }
        g.fillStyle = BLOOD.dark
        const spread = m === 'throat' ? 3.6 : 2.2
        // soaked in a solid tongue down from the cut, narrowing, never a dither (which reads as cloth with a check)
        const deep = h * (m === 'throat' ? 0.9 : 0.5)
        for (let y = 0; y < deep; y++) {
          const half = k * spread * (1 - y / deep) * (0.8 + 0.2 * Math.sin(y * 0.7 + fx))
          g.globalAlpha = m === 'throat' ? 0.75 : 0.4
          g.fillRect(Math.round(fx - half), y, Math.max(1, Math.round(half * 2)), 1)
        }
        g.globalAlpha = 1
      }
      if (m === 'throat' && view !== 'back') {
        // the cut across, under the chin: dark at its middle, wet at its lips, gaping
        const cx = side ? w * 0.72 : w * 0.5, y = Math.round(k * 2.2)
        g.fillStyle = BLOOD.bright
        g.fillRect(Math.round(cx - k * (side ? 2.4 : 4.4)), y - 1, Math.round(k * (side ? 4.8 : 8.8)), Math.round(k * 1.6) + 2)
        g.fillStyle = BLOOD.deep
        g.fillRect(Math.round(cx - k * (side ? 1.9 : 3.8)), y, Math.round(k * (side ? 3.8 : 7.6)), Math.round(k * 1.2))
        g.fillStyle = FLESH.fat
        g.fillRect(Math.round(cx - k * (side ? 1.9 : 3.8)), y - 1, Math.round(k * (side ? 3.8 : 7.6)), 1)
      }
      if (m === 'ribs') {
        const fx = side ? w * 0.4 : w * 0.66
        g.fillStyle = '#3a1a3a'
        for (let y = Math.round(h * 0.4); y < h * 0.7; y++) for (let x = Math.round(fx - k * 2); x < fx + k * 2; x++) if (bayer(x, y) < 0.6) g.fillRect(x, y, 1, 1)
        g.fillStyle = BLOOD.mid
        g.fillRect(Math.round(fx), Math.round(h * 0.5), Math.max(2, Math.round(k * 0.8)), Math.max(2, Math.round(k * 0.8)))
      }
      if (m === 'gore') {
        const R = rnd(31)
        for (let i = 0; i < 40; i++) { g.fillStyle = R() < 0.5 ? BLOOD.mid : BLOOD.dark; const s = R() < 0.3 ? 2 : 1; g.fillRect(Math.round(R() * w), Math.round(R() * h), s, s) }
        // the clothes soaked from the waist down in one dark, its top edge ragged and wet
        for (let x = 0; x < w; x++) {
          const top = Math.round(h * (0.42 + 0.08 * Math.sin(x * 0.37 + 1) + 0.05 * Math.sin(x * 1.3)))
          g.fillStyle = BLOOD.dark
          g.globalAlpha = 0.7
          g.fillRect(x, top, 1, h - top)
          g.globalAlpha = 1
          g.fillStyle = BLOOD.mid
          g.fillRect(x, top, 1, 1)
        }
      }
      if (m === 'arm') {
        g.fillStyle = BLOOD.mid
        g.fillRect(Math.round(w * 0.2), Math.round(h * 0.3), Math.round(k * 3), Math.round(k * 3))
      }
      if (m === 'wet') {
        g.fillStyle = 'rgba(10,20,40,0.35)'
        g.fillRect(0, 0, w, h)
      }
      if (m === 'brand' && view !== 'back') {
        // the mark burnt into the shoulder: charred black, raw red round it, weeping
        const bx = side ? w * 0.46 : w * 0.76, by = Math.round(k * 3.4)
        g.fillStyle = BURN.raw
        g.fillRect(Math.round(bx - k * 2.2), by - Math.round(k * 1.4), Math.round(k * 4.4), Math.round(k * 3.4))
        g.fillStyle = BURN.char
        g.fillRect(Math.round(bx - k * 1.4), by - Math.round(k * 0.8), Math.round(k * 2.8), Math.round(k * 2.2))
        g.fillStyle = BURN.weep
        g.fillRect(Math.round(bx - k * 0.4), by - Math.round(k * 0.2), Math.max(1, Math.round(k * 0.8)), Math.max(1, Math.round(k * 0.8)))
        g.fillStyle = BURN.crust
        g.fillRect(Math.round(bx - k * 1.8), by + Math.round(k * 1.6), Math.round(k * 0.8), Math.round(k * 1.8))
      }
    }
  })
  return { head: h2, body: b2 }
}

export function shade(hex: string, f = 0.72): string {
  if (!hex.startsWith('#') || hex.length !== 7) return hex
  const v = [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * f))
  return '#' + v.map((n) => n.toString(16).padStart(2, '0')).join('')
}

/** What a puppet is made of: the colours of its limbs. */
function limbColours(d: CastDef, marks: readonly string[]): { leg: string; boot: string; sleeve: string; hand: string; handD: string; fore: string } {
  const scalded = marks.includes('scald')
  const hide = scalded ? SCALD.hide : str(d.hide, '#c8a08a')
  if (d.lead) return { leg: '#0c0f18', boot: '#1a1a22', sleeve: '#2c3040', hand: '#d8d0c0', handD: '#a8a090', fore: '#2c3040' }
  if (d.mask) return { leg: '#0c0f18', boot: '#1a1a22', sleeve: '#1a1f2c', hand: MITT.base, handD: MITT.dark, fore: '#1a1f2c' }
  const sleeve = d.jumper ? str(d.shirt, hide) : str(d.shirt, hide)
  return { leg: str(d.pants, '#3a3a44'), boot: '#2a2a3a', sleeve, hand: hide, handD: scalded ? SCALD.sh : str(d.sh, '#8a6a5a'), fore: d.jumper ? sleeve : hide }
}

/** Sat down, in the sprite's units: the hips over the feet, and the row the body is cut off at (the waist, not the hips). */
export function sitGeom(rig: { h: number; hip: number; leg: number }, lead: boolean, p: Pose): { hipU: number; cutU: number; thigh: number; shin: number } {
  const k = clamp(p.sit ?? 0)
  const stand = rig.h - rig.hip - (p.sink ?? 0)
  const seat = p.seat ?? 6
  // (film round 3: the leader's coat taken in well above the hips, so sat he's a good head lower than stood)
  const waist = lead ? 27 : rig.hip - 2
  return { hipU: lerp(stand, seat, k), cutU: lerp(rig.hip, waist, k), thigh: lerp(rig.leg, lead ? 8 : 5, k), shin: lerp(rig.leg, Math.max(seat, 3.4) + (lead ? 0.6 : 0.4), k) }
}

/** How far a reaching arm may stretch past its length, as the stills draw a grip or a blow: long arms, never a head in a head. */
export const REACH = 2.4

/** Where a head is drawn round its neck, in the sprite's units (measured from the heads themselves), by who and view. */
const HEADS: Readonly<Record<string, Readonly<Record<View3, readonly [number, number, number, number]>>>> = {
  family: { side: [-8.1, 10.1, -15.6, 1.2], front: [-8.1, 8.1, -15.6, 1.2], back: [-8.1, 8.1, -15.6, 1.2] },
  rider: { side: [-7.7, 11.5, -15.4, 1.2], front: [-7.7, 7.7, -15.5, 1.2], back: [-8.3, 8.3, -15.5, 1.2] },
  leader: { side: [-7.5, 12.2, -15.7, 1.2], front: [-11.2, 8.8, -16.4, 1.2], back: [-10.4, 9.6, -16.4, 1.2] },
}

/**
 * The box someone's head (or mask) takes in the world, worked out as `puppet` places it (the hips over the feet, the
 * body turned by the fall and the lean, the head on the neck), `inset` units in from its edge; null once it's under a
 * waterline. For the tests: no two heads drawn over each other but where a blow or a grip says so.
 */
export function headBox(who: string | CastDef, p: Pose, inset = 1.5): { l: number; r: number; t: number; b: number; x: number; y: number } | null {
  const d = defOf(who)
  const rig = rigOf(d)
  const by = d.lead || d.mask ? 0 : (d.tall ? -1 : 0) + (d.hunch ? 1 : 0)
  const u = U0 * (p.scale ?? 1)
  const face = p.view === 'side' ? p.face : 1
  const sg = sitGeom(rig, !!d.lead, p)
  const hip = { x: p.x, y: p.y - sg.hipU * u }
  const A = face * ((p.rot ?? 0) + (p.lean ?? 0))
  const R = (a: number, x: number, y: number) => ({ x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) })
  const n = R(A, 0, -(sg.cutU - rig.neck - by) * u)
  const neck = { x: hip.x + n.x, y: hip.y + n.y }
  const box = HEADS[d.lead ? 'leader' : d.mask ? 'rider' : 'family']![p.view]
  const top = box[2] - by
  const H = A + face * (p.head ?? 0)
  const cs = [[box[0] + inset, top + inset], [box[1] - inset, top + inset], [box[0] + inset, box[3] - inset], [box[1] - inset, box[3] - inset]].map(([x, y]) => {
    const q = R(H, x! * face * u, y! * u)
    return { x: neck.x + q.x, y: neck.y + q.y }
  })
  const l = Math.min(...cs.map((c) => c.x)), r = Math.max(...cs.map((c) => c.x)), t = Math.min(...cs.map((c) => c.y))
  let b = Math.max(...cs.map((c) => c.y))
  if (p.cut !== undefined) b = Math.min(b, p.cut)
  if (b <= t || r <= l) return null
  const mid = R(H, 0, ((top + box[3]) / 2) * u)
  return { l, r, t, b, x: neck.x + mid.x, y: neck.y + mid.y }
}

/** The screen box a puppet was drawn in (for the tests and the camera): its head's middle and its feet. */
export interface Drawn { id: string; x: number; y: number; head: { x: number; y: number }; top: number; u: number }

/**
 * Someone drawn as a puppet through the camera. Returns where their head went on the screen.
 * The body's frame is at the hips: +x toward the front (mirrored for someone facing left), +y down.
 */
export interface Placed { head: { x: number; y: number }; hip: { x: number; y: number }; hands: { x: number; y: number }[] }
export function puppet(v: View, who: string | CastDef, p: Pose, u0: number): Placed {
  const d = defOf(who)
  const g = v.g
  const u = u0 * v.cam.z * (p.scale ?? 1)
  const uq = Math.max(0.5, Math.round(u * 10) / 10)
  const marks = p.marks ?? []
  const parts = partsOf(who, p.view, uq, marks)
  const { rig, k } = parts
  const col = limbColours(d, marks)
  const legs = p.legs ?? [{ a: 0, b: 0 }, { a: 0, b: 0 }]
  const arms = p.arms ?? [{ a: 0.15, b: 0.2 }, { a: -0.1, b: 0.2 }]
  const sink = p.sink ?? 0
  const sg = sitGeom(rig, !!d.lead, p)
  const sitting = (p.sit ?? 0) > 0
  const legLen = rig.leg * k
  // the hips over the feet: as high as the legs are long, less the crouch
  const hipH = sitting ? sg.hipU * k : (rig.h - rig.hip) * k - sink * k
  const fx = Math.round(v.X(p.x)), fy = Math.round(v.Y(p.y))
  const face = p.view === 'side' ? p.face : 1
  g.save()
  if (p.cut !== undefined) {
    const cy = Math.round(v.Y(p.cut))
    g.beginPath()
    g.rect(0, 0, W, cy)
    g.clip()
  }
  if (p.door) {
    const l = Math.round(v.X(p.door[0])), r = Math.round(v.X(p.door[1]))
    g.beginPath()
    g.rect(l, 0, r - l, H)
    g.clip()
  }
  g.translate(fx, fy - Math.round(hipH))
  if (p.rot) g.rotate(p.rot * face)
  g.scale(face, 1)
  const lean = p.lean ?? 0
  const lw = Math.max(2, Math.round(rig.legW * k))
  const aw = Math.max(2, Math.round(rig.armW * k))
  const front = p.view !== 'side'
  // the limbs: near is in front (side on), or the right of the picture (face on)
  const legAt = (i: number) => (front ? (i === 0 ? 2.4 : -2.4) * k : (i === 0 ? 0.6 : -0.4) * k)
  const lapAt: { p: { x: number; y: number } | null } = { p: null }
  const drawLeg = (i: number, pass: boolean) => {
    const L = legs[i]!
    const hx = legAt(i)
    const tl = sitting ? sg.thigh * k : legLen, sl = sitting ? sg.shin * k : legLen
    const knee = { x: hx + Math.sin(L.a) * tl * (front ? 0.4 : 1), y: Math.cos(L.a) * tl }
    const sa = p.kneel ? Math.PI / 2 + 0.1 : L.a - L.b
    const foot = { x: knee.x + Math.sin(sa) * sl * (front ? 0.4 : 1), y: knee.y + Math.cos(sa) * sl }
    if (i === 0) lapAt.p = knee
    const c = i === 0 || front ? col.leg : shade(col.leg)
    if (pass) {
      sline(g, hx, 0, knee.x, knee.y, NIGHT, lw + 2)
      sline(g, knee.x, knee.y, foot.x, foot.y, NIGHT, lw + 2)
      g.fillStyle = NIGHT
      g.fillRect(Math.round(foot.x - k * 1.2 - 1), Math.round(foot.y - k * 0.6 - 1), Math.round(rig.foot * k) + 2, Math.round(k * 1.4) + 2)
    } else {
      sline(g, hx, 0, knee.x, knee.y, c, lw)
      sline(g, knee.x, knee.y, foot.x, foot.y, c, lw)
      g.fillStyle = i === 0 || front ? col.boot : shade(col.boot)
      // the boot: side on, its toe to the front; face on, square
      if (front) g.fillRect(Math.round(foot.x - k * 1.3), Math.round(foot.y - k * 0.6), Math.round(k * 2.6), Math.round(k * 1.4))
      else g.fillRect(Math.round(foot.x - k * 1.2), Math.round(foot.y - k * 0.6), Math.round(rig.foot * k), Math.round(k * 1.4))
    }
  }
  // the shoulders on the body: face on, out at its sides; side on, at its middle
  const shoulder = (i: number) => {
    const sx = front ? (i === 0 ? 5.2 : -5.2) * k : (rig.shx + (i === 0 ? 0.6 : -0.6)) * k
    const sy = -(rig.hip - rig.sh) * k
    // turned with the lean about the hips
    return { x: sx * Math.cos(lean) - sy * Math.sin(lean), y: sx * Math.sin(lean) + sy * Math.cos(lean) }
  }
  // a hand put on a point in the world: the point in the hips' frame, for the arm to reach for
  const inv = g.getTransform().inverse()
  const hands: { x: number; y: number }[] = [{ x: 0, y: 0 }, { x: 0, y: 0 }]
  const reachOf = (i: number): { x: number; y: number } | null => {
    const r = p.reach?.[i]
    if (!r) return null
    const q = inv.transformPoint(new DOMPoint(v.X(r.x), v.Y(r.y)))
    return { x: q.x, y: q.y }
  }
  const drawArm = (i: number, pass: boolean) => {
    const A = arms[i]!
    const s = shoulder(i)
    let L1 = rig.arm * k, L2 = rig.arm * k * 0.95
    let el: { x: number; y: number }, hd: { x: number; y: number }, a2: number
    const tgt = reachOf(i)
    if (tgt) {
      // two bones to the point: the elbow on whichever side hangs lower, never stretched past the arm's length
      const dx = tgt.x - s.x, dy = tgt.y - s.y
      // a reaching arm stretches out to its point, as the stills draw them (long arms to a grip), up to `REACH` its length
      const want = Math.hypot(dx, dy) || 1
      const sk = clamp(want / ((L1 + L2) * 0.98), 1, REACH)
      L1 *= sk; L2 *= sk
      const d = Math.min(want, (L1 + L2) * 0.98)
      const th = Math.atan2(dx, dy)
      const al = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1))
      const e1 = { x: s.x + Math.sin(th + al) * L1, y: s.y + Math.cos(th + al) * L1 }
      const e2 = { x: s.x + Math.sin(th - al) * L1, y: s.y + Math.cos(th - al) * L1 }
      el = e1.y > e2.y ? e1 : e2
      hd = { x: s.x + Math.sin(th) * d, y: s.y + Math.cos(th) * d }
      a2 = Math.atan2(hd.x - el.x, hd.y - el.y)
    } else {
      // face on, an arm's angle is out to its own side
      const out = front ? (i === 0 ? 1 : -1) : 1
      const a1 = (front ? A.a * out : A.a) + (front ? 0 : lean)
      el = { x: s.x + Math.sin(a1) * L1, y: s.y + Math.cos(a1) * L1 }
      a2 = a1 + (front ? A.b * out : A.b)
      hd = { x: el.x + Math.sin(a2) * L2, y: el.y + Math.cos(a2) * L2 }
    }
    const dim = !front && i === 1
    if (pass) {
      sline(g, s.x, s.y, el.x, el.y, NIGHT, aw + 2)
      sline(g, el.x, el.y, hd.x, hd.y, NIGHT, aw + 2)
      soval(g, hd.x, hd.y, rig.hand * k + 1, rig.hand * k + 1, NIGHT)
      return
    }
    const sl = dim ? shade(col.sleeve) : col.sleeve
    sline(g, s.x, s.y, el.x, el.y, sl, aw)
    sline(g, el.x, el.y, hd.x, hd.y, dim ? shade(col.fore) : col.fore, aw)
    // a lit edge along the top of a dark sleeve, so a rider's arm reads against his body
    if (d.mask && !dim) { sline(g, s.x, s.y - 1, el.x, el.y - 1, '#2a3242', 1); sline(g, el.x, el.y - 1, hd.x, hd.y - 1, '#2a3242', 1) }
    if (marks.includes('arm') && i === 0) {
      // broken at the forearm: the bone out through the sleeve, and the blood off it
      const bx = (el.x + hd.x) / 2, by = (el.y + hd.y) / 2
      sline(g, bx, by, bx + k * 1.6, by - k * 1.8, '#ece6da', Math.max(1, Math.round(k * 0.7)))
      g.fillStyle = BLOOD.bright
      g.fillRect(Math.round(bx - k * 0.8), Math.round(by - k * 0.6), Math.round(k * 1.8), Math.round(k * 1.6))
    }
    const hs = g.getTransform().transformPoint(new DOMPoint(hd.x, hd.y))
    hands[i] = { x: hs.x, y: hs.y }
    const hc = dim ? shade(col.hand) : col.hand
    soval(g, hd.x, hd.y, rig.hand * k, rig.hand * k, hc)
    g.fillStyle = dim ? col.handD : shade(col.hand, 0.8)
    g.fillRect(Math.round(hd.x - rig.hand * k * 0.6), Math.round(hd.y + rig.hand * k * 0.3), Math.round(rig.hand * k * 1.2), Math.max(1, Math.round(k * 0.5)))
    if (marks.includes('gore') || marks.includes('hands')) { g.fillStyle = BLOOD.mid; g.fillRect(Math.round(hd.x - k), Math.round(hd.y - k * 0.4), Math.round(k * 1.6), Math.round(k * 1.2)) }
    const it = p.hold?.[i]
    if (it) {
      const aimAt = i === 0 && p.aim ? inv.transformPoint(new DOMPoint(v.X(p.aim.x), v.Y(p.aim.y))) : null
      item(g, it, hd.x, hd.y, aimAt ? Math.atan2(aimAt.x - hd.x, aimAt.y - hd.y) : a2 + (p.grip ?? 0), k)
    }
  }
  const dimAll = p.dim ?? 0
  if (dimAll > 0) g.globalAlpha = 1
  // far arm and far leg behind; then the body, the near leg, the head, and the near arm in front
  if (!front) { drawArm(1, true); drawArm(1, false) }
  if (!front) { drawLeg(1, true); drawLeg(1, false) }
  if (front) { for (const i of [0, 1]) drawLeg(i, true); for (const i of [0, 1]) drawLeg(i, false) }
  if (!front) { drawLeg(0, true); drawLeg(0, false) }
  // sat: the coat (or the trousers) over the near thigh to the knee, the lap
  const lap = lapAt.p
  if (sitting && lap && !front) {
    const wl = Math.max(lw, Math.round((d.lead ? 6.4 : 3.6) * k * clamp(p.sit ?? 0)))
    const lc = d.lead ? '#2c3040' : col.leg
    sline(g, -k * 1.5, -k * 1.2, lap.x, lap.y - k * 0.4, NIGHT, wl + 2)
    sline(g, -k * 1.5, -k * 1.2, lap.x, lap.y - k * 0.4, lc, wl)
  }
  // the body, turned with the lean about the hips
  g.save()
  g.rotate(lean)
  const bx = -rig.w * k / 2 - (rig.shx * k)
  if (sitting) {
    // taken in at the waist: the coat's skirt is the lap now
    const crop = Math.max(1, Math.round(parts.body.height - (rig.hip - sg.cutU) * k))
    g.drawImage(parts.body, 0, 0, parts.body.width, crop, Math.round(bx), -crop, parts.body.width, crop)
  } else g.drawImage(parts.body, Math.round(bx), Math.round(-parts.body.height))
  // the neck, then the head on it, tipped
  const neckY = -(sg.cutU - rig.neck - parts.by) * k
  g.translate(0, Math.round(neckY))
  const hr = p.head ?? 0
  g.rotate(hr)
  const headX = Math.round(-rig.w * k / 2)
  g.drawImage(parts.head, headX, Math.round(-parts.head.height + k * 1.2))
  // a mouth open over the snout, the eyes screwed shut or wide
  if (!d.mask && p.view !== 'back') face3(g, d, p, k, headX, -parts.head.height + k * 1.2, parts.by)
  const headMid = g.getTransform().transformPoint(new DOMPoint(0, -parts.head.height * 0.5))
  g.restore()
  if (front) { drawArm(0, true); drawArm(1, true); drawArm(0, false); drawArm(1, false) }
  else { drawArm(0, true); drawArm(0, false) }
  const hip = g.getTransform().transformPoint(new DOMPoint(0, 0))
  g.restore()
  return { head: { x: headMid.x, y: headMid.y }, hip: { x: hip.x, y: hip.y }, hands }
}

/** A mouth and eyes drawn over a head at (hx, hy), its top left: side on facing right, or face on. */
function face3(g: G, d: CastDef, p: Pose, k: number, hx: number, hy: number, by: number): void {
  const side = p.view === 'side'
  const cy = 8 + by
  const R = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(Math.round(hx + x * k), Math.round(hy + y * k), Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))) }
  if (p.mouth) {
    const big = p.mouth === 'scream' || p.mouth === 'roar' ? 1 : p.mouth === 'laugh' ? 0.75 : 0.55
    const mx = side ? 24 - 5.6 : 12, my = cy + 4.4
    soval(g, hx + mx * k, hy + my * k, k * 1.8 * big + 1, k * 2.2 * big + 1, NIGHT)
    soval(g, hx + mx * k, hy + my * k, k * 1.8 * big, k * 2.2 * big, '#2a0a0e')
    soval(g, hx + mx * k, hy + (my + 1.2 * big) * k, k * 1.1 * big, k * 0.8 * big, '#9a2a34')
    if (p.mouth !== 'open') R(mx - 1.3 * big, my - 2 * big, 2.6 * big, 0.6, '#f4efe4')
  }
  if (p.eyes === 'shut') {
    // the lids down over the eyes, screwed shut
    const lid = p.marks?.includes('scald') ? SCALD.sh : str(d.sh, '#8a6a5a')
    if (side) { R(24 - 10.4, cy - 2.6, 3, 3.2, lid); R(24 - 10.4, cy - 1, 3, 0.8, NIGHT) }
    else { R(7.4, cy - 2.6, 3.2, 3.4, lid); R(13.4, cy - 2.6, 3.2, 3.4, lid); R(7.4, cy - 1, 3.2, 0.8, NIGHT); R(13.4, cy - 1, 3.2, 0.8, NIGHT) }
  } else if (p.eyes === 'wide') {
    if (side) { R(24 - 10.2, cy - 2.6, 2.6, 3, '#f4efe4'); R(24 - 9.4, cy - 1.8, 1.2, 1.4, NIGHT) }
    else { R(7.6, cy - 2.6, 2.8, 3, '#f4efe4'); R(13.6, cy - 2.6, 2.8, 3, '#f4efe4'); R(8.4, cy - 1.8, 1.2, 1.4, NIGHT); R(14.4, cy - 1.8, 1.2, 1.4, NIGHT) }
  }
}

/** Something in a hand at (x, y), pointing along angle `a` (0 down, + toward the front). */
export function item(g: G, it: Item, x: number, y: number, a: number, k: number): void {
  const dx = Math.sin(a), dy = Math.cos(a)
  const at = (l: number) => ({ x: x + dx * l * k, y: y + dy * l * k })
  const w = Math.max(1, Math.round(k * 0.7))
  switch (it) {
    case 'knife': case 'knife.wet': {
      const tip = at(8.5), back = at(-2.2)
      sline(g, back.x, back.y, x, y, WOOD.dark, w + 1)
      sline(g, x, y, tip.x, tip.y, NIGHT, w + 2)
      sline(g, x, y, tip.x, tip.y, '#b8bec8', w + 1)
      sline(g, x, y, tip.x, tip.y, '#f4f8ff', 1)
      if (it === 'knife.wet') { const m = at(4); sline(g, m.x, m.y, tip.x, tip.y, BLOOD.mid, w + 1); g.fillStyle = BLOOD.bright; g.fillRect(Math.round(tip.x), Math.round(tip.y), 2, 2) }
      return
    }
    case 'cleaver': case 'cleaver.wet': {
      const head = at(5.5), back = at(-1)
      sline(g, back.x, back.y, head.x, head.y, WOOD.dark, w + 1)
      // the blade square off the end of the handle, its edge outward
      const nx = -dy, ny = dx
      const p0 = at(4), p1 = at(8)
      const pts = [[p0.x, p0.y], [p1.x, p1.y], [p1.x + nx * k * 3.6, p1.y + ny * k * 3.6], [p0.x + nx * k * 3.6, p0.y + ny * k * 3.6]] as const
      spoly(g, pts, NIGHT)
      spoly(g, pts.map(([px, py]) => [px + (x - px) * 0.04, py + (y - py) * 0.04] as const), IRON.light)
      sline(g, pts[2][0], pts[2][1], pts[3][0], pts[3][1], it === 'cleaver.wet' ? BLOOD.bright : IRON.shine, w)
      return
    }
    case 'club': {
      const tip = at(9)
      sline(g, x, y, tip.x, tip.y, NIGHT, w + 3)
      sline(g, x, y, tip.x, tip.y, WOOD.base, w + 1)
      soval(g, tip.x, tip.y, k * 1.4, k * 1.4, WOOD.base)
      return
    }
    case 'iron': case 'iron.hot': {
      const tip = at(11), mid = at(8)
      sline(g, x, y, tip.x, tip.y, NIGHT, w + 2)
      sline(g, x, y, mid.x, mid.y, IRON.dark, w)
      sline(g, mid.x, mid.y, tip.x, tip.y, it === 'iron.hot' ? '#ffd070' : IRON.mid, w)
      soval(g, tip.x, tip.y, k * 1.6 + 1, k * 1.6 + 1, NIGHT)
      soval(g, tip.x, tip.y, k * 1.6, k * 1.6, it === 'iron.hot' ? '#fff2c0' : IRON.mid)
      return
    }
    case 'lamp': {
      // (film round 10) a hurricane lantern hung from the fist by its bail: the iron cap, the glass in its frame with
      // the flame inside, the base; and its warm light round it, on the hand and the coat of whoever carries it
      const fl = RM ? 1 : 0.9 + 0.1 * Math.sin(x * 0.37 + y * 0.91)
      const cx = Math.round(x), top = y + k * 1.4
      const gw = Math.max(4, Math.round(k * 4)), gh = Math.max(5, Math.round(k * 5))
      const gx = cx - Math.floor(gw / 2), gy = Math.round(top + k * 1.3)
      // its light, warm and soft, added over whatever is round it (the hand, the coat, the wall behind)
      g.save()
      g.globalCompositeOperation = 'lighter'
      for (const [r, a] of [[14, 0.07], [9, 0.08], [5, 0.1]] as const) soval(g, cx, gy + gh / 2, k * r, k * r * 0.9, `rgba(255, 160, 70, ${(a * fl).toFixed(3)})`)
      g.restore()
      // the bail: up from the cap's sides to the fist
      sline(g, gx, gy, cx, y, IRON.dark, 1)
      sline(g, gx + gw - 1, gy, cx, y, IRON.dark, 1)
      // the cap, a little cone of iron with a lip
      const cw = gw + 2
      g.fillStyle = NIGHT
      g.fillRect(cx - Math.floor(cw / 2) - 1, Math.round(top) - 1, cw + 2, gy - Math.round(top) + 2)
      g.fillStyle = IRON.mid
      g.fillRect(cx - Math.floor(gw / 2) + 1, Math.round(top), Math.max(1, gw - 2), Math.max(1, gy - Math.round(top) - 1))
      g.fillRect(cx - Math.floor(cw / 2), gy - 1, cw, 1)
      // the glass, lit, its frame and the flame
      g.fillStyle = NIGHT
      g.fillRect(gx - 1, gy, gw + 2, gh + 1)
      g.fillStyle = fl > 0.95 ? '#ffe8a0' : '#f8d888'
      g.fillRect(gx, gy, gw, gh)
      g.fillStyle = '#c87a2a'
      g.fillRect(gx, gy, 1, gh)
      g.fillRect(gx + gw - 1, gy, 1, gh)
      const fw = Math.max(1, Math.round(gw / 3)), fh = Math.max(2, Math.round(gh * 0.55))
      g.fillStyle = '#ff9a30'
      g.fillRect(cx - Math.floor(fw / 2), gy + gh - fh - 1, fw, fh)
      g.fillStyle = '#fffbe8'
      g.fillRect(cx - Math.floor(fw / 2), gy + gh - fh, Math.max(1, fw - 1), Math.max(1, fh - 2))
      // the base
      g.fillStyle = NIGHT
      g.fillRect(cx - Math.floor(cw / 2) - 1, gy + gh, cw + 2, Math.max(2, Math.round(k * 0.9)) + 1)
      g.fillStyle = IRON.dark
      g.fillRect(cx - Math.floor(cw / 2), gy + gh, cw, Math.max(1, Math.round(k * 0.9)))
      return
    }
    case 'hanky': {
      // a big white square of cloth, hanging from the fingers, a fold across it and his blood on it
      g.fillStyle = '#1a1410'
      g.fillRect(Math.round(x - k * 2.6), Math.round(y - k * 1.6), Math.round(k * 5.2), Math.round(k * 4.6))
      g.fillStyle = '#f4f0e8'
      g.fillRect(Math.round(x - k * 2.2), Math.round(y - k * 1.2), Math.round(k * 4.4), Math.round(k * 3.8))
      g.fillStyle = '#c8c2b8'
      g.fillRect(Math.round(x - k * 2.2), Math.round(y + k * 0.6), Math.round(k * 4.4), Math.max(1, Math.round(k * 0.4)))
      g.fillStyle = BLOOD.mid
      g.fillRect(Math.round(x - k * 0.6), Math.round(y + k * 1.2), Math.round(k * 1.6), Math.round(k))
      return
    }
    case 'gloves': {
      g.fillStyle = '#d8d0c0'
      g.fillRect(Math.round(x - k * 0.8), Math.round(y), Math.round(k * 1.6), Math.round(k * 3.2))
      return
    }
    case 'rope': {
      const tip = at(6)
      sline(g, x, y, tip.x, tip.y, '#c8b07a', Math.max(1, Math.round(k * 0.6)))
      return
    }
    case 'stool': {
      g.fillStyle = WOOD.dark
      g.fillRect(Math.round(x - k * 3), Math.round(y - k), Math.round(k * 6), Math.round(k * 1.2))
      for (const s of [-2.4, 2]) g.fillRect(Math.round(x + s * k), Math.round(y), Math.max(1, Math.round(k * 0.6)), Math.round(k * 4))
      return
    }
    case 'share': case 'share.wet': {
      // the plough's share, wrenched off its frame: a heavy iron blade, its point out along the arm
      const tip = at(9), base = at(1)
      const nx = -dy, ny = dx
      const pts = [[base.x - nx * k * 2.2, base.y - ny * k * 2.2], [tip.x, tip.y], [base.x + nx * k * 2.6, base.y + ny * k * 2.6]] as const
      spoly(g, pts.map(([px, py]) => [px + (px > x ? 1 : -1), py + (py > y ? 1 : -1)] as const), NIGHT)
      spoly(g, pts, IRON.light)
      sline(g, pts[0][0], pts[0][1], tip.x, tip.y, it === 'share.wet' ? BLOOD.bright : IRON.shine, w)
      if (it === 'share.wet') { g.fillStyle = BLOOD.mid; g.fillRect(Math.round(tip.x - k), Math.round(tip.y - k), Math.round(k * 2.4), Math.round(k * 2)) }
      return
    }
  }
}

// ---------------- moves ----------------

/** A walk's legs and arms at a phase (one stride a turn), `stride` its swing. */
export function walkLimbs(phase: number, stride = 0.55): { legs: [Limb, Limb]; arms: [Limb, Limb]; bob: number } {
  const s = Math.sin(phase * Math.PI * 2)
  const c = Math.cos(phase * Math.PI * 2)
  return {
    legs: [{ a: s * stride, b: Math.max(0, -c) * 0.7 }, { a: -s * stride, b: Math.max(0, c) * 0.7 }],
    arms: [{ a: -s * stride * 0.8, b: 0.3 }, { a: s * stride * 0.8, b: 0.3 }],
    bob: Math.abs(c) * 0.6,
  }
}

/** Standing: the weight shifting a little, breathing. */
export function standLimbs(t: number, still = false): { legs: [Limb, Limb]; arms: [Limb, Limb] } {
  const b = still ? 0 : Math.sin(t * 1.7) * 0.04
  return { legs: [{ a: 0.08, b: 0 }, { a: -0.08, b: 0 }], arms: [{ a: 0.18 + b, b: 0.25 }, { a: -0.12 - b, b: 0.25 }] }
}

/** A seeded shake for something struggling: [-1, 1], smooth, `f` turns a second. */
export function wobble(t: number, seed: number, f = 3): number {
  return Math.sin(t * f * 2.1 + seed) * 0.6 + Math.sin(t * f * 3.7 + seed * 2.3) * 0.4
}

// ---------------- blood that flies ----------------

/** A spray: drops thrown from (x, y) at time t0 with speed v along angle a (0 right, up negative), landing on `floor`. */
export interface Spray { t0: number; x: number; y: number; a: number; spread: number; v: number; n: number; seed: number; floor: number; wall?: number; dur?: number }

const GRAV = 420

/** Each drop of a spray at time t: flying (where it is), or landed (where it lies). */
export function drops(s: Spray, t: number): { x: number; y: number; flying: boolean; size: number }[] {
  const out: { x: number; y: number; flying: boolean; size: number }[] = []
  if (t < s.t0) return out
  const R = rnd(s.seed)
  const span = s.dur ?? 0
  for (let i = 0; i < s.n; i++) {
    const born = s.t0 + (span * i) / s.n
    if (t < born) { R(); R(); R(); continue }
    const a = s.a + (R() - 0.5) * s.spread
    const sp = s.v * (0.45 + R() * 0.75)
    const size = R() < 0.3 ? 2 : 1
    const vx = Math.cos(a) * sp, vy = Math.sin(a) * sp
    // when it comes down to the floor
    const dyf = s.floor - s.y
    const disc = vy * vy + 2 * GRAV * dyf
    const land = disc > 0 ? (-vy + Math.sqrt(disc)) / GRAV : 0.3
    const dt = t - born
    if (dt >= land) out.push({ x: s.x + vx * land, y: s.floor + ((i * 7) % 5) * 0.6 - 1, flying: false, size })
    else out.push({ x: s.x + vx * dt, y: s.y + vy * dt + 0.5 * GRAV * dt * dt, flying: true, size })
  }
  return out
}

export function drawDrops(v: View, s: Spray, t: number, landedOnly = false): void {
  for (const d of drops(s, t)) {
    if (landedOnly && d.flying) continue
    const sz = Math.max(1, Math.round(d.size * v.cam.z * (d.flying ? 1 : 0.9)))
    v.g.fillStyle = d.flying ? (d.size > 1 ? BLOOD.bright : BLOOD.mid) : (d.size > 1 ? BLOOD.mid : BLOOD.dark)
    v.g.fillRect(Math.round(v.X(d.x)), Math.round(v.Y(d.y)), sz, d.flying ? sz + 1 : sz)
  }
}

/** A pool of blood on the floor, seen side on: a flat oval, wet at its middle, `k` of its size. */
export function floorPool(v: View, x: number, y: number, rx: number, k = 1): void {
  if (k <= 0.02) return
  const r = rx * Math.sqrt(k)
  v.oval(x, y, r, Math.max(1.2, r * 0.16), BLOOD.deep)
  v.oval(x - r * 0.08, y - r * 0.02, r * 0.8, Math.max(1, r * 0.11), BLOOD.dark)
  v.oval(x - r * 0.22, y - r * 0.03, r * 0.4, Math.max(0.8, r * 0.06), BLOOD.mid)
  v.rect(x - r * 0.4, y - r * 0.07, Math.max(2, r * 0.18), 1, BLOOD.wet)
}

/** Blood running down from (x, y0) toward y1, `k` of the way, and dripping off its end. */
export function run(v: View, x: number, y0: number, y1: number, k: number, w = 1.5, t = 0): void {
  if (k <= 0) return
  const y = y0 + (y1 - y0) * clamp(k)
  v.rect(x, y0, w, y - y0, BLOOD.mid)
  v.rect(x, y0, Math.max(0.5, w * 0.4), y - y0, BLOOD.bright)
  if (k >= 1) {
    const f = (t * 1.3 + x * 0.07) % 1
    v.rect(x, y + f * 14, w, 2, BLOOD.mid)
  }
}

/** Light-coloured flecks thrown from a point (water, sparks, dust), a ballistic burst like a spray. */
export function burst(v: View, x: number, y: number, t: number, cols: readonly string[], n: number, spd: number, seed: number, up = -Math.PI / 2, spread = 2.4, life = 0.7): void {
  if (t < 0 || t > life) return
  const R = rnd(seed)
  for (let i = 0; i < n; i++) {
    const a = up + (R() - 0.5) * spread, s = spd * (0.5 + R() * 0.6)
    const px = x + Math.cos(a) * s * t, py = y + Math.sin(a) * s * t + 0.5 * GRAV * 0.6 * t * t
    v.g.fillStyle = cols[i % cols.length]!
    const sz = Math.max(1, Math.round(v.cam.z * (R() < 0.3 ? 2 : 1)))
    v.g.fillRect(Math.round(v.X(px)), Math.round(v.Y(py)), sz, sz)
  }
}

/** Smoke or steam rising from (x, y): soft wisps going up, spreading and fading, `n` of them. */
export function wisps(v: View, x: number, y: number, w: number, high: number, t: number, col: string, n: number, lvl = 0.7, speed = 0.18): void {
  const g = v.g
  const was = g.globalAlpha
  for (let k = 0; k < n; k++) {
    const p = (t * speed + k / n) % 1
    const sx = x + ((k * 37) % Math.max(1, w)) + Math.sin(t * 0.9 + k * 1.7) * (3 + p * 10)
    // (round 1 of the film: soft, see-through puffs, never a dither's dots)
    g.globalAlpha = was * Math.max(0, lvl * (1 - p) * (p < 0.12 ? p / 0.12 : 1) * 0.32)
    v.oval(sx, y - p * high, 4 + p * 9, 3 + p * 5, col)
  }
  g.globalAlpha = was
}

/** The screen at the dawn's grey: colours drained toward a cold grey by `k`, and lifted. */
export function grade(g: G, k: number, warm = 0): void {
  if (k <= 0 && warm <= 0) return
  const img = g.getImageData(0, 0, W, H)
  gradeData(img.data, k, warm)
  g.putImageData(img, 0, 0)
}
/** `grade` on a screen's pixels already in hand (the light's own, so the frame is read and written once). */
export function gradeData(a: Uint8ClampedArray, k: number, warm = 0): void {
  if (k <= 0 && warm <= 0) return
  for (let i = 0; i < a.length; i += 4) {
    const r = a[i] ?? 0, gg = a[i + 1] ?? 0, b = a[i + 2] ?? 0
    const l = r * 0.3 + gg * 0.55 + b * 0.15
    a[i] = lerp(r, l * 0.96, k * 0.55) + warm * 26
    a[i + 1] = lerp(gg, l * 1.0, k * 0.55) + warm * 12
    a[i + 2] = lerp(b, l * 1.08, k * 0.55) - warm * 6
  }
}

export { BLOOD, FLESH, GLOVE }
export { FIRE } from './stills'
