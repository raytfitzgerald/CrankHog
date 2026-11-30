// A ride as friends see it in the feed: a summary and a little power chart,
// never the recording itself (supabase/migrations/*_community.sql).
import type { RideSummary } from '../ride/types'

/** What this device sends for one of its rides. */
export interface ActivityPush {
  rideId: string
  startedAt: number
  name: string
  kind: string
  movingS: number
  distanceM: number
  climbM: number | null
  kj: number
  tss: number | null
  avgPower: number | null
  np: number | null
  avgHr: number | null
  ftpW: number | null
  weightKg: number | null
  /** Average watts in up to TRACE_SLICES slices, for the chart. */
  powerTrace: number[] | null
}

/** A ride in the feed, the rider's own or a friend's. */
export interface FeedActivity extends ActivityPush {
  id: string
  userId: string
}

/** Rides newer than this are shared: enough for this month's challenges, without flooding the feed with old imports. */
export const SHARE_WINDOW_DAYS = 35
export const TRACE_SLICES = 60

/** Whether a ride goes to the feed: real (not simulated or time-warped), long enough to count, and recent. */
export function shouldShare(ride: Pick<RideSummary, 'simulated' | 'startedAt' | 'movingS'>, now: number): boolean {
  return !ride.simulated && ride.movingS >= 60 && ride.startedAt >= now - SHARE_WINDOW_DAYS * 86_400_000 && ride.startedAt <= now + 86_400_000
}

/**
 * Average watts in `slices` equal slices of the ride, missing samples (NaN or
 * null) left out of each average; a slice with none is 0. Null when the ride
 * had no power at all.
 */
export function powerTrace(watts: ArrayLike<number | null>, slices = TRACE_SLICES): number[] | null {
  const n = watts.length
  if (n === 0) return null
  const k = Math.min(slices, n)
  const out: number[] = []
  let any = false
  for (let s = 0; s < k; s++) {
    const from = Math.floor((s * n) / k)
    const to = Math.floor(((s + 1) * n) / k)
    let sum = 0
    let count = 0
    for (let i = from; i < to; i++) {
      const w = watts[i]
      if (w === null || w === undefined || Number.isNaN(w)) continue
      sum += w
      count++
    }
    if (count > 0) any = true
    out.push(count > 0 ? Math.max(0, Math.min(32_767, Math.round(sum / count))) : 0)
  }
  return any ? out : null
}

const round1 = (x: number | null | undefined) => (x === null || x === undefined || !Number.isFinite(x) ? null : Math.round(x * 10) / 10)

/** The feed's summary of a ride. */
export function activityFromRide(ride: RideSummary, trace: number[] | null): ActivityPush {
  return {
    rideId: ride.id,
    startedAt: ride.startedAt,
    name: (ride.name || 'Ride').slice(0, 120),
    kind: ride.kind,
    movingS: Math.round(ride.movingS),
    distanceM: Math.max(0, Math.round(ride.distanceM ?? 0)),
    climbM: ride.elevationGainM === null || ride.elevationGainM === undefined ? null : Math.max(0, Math.round(ride.elevationGainM)),
    kj: Math.max(0, Math.round(ride.kj ?? 0)),
    tss: round1(ride.tss),
    avgPower: round1(ride.avgPower),
    np: round1(ride.np),
    avgHr: round1(ride.avgHr),
    ftpW: ride.athlete?.ftpW ?? null,
    weightKg: round1(ride.athlete?.weightKg),
    powerTrace: trace,
  }
}

/** Average watts per kilo for a ride, when it had both. */
export function activityWkg(a: Pick<ActivityPush, 'avgPower' | 'weightKg'>): number | null {
  return a.avgPower && a.weightKg ? a.avgPower / a.weightKg : null
}
