import type { RoadPath } from '../road-path'
import { clamp, smooth } from '../noise'
import { LHOTSE, topM } from './sites'

// A rope team: friends climbing at the same time go ahead of the rider on one
// rope of their own. Far apart on the glacier, where a fall into a crack has to
// be held by whoever's behind, and closer on the steep ground above it.

const GLACIER_M = 9
const STEEP_M = 5.5
/** Over this long past the glacier they close up. */
const CLOSING_M = 150
/** Off the top whoever's ahead goes this much quicker than the rider, until there's rope between them again. */
const AWAY = 1.7
/** Nearer than this to whoever's behind, they stand beside the way rather than in it. */
const ROOM_M = 2.5
/** Where each stands then, right of the way up, m. */
const ASIDE_M = [-1.05, 1.15, -1.95, 2.05, -2.85, 2.95] as const

export interface TeamPlace {
  atM: number
  /** Right of the way they're going, m. */
  sideM: number
  /** How fast they go for each metre a second of the rider's. */
  pace: number
}

/** How much rope there is between two of a team, the one behind at `m`. */
export function teamApartM(path: RoadPath, m: number): number {
  const up = topM(path) - Math.abs(topM(path) - m)
  return GLACIER_M + (STEEP_M - GLACIER_M) * smooth(LHOTSE[0], LHOTSE[0] + CLOSING_M, up)
}

function along(path: RoadPath, m: number, many: number): number[] {
  const top = topM(path)
  let on = m
  return Array.from({ length: many }, () => {
    on += teamApartM(path, on)
    // they wait at the top until the rider's been there, and then lead down; and at Base Camp at the end
    return Math.min(path.lapM, m <= top ? Math.min(on, top) : Math.min(on, top + (m - top) * AWAY))
  })
}

/** Where each of `many` friends is for a rider at `m`, the nearest first. */
export function teamPlaces(path: RoadPath, m: number, many: number): TeamPlace[] {
  const top = topM(path)
  const [was, will] = [along(path, m - 0.05, many), along(path, m + 0.05, many)]
  const at = along(path, m, many)
  return at.map((atM, k) => {
    const gap = atM - (k > 0 ? at[k - 1]! : m)
    const aside = ASIDE_M[k % ASIDE_M.length]! * (1 - smooth(0, ROOM_M, gap))
    return { atM, sideM: atM > top ? -aside : aside, pace: clamp((will[k]! - was[k]!) / 0.1, 0, 2) }
  })
}
