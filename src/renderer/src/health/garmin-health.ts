// Sleep and recovery from the rider's Garmin (Health API, through their CrankHog
// account: src/cloud/garmin.ts), read when wanted rather than kept here: Home's
// readiness card and the coach (only with "Let my coach see Garmin data" on)
// ask for the last few weeks, and a read is kept for ten minutes (the account is
// asked first every time). Nothing when the rider isn't signed in, isn't
// connected or didn't share their health.
import { addDays, dateKey } from '@core/workout/schedule'
import { readHealthDay, readiness, type HealthDay, type Readiness } from '@core/health/readiness'
import { bridge } from '../platform/bridge'

/** How far back a read goes: the readiness baseline's week and a fortnight for the coach. */
const DAYS_BACK = 21
const KEEP_MS = 10 * 60_000

let kept: { at: number; from: string; days: HealthDay[] } | null = null

/** Forgets the last read: Garmin was disconnected (here or in Garmin Connect), so nothing read before may show. */
export function forgetGarminHealth(): void {
  kept = null
}

/** The last three weeks' days from Garmin, oldest first; empty when there are none to read. Never throws. */
export async function garminHealthDays(now = Date.now()): Promise<HealthDay[]> {
  const from = addDays(dateKey(now), -DAYS_BACK)
  try {
    // asked every time, before anything kept is shown: Health turned off in Garmin Connect, or a disconnect, shows
    // nothing at once
    const status = await bridge().invoke('garmin', { op: 'status' })
    const s = status.ok ? (status.data as { connected: boolean; permissions: string[] }) : null
    if (!s?.connected || !s.permissions.includes('HEALTH_EXPORT')) {
      forgetGarminHealth()
      return []
    }
    if (kept && kept.from === from && now - kept.at < KEEP_MS) return kept.days
    const r = await bridge().invoke('garmin', { op: 'health', from })
    if (!r.ok) return []
    const days = (r.data as { day: string; data: unknown }[]).map((x) => readHealthDay(x.day, x.data)).filter((d): d is HealthDay => d !== null)
    kept = { at: now, from, days }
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
