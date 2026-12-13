// Crew race finish (Ray's picks, December 2026): finishing the crew's race
// earns 500 (wallet only), and everyone sees it. The database pays it only when
// it can back the finish with a paid workout on race day, and posts it on the
// crew's smack board with that workout's distance, climbing and time where the
// rider shares rides from where it came (hogbucks_race_finish,
// supabase/migrations/*_hogbucks_bets.sql). The finisher's app then puts a card
// on the friends' feed with the same numbers (kind `race`): no time or distance
// of its own, so the boards and crew hours never count the race twice (the
// database's ride_total leaves the kind out). Never power or heart rate.
import type { ActivityPush } from '../community/activity'
import { cleanText } from '../community/filter'
import type { RaceFinish } from '../community/extras'

/** The feed card's kind (activities.kind; ride_total leaves it out). */
export const RACE_FINISH_KIND = 'race'
/** Its ride id: one card per race per rider. */
export const raceFinishRideId = (raceId: string) => `race-${raceId}`

const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : undefined)

/** A finish as the database sent it (hogbucks_race_finish's `details`, the smack board line's data), or null. */
export function readRaceFinish(v: unknown): RaceFinish | null {
  if (!v || typeof v !== 'object') return null
  const o = v as Record<string, unknown>
  const raceId = typeof o.raceId === 'string' ? o.raceId : typeof o.race === 'string' ? o.race : null
  const seconds = num(o.seconds)
  if (!raceId || !/^[0-9a-f-]{36}$/.test(raceId) || typeof o.name !== 'string' || seconds === undefined || seconds < 60) return null
  const source = o.source === 'garmin' || o.source === 'intervals' || o.source === 'crankhog' ? o.source : undefined
  const distanceM = num(o.distanceM ?? o.distance_m)
  const climbM = num(o.climbM ?? o.climb_m)
  const elapsedS = num(o.elapsedS ?? o.elapsed_s)
  return {
    raceId,
    name: cleanText(o.name.slice(0, 80)),
    kind: typeof o.kind === 'string' ? o.kind.slice(0, 20) : 'other',
    seconds,
    ...(distanceM ? { distanceM } : {}),
    ...(climbM !== undefined ? { climbM } : {}),
    ...(elapsedS ? { elapsedS } : {}),
    ...(source ? { source } : {}),
    ...(source === 'garmin' && typeof o.device === 'string' && o.device.trim() ? { device: o.device.slice(0, 60) } : {}),
  }
}

/** The feed card for a finish: the race's name and start, nothing that counts as training (the race's ride does). */
export function raceFinishPush(f: RaceFinish, startsAt: number): ActivityPush {
  return {
    rideId: raceFinishRideId(f.raceId),
    startedAt: startsAt,
    name: f.name.slice(0, 120) || 'Crew race',
    kind: RACE_FINISH_KIND,
    movingS: 0,
    distanceM: 0,
    climbM: null,
    kj: 0,
    tss: null,
    avgPower: null,
    np: null,
    avgHr: null,
    ftpW: null,
    weightKg: null,
    powerTrace: null,
    detail: null,
    streamsPath: null,
    extras: { race: f },
  }
}

/** Where the numbers came from, for the card's credit: Garmin's brand guidelines name the device. */
export function raceFinishCredit(f: RaceFinish): string | null {
  if (f.source === 'garmin') return f.device ? (/^garmin/i.test(f.device) ? f.device : `Garmin ${f.device}`) : 'Garmin'
  if (f.source === 'intervals') return 'intervals.icu'
  if (f.source === 'crankhog') return 'CrankHog'
  return null
}

/** The sources this rider shares rides from (their Community settings), for the database's `p_share`. */
export function shareSources(c: { shareRides: boolean; shareSyncedRides: boolean; shareGarminRides: boolean; sharingPaused?: boolean }): string[] {
  if (!c.shareRides || c.sharingPaused) return []
  return ['crankhog', ...(c.shareSyncedRides ? ['intervals'] : []), ...(c.shareGarminRides ? ['garmin'] : [])]
}
