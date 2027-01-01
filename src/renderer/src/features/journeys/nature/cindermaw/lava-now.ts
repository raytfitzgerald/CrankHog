import type { LavaWay } from '@core/nature'

/** How far over the lava the wheels are: the thickness of the slabs that shows. */
export const SLAB_M = 0.22
/** The ride over the lava as the 3D view has it this frame. */
export const lavaNow = {
  way: null as LavaWay | null,
  /** The lava's own height there. */
  ground: (_x: number, _y: number): number => 0,
  /** Metres round the lap, and where the rider is drawn, in the country's metres. */
  m: 0,
  x: 0,
  y: 0,
  z: 0,
  /** How near the hold is to done, and how much of the rider is over the lava: 0 to 1, both eased. */
  hold: 0,
  over: 0,
}
