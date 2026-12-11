// One-time changes an update makes to settings a rider already has. A new
// default only reaches new installs, because the settings file keeps every
// value; when an update should change existing riders too, it goes here.
//
// Each runs once on a device and is then named in settings.upgrades (a device
// setting), so a rider who turns the setting back off keeps it off. They run
// after cloud sync is listening (main.tsx): the change counts as the rider's
// newest, goes up to their account and reaches their other devices, rather
// than being pulled back to the account's older copy.

import type { AppSettings, AppSettingsPatch } from '@shared/settings'
import { backfillIntervalsClimbing } from '../plan/intervals-activities'
import { bridge } from '../platform/bridge'
import { patchSettings, settingsStore } from './settings'

export interface SettingsUpgrade {
  id: string
  /** What to change on this device, or null for nothing. Throwing leaves it to try again next launch. */
  patch: (s: AppSettings) => Promise<AppSettingsPatch | null>
}

/** Turns a setting on where intervals.icu is set up (a key is saved on this Mac) and the setting is off. */
const onWithIntervalsKey =
  (isOn: (s: AppSettings) => boolean, on: AppSettingsPatch): SettingsUpgrade['patch'] =>
  async (s) => {
    if (isOn(s)) return null
    const { configured } = await bridge().invoke('intervals.status', {})
    return configured ? on : null
  }

export const SETTINGS_UPGRADES: readonly SettingsUpgrade[] = [
  {
    // December 2026, Ray's decision (1.6.3): auto-upload to intervals.icu went on by default, and riders who already
    // have a key get it switched on once too. Signing in on a second device had switched it off for some (fixed in 1.6.2).
    id: 'intervals-auto-upload-on',
    patch: onWithIntervalsKey((s) => s.autoUpload.intervals, { autoUpload: { intervals: true } }),
  },
  {
    // 1.6.4, Ray's decision: Completed activities likewise. Turning it on brings in the last 90 days
    // (plan/intervals-activities.ts), so a spell with it off fills back in.
    id: 'intervals-activities-on',
    patch: onWithIntervalsKey((s) => s.intervalsSync.activities, { intervalsSync: { activities: true } }),
  },
  {
    // December 2026, Ray's decision: Journeys went on by default, so a ride nobody chose a road for is dropped somewhere
    // famous for the whole ride and lands on Strava with a map, and riders who have it off get it switched on once too.
    // "Unless I pick" stays as it was: a rider who chose No map keeps every ride map-free (it reads No journey now).
    id: 'journeys-on',
    patch: async (s) => (s.journeys.enabled ? null : { journeys: { enabled: true } }),
  },
  {
    // 2.2.5: crew race lines are tuned to past races found among the rides synced from intervals.icu, by their climbing
    // and time start to finish, which rows synced before then never kept. Filled in once, three years back, where
    // intervals.icu is set up and syncing activities; a failure tries again at the next launch.
    id: 'intervals-climbing-backfill',
    patch: async (s) => {
      if (!s.intervalsSync.activities) return null
      const { configured } = await bridge().invoke('intervals.status', {})
      if (configured) await backfillIntervalsClimbing()
      return null
    },
  },
]

/** Runs every upgrade this device hasn't had yet, in order. */
export async function runSettingsUpgrades(upgrades: readonly SettingsUpgrade[] = SETTINGS_UPGRADES): Promise<void> {
  for (const u of upgrades) {
    if (settingsStore.getState().upgrades.includes(u.id)) continue
    try {
      const patch = await u.patch(settingsStore.getState())
      await patchSettings({ ...patch, upgrades: [...settingsStore.getState().upgrades, u.id] })
    } catch (e) {
      console.warn(`[settings] upgrade ${u.id} will try again next launch`, e)
    }
  }
}
