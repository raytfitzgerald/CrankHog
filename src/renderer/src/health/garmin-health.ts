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

/** A weigh-in the rider said no to, by its day (kv, synced): the offer doesn't come back for it. */
export const WEIGH_IN_DISMISSED_KEY = 'garmin.weighIn.dismissed'

/** A Garmin weigh-in: its day and the weight, to a tenth of a kilo. */
export interface WeighIn {
  day: string
  weightKg: number
}

/** The newest Garmin weigh-in (an Index scale, or typed into Garmin Connect), or null. Read from the server. */
export async function latestWeighIn(now = Date.now()): Promise<WeighIn | null> {
  const w = latestWeight(await garminHealthDays(now))
  return w ? { day: w.day, weightKg: w.weightKg } : null
}

/**
 * Whether a weigh-in is still worth offering: the rider hasn't said no to it, it isn't already their weight, and no
 * weight was typed on its day or since (that one stands). Reads only the database, so a live query follows it: Home
 * and Fitness see a "Not now" or a typed weight at once.
 */
export async function weighInStillOffered(w: WeighIn, now = Date.now()): Promise<boolean> {
  if ((await db().kv.get(WEIGH_IN_DISMISSED_KEY))?.value === w.day) return false
  const cur = await currentProfile(now)
  return !(cur?.weightKg != null && (Math.abs(cur.weightKg - w.weightKg) < 0.1 || dateKey(cur.from) >= w.day))
}

/**
 * The newest Garmin weigh-in, when it says something the rider's own weight doesn't: offered with a button that makes
 * it their weight, never written on its own (a weight reaches the coach, Claude, friends and crew race lines, so it's
 * only ever the rider's own entry). Null when there's nothing to offer, or they said no to this one.
 */
export async function weighInOffer(now = Date.now()): Promise<WeighIn | null> {
  const w = await latestWeighIn(now)
  return w && (await weighInStillOffered(w, now)) ? w : null
}

/** The rider took the offer: the weigh-in becomes their weight, as typing it in Athlete & FTP would. */
export async function takeWeighIn(weightKg: number): Promise<void> {
  await updateProfile({ weightKg })
}

export async function dismissWeighIn(day: string): Promise<void> {
  await db().kv.put({ key: WEIGH_IN_DISMISSED_KEY, value: day })
}
