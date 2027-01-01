import { pathAt, type RoadPath } from '../road-path'

// Where things are on Everest, in metres along the slope from Base Camp, as the
// route's own milestones have them (scripts/nature/everest.py), and the cracks
// in the ice the route crosses on ladders.

/** The stretches, by how far up the route they start and stop. */
export const ICEFALL = [680, 2_640] as const
export const CWM = [2_700, 7_350] as const
export const LHOTSE = [7_350, 9_450] as const
export const YELLOW_BAND = [9_430, 9_800] as const
export const SPUR = [10_060, 10_420] as const
export const COL_M = 10_683
export const BALCONY_M = 11_709
export const SOUTH_SUMMIT_M = 12_367
export const TRAVERSE = [12_375, 12_496] as const
export const STEP_M = 12_503
export const CAMPS = [2_702, 6_026, 8_759] as const

/** And by the route's height, which only ever goes up: for the ground about it, which knows no distance. */
export const ICE_LOW_M = 5_484
export const ICE_HIGH_M = 6_050

/** Up is the first half of the line, down is the second. */
export const topM = (path: RoadPath): number => path.lapM / 2
export const upHalf = (path: RoadPath, m: number): number => {
  const r = ((m % path.lapM) + path.lapM) % path.lapM
  return Math.min(r, path.lapM - r)
}

export interface Crevasse {
  /** Where the ladder's middle is, metres along. */
  m: number
  /** From edge to edge, m, and how deep it goes. */
  wide: number
  deep: number
  /** How far it runs either side of the route. */
  reach: number
}

export const CREVASSES: readonly Crevasse[] = [
  { m: 905, wide: 3.4, deep: 16, reach: 46 },
  { m: 1_120, wide: 4.6, deep: 24, reach: 70 },
  { m: 1_345, wide: 3.0, deep: 18, reach: 50 },
  { m: 1_590, wide: 5.4, deep: 30, reach: 80 },
  { m: 1_815, wide: 3.8, deep: 20, reach: 54 },
  { m: 2_040, wide: 4.8, deep: 26, reach: 76 },
  { m: 2_275, wide: 3.2, deep: 18, reach: 48 },
  { m: 2_490, wide: 5.0, deep: 28, reach: 84 },
  { m: 2_960, wide: 4.2, deep: 30, reach: 190 },
  { m: 3_420, wide: 3.6, deep: 30, reach: 240 },
  { m: 4_180, wide: 3.2, deep: 26, reach: 210 },
]

export interface Gap extends Crevasse {
  x: number
  y: number
  z: number
  /** The way the route goes over it. */
  fx: number
  fy: number
}

const known = new WeakMap<RoadPath, readonly Gap[]>()

export function gapsOf(path: RoadPath): readonly Gap[] {
  let g = known.get(path)
  if (!g) {
    g = CREVASSES.map((c) => {
      const p = pathAt(path, c.m)
      return { ...c, x: p.x, y: p.y, z: p.z, fx: Math.sin(p.heading), fy: Math.cos(p.heading) }
    })
    known.set(path, g)
  }
  return g
}
