// Puts the rider's Garmin activities in front of their friends (December 2026, Ray: "it should be showing all data to
// friends (visibility can be edited in settings)"), a step of each publish pass (publish.ts): for each activity of the
// feed's five weeks, a copy of what its own page shows, less what Settings → Community leaves out
// (core/community/garmin-share.ts: the route cut or left off here, before anything goes up), read from the server's
// private files and put in the rider's own folder, then its row: a ride's feed card (activities, kind 'garmin'), or a
// run, swim or anything else on their profile (sport_shares). Changes are found by hash against what this device put
// up, as the rides are; a copy that couldn't be read in full goes up with what could (never more than the settings
// allow) and is tried again the next day. Taking down (an activity gone here, the page turned off) comes down here too.
import { gzipSync, strToU8 } from 'fflate'
import { powerTrace, type ActivityPush } from '@core/community/activity'
import { activityFromGarmin, garminShareFile, garminShareId, garminSharePath, GARMIN_SHARE_VERSION, sharedGarmin, shouldShareGarmin, sportShareFrom, type GarminSharePrefs, type SportSharePush } from '@core/community/garmin-share'
import { hashValue } from '@core/cloud/hash'
import { activityGroup } from '@core/sport/group'
import type { OtherActivity, SyncStateRow } from '../db/db'
import type { GarminDetail } from '../plan/garmin-detail'
import type { ChartBlobs } from './publish'

/** The state key prefix for a Garmin activity this device put up (publish.ts '#community' rows). */
export const GARMIN_STATE = 'garmin:'

export interface GarminPass {
  /** Ride cards to put up (over whatever is there: the full row takes its totals' place). */
  rides: ActivityPush[]
  sports: SportSharePush[]
  /** State rows to keep once they're up. */
  next: SyncStateRow[]
  /** Copies to take out: the page turned off. */
  dropCopies: string[]
}

/** A copy read in part is tried again once a day, not on every pass. */
const partial = (h: string, now: number) => `${h}:partial:${new Date(now).toISOString().slice(0, 10)}`

/**
 * The Garmin activities to put up this pass, their copies already in the rider's folder. `had` is what this device put
 * up before (hash by share id).
 */
export async function garminPass(deps: {
  activities: readonly OtherActivity[]
  had: ReadonlyMap<string, string>
  prefs: GarminSharePrefs
  /** Where the rider's five heart-rate zones start, as Hogbucks pays them (null: not known). */
  zones: readonly number[] | null
  detail: (a: OtherActivity) => Promise<GarminDetail>
  /** Whether the server keeps any detail file of it (plan/garmin-detail.ts hasGarminDetail). */
  hasDetail: (a: OtherActivity) => boolean
  blobs: Pick<ChartBlobs, 'put'>
  stateId: (key: string) => string
  kind: string
  now: number
}): Promise<GarminPass> {
  const { prefs: p, now } = deps
  const out: GarminPass = { rides: [], sports: [], next: [], dropCopies: [] }
  // one per id, the longer one, as rides are (two starting the same millisecond would be one row twice)
  const byId = new Map<string, OtherActivity>()
  for (const a of deps.activities) {
    if (!shouldShareGarmin(a, now)) continue
    const id = garminShareId(a)
    const was = byId.get(id)
    if (!was || a.movingS > was.movingS || (a.movingS === was.movingS && a.id < was.id)) byId.set(id, a)
  }
  for (const [id, a] of byId) {
    const zones = p.share.heartRate ? deps.zones : null
    const h = hashValue({ v: GARMIN_SHARE_VERSION, a: sharedGarmin(a, p), files: a.garmin?.files ?? null, parent: a.garminParentId ?? null, p, zones })
    const had = deps.had.get(id)
    if (had === h || had === partial(h, now)) continue
    let path: string | null = null
    let trace: number[] | null = null
    let complete = true
    if (p.share.details) {
      let detail: GarminDetail | null = null
      if (deps.hasDetail(a)) {
        detail = await deps.detail(a).catch(() => null)
        if (!detail || detail.problem) complete = false
      }
      const built = garminShareFile(a, detail ? { streams: detail.streams, fit: detail.fit } : null, zones, p)!
      path = garminSharePath(id)
      await deps.blobs.put(path, gzipSync(strToU8(JSON.stringify(built.file))) as Uint8Array<ArrayBuffer>)
      trace = built.power ? powerTrace(built.power) : null
    } else if (had !== undefined) {
      out.dropCopies.push(garminSharePath(id))
    }
    if (activityGroup(a) === 'ride') out.rides.push(activityFromGarmin(a, p, { powerTrace: trace, streamsPath: path }))
    else out.sports.push(sportShareFrom(a, path))
    const key = GARMIN_STATE + id
    out.next.push({ id: deps.stateId(key), kind: deps.kind, key, hash: complete ? h : partial(h, now), rev: 0 })
  }
  return out
}

/** The share ids a pass puts up now, to tell which of what was up have gone. */
export const garminShareIds = (activities: readonly OtherActivity[], now: number): Set<string> => new Set(activities.filter((a) => shouldShareGarmin(a, now)).map(garminShareId))
