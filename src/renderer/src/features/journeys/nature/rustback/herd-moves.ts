import type { Animal, Herd } from '@core/nature/rustback'

// What the animals do as the rider comes by, worked out frame by frame: no
// drawing here. Under Reduce Motion no time passes, so they stand as they are.

/** How each kind moves: the length of its leg, how far off it's drawn (m), and how close its finer shape is wanted. */
export const KIND: Record<Animal, { leg: number; reachM: number; nearM: number; size: number }> = {
  deer: { leg: 0.56, reachM: 380, nearM: 24, size: 1 },
  buck: { leg: 0.56, reachM: 380, nearM: 24, size: 1.06 },
  ram: { leg: 0.48, reachM: 380, nearM: 24, size: 1.06 },
  ewe: { leg: 0.48, reachM: 380, nearM: 24, size: 0.94 },
  horse: { leg: 0.86, reachM: 520, nearM: 34, size: 1 },
  pronghorn: { leg: 0.56, reachM: 420, nearM: 26, size: 1 },
  coyote: { leg: 0.36, reachM: 260, nearM: 20, size: 1.05 },
  hare: { leg: 0.2, reachM: 90, nearM: 13, size: 1.15 },
  // a kangaroo mouse is hardly 8 cm: a little more, or nobody would see it from the road
  mouse: { leg: 0.05, reachM: 45, nearM: 8, size: 1.7 },
  runner: { leg: 0.18, reachM: 130, nearM: 14, size: 1.15 },
  heron: { leg: 0.6, reachM: 260, nearM: 18, size: 1.05 },
  flyingHeron: { leg: 1, reachM: 460, nearM: 26, size: 1.05 },
  condor: { leg: 1, reachM: 2200, nearM: 45, size: 1.15 },
}

/** One animal as it is now. Angles in radians; `heading` clockwise from north. */
export interface Beast {
  kind: Animal
  own: number
  size: number
  x: number
  y: number
  /** Above the ground, or above the sea if it flies. */
  z: number
  flies: boolean
  heading: number
  walk: number
  run: number
  phase: number
  /** The neck down (under 0) or up, and turned to its right. */
  neck: number
  turn: number
  roll: number
  /** Going at any speed: the ground under it is looked up each frame. */
  /** Its feet are never lower than this, m above the sea. */
  wade: number
  moving: boolean
}

export interface Rider {
  x: number
  y: number
  /** m/s. */
  speed: number
}

const TAU = Math.PI * 2
const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v))
const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
/** The short way round from one heading to another. */
const between = (from: number, to: number): number => ((((to - from + Math.PI) % TAU) + TAU) % TAU) - Math.PI
const own = (herd: Herd, i: number): number => {
  const v = Math.sin(herd.m * 12.9898 + i * 78.233) * 43758.5453
  return v - Math.floor(v)
}
const isBird = (k: Animal): boolean => k === 'runner' || k === 'heron'

const GRAZE = -1.7
/** It looks up from this close, m. */
const LOOKS_M = 48
/** How far ahead of the rider a running herd keeps, m. */
const AHEAD_M = 34
/** Back where they were once the rider's this far off, m. */
const FORGET_M = 560

export class HerdMoves {
  readonly beasts: Beast[]
  /** About where they are, for how far off they are. */
  x = 0
  y = 0
  private readonly long: Float64Array
  private gone = 0
  private speed = 0
  private off = false
  private readonly hops: { x: number; y: number; dx: number; dy: number; left: number; times: number }[]

  constructor(readonly herd: Herd) {
    const { way } = herd
    const n = way ? way.length / 2 : 0
    this.long = new Float64Array(n)
    for (let i = 1; i < n; i++) this.long[i] = this.long[i - 1]! + Math.hypot(way![i * 2]! - way![i * 2 - 2]!, way![i * 2 + 1]! - way![i * 2 - 1]!)
    const flies = herd.z !== undefined
    this.beasts = herd.each.map(([kind, x, y, facing], i) => ({
      kind, x, y, flies, z: herd.z ?? 0, wade: herd.wade ?? -Infinity, own: own(herd, i), heading: (facing * Math.PI) / 180, walk: 0, run: 0, phase: own(herd, i), neck: 0, turn: 0, roll: 0, moving: false,
      // the last of a big band of horses is a foal
      size: KIND[kind].size * (0.94 + 0.12 * own(herd, i + 50)) * (kind === 'horse' && i > 3 && i === herd.each.length - 1 ? 0.7 : 1),
    }))
    this.hops = herd.each.map(() => ({ x: 0, y: 0, dx: 0, dy: 0, left: 0, times: 0 }))
    this.reset()
  }

