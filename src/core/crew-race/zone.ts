// A crew race's time zone: its start is a wall-clock time where the race is,
// not where whoever set it lives (a Kona 06:45 start set from Sydney is still
// 06:45 in Hawaii). The setup guesses the zone from the course's first point
// (the nearest zone's main city, from the Pixel Road's tz table) and the owner
// can pick another.
import { ZONES } from '../pixel-road/zones'

const ZONE_NAME = /^[A-Za-z][A-Za-z0-9_+-]*(\/[A-Za-z0-9_+-]+){0,2}$/
/** The table's main names (a continent or an ocean, then a city), not its old aliases ('HST', 'US/Hawaii'). */
const MAIN_ZONE = /^(Africa|America|Antarctica|Arctic|Asia|Atlantic|Australia|Europe|Indian|Pacific)\//

/** Whether this is a time zone name this engine knows. */
export function knownZone(tz: unknown): tz is string {
  if (typeof tz !== 'string' || tz.length > 40 || !ZONE_NAME.test(tz)) return false
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

/** The zone whose main city is nearest a point, or null with no table to look in. */
export function guessZone(lat: number, lon: number): string | null {
  let best: string | null = null
  let bestD = Infinity
  const k = Math.cos((lat * Math.PI) / 180)
  for (const [tz, [zLat, zLon]] of Object.entries(ZONES)) {
    let dLon = Math.abs(lon - zLon)
    if (dLon > 180) dLon = 360 - dLon
    const d = (lat - zLat) ** 2 + (dLon * k) ** 2
    if (d < bestD && MAIN_ZONE.test(tz) && knownZone(tz)) {
      best = tz
      bestD = d
    }
  }
  return best
}

/** How far a zone's wall clock is ahead of UTC at an instant, ms. */
function offsetAt(ms: number, tz: string): number {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(ms))
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0)
  return Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second')) - Math.floor(ms / 1000) * 1000
}

/** The instant a wall-clock time on a day ('YYYY-MM-DD', 'HH:MM') happens in a zone, ms. */
export function zonedStart(day: string, time: string, tz: string): number {
  const [y, m, d] = day.split('-').map(Number)
  const [hh, mm] = time.split(':').map(Number)
  const wall = Date.UTC(y!, m! - 1, d!, hh!, mm!)
  // the offset at the wall time read as UTC, then again at the instant that gives (right across a clock change)
  const first = wall - offsetAt(wall, tz)
  return wall - offsetAt(first, tz)
}

/**
 * The zone to set a race's start in by default: the owner's own when its clock agrees with the course's on race day
 * (most crews race near home, and the owner knows their zone's name), otherwise the zone nearest the course.
 */
export function raceZone(own: string, first: { lat: number; lon: number } | null, day: string): string {
  const near = first ? guessZone(first.lat, first.lon) : null
  if (!near || !knownZone(own)) return near ?? own
  return zonedStart(day, '12:00', own) === zonedStart(day, '12:00', near) ? own : near
}
