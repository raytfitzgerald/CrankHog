import { clamp, pathAt, type RoadPath } from '@core/nature'
import type { SandwalkState } from '@core/nature/rustback/sandwalk'

// Where the giant worm in the dunes is and what it's doing. It swims beside the
// road, ahead of the rider: far out over the sand while their legs have no beat
// in them, closer the longer they do. Once it has them it dives, comes up by the
// road in front of them with its mouth open, and dives again as they reach it.
// It never just appears or goes: head first each way, the rest of it following
// through the same hole (giant-dive.ts).

/** How big it is, times the pet: far off, and by the road. */
const SIZE = [13, 19] as const
/** Where it circles as it keeps up, m from the road and ahead of the rider, and how wide: far off, and close. */
const OFF = [36, 18] as const
const AHEAD = [88, 56] as const
const ROUND = [17, 10] as const
/** The same across the road, less than along it close by: neither it nor its sand ever comes over the road. */
const ACROSS = [9, 3] as const
/** How deep it is when it's out of sight, and how far it swims on its way up from there, in the pet's metres. */
const UNDER = 1.5
const RAMP = 2.2
/** The least it comes on along that in a second. */
const RAMP_MPS = 0.3
const TURN_M = 9
const TOP_MPS = 24
/** Out of reach of where it should be by this much, it dives and comes up afresh there. */
const LOST_M = 170

/** Where it comes up in front of a rider it has: this far from the road's middle, turned this far off facing them. */
const STRIKE_OFF_M = 11.5
const STRIKE_TURN = 0.12
/** The sand heaps up for this long first, then it comes out, this far, in the pet's metres. */
const STIRS_S = 1.2
const RISE_S = 2.6
const RISE_FROM = 1.65
/** How far ahead of them that is: this, and this many seconds of their riding, between these, m. */
const STRIKE_M = 26
const STRIKE_S = 9.6
const STRIKE_WITHIN = [56, 176] as const
/** It dives this many seconds of riding before they are there, and this many metres more: it comes on toward them as it goes. */
const DIVES_S = 3.3
const DIVES_M = 26
/** The longest it waits for a rider to go by, s. */
const WAITS_S = 22

/** How fast it goes down its hole and how far till the sand has closed over all of it, in the pet's metres (it's 3.1 long). */
const DIVE_MPS = 1.3
const DIVE_TO = 8.6
/** Its place goes this far on with its head, bending away from the road by this much at most. */
const DIVE_ON = 1.1
const DIVE_BEND = 1.1

const CRUMB_M = 1
const CRUMBS = 100

const ease = (t: number): number => {
  const c = clamp(t)
  return c * c * (3 - 2 * c)
}
const between = ([a, b]: readonly [number, number], t: number): number => a + (b - a) * t

export class GiantMoves {
  /** Whether there's anything of it to see. */
  shown = false
  size: number = SIZE[0]
  rear = 0
  open = 0
  sink = 0
  /** Swimming: how far it's come since it was out of sight, in the pet's metres. */
  out = 0
  /** Coming up to rear by the road: how far it still has to come, in the pet's metres, and how far the sand has heaped up, 0 to 1. Null when it isn't by the road. */
  rise: { back: number; stir: number } | null = null
  /** Diving: how far along it's gone, and how much of that its own place has, both in the pet's metres. */
  dive: { gone: number; shift: number } | null = null
  private diveMps = 0
  /** How far behind the end of its trail it is, m: a dive's way on is laid out ahead of it. */
  private lead = 0
  private ahead = 0
  private doing: 'nothing' | 'swims' | 'dives' | 'strikes' = 'nothing'
  private forS = 0
  private near = 0
  private x = 0
  private y = 0
  private heading = 0
  private speed = 0
  /** Where it's been, the newest first, a metre apart. */
  private trail: { x: number; y: number }[] = []
  private strikeM = 0
  private hadThem = false
  private lastM: number | null = null
  private riderMps = 0

  constructor(private readonly path: RoadPath) {}