  private reset(): void {
    this.gone = this.herd.act === 'run' ? Math.min(30, this.long.at(-1)! * 0.1) : 0
    this.speed = 0
    this.off = false
    for (const h of this.hops) Object.assign(h, { x: 0, y: 0, left: 0, times: 0 })
    if (this.herd.act === 'run') this.along(0)
    const first = this.beasts[0]!
    this.x = first.x
    this.y = first.y
  }

  private at(s: number): { x: number; y: number; heading: number } {
    const way = this.herd.way!
    const n = this.long.length
    let i = 1
    while (i < n - 1 && this.long[i]! < s) i++
    const [ax, ay, bx, by] = [way[i * 2 - 2]!, way[i * 2 - 1]!, way[i * 2]!, way[i * 2 + 1]!]
    const t = (s - this.long[i - 1]!) / (this.long[i]! - this.long[i - 1]! || 1)
    return { x: ax + (bx - ax) * t, y: ay + (by - ay) * t, heading: Math.atan2(bx - ax, by - ay) }
  }

  /** How far along its way the rider is level with. */
  private level(r: Rider): number {
    const way = this.herd.way!
    let best = Infinity
    let s = 0
    for (let i = 1; i < this.long.length; i++) {
      const [ax, ay] = [way[i * 2 - 2]!, way[i * 2 - 1]!]
      const [dx, dy] = [way[i * 2]! - ax, way[i * 2 + 1]! - ay]
      const t = ((r.x - ax) * dx + (r.y - ay) * dy) / (dx * dx + dy * dy || 1)
      // before its start the rider's still behind it
      const u = i === 1 ? Math.min(1, t) : clamp(t)
      const d = Math.hypot(ax + dx * u - r.x, ay + dy * u - r.y)
      if (d < best) {
        best = d
        s = this.long[i - 1]! + (this.long[i]! - this.long[i - 1]!) * u
      }
    }
    return s
  }

  /** Puts each in its place in the herd, wherever that has got to. */
  private along(dt: number): void {
    this.beasts.forEach((b, i) => {
      const [, back, across] = this.herd.each[i]!
      const breathe = Math.sin(this.gone * 0.05 + b.own * TAU) * 0.8 * (this.beasts.length > 1 ? 1 : 0)
      const p = this.at(clamp(this.gone + back + breathe, 0, this.long.at(-1)!))
      const side = across * (1 + 0.15 * Math.sin(this.gone * 0.03 + b.own * 9))
      b.x = p.x + Math.cos(p.heading) * side
      b.y = p.y - Math.sin(p.heading) * side
      b.heading = dt ? b.heading + between(b.heading, p.heading) * Math.min(1, dt * 4) : p.heading
    })
  }

  update(r: Rider, dt: number, seconds: number): void {
    const { act } = this.herd
    if (act === 'soar') return this.soar(seconds)
    const away = Math.hypot(this.x - r.x, this.y - r.y)
    if (away > FORGET_M && (this.off || this.gone > 31)) this.reset()
    if (act === 'run') this.chase(r, dt)
    this.beasts.forEach((b, i) => {
      if (act === 'scatter') this.scatter(b, i, r, dt)
      if (b.flies) this.glide(b, dt)
      else this.stand(b, r, dt, seconds)
    })
    const first = this.beasts[0]!
    this.x = first.x
    this.y = first.y
  }

  private chase(r: Rider, dt: number): void {
    if (!dt) return
    const end = this.long.at(-1)!
    const gap = this.gone - this.level(r)
    const flies = this.herd.z !== undefined
    const far = flies ? 75 : this.beasts.length > 1 ? 60 : 32
    if (!this.off && gap < far && gap > -60 && Math.hypot(this.x - r.x, this.y - r.y) < far + 60) this.off = true
    if (!this.off) return
    const fast = this.herd.fast ?? 10
    const want = flies ? 24 : this.beasts.length > 1 ? AHEAD_M : 15
    let aim = clamp(r.speed + (want - gap) * 0.3, gap < want ? 2.5 : 0, fast)
    if (gap < -15) aim = Math.min(aim, fast * 0.4)
    // slowing to a stand at the end of it; a bird goes on until it's out of sight
    aim = flies ? Math.max(8, aim) : Math.min(aim, Math.sqrt(3 * Math.max(0, end - this.gone)) + (end - this.gone > 0.5 ? 0.3 : 0))
    this.speed += clamp(aim - this.speed, -5 * dt, 4.5 * dt)
    this.gone = Math.min(end, this.gone + this.speed * dt)
    if (this.gone >= end) this.speed = 0
    this.along(dt)
    for (const b of this.beasts) this.stride(b, this.speed, dt)
  }

