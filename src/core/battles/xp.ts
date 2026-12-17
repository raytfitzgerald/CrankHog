// Levels come only from riding with the pet on the team (Ray: treats give no
// XP). Each team pet earns a point a minute ridden, once its Legs are full
// (riding heals first). Total points for a level: 6.4 × (level − 1)², so
// level 10 is about 9 hours, level 50 about 256 hours and level 100 about
// 1,045 hours ridden together, as the level 100 mockup said.

import { MAX_LEVEL, clampLevel } from './stats'

export const XP_CURVE = 6.4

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
