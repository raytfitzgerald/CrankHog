// The sky over a watched ride, between the clouds and the rider (core/hogbucks/
// moments.ts): a newcomer's cloud trailing in and landing with a puff, the
// soft ring round a cloud not yet waved at and the tick on one that was, the
// cowbell swinging under its sender's cloud, the disco ball hanging from
// one, and what's thrown from a cloud to the rider: the water bottle into
// their hands, a tip's coins, a banana peel onto the road ahead, the
// compliment's heart. Drawn into a see-through picture laid over the sky
// (features/watch/WatchSky.tsx), at the clouds' own art scale, on the rider's
// screen and a watcher's alike, over the Pixel Road, the map and 3D.
//
// Pure: the same input draws the same pixels. Under Reduce Motion (`still`)
// nothing moves, flashes or pulses: a cloud is simply there, the ring holds,
// and each thrown thing is a still picture beside its sender's cloud.
import { phaseAt, type Moment } from '../hogbucks/moments'
import { hex, type Pixel } from './color'
import { drawText } from './font'
import { PEEL_LANDS } from './moments'
import { BOTTLE, BOTTLE_TURNS, COIN, coinAt, COWBELL_TURNS, DISCO, discoBall, HEART, PEEL_FLAT, PEEL_TURNS, TICK, turnOf, type Block } from './props'
import { Raster } from './raster'
import { BRAND } from './palettes'

/** A cloud on the sky, art px in the picture: its box where it is now, and while it floats in, where it came from. */
export interface SkyCloud {
  id: string
  x: number
  y: number
  w: number
  h: number
  /** Floating in: how far (0 to 1), and the box's centre it set off from. */
  arriving?: { u: number; fromX: number; fromY: number } | null
}

export interface SkyTarget {
  hands: readonly [number, number]
  ahead: readonly [number, number]
  head: readonly [number, number]
}

export interface SkyPropsInput {
  /** The picture's size, art px. */
  w: number
  h: number
  clouds: readonly SkyCloud[]
  moments: readonly Moment[]
  /** When each watcher was greeted by a wave, ms. */
  greeted: Readonly<Record<string, number>>
  /** When each watcher's cloud came onto the sky, ms. */
  arrived: Readonly<Record<string, number>>
  /** The moments' clock, ms (Date.now()). */
  now: number
  still: boolean
  /** Where the rider is in the picture, art px, as the view drawing them last said; null when it hasn't (things then fly toward the road's usual place). */
  target: SkyTarget | null
}

/** How long a cloud takes to float in, ms (the 'arrive' moment's). */
export const ARRIVE_MS = 1_600
/** How long a greeted cloud shows its tick, ms. */
export const TICK_MS = 8_000

const TAU = Math.PI * 2
const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v)
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t
const easeOut = (t: number): number => 1 - (1 - clamp01(t)) ** 3

/** How far a cloud floating in has come, eased, 0 to 1 (1 once landed, and at once under Reduce Motion). */
export function arrivalEase(arrivedAt: number | undefined, now: number, still: boolean): number {
  if (still || arrivedAt === undefined) return 1
  return easeOut((now - arrivedAt) / ARRIVE_MS)
}

/** Where a cloud floating in sets off from, relative to where it lands: over the top right of the sky, art px or CSS px alike. */
export function arrivalFrom(boxW: number, cloudLeft: number, cloudW: number, cloudTop: number, cloudH: number): { dx: number; dy: number } {
  return { dx: boxW + cloudW * 0.4 - cloudLeft, dy: -(cloudTop + cloudH * 1.2) }
}