  private stride(b: Beast, v: number, dt: number): void {
    const { leg } = KIND[b.kind]
    if (b.kind === 'runner') {
      b.walk = smooth(0.1, 2, v) * 1.7
      b.run = 0
      b.phase += (v * dt) / 0.62
    } else {
      const over = Math.sqrt(leg * 9.8)
      b.run = smooth(over * 0.95, over * 1.7, v)
      b.walk = smooth(0.1, 0.9, v) * (1 - b.run)
      b.phase += (v * dt) / (leg * (2.1 + 3.2 * b.run)) / b.size
    }
    b.moving = v > 0.02
  }

  private glide(b: Beast, dt: number): void {
    b.phase += dt * 1.5
    const left = this.long.at(-1)! - this.gone
    b.walk = 0.62
    b.size = KIND[b.kind].size * (this.off ? smooth(0, 60, left) : 0)
    b.moving = true
  }

  private soar(seconds: number): void {
    const { each, round, z } = this.herd
    this.beasts.forEach((b, i) => {
      const [, x, y, from] = each[i]!
      const wide = round! * (0.75 + 0.5 * b.own)
      const way = i % 2 ? -1 : 1
      const a = (from * Math.PI) / 180 + (way * seconds * 11) / wide
      b.x = x + Math.sin(a) * wide
      b.y = y + Math.cos(a) * wide
      b.z = z! + (b.own - 0.4) * 26 + 5 * Math.sin(seconds * 0.11 + b.own * 20)
      b.heading = a + (way * Math.PI) / 2
      b.roll = way * 0.38
      // a few slow beats now and then
      b.walk = smooth(0.9, 0.97, Math.sin(seconds * 0.23 + b.own * 40)) * 0.45
      b.phase = seconds * 0.9
      b.moving = true
    })
    this.x = each[0]![1]
    this.y = each[0]![2]
  }

  private scatter(b: Beast, i: number, r: Rider, dt: number): void {
    const h = this.hops[i]!
    const [, x0, y0, facing] = this.herd.each[i]!
    const small = b.kind === 'mouse'
    const [scared, far, fast, hop] = small ? [8.5, 5, 3.6, 0.55] : [21, 15, 8.5, 1.9]
    const [dx, dy] = [b.x - r.x, b.y - r.y]
    const d = Math.hypot(dx, dy)
    if (dt && !h.left && h.times < 3 && d < scared * (0.75 + 0.5 * b.own)) {
      const a = Math.atan2(dx, dy) + (b.own - 0.5) * 1.4 + (h.times % 2 ? 0.7 : -0.4)
      Object.assign(h, { dx: Math.sin(a), dy: Math.cos(a), left: far * (0.7 + 0.6 * b.own), times: h.times + 1 })
      this.off = true
    }
    const v = h.left > 0 ? fast : 0
    const go = Math.min(h.left, v * dt)
    h.left -= go
    h.x += h.dx * go
    h.y += h.dy * go
    b.x = x0 + h.x
    b.y = y0 + h.y
    const to = h.times ? Math.atan2(h.dx, h.dy) : (facing * Math.PI) / 180
    b.heading = dt ? b.heading + between(b.heading, to) * Math.min(1, dt * 14) : b.heading
    // each hop to its end, then it sits
    const was = b.phase
    if (v || b.phase % 1 > 0.02) b.phase += dt * (fast / hop)
    if (!v && Math.floor(b.phase) > Math.floor(was)) b.phase = Math.floor(b.phase)
    const up = Math.sin((b.phase % 1) * Math.PI)
    b.run = v || b.phase % 1 > 0.02 ? 0.8 : 0
    b.z = up * hop * 0.2
    b.moving = v > 0 || b.z > 0.005
  }

  /** Head down to graze or up to look, by turns; up and towards the rider when they're close. */
  private stand(b: Beast, r: Rider, dt: number, seconds: number): void {
    if (b.kind === 'hare' || b.kind === 'mouse') return
    const wait = Math.sin(seconds * (0.13 + 0.09 * b.own) + b.own * 47)
    const [dx, dy] = [r.x - b.x, r.y - b.y]
    const close = this.speed < 0.5 && Math.hypot(dx, dy) < LOOKS_M * (0.7 + 0.6 * b.own)
    const grazes = !isBird(b.kind) && b.kind !== 'coyote'
    const still = this.speed < 0.3
    const neck = !still ? (b.run > 0.5 ? -0.32 : -0.12) : close || !grazes ? 0.05 : wait > -0.25 ? GRAZE : 0
    const turn = !still ? 0 : close ? clamp(between(b.heading, Math.atan2(dx, dy)), -1.25, 1.25) : neck === GRAZE ? 0.25 * Math.sin(seconds * 0.4 + b.own * 9) : 0.8 * Math.sin(seconds * 0.17 + b.own * 31)
    const soon = dt ? 1 - Math.exp(-dt * 2.6) : b.neck || b.turn ? 0 : 1
    b.neck += (neck - b.neck) * soon
    b.turn += (turn - b.turn) * soon
    if (this.herd.act !== 'run') b.moving = false
  }
}
