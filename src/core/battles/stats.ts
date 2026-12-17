// A pet's four stats and how they grow with level (Ray, 16 December 2026).
// Every pet starts at level 1, but its level 1 stats match how hard it was to
// unlock: a share of its level 100 stats (twice its base) that grows with the
// square root of the minutes it took, from 7 % for a pet that came free to 67 %
// for the Phoenix's 150,000. From there each stat climbs in a straight line to
// level 100.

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

/** One stat at a level: level 100 is twice the base. */
export function statAt(base: number, level: number, unlockMin: number): number {
  const share = levelOneShare(unlockMin)
  const L = clampLevel(level)
  return Math.round(2 * base * (share + ((1 - share) * (L - 1)) / (MAX_LEVEL - 1)))
}

export function statsAt(base: Stats, level: number, unlockMin: number): Stats {
  return {
    legs: statAt(base.legs, level, unlockMin),
    punch: statAt(base.punch, level, unlockMin),
    guard: statAt(base.guard, level, unlockMin),
    snap: statAt(base.snap, level, unlockMin),
  }
}

/** The four stats added up: how teams are ranked into tiers. */
export const statTotal = (s: Stats): number => s.legs + s.punch + s.guard + s.snap
