// A pet's four stats and how they grow with level (Ray, 16 December 2026).
// Every pet starts at level 1, but its level 1 stats match how hard it was to
// unlock: a share of its level 100 stats (twice its base) that grows with the
// square root of the minutes it took, from 7 % for a pet that came free to 67 %
// for the Phoenix's 150,000. From there each stat climbs in a straight line to
// level 100.
// Since 25 December 2026 (Ray: "level means something", wild ones "start weaker and grow into it") no kind starts
// past LEVEL_ONE_MOST in all, and what a strong kind has past a common one's total grows in with the square of the
// level (COMMON_TOTAL): the strong ones start about level with the rest and grow into their higher top, so a rare one
// at a low level never outclasses a common one tens of levels above it. Kinds no stronger than a common one (the
// first of the ladder, the campaign's own) grow as they always did, up to the rounding.

export const MAX_LEVEL = 100
/** The minutes of the hardest pet on the ladder, where the share tops out. */
export const HARDEST_UNLOCK_MIN = 150_000
/** Ranked bouts play every pet at this level (proposed: the "level 50 rule"). */
export const RANKED_LEVEL = 50

export interface Stats {
  /** Hit points: a pet with no Legs left has bonked. */
  readonly legs: number
  /** How hard its strikes land. */
  readonly punch: number
  /** How much of a strike it shrugs off. */
  readonly guard: number
  /** Who goes first. */
  readonly snap: number
}

/** The most a kind's four stats add up to at level 1: a Pigeon's start is 76, the Crab's would be about 130. */
export const LEVEL_ONE_MOST = 112
/**
 * A kind's four stats at level 100 add up to twice its base total; the part of that past a common kind's (this, the
 * Crab's about) grows in late, with the square of the level, so a rare one pulls away in the top levels and level is
 * what counts in the middle ones.
 */
export const COMMON_TOTAL = 400

export const STAT_KEYS = ['legs', 'punch', 'guard', 'snap'] as const

/** The share of its level 100 stats a pet starts with. */
export function levelOneShare(unlockMin: number): number {
  const m = Math.max(0, Number.isFinite(unlockMin) ? unlockMin : 0)
  return Math.min(1, 0.07 + 0.6 * Math.sqrt(m / HARDEST_UNLOCK_MIN))
}

export function clampLevel(level: number): number {
  if (!Number.isFinite(level)) return 1
  return Math.min(MAX_LEVEL, Math.max(1, Math.floor(level)))
}

/** One stat at a level on its own, in a straight line from its level 1 share to twice the base at level 100. */
export function statAt(base: number, level: number, unlockMin: number): number {
  const first = levelOneShare(unlockMin)
  const L = clampLevel(level)
  return Math.round(2 * base * (first + ((1 - first) * (L - 1)) / (MAX_LEVEL - 1)))
}

/**
 * The stats as every pet grew before 25 December 2026, each in a straight line from its level 1 share: the campaign's
 * own creatures still grow this way, so its fights play as they were written (bout.ts).
 */
export function straightStatsAt(base: Stats, level: number, unlockMin: number): Stats {
  return {
    legs: statAt(base.legs, level, unlockMin),
    punch: statAt(base.punch, level, unlockMin),
    guard: statAt(base.guard, level, unlockMin),
    snap: statAt(base.snap, level, unlockMin),
  }
}

/** A Hoggeymon's stats at a level. */
export function statsAt(base: Stats, level: number, unlockMin: number): Stats {
  const sum = statTotal(base)
  if (sum <= 0) return { legs: 0, punch: 0, guard: 0, snap: 0 }
  const one = Math.min(LEVEL_ONE_MOST, 2 * sum * levelOneShare(unlockMin))
  const common = Math.min(sum, COMMON_TOTAL)
  const x = (clampLevel(level) - 1) / (MAX_LEVEL - 1)
  const total = one + (2 * common - one) * x + 2 * (sum - common) * x * x
  const of = (n: number) => Math.round((total * n) / sum)
  return { legs: of(base.legs), punch: of(base.punch), guard: of(base.guard), snap: of(base.snap) }
}

/** The four stats added up: how teams are ranked into tiers. */
export const statTotal = (s: Stats): number => s.legs + s.punch + s.guard + s.snap
