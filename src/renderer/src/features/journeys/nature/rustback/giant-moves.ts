import { clamp, pathAt, type RoadPath } from '@core/nature'
import type { SandwalkState } from '@core/nature/rustback/sandwalk'

// Where the giant worm in the dunes is and what it's doing. It swims beside the
// road, ahead of the rider: far out over the sand while their legs have no beat
// in them, closer the longer they do. Once it has them it goes under, comes up
// by the road in front of them with its mouth open, and is gone when they're past.

/** How big it is, times the pet: far off, and by the road. */
const SIZE = [13, 19] as const
/** Where it circles as it keeps up, m from the road and ahead of the rider, and how wide: far off, and close. */
const OFF = [36, 18] as const
const AHEAD = [88, 56] as const
const ROUND = [17, 10] as const
/** The same across the road, less than along it close by: neither it nor its sand ever comes over the road. */
const ACROSS = [9, 3] as const
/** How deep it goes to be out of sight, in the pet's metres. */
const UNDER = 1.5
const TURN_M = 9
const TOP_MPS = 24
/** Out of reach of where it should be by this much, it comes up afresh there. */
const LOST_M = 170

/** Where it comes up in front of a rider it has: this far from the road's middle, turned this far off facing them. */
const STRIKE_OFF_M = 6.5
const STRIKE_TURN = 0.21
const RISE_S = 1.7
const DIVE_S = 1.9
/** The longest it waits for a rider to go by, s. */
const WAITS_S = 22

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
  sink = UNDER
  private doing: 'nothing' | 'swims' | 'sinks' | 'strikes' = 'nothing'
  private forS = 0
  private near = 0
  private x = 0
  private y = 0
  private heading = 0
  private speed = 0
  /** Where it's been, the newest first, a metre apart. */
  private trail: { x: number; y: number }[] = []
  private strikeM = 0
  private passed = false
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
      if (now.state !== 'crossing') this.go('sinks')
      else this.swim(m, seconds, dt)
    } else if (this.doing === 'sinks') {
      this.swim(m, seconds, dt)
      this.sink = Math.max(this.sink, UNDER * ease(this.forS / DIVE_S))
      if (this.forS >= DIVE_S) this.go('nothing')
    } else {
      const up = ease(this.forS / RISE_S)
      if (!this.passed && (m > this.strikeM - 5 || this.forS > WAITS_S)) {
        this.passed = true
        this.forS = RISE_S
      }
      const down = this.passed ? ease((this.forS - RISE_S) / DIVE_S) : 0
      this.rear = 1
      this.sink = UNDER * (this.passed ? down : 1 - up)
      this.open = 0.15 + 0.85 * ease((this.forS - RISE_S * 0.55) / 0.9) * (1 - down) + (this.passed ? 0 : 0.05 * Math.sin(seconds * 9))
      if (this.passed && this.forS >= RISE_S + DIVE_S) this.go('nothing')
    }
    this.shown = this.doing !== 'nothing' && this.sink < UNDER * 0.98
  }

  /** The place `d` metres behind its head (ahead of it, under zero) and the way it lies there, along x and y. */
  behind(d: number): [x: number, y: number, dx: number, dy: number] {
    const a = this.crumb(d - 1.5)
    const b = this.crumb(d + 1.5)
    const n = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1
    const [x, y] = this.crumb(d)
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

  private go(to: 'nothing' | 'swims' | 'sinks' | 'strikes'): void {
    this.doing = to
    this.forS = 0
    if (to === 'nothing') this.sink = UNDER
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
    this.sink = UNDER
  }

  private swim(m: number, seconds: number, dt: number): void {
    const to = this.aim(m, seconds)
    const [ex, ey] = [to.x - this.x, to.y - this.y]
    if (Math.hypot(ex, ey) > LOST_M) return this.doing === 'swims' ? this.surface(m, seconds) : this.go('nothing')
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
    this.sink = Math.max(UNDER * (1 - ease(this.forS / 4)), (0.2 + 0.2 * Math.sin(seconds * 0.31)) * (1 - this.near))
  }

  private strike(m: number): void {
    this.hadThem = true
    this.strikeM = m + Math.min(84, Math.max(46, 38 + 4 * this.riderMps))
    const p = this.beside(this.strikeM, STRIKE_OFF_M)
    this.size = SIZE[1]
    this.lieAt({ ...p, heading: p.heading + Math.PI - STRIKE_TURN })
    this.passed = false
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
      }
      return
    }
    if (this.shown && Math.abs(this.strikeM - m) < 130 && m < this.strikeM + 5) return
    this.strikeM = m + 110
    this.near = now.near
    this.size = between(SIZE, now.near)
    const p = this.beside(this.strikeM, between(OFF, now.near))
    this.lieAt({ ...p, heading: p.heading + 0.9 })
    this.doing = 'swims'
    ;[this.shown, this.sink, this.rear, this.open] = [true, 0, 0.1, 0.25]
  }
}
