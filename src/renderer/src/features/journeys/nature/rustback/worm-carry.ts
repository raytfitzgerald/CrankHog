import { clamp, pathAt, type RoadPath } from '@core/nature'

// The giant worm carrying the rider (core/nature/rustback/sandwalk.ts): it comes up along under the road from behind
// them, its head breaking out of the sand in front as its back lifts them, winds along the road with them, and then
// slides on ahead from under them until they're back on the tarmac behind its tail.
// Along the road everything is in the pet's metres (it's `size` times that big), ahead of the rider: `s`.

/** How long it is, and how far apart its bones are, in the pet's metres (extras-3d/pets/sandworm.ts; a test checks). */
export const LONG = 3.1
/** Where a head is on its own line there. */
export const HEAD_Z = 0.7
/** How big it is, times the pet. */
export const SIZE = 19

/** How deep it comes from, and how far along it gets from there to lying half out of the sand. */
const DEEP = 1.2
const RAMP = 1.5
const LIES = 0.115
/** Where it's coming out of the sand as it starts, and how much slower than the road that place may go by, a second. */
const OUT_FROM = 3.2
const OUT_MPS = 0.6
/** Its head: where from, where it stays ahead of them, and when it's there, by how far that place has gone. */
const HEAD_FROM = -1.1
const HEAD_TO = 0.98
const HEAD_BY = 2.3
/** How high the head's held, over how much of the neck. */
const RAISED = 0.32
const NECK = 1
/** The end of the tail lies lower. */
const TAIL = 0.17
/** It winds this far to each side of the road, over this many metres of it. */
const WINDS = 0.11
const WINDS_M = 92
/** The rider rides on the right of the road. */
const RIGHT_M = 1
/** On their feet, or back on the bike, in this long, s. */
export const STANDS_S = 1.5
/** Off it goes from under them: how fast it gets to, faster than they are, and how soon. */
const LEAVES_MPS = 0.85
const LEAVES_IN_S = 1.6
/** Its tail this far ahead of them, it's no longer theirs. */
const CLEAR = 1.5
/** A bike rides over what's under the whole of it, and a bit more: half that, in five looks. */
const WHEELS = 0.045
/** The sand heaped over it and beside it, as `heap` in sandworm.ts has it, and a little more so they're never under it. */
const HEAPED = 1.1

export const ease = (t: number): number => {
  const c = clamp(t)
  return c * c * (3 - 2 * c)
}
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t

interface Bone {
  x: number
  y: number
  z: number
}

export class WormCarry {
  /** How far ahead of the rider its mouth is. */
  head = HEAD_FROM
  /** How far the rider's on their feet with the hooks in, 0 to 1. */
  stands = 0
  open = 0.1
  /** It has gone on ahead, the rider on the road. */
  done = false
  /** Faster than the rider by this much. */
  gains = 0
  private outAt = OUT_FROM
  private winds = 0
  /** How far it has cleared the road in front of them, 0 to 1. */
  clears = 0
  /** How far round the road the rider is, and how fast it goes along, in its own metres a second. */
  m = 0
  mps = 0
  private leavingS = -1
  private forS = 0

  constructor(
    private readonly path: RoadPath,
    private readonly girth: readonly number[],
  ) {}

  /** Each frame, the rider `m` round the lap. `letGo`: it's to set them down. `still`: Reduce Motion, all of it there at once. */
  update(m: number, dt: number, letGo: boolean, still: boolean): void {
    const went = Math.max(0, m - this.m)
    this.m = m
    this.forS += dt
    if (still) {
      ;[this.head, this.outAt, this.stands, this.clears, this.open, this.done] = [HEAD_TO, -LONG - RAMP, 1, 1, 0.35, letGo]
      return
    }
    if (dt > 0 && went < 5) this.mps += (went / SIZE / dt + this.gains - this.mps) * Math.min(1, dt * 3)
    this.outAt -= Math.max(OUT_MPS * dt, went < 5 ? went / SIZE : 0)
    const come = OUT_FROM - this.outAt
    this.clears = this.leavingS < 0 ? ease(come / 1.5) : ease(this.stands)
    if (this.leavingS < 0) {
      this.head = lerp(HEAD_FROM, HEAD_TO, ease(come / HEAD_BY))
      const up = come > OUT_FROM + 0.15
      this.stands = clamp(this.stands + (up ? dt : -dt) / STANDS_S)
      this.winds += ((up ? 1 : 0) - this.winds) * Math.min(1, dt * 0.5)
      if (letGo && up) this.leavingS = 0
      else if (letGo && come < OUT_FROM - RAMP) this.done = true
    } else {
      this.stands = clamp(this.stands - dt / STANDS_S)
      this.winds += -this.winds * Math.min(1, dt * 0.9)
      if (this.stands <= 0) {
        this.leavingS += dt
        this.gains = LEAVES_MPS * ease(this.leavingS / LEAVES_IN_S)
        this.head += this.gains * dt
      }
      this.done = this.head - LONG > CLEAR
    }
    // it roars as it breaks out, and breathes after
    const roar = ease((come - 1.7) / 0.5) * (1 - ease((come - 3.3) / 0.9))
    this.open += (Math.max(roar, 0.2 + 0.1 * Math.sin(this.forS * 0.9)) - this.open) * Math.min(1, dt * 5)
  }

