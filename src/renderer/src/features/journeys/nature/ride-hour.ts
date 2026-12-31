import { hourOfDay } from '@core/nature'

type Hour = ReturnType<typeof hourOfDay>
let kept: { rideId: string; hour: Hour } | null = null

/** The light a ride is in: the one it was first seen in, so it never jumps with the clock or a view opened again. */
export function rideHour(rideId: string | null, now = new Date()): Hour {
  if (!rideId) return hourOfDay(now)
  if (kept?.rideId !== rideId) kept = { rideId, hour: hourOfDay(now) }
  return kept.hour
}
