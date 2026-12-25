// How hard a hit lands (Ray, 25 December 2026, yes to the coordinator's plan): not always the same, so a fight can't
// be worked out to the last Leg. Most hits land on a bell curve round the move's damage, nearly all within a tenth
// either way; about one in twenty is a critical hit for one and a half times. The average is the move's damage as
// it was before (the curve sits a little under it to make room for the criticals), so levels, gyms and the leveling
// pace don't move. Pure luck: how a move was ridden plays no part, so a steady ERG rider gets no more criticals.
//
// Nothing random either: every roll comes from a seed both apps share (the fight's own id, the round, the side, the
// hit and both sides' choices that round), so a friend fight replayed on two devices, a retry or an app opened again
// all land the same hits. Fights from before keep the old rules: luck plays only where the fight was started with it.

/** One hit in this many is a critical. */
export const CRIT_ONE_IN = 20
/** A critical hit's damage, times the move's. */
export const CRIT_TIMES = 1.5
/** The spread of an ordinary hit, as a share of its middle (one standard deviation). */
export const HIT_SPREAD = 0.05
/** An ordinary hit never lands further than this from its middle, as a share. */
export const HIT_MOST = 0.12
/** The middle of an ordinary hit, so that with the criticals the average is the move's damage exactly. */
export const HIT_MIDDLE = (1 - CRIT_TIMES / CRIT_ONE_IN) / (1 - 1 / CRIT_ONE_IN)

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

function stream(seed: string): () => number {
  let a = hash(seed)
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A hit's luck from its seed: what its damage is multiplied by, and whether it's a critical. */
export function hitLuck(seed: string): { readonly times: number; readonly crit: boolean } {
  const next = stream(seed)
  if (next() < 1 / CRIT_ONE_IN) return { times: CRIT_TIMES, crit: true }
  // a bell curve (Box-Muller), cut off evenly either side so its average stays at its middle
  const u = Math.max(1e-12, next())
  const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * next())
  const share = Math.max(-HIT_MOST, Math.min(HIT_MOST, z * HIT_SPREAD))
  return { times: HIT_MIDDLE * (1 + share), crit: false }
}

/**
 * Every damage an ordinary hit of `damage` can land, as the move menu shows it ("17 to 22"): the curve's whole width,
 * not just where most hits fall, so no ordinary hit ever lands outside it (criticals aside). The fight rounds the
 * same way (bout.ts), so the ends are exact.
 */
export function hitRange(damage: number): readonly [number, number] {
  const lo = Math.max(1, Math.round(damage * HIT_MIDDLE * (1 - HIT_MOST)))
  const hi = Math.max(lo, Math.round(damage * HIT_MIDDLE * (1 + HIT_MOST)))
  return [lo, hi]
}
