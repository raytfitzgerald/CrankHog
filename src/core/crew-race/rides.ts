// What a rider's outdoor rides say about their FTP. A ride synced from
// intervals.icu has its power (from a power meter) or not (worked out from its
// speed, climbing and the rider's weight and bike, the way the model rides a
// course); how hard the rider says it was (or their heart rate says, against
// their threshold) makes it a share of the most they could hold for that
// long, and its power over that share is the FTP it shows. An easy ride says
// too little to count. The rider turns off a ride that doesn't show what they
// can do (a group ride sat in the wheels, a tailwind, a ride full of stops).
import type { Hardness } from './inputs'
import { powerForDuration } from './predict'

/** The share of the most a rider could hold for a ride that long that each hardness is (null: says too little to count). */
export const HARDNESS_SHARE: Record<Hardness, number | null> = { easy: null, steady: 0.8, hard: 0.92, 'all-out': 1 }

/** The shortest ride that says anything about FTP, s. */
export const RIDE_MIN_S = 20 * 60

/**
 * How hard a ride was by heart rate, against the rider's threshold heart rate: under 80 % easy, under 88 % steady,
 * under 95 % hard, all out above. Null without both.
 */
export function hardnessFromHr(avgHr: number | null | undefined, lthr: number | null | undefined): Hardness | null {
  if (!avgHr || !lthr || avgHr <= 0 || lthr <= 0) return null
  const r = avgHr / lthr
  return r < 0.8 ? 'easy' : r < 0.88 ? 'steady' : r < 0.95 ? 'hard' : 'all-out'
}

/** The threshold heart rate to judge rides by: the rider's own, else nine tenths of their maximum, else none. */
export const thresholdHr = (p: { lthr?: number; maxHr?: number } | null | undefined): number | null => (p?.lthr && p.lthr > 0 ? p.lthr : p?.maxHr && p.maxHr > 0 ? Math.round(p.maxHr * 0.9) : null)

/** The FTP a ride shows: its power over the share of FTP that hardness is for that long. Null for an easy ride or one under 20 minutes. */
export function ftpFromRide(powerW: number | null, seconds: number, hardness: Hardness | null): number | null {
  const share = hardness ? HARDNESS_SHARE[hardness] : null
  if (share === null || !powerW || powerW <= 0 || seconds < RIDE_MIN_S) return null
  return powerW / (share * powerForDuration(1, seconds))
}

/** What the rides that count say together: the middle one's FTP (the mean of the middle two), null with none. */
export function ridesFtp(estimates: readonly number[]): number | null {
  const xs = estimates.filter((x) => Number.isFinite(x) && x > 0).sort((a, b) => a - b)
  if (xs.length === 0) return null
  const mid = Math.floor(xs.length / 2)
  return xs.length % 2 ? xs[mid]! : (xs[mid - 1]! + xs[mid]!) / 2
}
