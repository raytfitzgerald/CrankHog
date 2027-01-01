// The Lavawalker, found on Cindermaw Island by riding over the lava (core/nature/lava-walk.ts): a suit of cooled lava, cracked and lit from inside. Its colours, for the
// catalogue, the Pixel Road, the avatar and the 3D rider alike, and how brightly it glows.

import type { Look } from './look'

export const LAVAWALKER = {
  /** Cooled lava, its lit side and its shade. */
  crust: '#3a3432',
  crustDark: '#211d1d',
  crustLit: '#5b514c',
  /** What shows in the cracks, from the edge to the middle. */
  glow: '#ff5a10',
  core: '#ffb43c',
  /** The quilted cloth at the joints, the gloves and the straps. */
  quilt: '#1d1e23',
  strap: '#131417',
  /** The visor, the canister's rings and the buckles. */
  gold: '#e0a02c',
  brass: '#b8842f',
  /** The hammer on the back. */
  steel: '#c9ced4',
  wood: '#a4541c',
} as const

/** All of it, slot by slot. */
export const LAVAWALKER_KIT = { helmet: 'helmet.lavawalker', jersey: 'jersey.lavawalker', pants: 'pants.lavawalker', back: 'back.lavawalker' } as const

/** Whether any of it is worn. */
export const glows = (look: Pick<Look, 'helmet' | 'jersey' | 'pants' | 'back'>): boolean =>
  look.helmet.shape === 'crust' || look.jersey.pattern === 'crust' || look.pants.pattern === 'crust' || look.back.kind === 'lavawalker'

/** How brightly the cracks glow, about 1 at a steady ride: dim when you coast, white-hot over FTP. `effort` is power over FTP. */
export function lavaHeat(effort: number): number {
  const e = Math.min(1.25, Math.max(0, effort))
  return 0.2 + 1.05 * e + 0.6 * Math.max(0, e - 0.75)
}
/** How long the glow takes to follow the legs, s: lava doesn't flicker. */
export const LAVA_LAG_S = 1.6

/**
 * How hard the lava rocket on the back of the bike burns, 0 to 1, for the Pixel Road and the 3D rider alike: a small
 * flame idling, more of it the harder the legs work, and all of it over FTP (`over`, latched).
 */
export const lavaRocketBurn = (effort: number | null, over: boolean): number => (over ? 1 : 0.08 + 0.42 * Math.min(1, Math.max(0, effort ?? 0)))
