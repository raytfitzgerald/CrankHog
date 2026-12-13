// Sleep and recovery from the rider's Garmin (Health API, through their CrankHog
// account: src/cloud/garmin.ts), read when wanted rather than kept here: Home's
// readiness card and the coach (only with "Let my coach see Garmin data" on)
// ask for the last few weeks, and a read is kept for ten minutes (the account is
// asked first every time). Nothing when the rider isn't signed in, isn't
// connected or didn't share their health.
import { addDays, dateKey } from '@core/workout/schedule'
import { latestWeight, readHealthDay, readiness, type HealthDay, type Readiness } from '@core/health/readiness'
import { currentProfile, updateProfile } from '../db/athlete-repo'
import { db } from '../db/db'
import { bridge } from '../platform/bridge'
import { settingsStore } from '../stores/settings'

/** How far back a read goes by default: the readiness baseline's week and a fortnight for the coach. */
const DAYS_BACK = 21
const KEEP_MS = 10 * 60_000

const kept = new Map<string, { at: number; days: HealthDay[] }>()

/** Forgets every read: Garmin was disconnected (here or in Garmin Connect), so nothing read before may show. */
export function forgetGarminHealth(): void {
  kept.clear()
}

/** The last `back` days from Garmin (three weeks unless said), oldest first; empty when there are none to read. Never throws. */
export async function garminHealthDays(now = Date.now(), back = DAYS_BACK): Promise<HealthDay[]> {
  const from = addDays(dateKey(now), -back)
  try {
    // asked every time, before anything kept is shown: Health turned off in Garmin Connect, or a disconnect, shows
    // nothing at once
    const status = await bridge().invoke('garmin', { op: 'status' })
    const s = status.ok ? (status.data as { connected: boolean; permissions: string[] }) : null
    if (!s?.connected || !s.permissions.includes('HEALTH_EXPORT')) {
      forgetGarminHealth()
      return []
    }
    const hit = kept.get(from)
    if (hit && now - hit.at < KEEP_MS) return hit.days
    const r = await bridge().invoke('garmin', { op: 'health', from })
    if (!r.ok) return []
    const days = (r.data as { day: string; data: unknown }[]).map((x) => readHealthDay(x.day, x.data)).filter((d): d is HealthDay => d !== null)
    kept.set(from, { at: now, days })
    return days
  } catch {
    return []
  }
}

/** Today's readiness from Garmin, or null when there's nothing from last night. */
export async function todaysReadiness(now = Date.now()): Promise<{ readiness: Readiness; days: HealthDay[] } | null> {
  const days = await garminHealthDays(now)
  const r = readiness(days, dateKey(now))
  return r ? { readiness: r, days } : null
}

/** The day of the last Garmin weigh-in made the rider's weight (kv, synced, so each weigh-in is applied once). */
export const GARMIN_WEIGHT_KEY = 'garmin.weight.day'

/**
 * With Settings → Connections → Garmin Connect → Weight from Garmin on (the default): a newer weigh-in from Garmin (an
 * Index scale, or typed into Garmin Connect) becomes the rider's weight from now on, as typing it in Settings would.
 * Returns the weight set, or null.
 */
export async function syncGarminWeight(now = Date.now()): Promise<number | null> {
  if (!settingsStore.getState().garmin.weight) return null
  // only ever updates a weight the rider set: a weigh-in never becomes their first one (the one a crew race line waits
  // for, among other things) without them knowing
  const cur = await currentProfile(now)
  if (cur?.weightKg === undefined || cur.weightKg === null) return null
  const w = latestWeight(await garminHealthDays(now))
  if (!w) return null
  const done = (await db().kv.get(GARMIN_WEIGHT_KEY))?.value
  if (typeof done === 'string' && done >= w.day) return null
  await db().kv.put({ key: GARMIN_WEIGHT_KEY, value: w.day })
  if (Math.abs(cur.weightKg - w.weightKg) < 0.05) return null
  await updateProfile({ weightKg: w.weightKg })
  return w.weightKg
}
