// A crew race's time zone: its start is a wall-clock time where the race is,
// not where whoever set it lives (a Kona 06:45 start set from Sydney is still
// 06:45 in Hawaii). The setup guesses the zone from the course's first point
// (the nearest zone's main city, from the Pixel Road's tz table) and the owner
// can pick another.
import { ZONES } from '../pixel-road/zones'
import { ZONE_ANCHORS } from './zone-anchors'

const ZONE_NAME = /^[A-Za-z][A-Za-z0-9_+-]*(\/[A-Za-z0-9_+-]+){0,2}$/
/** The table's main names (a continent or an ocean, then a city), not its old aliases ('HST', 'US/Hawaii') or its local sub-zones ('America/Kentucky/Monticello'). */
const MAIN_ZONE = /^(Africa|America|Antarctica|Arctic|Asia|Atlantic|Australia|Europe|Indian|Pacific)\/[A-Za-z_-]+$/
/** Main-looking names that are aliases, research stations or disputed ground: never a guess, and not in the picker. */
export const ODD_ZONES: ReadonlySet<string> = new Set(['Europe/Busingen', 'Antarctica/South_Pole', 'America/Creston', 'Africa/El_Aaiun', 'Antarctica/McMurdo', 'Arctic/Longyearbyen', 'Atlantic/Jan_Mayen', 'America/Coral_Harbour'])
/** How near a zone's main city must be, km, to count as a neighbour of the course. */
const NEAR_KM = 800

const isMain = (tz: string): boolean => MAIN_ZONE.test(tz) && !ODD_ZONES.has(tz)

/** Every place the guess looks at (main zones' cities, and the towns near zone lines), by its distance from a point, km, nearest first. */
function byDistance(lat: number, lon: number): { tz: string; km: number }[] {
  const toRad = Math.PI / 180
  // haversine, on a sphere of the earth's mean radius
  const km = (pLat: number, pLon: number) => {
    const dLat = (pLat - lat) * toRad
    const dLon = (pLon - lon) * toRad
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat * toRad) * Math.cos(pLat * toRad) * Math.sin(dLon / 2) ** 2
    return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)))
  }
  const out: { tz: string; km: number }[] = []
  for (const [tz, [zLat, zLon]] of Object.entries(ZONES)) if (isMain(tz)) out.push({ tz, km: km(zLat, zLon) })
  for (const [aLat, aLon, tz] of ZONE_ANCHORS) out.push({ tz, km: km(aLat, aLon) })
  return out.sort((a, b) => a.km - b.km)
}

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

/** The main zone whose city is nearest a point, or null with no table to look in. */
export function guessZone(lat: number, lon: number): string | null {
  return byDistance(lat, lon).find((z) => knownZone(z.tz))?.tz ?? null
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
 * The zone to set a race's start in by default. The owner's own when the clock of any of the few main cities within
 * a few hundred km of the course agrees with it on race day (most crews race near home, and the zone lines run
 * between cities: north Florida's nearest is on Eastern time, but Central's is in reach); otherwise the main zone
 * nearest the course. A guess: the setup shows the start in the owner's own time beside it, so a wrong one shows.
 */
export function raceZone(own: string, first: { lat: number; lon: number } | null, day: string): string {
  if (!first) return own
  const near = byDistance(first.lat, first.lon).filter((z) => knownZone(z.tz))
  if (near.length === 0) return own
  if (!knownZone(own)) return near[0]!.tz
  const mine = zonedStart(day, '12:00', own)
  const close = near.filter((z) => z.km <= NEAR_KM).slice(0, 4)
  return close.some((z) => zonedStart(day, '12:00', z.tz) === mine) ? own : near[0]!.tz
}

/** The zones the setup offers: the main ones this engine knows, by name. */
export function pickableZones(all: readonly string[]): string[] {
  return all.filter((tz) => isMain(tz) || tz === 'UTC')
}
