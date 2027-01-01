import type { WormCarry } from './worm-carry'

/** What the dunes' drawing (giant.ts) and the rider's place on the worm (worm-ride.ts) tell each other, frame by frame. */
export const wormNow = {
  /** How thick the worm is from its mouth back, bone by bone, in the pet's metres, once there's a worm to draw. */
  girth: null as readonly number[] | null,
  /** It's out of sight, free to come up somewhere else. */
  clear: true,
  /** It has the rider, or is on its way up under them. */
  carry: null as WormCarry | null,
}