/** A see-through painter over a packed RGBA picture: a pixel keeps the stronger of what's there and what's put. */
class Paint {
  readonly r: Raster
  constructor(
    readonly px: Uint32Array,
    readonly w: number,
    readonly h: number,
  ) {
    this.r = new Raster(w, h, px)
  }
  soft(x: number, y: number, c: Pixel, a: number): void {
    const X = Math.round(x)
    const Y = Math.round(y)
    if (X < 0 || Y < 0 || X >= this.w || Y >= this.h || a <= 0) return
    const A = Math.round(clamp01(a) * 255)
    const i = Y * this.w + X
    if (this.px[i]! >>> 24 >= A) return
    this.px[i] = ((c & 0xffffff) | (A << 24)) >>> 0
  }
  softDisc(cx: number, cy: number, r: number, c: Pixel, a: number): void {
    const R = Math.ceil(r)
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) if (x * x + y * y <= r * r + 0.3) this.soft(cx + x, cy + y, c, a)
  }
  softLine(x0: number, y0: number, x1: number, y1: number, c: Pixel, a: number): void {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)))
    for (let k = 0; k <= n; k++) this.soft(lerp(x0, x1, k / n), lerp(y0, y1, k / n), c, a)
  }
  /** An arc of an ellipse, `a0` to `a1` radians. */
  softArc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, c: Pixel, a: number): void {
    const n = Math.max(6, Math.ceil(Math.max(rx, ry) * Math.abs(a1 - a0)))
    for (let k = 0; k <= n; k++) {
      const t = lerp(a0, a1, k / n)
      this.soft(cx + Math.cos(t) * rx, cy + Math.sin(t) * ry, c, a)
    }
  }
  blitC(b: Block, cx: number, cy: number): void {
    this.r.blit(b, Math.round(cx - b.w / 2), Math.round(cy - b.h / 2))
  }
}

const P = (c: string): Pixel => hex(c) >>> 0
const NIGHT = P(BRAND.night)
const RING = P('#fff3b0')
const PUFF = P('#fbfdff')
const PUFF_SHADE = P('#c9dcf2')
const ROPE = P('#7a5230')
const STRING = P('#8a94a8')
const GOLD_LIGHT = P('#fff3b0')
const WHITE = P('#ffffff')

/** Draws the sky's props into `px` (w × h, cleared first). */
export function drawSkyProps(px: Uint32Array, s: SkyPropsInput): void {
  px.fill(0)
  const g = new Paint(px, s.w, s.h)
  const byId = new Map(s.clouds.map((c) => [c.id, c]))
  for (const c of s.clouds) cloudMarks(g, s, c)
  for (const m of s.moments) {
    const p = phaseAt(m, s.now)
    if (!p) continue
    const from = m.from ? (byId.get(m.from) ?? null) : null
    switch (m.kind) {
      case 'cowbell':
        cowbell(g, s, from, p.t)
        break
      case 'disco':
        disco(g, s, from, m, p.phase, p.u)
        break
      case 'bottle':
        if (p.phase === 'throw') thrown(g, s, from, 'bottle', p.t, p.len)
        break
      case 'tip':
        if (p.phase === 'throw') thrown(g, s, from, 'coins', p.t, p.len)
        break
      case 'banana':
        if (p.phase === 'drop' && (s.still || p.u < PEEL_LANDS)) thrown(g, s, from, 'peel', p.t, p.len * PEEL_LANDS)
        break
      case 'compliment':
        if (s.still || p.u < 0.55) thrown(g, s, from, 'heart', p.t, p.len * 0.55)
        break
      default:
        break
    }
  }
}

/** Under a cloud's middle, where things hang from it, art px. */
const under = (c: SkyCloud): [number, number] => [c.x + c.w / 2, c.y + c.h * 0.9]
const centre = (c: SkyCloud): [number, number] => [c.x + c.w / 2, c.y + c.h * 0.62]

