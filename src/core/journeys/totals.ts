// A journey's totals (Ray, December 2026: "riders can see total output time and all the other stats from an entire
// journey"): every ride that moved it along, added up. History's Journeys tab and each journey's page read them.
import type { RideSummary } from '../ride/types'
import type { Journey } from './progress'

export type JourneyRideSummary = Pick<
  RideSummary,
  'id' | 'name' | 'startedAt' | 'movingS' | 'elapsedS' | 'distanceM' | 'elevationGainM' | 'kj' | 'avgPower' | 'maxPower' | 'np' | 'tss' | 'avgHr' | 'maxHr' | 'avgCadence'
>

export interface JourneyDay {
  day: number
  rideId: string
  /** Epoch ms the ride ended. */
  at: number
  fromM: number
  toM: number
  /** The ride itself, or null when it's no longer on this device. */
  ride: JourneyRideSummary | null
}

export interface JourneyRideTotals {
  /** Rides that moved it along. */
  rides: number
  /** Of those, rides no longer in History (deleted), so left out of the sums below. */
  missing: number
  /** Calendar days from the first ride's start to the last ride's end, counting both. */
  spanDays: number
  /** The road covered on the journey, m. */
  journeyM: number
  movingS: number
  elapsedS: number
  /** What the rides measured, m. */
  distanceM: number
  /** Climbing, m: null when no ride measured any. */
  climbM: number | null
  kj: number
  /** Over the moving time of the rides with power. */
  avgPower: number | null
  /** Each ride's NP pooled by its moving time (the fourth-power mean), so it never reads lower than the average. */
  np: number | null
  tss: number | null
  maxPower: number | null
  avgHr: number | null
  maxHr: number | null
  avgCadence: number | null
  /** distanceM over movingS, m/s. */
  avgSpeed: number | null
}

const DAY_MS = 86_400_000

/** Each ride of the journey in order, day 1 first, with its summary where History still has it. */
export function journeyDays(j: Pick<Journey, 'rides'>, rides: readonly JourneyRideSummary[]): JourneyDay[] {
  const byId = new Map(rides.map((r) => [r.id, r]))
  return [...j.rides].sort((a, b) => a.at - b.at).map((r, i) => ({ day: i + 1, rideId: r.rideId, at: r.at, fromM: r.fromM, toM: r.toM, ride: byId.get(r.rideId) ?? null }))
}

function weighted(rows: readonly JourneyRideSummary[], pick: (r: JourneyRideSummary) => number | null): number | null {
  let sum = 0
  let s = 0
  for (const r of rows) {
    const v = pick(r)
    if (v === null || r.movingS <= 0) continue
    sum += v * r.movingS
    s += r.movingS
  }
  return s > 0 ? sum / s : null
}

function most(rows: readonly JourneyRideSummary[], pick: (r: JourneyRideSummary) => number | null): number | null {
  const vs = rows.map(pick).filter((v): v is number => v !== null)
  return vs.length > 0 ? Math.max(...vs) : null
}

export function journeyRideTotals(days: readonly JourneyDay[], startOfDay: (ms: number) => number): JourneyRideTotals {
  const rides = days.map((d) => d.ride).filter((r): r is JourneyRideSummary => r !== null)
  const sum = (pick: (r: JourneyRideSummary) => number) => rides.reduce((a, r) => a + pick(r), 0)
  const climbs = rides.map((r) => r.elevationGainM).filter((v): v is number => v !== null)
  const tsss = rides.map((r) => r.tss).filter((v): v is number => v !== null)
  const np4 = weighted(rides, (r) => (r.np === null ? null : r.np ** 4))
  const movingS = sum((r) => r.movingS)
  const distanceM = sum((r) => r.distanceM)
  const first = days.length > 0 ? Math.min(...days.map((d) => d.ride?.startedAt ?? d.at)) : null
  const last = days.length > 0 ? Math.max(...days.map((d) => d.at)) : null
  return {
    rides: days.length,
    missing: days.length - rides.length,
    spanDays: first === null || last === null ? 0 : Math.round((startOfDay(last) - startOfDay(first)) / DAY_MS) + 1,
    journeyM: days.reduce((a, d) => a + Math.max(0, d.toM - d.fromM), 0),
    movingS,
    elapsedS: sum((r) => r.elapsedS),
    distanceM,
    climbM: climbs.length > 0 ? climbs.reduce((a, v) => a + v, 0) : null,
    kj: sum((r) => r.kj),
    avgPower: weighted(rides, (r) => r.avgPower),
    np: np4 === null ? null : np4 ** 0.25,
    tss: tsss.length > 0 ? tsss.reduce((a, v) => a + v, 0) : null,
    maxPower: most(rides, (r) => r.maxPower),
    avgHr: weighted(rides, (r) => r.avgHr),
    maxHr: most(rides, (r) => r.maxHr),
    avgCadence: weighted(rides, (r) => r.avgCadence),
    avgSpeed: movingS > 0 ? distanceM / movingS : null,
  }
}

/** The rider's local midnight, for counting calendar days. */
export function localStartOfDay(ms: number): number {
  const d = new Date(ms)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}
