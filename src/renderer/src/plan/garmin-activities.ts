// Activities from Garmin Connect onto the calendar. Garmin pushes each one the
// rider records to CrankHog's server within seconds of their watch syncing;
// this reads the new ones from the rider's account (src/cloud/garmin.ts) and
// applies the rules in @core/sport/garmin-activity: Garmin's copy of an
// activity stands over intervals.icu's, a CrankHog ride or a file the rider
// imported stands over Garmin's. The rows sync to the rider's other devices like
// any other, and the server's counter (`garmin.activities.cursor`, in kv, which
// syncs too) says which rows are new, so each is applied once.
//
// Only while the rider is signed in to a CrankHog account and connected. When
// the account says they aren't (they disconnected, here or in Garmin Connect),
// this device's Garmin rows go: the server marked their synced copies deleted
// already, and this covers a device that kept them through that.
import { lthrFor } from '@core/metrics/hr-load'
import { planGarminSync, readGarminSummary, type GarminSummary } from '@core/sport/garmin-activity'
import { SAME_ACTIVITY_MS } from '@core/sport/intervals-activity'
import { athleteSnapshot } from '../db/athlete-repo'
import { db, type OtherActivity } from '../db/db'
import { bridge } from '../platform/bridge'
import { cloudStore } from '../cloud/runtime'
import { GARMIN_HIDDEN_KEY } from './activities-repo'

/** The highest server counter applied. */
export const GARMIN_CURSOR_KEY = 'garmin.activities.cursor'
/** One read's most rows (src/cloud/garmin.ts PAGE). */
const PAGE = 500
const DAY = 86_400_000

export interface GarminSyncResult {
  connected: boolean
  added: number
  updated: number
  replaced: number
  removed: number
}

const kvGet = async <T>(key: string): Promise<T | undefined> => (await db().kv.get(key))?.value as T | undefined

/** One op on the 'garmin' channel; throws the cloud's words when it fails (signed out, offline…). */
async function garmin<T>(op: { op: 'status' } | { op: 'activities'; since: number }): Promise<T> {
  const r = await bridge().invoke('garmin', op)
  if (!r.ok) throw new Error(r.error ?? 'Garmin Connect didn’t answer.')
  return r.data as T
}

/** Reads what's new from Garmin Connect and brings the calendar in line. Null when there's no account to read. */
export async function syncGarminActivities(): Promise<GarminSyncResult | null> {
  const status = await garmin<{ connected: boolean }>({ op: 'status' })
  const d = db()
  if (!status.connected) {
    const mine = await d.activities.filter((a) => a.source === 'garmin').primaryKeys()
    if (mine.length > 0) await d.activities.bulkDelete(mine)
    await d.kv.delete(GARMIN_CURSOR_KEY)
    return { connected: false, added: 0, updated: 0, replaced: 0, removed: mine.length }
  }

  let since = (await kvGet<number>(GARMIN_CURSOR_KEY)) ?? 0
  const fetched: GarminSummary[] = []
  for (;;) {
    const rows = await garmin<{ activityId: string; data: unknown; seq: number }[]>({ op: 'activities', since })
    for (const r of rows) {
      const g = readGarminSummary(r.data)
      if (g) fetched.push(g)
      since = Math.max(since, r.seq)
    }
    if (rows.length < PAGE) break
  }
  const result: GarminSyncResult = { connected: true, added: 0, updated: 0, replaced: 0, removed: 0 }
  if (fetched.length === 0) {
    await d.kv.put({ key: GARMIN_CURSOR_KEY, value: since })
    return result
  }

  const starts = fetched.map((g) => g.start * 1000)
  const lo = Math.min(...starts) - DAY
  const hi = Math.max(...starts) + DAY
  const athlete = await athleteSnapshot()
  return d.transaction('rw', [d.activities, d.rides, d.kv], async () => {
    const [existing, rides, hidden] = await Promise.all([
      d.activities.where('startedAt').between(lo, hi).toArray(),
      d.rides.where('startedAt').between(lo - SAME_ACTIVITY_MS, hi + SAME_ACTIVITY_MS).toArray(),
      kvGet<string[]>(GARMIN_HIDDEN_KEY),
    ])
    const plan = planGarminSync({ fetched, existing, rides: rides.filter((r) => !r.simulated), hidden: new Set(hidden ?? []), lthr: lthrFor(athlete) })
    const byId = new Map(existing.map((a) => [a.id, a]))
    const rows = plan.put.map(
      (p): OtherActivity => ({
        // what the rider set on a row Garmin sends again stays
        ...byId.get(p.id),
        subSport: null,
        trainingEffect: null,
        garminLoad: null,
        ...(p as Omit<typeof p, 'effort'>),
        ...(p.effort !== undefined ? { effort: p.effort as OtherActivity['effort'] } : {}),
        source: 'garmin',
      }),
    )
    await d.activities.bulkPut(rows)
    await d.activities.bulkDelete(plan.remove)
    await d.kv.put({ key: GARMIN_CURSOR_KEY, value: since })
    return { ...result, added: plan.counts.added, updated: plan.counts.updated, replaced: plan.counts.replaced, removed: plan.remove.length }
  })
}

/** How often it reads while the app is open: Garmin pushes within seconds of a watch syncing. */
export const GARMIN_EVERY_MS = 10 * 60_000
/** On focus, if the last read is older than this. */
const FOCUS_AFTER_MS = 2 * 60_000

let running: Promise<GarminSyncResult | null> | null = null
let lastAt = 0

/** Reads now unless a read is under way; failures (signed out, offline, no cloud project) wait for the next try. */
export function syncGarminNow(): Promise<GarminSyncResult | null> {
  running ??= syncGarminActivities()
    .catch(() => null)
    .finally(() => {
      lastAt = Date.now()
      running = null
    })
  return running
}

const signedIn = () => {
  const s = cloudStore.getState().status
  return s.available && s.signedIn
}

/** While signed in: at launch, on signing in, on focus after a couple of minutes away, and every ten minutes while open. */
export function startGarminSync(): () => void {
  if (signedIn()) void syncGarminNow()
  const off = cloudStore.subscribe((s, prev) => {
    if (s.status.signedIn && !prev.status.signedIn) void syncGarminNow()
  })
  const onFocus = () => {
    if (signedIn() && Date.now() - lastAt > FOCUS_AFTER_MS) void syncGarminNow()
  }
  window.addEventListener('focus', onFocus)
  const timer = window.setInterval(() => {
    if (signedIn()) void syncGarminNow()
  }, GARMIN_EVERY_MS)
  return () => {
    off()
    window.removeEventListener('focus', onFocus)
    window.clearInterval(timer)
  }
}
