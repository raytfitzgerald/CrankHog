import { minRect, nearBuildings, type Footprint } from './buildings'

// What the buildings say about the ground between them: where the road runs through a town (it gets a kerb, pavements,
// lamps and trees there), and the garden round each house.

const M_PER_DEG = 111_319.49
/** The road is in a town on a side where a building stands within this, m, of a spot this far off the road's middle. */
const REACH_M = 14
const LOOK_M = 10
/** How far along the road each way it looks, m, and how finely: a gap between two houses is still the town. */
const ALONG_M = 30
const STEP_M = 10

/** How built-up each side of the road is at `m` along it, 0 to 1. `beside` is where a spot `off` m to its right is. */
export function builtUp(footprints: readonly Footprint[], beside: (m: number, off: number) => readonly [number, number]): (m: number, side: 1 | -1) => number {
  const near = nearBuildings(footprints, REACH_M)
  const spots = new Map<number, boolean>()
  const spot = (i: number, side: 1 | -1) => {
    const key = i * 2 + (side > 0 ? 1 : 0)
    let hit = spots.get(key)
    if (hit === undefined) {
      const [lon, lat] = beside(i * STEP_M, side * LOOK_M)
      spots.set(key, (hit = near(lon, lat)))
    }
    return hit
  }
  const n = ALONG_M / STEP_M
  return (m, side) => {
    const at = Math.round(m / STEP_M)
    let on = 0
    for (let i = -n; i <= n; i++) if (spot(at + i, side)) on++
    // half of it built-up is a town
    return Math.min(1, on / (n + 1))
  }
}

/** A house with a garden: up to this floor area, m2, and no taller than this, m; and how far the garden goes from its walls, m. */
const HOUSE_M2 = 380
const HOUSE_TALL_M = 14
const GARDEN_M = 6

/** Nothing grows wild round a building without a garden: this many times its height from its walls, m, and never more or less than these. */
const YARD_OF_HEIGHT = 1.4
const YARD_MIN_M = 7
const YARD_MAX_M = 24

/** The gardens round the houses: each the house's own rectangle grown, as a ring of [lon, lat]. */
export function gardens(footprints: readonly Footprint[]): [number, number][][] {
  return grounds(footprints).gardens
}

/** The yards round everything too big or tall to have a garden (blocks, halls, towers): as rings, like the gardens. */
export function yards(footprints: readonly Footprint[]): [number, number][][] {
  return grounds(footprints).yards
}

function grounds(footprints: readonly Footprint[]): { gardens: [number, number][][]; yards: [number, number][][] } {
  const out = { gardens: [] as [number, number][][], yards: [] as [number, number][][] }
  for (const fp of footprints) {
    const [lon0 = 0, lat0 = 0] = fp.parts[0]?.rings[0]?.[0] ?? []
    const kx = M_PER_DEG * Math.cos((lat0 * Math.PI) / 180)
    const r = minRect(fp.parts.flatMap((p) => p.rings[0]!.map(([lon = 0, lat = 0]): [number, number] => [(lon - lon0) * kx, (lat - lat0) * M_PER_DEG])))
    if (!r) continue
    const house = fp.height <= HOUSE_TALL_M && r.hl * r.hw * 4 <= HOUSE_M2
    const reach = house ? GARDEN_M : Math.max(YARD_MIN_M, Math.min(YARD_MAX_M, fp.height * YARD_OF_HEIGHT))
    const corner = (a: number, b: number): [number, number] => {
      const along = a * (r.hl + reach)
      const across = b * (r.hw + reach)
      return [lon0 + (r.c[0] + r.u[0] * along + r.v[0] * across) / kx, lat0 + (r.c[1] + r.u[1] * along + r.v[1] * across) / M_PER_DEG]
    }
    out[house ? 'gardens' : 'yards'].push([corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1), corner(-1, -1)])
  }
  return out
}
