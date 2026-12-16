// A journey's totals from the rides that moved it (Ray, December 2026: "see total output time and all the other stats
// from an entire journey"). Each journey keeps its rides' ids; the numbers are read from those rides as History has
// them, so nothing new is recorded. A ride since deleted counts for its distance on the road and nothing else.
import type { Journey } from './progress'

export interface JourneyRideNumbers {
  id: string
  movingS: number
  elevationGainM: number | null
  kj: number
  tss: number | null
  avgPower: number | null
  avgHr: number | null
}

export interface JourneyStats {
  /** Rides that moved the journey, and how many of them History still has. */
  rides: number
  ridesFound: number
  /** Along the journey's road, from the journey itself. */
  distanceM: number
  movingS: number
  /** Summed from the rides that know it; null when none do. */
  climbM: number | null
  kj: number
  tss: number | null
  /** Time-weighted over the rides that have it. */
  avgPower: number | null
  avgHr: number | null
  /** Calendar days from the first ride to the last. */
  days: number
  firstAt: number | null
  lastAt: number | null
}

const DAY_MS = 86_400_000

export function journeyStats(j: Pick<Journey, 'rides'>, rides: readonly JourneyRideNumbers[]): JourneyStats {
  const byId = new Map(rides.map((r) => [r.id, r]))
  const found = [...new Set(j.rides.map((r) => r.rideId))].map((id) => byId.get(id)).filter((r): r is JourneyRideNumbers => r !== undefined)
  const sum = (f: (r: JourneyRideNumbers) => number) => found.reduce((a, r) => a + f(r), 0)
  const weighted = (f: (r: JourneyRideNumbers) => number | null) => {
    const has = found.filter((r) => f(r) !== null && r.movingS > 0)
    const s = has.reduce((a, r) => a + r.movingS, 0)
    return s > 0 ? Math.round(has.reduce((a, r) => a + (f(r) as number) * r.movingS, 0) / s) : null
  }
  const climbs = found.filter((r) => r.elevationGainM !== null)
  const loads = found.filter((r) => r.tss !== null)
  const firstAt = j.rides.length ? Math.min(...j.rides.map((r) => r.at)) : null
  const lastAt = j.rides.length ? Math.max(...j.rides.map((r) => r.at)) : null
  return {
    rides: j.rides.length,
    ridesFound: found.length,
    distanceM: j.rides.reduce((a, r) => a + Math.max(0, r.toM - r.fromM), 0),
    movingS: sum((r) => r.movingS),
    climbM: climbs.length ? climbs.reduce((a, r) => a + (r.elevationGainM as number), 0) : null,
    kj: Math.round(sum((r) => r.kj)),
    tss: loads.length ? Math.round(loads.reduce((a, r) => a + (r.tss as number), 0)) : null,
    avgPower: weighted((r) => r.avgPower),
    avgHr: weighted((r) => r.avgHr),
    days: firstAt !== null && lastAt !== null ? Math.floor(lastAt / DAY_MS) - Math.floor(firstAt / DAY_MS) + 1 : 0,
    firstAt,
    lastAt,
  }
}
