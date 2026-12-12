// A past race's pace by grade, on this device (core/crew-race/pace.ts): its
// bike leg's ride, from intervals.icu's FIT file of it (the Mac app, which
// keeps the API key) or from its own FIT file imported into the history,
// summed by grade and kept as a small summary in kv, which syncs to the
// rider's own account (so the iPhone and the web app have it too). The ride
// itself is never kept, and nothing of it is ever shared: only the line is.
import { importFitActivity, type DecodedFit } from '@core/fit/import'
import type { PastRace } from '@core/crew-race/calibrate'
import { isPaceProfile, profileFromRecords, type PaceProfile, type PaceRecord } from '@core/crew-race/pace'
import { db } from '../db/db'
import { bridge } from '../platform/bridge'

/** Where a past race's summary is kept (kv, synced): a persisted key, never renamed. */
export const paceKey = (raceId: string) => `crewRace.pace.${raceId}`

/** The summaries kept for these past races, by race id. */
export async function savedPaces(raceIds: readonly string[]): Promise<Map<string, PaceProfile>> {
  const rows = await db().kv.bulkGet(raceIds.map(paceKey))
  const out = new Map<string, PaceProfile>()
  rows.forEach((row, i) => {
    if (row && isPaceProfile(row.value)) out.set(raceIds[i]!, row.value)
  })
  return out
}

/** Where a past race's ride can come from: intervals.icu (its activity id there), a FIT file in the history, or nowhere (one added by hand). */
export type PaceFrom = { kind: 'intervals'; activityId: string } | { kind: 'fit'; rideId: string } | { kind: 'none' }

/** Where this past race's ride can come from. */
export async function paceFrom(race: Pick<PastRace, 'id' | 'from'>): Promise<PaceFrom> {
  if (race.from === 'added') return { kind: 'none' }
  const activity = await db().activities.get(race.id)
  if (activity && activity.source === 'intervals' && activity.externalId) return { kind: 'intervals', activityId: activity.externalId }
  if (await db().rideStreams.get(race.id)) return { kind: 'fit', rideId: race.id }
  return { kind: 'none' }
}

/** A FIT file's moving seconds, as the history imports them. */
async function recordsFromFit(bytes: Uint8Array): Promise<PaceRecord[]> {
  const { default: FitParser } = await import('fit-file-parser')
  const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
  const decoded = (await new FitParser({ mode: 'list', force: true }).parseAsync(ab)) as unknown as DecodedFit
  return importFitActivity(decoded).records
}

/** A ride in the history's moving seconds, from its stored streams. */
async function recordsFromHistory(rideId: string): Promise<PaceRecord[]> {
  const s = await db().rideStreams.get(rideId)
  if (!s) throw new Error('That ride’s file isn’t in your history any more.')
  return Array.from(s.distance, (d, i) => {
    const h = s.altitude[i]
    return { distance: d, altitude: h === undefined || Number.isNaN(h) ? null : h }
  })
}

/**
 * Fetches a past race's ride, sums it by grade and keeps the summary; returns it. Throws with words for the rider when
 * it can't (intervals.icu refusing it, a ride with no heights, the web app without the API key).
 */
export async function fetchRacePace(race: Pick<PastRace, 'id' | 'from'>, now = Date.now()): Promise<PaceProfile> {
  const from = await paceFrom(race)
  if (from.kind === 'none') throw new Error('No ride to read: a race added by hand has only its time. Import its FIT file into your history and it’s found there.')
  const records = from.kind === 'intervals' ? await recordsFromFit((await bridge().invoke('intervals.activityFit', { id: from.activityId })).bytes) : await recordsFromHistory(from.rideId)
  const profile = profileFromRecords(records, from.kind, now)
  if (!profile) throw new Error('This ride has no heights to read grades from (or is under 5 km).')
  await db().kv.put({ key: paceKey(race.id), value: profile })
  return profile
}

/** Forgets a past race's summary (it's read again next time it's asked for). */
export async function forgetRacePace(raceId: string): Promise<void> {
  await db().kv.delete(paceKey(raceId))
}