/** A cloud's trail and puff as it floats in, its ring while it waits to be waved at, its tick once it has been. */
function cloudMarks(g: Paint, s: SkyPropsInput, c: SkyCloud): void {
  const [cx, cy] = centre(c)
  const arrived = s.arrived[c.id]
  if (!s.still && arrived !== undefined) {
    const e = (s.now - arrived) / ARRIVE_MS
    // a short trail of little puffs behind it as it comes in
    if (c.arriving && c.arriving.u < 1) {
      const dx = c.arriving.fromX - cx
      const dy = c.arriving.fromY - cy
      const len = Math.hypot(dx, dy) || 1
      for (let k = 1; k <= 5; k++) {
        const back = k * 7
        const fade = (1 - k / 6) * (1 - c.arriving.u) * 0.85
        g.softDisc(cx + (dx / len) * (back + c.w * 0.3), cy + (dy / len) * (back + c.w * 0.3), 4 - k * 0.5, PUFF, fade)
      }
    }
    // landing: a ring of little puffs bursting out round its bottom and fading
    if (e > 0.8 && e < 1.5) {
      const u = (e - 0.8) / 0.7
      const a = (1 - u) * 0.9
      for (let k = 0; k < 7; k++) {
        const ang = Math.PI * (0.05 + (k / 6) * 0.9)
        const rad = c.w * 0.32 + u * 10
        const x = cx + Math.cos(ang) * rad * (k % 2 ? 1 : -1)
        const y = c.y + c.h * 0.88 + Math.sin(ang) * 3 - u * 2
        g.softDisc(x, y, 3 - u * 1.5, PUFF_SHADE, a * 0.7)
        g.softDisc(x, y - 1, 2.4 - u * 1.2, PUFF, a)
      }
    }
  }
  const greetedAt = s.greeted[c.id]
  if (greetedAt === undefined) {
    // waiting to be waved at: a soft ring, breathing once every two seconds (held still under Reduce Motion)
    const a = s.still ? 0.4 : 0.28 + 0.22 * (0.5 + 0.5 * Math.sin((s.now / 2000) * TAU))
    if (!c.arriving || c.arriving.u >= 1) {
      g.softArc(cx, cy, c.w * 0.62, c.h * 0.5, 0, TAU, RING, a)
      g.softArc(cx, cy, c.w * 0.62 + 1, c.h * 0.5 + 1, 0, TAU, RING, a * 0.45)
    }
  } else if (s.now - greetedAt < TICK_MS) {
    g.blitC(TICK, c.x + c.w * 0.86, c.y + c.h * 0.36)
  }
}

/** The cowbell swinging on a rope under its sender's cloud, CLANG at the end of each swing. Still: hanging there. */
function cowbell(g: Paint, s: SkyPropsInput, from: SkyCloud | null, t: number): void {
  const [ax, ay] = from ? under(from) : [s.w - 24, 8]
  const amp = s.still ? 0 : 0.9 * Math.min(1, t / 0.2) * (1 - clamp01((t - 1.7) / 0.5))
  const ang = Math.sin((t * TAU) / 0.7) * amp
  const len = 12
  const bx = ax + Math.sin(ang) * len
  const by = ay + Math.cos(ang) * len
  g.r.set(ax, ay, ROPE)
  for (let k = 1; k <= len; k++) g.r.set(ax + Math.sin(ang) * k, ay + Math.cos(ang) * k, ROPE)
  const bell = turnOf(COWBELL_TURNS, -ang)
  const cx = bx + Math.sin(ang) * 6
  const cy = by + Math.cos(ang) * 6
  g.blitC(bell, cx, cy)
  if (s.still || amp < 0.2) return
  // the clang: one ring of sound rolling out either side as it first swings (never a pulse faster than 0.5 Hz), and the word
  const ph = t / 1.1
  if (ph < 1)
    for (let k = 0; k < 2; k++) {
      const rr = 7 + ph * 20 + k * 6
      const a = (1 - ph) * 0.7
      g.softArc(cx, cy, rr, rr * 0.9, -0.85, 0.85, GOLD_LIGHT, a)
      g.softArc(cx, cy, rr, rr * 0.9, Math.PI - 0.85, Math.PI + 0.85, GOLD_LIGHT, a)
    }
  if (t < 1.2) {
    const word = 'CLANG'
    const x = Math.round(cx + 10)
    const y = Math.round(cy - 12 - Math.min(1, t / 0.25) * 3)
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ] as const)
      drawText(g.r, word, x + dx, y + dy, NIGHT)
    drawText(g.r, word, x, y, P('#ffe27a'))
  }
}

