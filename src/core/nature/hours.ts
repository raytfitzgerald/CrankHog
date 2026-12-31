// Which light a country is in by the rider's own clock: ridden early or late, the
// sun is on the horizon the whole ride long.
import type { CountryHour } from './countries'

/** Sunrise before this hour, and sunset from this one. */
export const SUNRISE_UNTIL = 7
export const SUNSET_FROM = 17

export function hourOfDay(now: Date): Exclude<CountryHour, 'golden'> {
  const h = now.getHours()
  return h < SUNRISE_UNTIL ? 'sunrise' : h >= SUNSET_FROM ? 'sunset' : 'day'
}