  /** How high its middle is over the sand there. */
  private middle(s: number): number {
    const back = this.head - s
    const lies = lerp(-DEEP, LIES, ease(1 + (s - this.outAt) / RAMP))
    const raised = RAISED * ease((this.head - 0.35) / 0.55) * ease(1 - back / NECK)
    const breathes = 0.012 * Math.sin(this.forS * 1.7 + s * 3)
    return lies + raised + breathes - TAIL * ease((back - LONG + 0.95) / 0.95)
  }

  /** How far left of the road's middle, m: it goes where its head went. */
  private aside(s: number): number {
    return WINDS * SIZE * this.winds * Math.sin(((this.m + s * SIZE) / WINDS_M) * Math.PI * 2) - RIGHT_M
  }

  private thick(back: number): number {
    const f = clamp(back / LONG) * (this.girth.length - 1)
    const i = Math.min(this.girth.length - 2, Math.floor(f))
    return lerp(this.girth[i]!, this.girth[i + 1]!, f - i)
  }

  /** How far it has wound to the left of its own line there, m. */
  wound(s: number): number {
    return this.aside(s) + RIGHT_M
  }

  /** How high its back is over the ground there, or the sand it pushes up, m: 0 where there's neither. */
  over(s: number, side = 0): number {
    const on = Math.min(this.head, Math.max(this.head - LONG, s))
    const w = this.thick(this.head - on)
    const y = this.middle(on)
    const off = Math.hypot(s - on, side / SIZE)
    const heap = (y + w < 0.02 ? 0.17 * Math.exp((y + w) * 3.2) : 0.2 * Math.exp(-Math.max(0, y - w * 0.6) * 9)) * ease(w / 0.14) * Math.exp(-((off / (w * 1.75)) ** 2))
    const back = off < w ? y + Math.sqrt(w * w - off * off) * 1.06 : 0
    return Math.max(0, heap * HEAPED, back) * SIZE
  }

  /** The place `d` metres behind its mouth on the road it follows, and the way it lies there, as GiantMoves.behind has it. */
  readonly behind = (d: number): [x: number, y: number, dx: number, dy: number] => {
    const p = pathAt(this.path, this.m + this.head * SIZE - d)
    return [p.x, p.y, Math.sin(p.heading), Math.cos(p.heading)]
  }

  /** Its bones, mouth first: x to the left of the road's middle, y up from the sand, z ahead. */
  lay(line: readonly Bone[]): void {
    const step = LONG / (line.length - 1)
    let s = this.head
    line.forEach((p, i) => {
      if (i) {
        const [dy, dx] = [this.middle(s) - this.middle(s - step), (this.aside(s) - this.aside(s - step)) / SIZE]
        s -= (step * step) / Math.hypot(step, dy, dx)
      }
      ;[p.x, p.y, p.z] = [this.aside(s) / SIZE, this.middle(s), HEAD_Z - this.head + s]
    })
  }

  /** Where the rider is: the road under them, and how high they are over the ground at (x, y). Metres, `heading` in radians. */
  spot(): { x: number; y: number; over: number; grade: number; heading: number } {
    const p = pathAt(this.path, this.m)
    const [left, on] = [this.wound(0), this.wound(0.1)]
    const [a, b, c, d, e] = [-2, -1, 0, 1, 2].map((i) => this.over(i * WHEELS)) as [number, number, number, number, number]
    return {
      x: p.x - Math.cos(p.heading) * left,
      y: p.y + Math.sin(p.heading) * left,
      over: (a + 2 * b + 2 * c + 2 * d + e) / 8,
      grade: (d + e - a - b) / (6 * WHEELS * SIZE),
      heading: p.heading - Math.atan2(on - left, 0.1 * SIZE),
    }
  }

  /** Which way each of its flanks throws the sand up, where it ploughs in: how far ahead, and how far out from its middle, m. */
  bow(): { s: number; out: number; high: number } {
    const s = Math.min(this.head - 0.3, Math.max(this.outAt, this.head - 0.8))
    return { s, out: this.thick(this.head - s) * SIZE * 0.95, high: ease((this.middle(s) + 0.35) / 0.35) }
  }
}