  /** A frame: the rider `m` along the road, how the crossing is going, and the clock, which stands still under Reduce Motion. */
  update(m: number, now: { state: SandwalkState; near: number }, seconds: number, dt: number): void {
    if (now.state !== 'caught') this.hadThem = false
    if (dt <= 0) return this.stand(m, now)
    const went = this.lastM === null ? 0 : m - this.lastM
    this.lastM = m
    if (Math.abs(went) < 40) this.riderMps += (went / dt - this.riderMps) * Math.min(1, dt * 1.5)
    this.near += (now.near - this.near) * Math.min(1, dt * 0.6)
    this.forS += dt

    if (this.doing === 'nothing') {
      if (now.state === 'crossing') {
        this.near = now.near
        this.surface(m, seconds)
      } else if (now.state === 'caught' && !this.hadThem) this.strike(m)
    } else if (this.doing === 'swims') {
      if (now.state !== 'crossing') this.goUnder(m, this.speed / this.size)
      else this.swim(m, seconds, dt)
    } else if (this.dive) {
      this.diveMps += (DIVE_MPS - this.diveMps) * Math.min(1, dt * 1.8)
      this.dive.gone += this.diveMps * dt
      this.dive.shift = Math.min(this.ahead / this.size, this.dive.gone)
      this.lead = this.ahead - this.dive.shift * this.size
      this.open += (0.05 - this.open) * Math.min(1, dt * 2.2)
      if (this.dive.gone >= DIVE_TO) this.go('nothing')
    } else {
      this.rear = 1
      this.sink = 0
      const up = (this.forS - STIRS_S) / RISE_S
      this.rise = { back: RISE_FROM * (1 - ease(up)), stir: ease(this.forS / (STIRS_S * 1.3)) }
      this.open = 0.05 + ease((up - 0.6) / 0.4) * (0.95 + 0.05 * Math.sin(seconds * 9))
      if (this.strikeM - m < DIVES_M + DIVES_S * this.riderMps || this.forS > WAITS_S) this.goUnder(m, 0)
    }
    this.shown = this.doing !== 'nothing'
  }

  /** It has set the rider down ahead of its tail and goes under from there: lying as `behind` says, at so many of its own metres a second. */
  follow(m: number, behind: (d: number) => [x: number, y: number, dx: number, dy: number], mps: number): void {
    const [x, y, dx, dy] = behind(0)
    ;[this.x, this.y, this.heading, this.size] = [x, y, Math.atan2(dx, dy), SIZE[1]]
    this.trail = Array.from({ length: CRUMBS }, (_, i) => {
      const [tx, ty] = behind((i + 1) * CRUMB_M)
      return { x: tx, y: ty }
    })
    this.go('strikes')
    this.goUnder(m, mps)
    this.shown = true
  }

  /** How deep it still is this far behind its head, swimming, in the pet's metres: it comes up through one place in the sand. */
  readonly deep = (behind: number): number => this.sink + UNDER * (1 - ease((this.out - behind) / RAMP))

  /** The place `d` metres behind its head (ahead of it, under zero) and the way it lies there, along x and y. */
  behind(d: number): [x: number, y: number, dx: number, dy: number] {
    const a = this.crumb(this.lead + d - 1.5)
    const b = this.crumb(this.lead + d + 1.5)
    const n = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1
    const [x, y] = this.crumb(this.lead + d)
    return [x, y, (a[0] - b[0]) / n, (a[1] - b[1]) / n]
  }

  private crumb(d: number): [number, number] {
    const [hx, hy] = [Math.sin(this.heading), Math.cos(this.heading)]
    const newest = this.trail[0]
    if (d <= 0 || !newest) return [this.x - hx * d, this.y - hy * d]
    const first = Math.hypot(this.x - newest.x, this.y - newest.y)
    if (d < first) return [this.x + ((newest.x - this.x) * d) / first, this.y + ((newest.y - this.y) * d) / first]
    const f = Math.min(this.trail.length - 1.001, (d - first) / CRUMB_M)
    const i = Math.floor(f)
    const [a, b] = [this.trail[i]!, this.trail[i + 1]!]
    return [a.x + (b.x - a.x) * (f - i), a.y + (b.y - a.y) * (f - i)]
  }

  private go(to: 'nothing' | 'swims' | 'dives' | 'strikes'): void {
    this.doing = to
    this.forS = 0
    this.lead = 0
    this.dive = null
    if (to !== 'dives') this.rise = null
  }

  /** Down it goes, at first as fast as it was going, along a way of its own that bends off from the road. */
  private goUnder(m: number, mps: number): void {
    // not up yet: nobody has seen it
    if (this.doing === 'swims' && this.out < RAMP * 0.4) return this.go('nothing')
    const was = Array.from({ length: CRUMBS }, (_, i) => this.crumb(i * CRUMB_M))
    const off = pathAt(this.path, m).heading - Math.PI / 2 - this.heading
    const bend = clamp(Math.atan2(Math.sin(off), Math.cos(off)), -DIVE_BEND, DIVE_BEND)
    const from = this.heading
    const steps = Math.ceil((DIVE_ON * this.size) / CRUMB_M)
    for (let i = 1; i <= steps; i++) {
      this.heading = from + bend * ease(i / steps)
      this.x += Math.sin(this.heading) * CRUMB_M
      this.y += Math.cos(this.heading) * CRUMB_M
      was.unshift([this.x, this.y])
    }
    this.trail = was.slice(1).map(([x, y]) => ({ x, y }))
    this.go('dives')
    this.dive = { gone: 0, shift: 0 }
    this.diveMps = mps
    this.lead = this.ahead = steps * CRUMB_M
  }

