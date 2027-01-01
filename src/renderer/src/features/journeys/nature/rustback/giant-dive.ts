// How the giant worm comes up and goes under, head first both times and all of
// it through the one hole: out of the sand to rear by the road, and over in an
// arch and down again, tail last. Its body only ever slides along a line, so
// nothing just rises or sinks.
// In the pet's metres: z ahead, y up from the sand.

export interface At {
  x: number
  y: number
  z: number
}

const STEP = 0.02
/** How tightly it bends up and then over, radians a metre, and how steeply it goes down. */
const UP = 2.4
const OVER = 2.9
const DOWN = -1.38
/** The sand it leaves over its hole: how high, how fast it's thrown up as the head goes in and how slowly it slumps once the tail has, for each metre it goes on. */
const MOUND = 0.17
const PILES = 4
const SLUMPS = 0.75
/** A worm with its head under this comes up first, at this slope, so there's an arch to see. */
const LOW = 0.36
const CLIMB = 0.85

/** Under the sand a worm that rears goes down at this slope, from where it's this deep. */
const TUNNEL = 1.3
const TUNNEL_FROM = -0.14

/** A reared worm on its way up: its pose, taken a frame at a time, with a tunnel down behind it that it comes out of. */
export class Rise {
  /** Where it comes through the sand, how far behind its head that is once it's up, and how long it is, all as last laid. */
  readonly hole = { x: 0, z: 0, s: 1 }
  long = 0
  private readonly pose: (At & { s: number })[] = []

  /** Lays `line`, in its pose now, with `back` metres of the way still to come. */
  lay(line: readonly At[], back: number): void {
    const { pose, hole } = this
    let last = line.length - 1
    let holed = false
    this.long = 0
    line.forEach(({ x, y, z }, i) => {
      const was = i ? pose[i - 1]! : null
      const d = was ? Math.hypot(x - was.x, y - was.y, z - was.z) : 0
      this.long += d
      pose[i] = { x, y, z, s: this.long }
      if (was && !holed && was.y > 0 && y <= 0) {
        holed = true
        const q = was.y / (was.y - y)
        Object.assign(hole, { x: was.x + (x - was.x) * q, z: was.z + (z - was.z) * q, s: was.s + d * q })
      }
      if (holed && y < TUNNEL_FROM) last = Math.min(last, i)
    })
    const [a, b] = [pose[last - 1]!, pose[last]!]
    let slope = Math.atan2(a.y - b.y, a.z - b.z)
    let [y, z, s] = [b.y, b.z, b.s]
    let i = 1
    line.forEach((p, k) => {
      const u = pose[k]!.s + back
      if (u <= b.s) {
        while (pose[i]!.s < u) i++
        const [from, to] = [pose[i - 1]!, pose[i]!]
        Object.assign(p, mix(from, to, (u - from.s) / (to.s - from.s || 1)))
        return
      }
      while (s < u) {
        const d = Math.min(STEP * 2, u - s)
        slope = Math.min(TUNNEL, slope + OVER * d)
        y -= Math.sin(slope) * d
        z -= Math.cos(slope) * d
        s += d
      }
      ;[p.x, p.y, p.z] = [b.x, y, z]
    })
  }

  /** The sand heaped where it comes out: up with `stir` (0 to 1) before it does, and slumping once its tail has left, `gone` metres into a dive. */
  mound(stir: number, gone: number, shift: number): { x: number; z: number; high: number } {
    return { x: this.hole.x, z: this.hole.z - shift, high: MOUND * stir * Math.exp(-Math.max(0, gone - this.long + this.hole.s) * SLUMPS) }
  }
}

export class Dive {
  /** Its line as it was, the head first, with how far behind the head each place is. */
  private readonly back: (At & { s: number })[] = []
  /** The way on from there, a step apart, until it's as steep as it gets. */
  private readonly on: At[] = []
  /** Where that goes into the sand, and how far on. */
  private readonly hole: { x: number; z: number; u: number }
  private readonly long: number

  constructor(line: readonly At[]) {
    let s = 0
    line.forEach(({ x, y, z }, i) => {
      const was = this.back[i - 1]
      if (was) s += Math.hypot(x - was.x, y - was.y, z - was.z)
      this.back.push({ x, y, z, s })
    })
    const [a, b] = [this.back[0]!, this.back[1]!]
    let slope = Math.atan2(a.y - b.y, Math.max(1e-3, a.z - b.z))
    let aside = (a.x - b.x) / (b.s || 1)
    let p: At = { x: a.x, y: a.y, z: a.z }
    let rising = p.y < LOW
    this.on.push(p)
    while (slope > DOWN || rising) {
      if (rising) slope = Math.min(CLIMB, slope + UP * STEP)
      else slope = Math.max(DOWN, slope - OVER * STEP)
      if (p.y >= LOW) rising = false
      aside *= 0.94
      p = { x: p.x + aside * STEP, y: p.y + Math.sin(slope) * STEP, z: p.z + Math.cos(slope) * STEP }
      this.on.push(p)
    }
    this.long = s
    // straight on from the last of it, if that's still above
    let i = this.on.length - 1
    while (i > 0 && this.on[i]!.y < 0) i--
    const u = (i + Math.max(0, this.on[i]!.y) / -Math.sin(DOWN) / STEP) * STEP
    this.hole = { ...this.at(u), u }
  }

  /** The sand heaped over the hole by then: where, seen from a place `shift` ahead, and how high. */
  mound(gone: number, shift: number): { x: number; z: number; high: number } {
    const { x, z, u } = this.hole
    const [head, tail] = [gone - u, gone - u - this.long]
    return { x, z: z - shift, high: head <= 0 ? 0 : MOUND * (1 - Math.exp(-head * PILES)) * Math.exp(-Math.max(0, tail) * SLUMPS) }
  }

  /** The place `u` along its way, 0 where the head was when it started. */
  private at(u: number): At {
    if (u >= 0) {
      const k = u / STEP
      const i = Math.floor(k)
      const last = this.on.length - 1
      if (i < last) return mix(this.on[i]!, this.on[i + 1]!, k - i)
      const p = this.on[last]!
      const more = u - last * STEP
      return { x: p.x, y: p.y + Math.sin(DOWN) * more, z: p.z + Math.cos(DOWN) * more }
    }
    let i = 1
    while (i < this.back.length - 1 && this.back[i]!.s < -u) i++
    const [a, b] = [this.back[i - 1]!, this.back[i]!]
    return mix(a, b, Math.min(1, (-u - a.s) / (b.s - a.s || 1)))
  }

  /** Lays `line` where its body is once it's gone `gone` metres on, seen from a place that has gone `shift` ahead. */
  lay(line: readonly At[], gone: number, shift: number): void {
    line.forEach((p, i) => {
      const q = this.at(gone - this.back[i]!.s)
      p.x = q.x
      p.y = q.y
      p.z = q.z - shift
    })
  }
}

const mix = (a: At, b: At, t: number): At => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t })
