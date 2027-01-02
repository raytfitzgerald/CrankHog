import { clamp, pick, smooth } from '../noise'
import { CREVASSES, TRAVERSE } from './sites'

// The other climbers on the fixed ropes: small parties on their way up or down,
// met every few minutes, who stand aside to let the rider by. Worked out from
// where the rider is, with nothing kept from one climb to the next.

/** Between one in a party and the next, m. */
const APART_M = 3.5
const UP_MPS = 0.34
const DOWN_MPS = 0.6
/** How far off a party comes in sight, and is forgotten. */
const AHEAD_M = 250
const GONE_M = 340
/** The rider's own way between one party and the next. */
const EVERY_M = [200, 360] as const
/** They're met from above Base Camp's tents to under the last ridge, where there's no room to pass. */
const FROM_M = 320
const TO_M = TRAVERSE[0] - 60
/** How near the rider has to be for them to stand aside, and how far over. */
const ASIDE_FROM_M = 11
const ASIDE_BY_M = 5
const ASIDE_M = 1.35
/** A party doesn't start over a ladder the rider is this near. */
const LADDER_CLEAR_M = 90
const LADDER_ENDS_M = 2

export interface PartyClimber {
  /** Metres up the way, and right of it. */
  m: number
  off: number
  /** 1 on the way up, -1 down. */
  way: 1 | -1
  /** How much they're walking, 0 to 1, and how far they've come, for their legs. */
  going: number
  walked: number
  /** On a ladder, so at the way's own height. */
  ladder: boolean
  seed: number
}

interface Party {
  m: number
  way: 1 | -1
  many: number
  walked: number
  going: number
  seed: number
}

const ladderAt = (m: number) => CREVASSES.find((c) => Math.abs(c.m - m) < c.wide / 2 + LADDER_ENDS_M)

/** How far somebody's from the rider at `m` and everyone roped to them, up to `teamM` ahead. */
const offTeam = (at: number, m: number, dir: 1 | -1, teamM: number): number => Math.max(0, (m - at) * dir, (at - m) * dir - teamM)

export class Parties {
  readonly all: Party[] = []
  private next: number | null = null
  private made = 0
  private last: number | null = null

  /** `m` is how far up the way the rider is, `dir` 1 going up and -1 coming down, `dt` seconds (0 under Reduce Motion), and `teamM` how far ahead of them their rope team goes. */
  update(m: number, dir: 1 | -1, dt: number, teamM = 0): void {
    if (this.last !== null && Math.abs(m - this.last) > 200) {
      this.all.length = 0
      this.next = null
    }
    this.last = m
    // the first is soon after the start, or wherever the rider turns up
    this.next ??= m + dir * 40
    if ((m - this.next) * dir >= 0) {
      const seed = ++this.made
      const way = pick(seed, 3) < 0.55 ? 1 : -1
      const at = m + dir * (seed === 1 ? 140 : AHEAD_M)
      if (at > FROM_M && at < TO_M && !ladderAt(at)) this.all.push({ m: at, way, many: 1 + Math.floor(pick(seed, 5) * 3.99), walked: pick(seed, 7) * 9, going: 1, seed })
      this.next = m + dir * (EVERY_M[0] + (EVERY_M[1] - EVERY_M[0]) * pick(seed, 9))
    }
    // turned round at the top: they're met the other way from here
    if ((this.next - m) * dir > EVERY_M[1]) this.next = m + dir * EVERY_M[0]
    for (let i = this.all.length - 1; i >= 0; i--) {
      const p = this.all[i]!
      const near = Math.abs(p.m - m)
      const ahead = ladderAt(p.m + p.way * 0.6)
      const held = !!ahead && !ladderAt(p.m) && Math.abs(ahead.m - m) < LADDER_CLEAR_M
      const stop = held || Math.min(offTeam(p.m, m, dir, teamM), offTeam(p.m - p.way * APART_M * (p.many - 1), m, dir, teamM)) < ASIDE_FROM_M || (p.m - m) * (p.m - p.way * APART_M * (p.many - 1) - m) < 0
      // on a ladder there's nowhere to stop
      const on = Array.from({ length: p.many }, (_, k) => ladderAt(p.m - p.way * APART_M * k)).some(Boolean)
      const want = stop && !(on && !held) ? 0 : 1
      p.going = clamp(p.going + Math.sign(want - p.going) * dt * 1.5, 0, 1)
      const step = (p.way > 0 ? UP_MPS : DOWN_MPS) * p.going * dt
      p.m += p.way * step
      p.walked += step
      if (near > GONE_M || p.m < FROM_M - 60 || p.m > TO_M + 40) this.all.splice(i, 1)
    }
  }

  /** Each of them, and where they stand for a rider at `m` going `dir`, their team `teamM` ahead. */
  climbers(m: number, dir: 1 | -1, teamM = 0): PartyClimber[] {
    return this.all.flatMap((p) =>
      Array.from({ length: p.many }, (_, k) => {
        const at = p.m - p.way * APART_M * k
        const ladder = !!ladderAt(at)
        const aside = ladder ? 0 : smooth(ASIDE_FROM_M, ASIDE_BY_M, offTeam(at, m, dir, teamM))
        // the rider has the rope on the left going up and on the right coming down, so they go to the other side
        const own = p.way > 0 ? -0.05 : 0.15
        return { m: at, off: own + (dir * ASIDE_M - own) * aside, way: p.way, going: p.going, walked: p.walked + k * 1.7, ladder, seed: p.seed * 7 + k }
      }),
    )
  }
}
