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
/** Main-looking names that are aliases of a zone always listed under its own name, research stations or disputed ground: never a guess, and not in the picker. */
export const ODD_ZONES: ReadonlySet<string> = new Set([
  'Europe/Busingen', 'Antarctica/South_Pole', 'America/Creston', 'Africa/El_Aaiun', 'Antarctica/McMurdo', 'Arctic/Longyearbyen',
  'Atlantic/Jan_Mayen', 'Europe/Guernsey', 'Europe/Jersey', 'Europe/Isle_of_Man', 'Europe/Belfast', 'Europe/Mariehamn', 'Europe/Tiraspol',
  'Australia/ACT', 'Australia/NSW', 'Australia/North', 'Australia/Queensland', 'Australia/South', 'Australia/Tasmania', 'Australia/Victoria',
  'Australia/West', 'Australia/Canberra', 'Australia/LHI', 'Australia/Yancowinna', 'America/Montreal', 'America/Shiprock', 'America/Ensenada',
  'America/Santa_Isabel', 'America/Fort_Wayne', 'America/Knox_IN', 'America/Atka', 'America/Virgin', 'America/Porto_Acre', 'America/Rosario',
  'Pacific/Samoa', 'Pacific/Johnston', 'Pacific/Yap', 'Asia/Chungking', 'Asia/Chongqing', 'Asia/Harbin', 'Asia/Kashgar', 'Asia/Tel_Aviv',
  'Asia/Istanbul', 'Africa/Timbuktu',
])
/**
 * Zones renamed in the tz table, old name first. Engines differ in which they list (Node lists Asia/Calcutta, Safari
 * may list Asia/Kolkata, some both), so the picker keeps whichever is there, the new one when both are.
 */
export const RENAMED_ZONES: readonly (readonly [old: string, now: string])[] = [
  ['Asia/Calcutta', 'Asia/Kolkata'], ['Asia/Katmandu', 'Asia/Kathmandu'], ['Asia/Rangoon', 'Asia/Yangon'], ['Asia/Saigon', 'Asia/Ho_Chi_Minh'],
  ['Asia/Ulan_Bator', 'Asia/Ulaanbaatar'], ['Asia/Thimbu', 'Asia/Thimphu'], ['Asia/Dacca', 'Asia/Dhaka'], ['Asia/Ujung_Pandang', 'Asia/Makassar'],
  ['Asia/Macao', 'Asia/Macau'], ['Europe/Kiev', 'Europe/Kyiv'], ['Atlantic/Faeroe', 'Atlantic/Faroe'], ['Africa/Asmera', 'Africa/Asmara'],
  ['Pacific/Ponape', 'Pacific/Pohnpei'], ['Pacific/Truk', 'Pacific/Chuuk'], ['America/Coral_Harbour', 'America/Atikokan'],
  ['America/Godthab', 'America/Nuuk'], ['America/Indianapolis', 'America/Indiana/Indianapolis'], ['America/Louisville', 'America/Kentucky/Louisville'],
  ['America/Buenos_Aires', 'America/Argentina/Buenos_Aires'], ['America/Catamarca', 'America/Argentina/Catamarca'],
  ['America/Cordoba', 'America/Argentina/Cordoba'], ['America/Jujuy', 'America/Argentina/Jujuy'], ['America/Mendoza', 'America/Argentina/Mendoza'],
]
/** How near a place on the owner's clock must be, km, beside the nearest place's distance (×1.5), to keep the owner's zone. */
const SAME_PLACE_KM = 10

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
 * The zone to set a race's start in by default: the place nearest the course (the tz table's main cities and the
 * towns near zone lines); but the owner's own zone when a place on the owner's clock is about as near as that, no more
 * than half as far again (or 10 km: a course right at a town). Most crews race near home, and the owner knows their
 * zone's name. A guess: the setup names the zone and shows the start in the owner's own time beside it.
 */
export function raceZone(own: string, first: { lat: number; lon: number } | null, day: string): string {
  if (!first) return own
  const near = byDistance(first.lat, first.lon).filter((z) => knownZone(z.tz))
  if (near.length === 0) return own
  if (!knownZone(own)) return near[0]!.tz
  const mine = zonedStart(day, '12:00', own)
  const reach = Math.max(near[0]!.km * 1.5, SAME_PLACE_KM)
  return near.some((z) => z.km <= reach && zonedStart(day, '12:00', z.tz) === mine) ? own : near[0]!.tz
}

const REGION = /^(Africa|America|Antarctica|Arctic|Asia|Atlantic|Australia|Europe|Indian|Pacific)\//

/**
 * The zones the setup offers, from the engine's own list: every region's zones, the sub-zones too
 * (America/Indiana/…), each place once: no aliases, and a renamed zone under one name.
 */
export function pickableZones(all: readonly string[]): string[] {
  const listed = new Set(all)
  const dropped = new Set(RENAMED_ZONES.filter(([old, now]) => listed.has(old) && listed.has(now)).map(([old]) => old))
  return all.filter((tz) => (tz === 'UTC' || REGION.test(tz)) && !ODD_ZONES.has(tz) && !dropped.has(tz))
}