/** The disco ball lowered on a string from its sender's cloud, slow beams of colour fanning down from it. */
function disco(g: Paint, s: SkyPropsInput, from: SkyCloud | null, m: Moment, phase: string, u: number): void {
  const [ax, ay] = from ? under(from) : [s.w - 24, 8]
  const k = s.still ? 1 : phase === 'in' ? easeOut(u) : phase === 'out' ? 1 - u : 1
  const by = ay + 16 * k
  for (let y = ay; y < by - 5; y++) g.r.set(ax, y, STRING)
  const t = (s.now - m.at) / 1000
  const ball = discoBall(5, t, s.still)
  g.r.blit(ball, Math.round(ax - ball.w / 2), Math.round(by - ball.h / 2))
  if (s.still) return
  // five beams turning slowly, each in a colour it keeps, stopping short of the riders
  const floor = s.target ? s.target.head[1] - 24 : Infinity
  for (let i = 0; i < 5; i++) {
    const a = t * 0.4 + i * 1.25
    const len = Math.min(1, (floor - by) / (36 + Math.abs(Math.sin(a)) * 50))
    if (len <= 0) continue
    const ex = ax + Math.cos(a) * 70 * len
    const ey = by + (36 + Math.abs(Math.sin(a)) * 50) * len
    g.softLine(ax, by, ex, ey, P(DISCO[i]!), 0.22 * k)
  }
}

/** Something thrown from a cloud to the rider over `len` seconds: an arc into their hands, coins, a peel dropping onto the road, a heart drifting over. */
function thrown(g: Paint, s: SkyPropsInput, from: SkyCloud | null, what: 'bottle' | 'coins' | 'peel' | 'heart', t: number, len: number): void {
  const [sx, sy] = from ? under(from) : [s.w - 16, 4]
  if (s.still) {
    // a still picture beside the cloud: what's coming, and from whom
    const b = what === 'bottle' ? BOTTLE : what === 'coins' ? COIN[0]! : what === 'peel' ? PEEL_FLAT : HEART
    g.blitC(b, from ? from.x + from.w + 4 : sx - 10, from ? from.y + from.h * 0.6 : sy + 8)
    return
  }
  const target = s.target
  const dest = (k: 'hands' | 'ahead' | 'head'): readonly [number, number] => target?.[k] ?? [s.w * 0.33, s.h * 0.82]
  if (what === 'bottle') {
    // held up a moment, then lobbed in an arc
    const u = clamp01((t - 0.3) / Math.max(0.1, len - 0.3))
    if (u <= 0) {
      g.blitC(BOTTLE, sx, sy + 4)
      return
    }
    const [tx, ty] = dest('hands')
    g.blitC(turnOf(BOTTLE_TURNS, t * 14), lerp(sx, tx, u), lerp(sy, ty - 4, u) - Math.sin(u * Math.PI) * 34)
  } else if (what === 'coins') {
    const [tx, ty] = dest('head')
    for (let i = 0; i < 5; i++) {
      const u = clamp01((t - i * 0.1) / Math.max(0.1, len - 0.4))
      if (u <= 0 || u >= 1) continue
      const x = lerp(sx, tx - 6 + i * 3, u)
      const y = lerp(sy, ty + 8, u) - Math.sin(u * Math.PI) * (26 + i * 3)
      g.blitC(coinAt(t + i * 0.15), x, y)
      if (i === 0 && u > 0.1) g.soft(x + 3, y - 3, WHITE, 0.8)
    }
  } else if (what === 'peel') {
    // dropped, spinning, falling faster as it goes, onto the road just ahead
    const u = clamp01(t / Math.max(0.1, len))
    const [tx, ty] = dest('ahead')
    g.blitC(turnOf(PEEL_TURNS, t * 18), lerp(sx, tx, u), lerp(sy + 6, ty, u * u))
  } else {
    // drifting over on a gentle sway
    const u = clamp01(t / Math.max(0.1, len))
    const [tx, ty] = dest('head')
    g.blitC(HEART, lerp(sx, tx, u) + Math.sin(u * Math.PI * 3) * 4, lerp(sy, ty - 12, u))
  }
}