  /** Beside the road, on the rider's left. */
  private beside(m: number, off: number): { x: number; y: number; heading: number } {
    const p = pathAt(this.path, m)
    return { x: p.x - Math.cos(p.heading) * off, y: p.y + Math.sin(p.heading) * off, heading: p.heading }
  }

  private lieAt(p: { x: number; y: number; heading: number }): void {
    this.x = p.x
    this.y = p.y
    this.heading = p.heading
    this.trail = Array.from({ length: CRUMBS }, (_, i) => ({ x: p.x - Math.sin(p.heading) * (i + 1) * CRUMB_M, y: p.y - Math.cos(p.heading) * (i + 1) * CRUMB_M }))
  }

  /** Where it means to be: going slowly round a spot that keeps ahead of the rider. */
  private aim(m: number, seconds: number): { x: number; y: number; heading: number } {
    const turn = seconds * 0.4
    return this.beside(m + between(AHEAD, this.near) + between(ROUND, this.near) * Math.cos(turn), between(OFF, this.near) + between(ACROSS, this.near) * Math.sin(turn))
  }

  private surface(m: number, seconds: number): void {
    const p = this.aim(m, seconds)
    this.lieAt({ ...p, heading: p.heading - 0.08 })
    this.speed = this.riderMps
    this.go('swims')
    this.out = 0
  }

  private swim(m: number, seconds: number, dt: number): void {
    const to = this.aim(m, seconds)
    const [ex, ey] = [to.x - this.x, to.y - this.y]
    if (Math.hypot(ex, ey) > LOST_M) return this.goUnder(m, this.speed / this.size)
    // toward where it means to be, and along with the rider
    const vx = Math.sin(to.heading) * this.riderMps + ex * 0.45
    const vy = Math.cos(to.heading) * this.riderMps + ey * 0.45
    const want = Math.min(TOP_MPS, Math.max(2.5, Math.hypot(vx, vy)))
    this.speed += (want - this.speed) * Math.min(1, dt * 1.2)
    let off = Math.atan2(vx, vy) - this.heading
    off = Math.atan2(Math.sin(off), Math.cos(off))
    const most = (this.speed / TURN_M) * dt
    this.heading += Math.max(-most, Math.min(most, off * Math.min(1, dt * 1.6)))
    this.x += Math.sin(this.heading) * this.speed * dt
    this.y += Math.cos(this.heading) * this.speed * dt
    for (;;) {
      const a = this.trail[0]!
      const d = Math.hypot(this.x - a.x, this.y - a.y)
      if (d < CRUMB_M) break
      this.trail.unshift({ x: a.x + ((this.x - a.x) * CRUMB_M) / d, y: a.y + ((this.y - a.y) * CRUMB_M) / d })
      this.trail.pop()
    }
    this.size = between(SIZE, this.near)
    this.rear = 0.12 + 0.12 * Math.sin(seconds * 0.4)
    this.open = 0.12 + 0.3 * this.near + 0.08 * Math.sin(seconds * 1.1)
    // now and then it runs deep, less and less as it comes in
    this.sink = (0.2 + 0.2 * Math.sin(seconds * 0.31)) * (1 - this.near) * ease(this.out / RAMP - 1)
    this.out += Math.max(RAMP_MPS, this.speed / this.size) * dt
  }

  private strike(m: number): void {
    this.hadThem = true
    this.strikeM = m + Math.min(STRIKE_WITHIN[1], Math.max(STRIKE_WITHIN[0], STRIKE_M + STRIKE_S * this.riderMps))
    const p = this.beside(this.strikeM, STRIKE_OFF_M)
    this.size = SIZE[1]
    this.lieAt({ ...p, heading: p.heading + Math.PI - STRIKE_TURN })
    this.go('strikes')
  }

  /** Under Reduce Motion: a picture of it by the road, another further on once the rider's by, and nothing moves. */
  private stand(m: number, now: { state: SandwalkState; near: number }): void {
    if (now.state !== 'crossing' && now.state !== 'caught') {
      this.shown = false
      this.doing = 'nothing'
      return
    }
    if (now.state === 'caught') {
      if (this.hadThem) this.shown &&= m < this.strikeM + 5
      else {
        this.strike(m)
        ;[this.shown, this.sink, this.rear, this.open] = [true, 0, 1, 1]
        this.rise = { back: 0, stir: 1 }
      }
      return
    }
    if (this.shown && Math.abs(this.strikeM - m) < 130 && m < this.strikeM + 5) return
    this.strikeM = m + 110
    this.near = now.near
    this.size = between(SIZE, now.near)
    const p = this.beside(this.strikeM, between(OFF, now.near))
    this.lieAt({ ...p, heading: p.heading + 0.9 })
    this.go('swims')
    this.out = Infinity
    ;[this.shown, this.sink, this.rear, this.open] = [true, 0, 0.1, 0.25]
  }
}
