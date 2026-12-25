// Levels come only from riding with the pet on the team (Ray: treats give no
// XP). Each team pet earns a point a minute ridden, once its Legs are full
// (riding heals first). Total points for a level: 4 × (level − 1)², so
// level 10 is about 5 hours, level 50 about 160 hours and level 100 about
// 650 hours ridden together (25 December 2026: 10 hours a week is about
// level 63 at six months, the pace Ray said "seems right"; 6.4 before).

import { MAX_LEVEL, clampLevel } from './stats'

export const XP_CURVE = 4

/** Total points a pet needs to be at a level. */
export function xpForLevel(level: number): number {
  const L = clampLevel(level)
  return Math.round(XP_CURVE * (L - 1) ** 2)
}

/** The level a pet with this many points is at. */
export function levelForXp(xp: number): number {
  if (!Number.isFinite(xp) || xp <= 0) return 1
  const L = Math.floor(Math.sqrt(xp / XP_CURVE)) + 1
  // rounding in xpForLevel can put the boundary a point either side
  if (L < MAX_LEVEL && xp >= xpForLevel(L + 1)) return L + 1
  if (xp < xpForLevel(L)) return Math.max(1, L - 1)
  return Math.min(MAX_LEVEL, L)
}
