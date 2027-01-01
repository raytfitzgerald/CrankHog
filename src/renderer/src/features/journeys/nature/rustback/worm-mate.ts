import { ease, SIZE, STANDS_S, type WormCarry } from './worm-carry'

// The coach on the giant worm with the rider: they come in beside them as it's about to come up, hook in when the rider
// does, and once it has gone they ride off to wherever the coach race has them.

/** Where they hook in, ahead of the rider, m: level with them, so they stand on the same plate. */
export const BESIDE_M = 0
/** They come in from this near the end of the walk, 0 to 1 (sandwalk-now.ts), and hook in once they're within this of their place, m. */
const COMES_AT = 0.8
const THERE_M = 0.4
/** How fast they close on the rider or ride away from them, and how fast once it's on its way up, m/s. */
const ALONG_MPS = 4
const HURRIES_MPS = 10
/** Coming back to the rider from ahead they slow down, but never to less than this share of the rider's speed. */
const SLOWEST = 0.25

export class WormMate {
  /** How far ahead of the rider they're drawn, m; null while that's where the race has them. */
  along: number | null = null
  /** How far they're on their feet with the hooks in, 0 to 1. */
  stands = 0
  private mps = 0

  /** Each frame: `gapM` the race's lead on the rider, who rides at `speed`. `near`: how near the end of the walk they are. */
  step(gapM: number, speed: number, dt: number, carry: WormCarry | null, near: number, still: boolean): number {
    const comes = !!carry || near >= COMES_AT
    if (!comes && this.along === null) return gapM
    const to = comes ? BESIDE_M : gapM
    if (still) {
      this.stands = carry ? carry.stands : 0
      this.along = comes ? to : null
      return to
    }
    const from = (this.along ??= gapM)
    const off = to - from
    // they gather speed and lose it, and ride on forwards all the while but for the last of a long way back
    const most = carry ? HURRIES_MPS : off < 0 ? Math.min(ALONG_MPS, speed * (1 - SLOWEST)) : ALONG_MPS
    const want = Math.sign(off) * Math.min(most, Math.abs(off) * 1.5)
    this.mps += (want - this.mps) * Math.min(1, dt * 4)
    this.along = from + this.mps * dt
    const there = Math.abs(to - this.along) < THERE_M
    const stands = carry && there ? carry.stands : 0
    this.stands += Math.max(-dt / STANDS_S, Math.min(dt / STANDS_S, stands - this.stands))
    if (!comes && there) {
      // the last of it goes with the race
      this.mps = 0
      this.along += (to - this.along) * Math.min(1, dt * 4)
      if (Math.abs(to - this.along) < 0.02) this.along = null
    }
    return this.along ?? gapM
  }
}

/** How its back slopes under someone `sideM` to the right of its middle: metres up for each metre to their left. */
export function slopes(carry: WormCarry, alongM: number, sideM: number): number {
  const s = alongM / SIZE
  return (carry.over(s, sideM - 0.25) - carry.over(s, sideM + 0.25)) / 0.5
}

export const hookedIn = (mate: WormMate): number => ease(mate.stands)
