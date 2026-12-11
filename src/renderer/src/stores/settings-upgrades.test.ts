import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from '@shared/settings'
import { db } from '../db/db'
import { CLIMB_BACKFILL_KEY } from '../plan/intervals-activities'
import { createWebShim } from '../platform/web-shim'
import { patchSettings, settingsStore } from './settings'
import { runSettingsUpgrades, type SettingsUpgrade } from './settings-upgrades'

/** What intervals.icu's activities answer with, and every range asked for. */
let icu: { activities: unknown[]; asked: { oldest: string; newest: string }[] } = { activities: [], asked: [] }

/** The web shim, with intervals.icu set up or not (the shim itself never has a key). */
function withIntervals(configured: boolean) {
  const shim = createWebShim()
  const invoke: typeof shim.invoke = (channel, req) =>
    (channel === 'intervals.status'
      ? Promise.resolve({ configured })
      : channel === 'intervals.activities'
        ? (icu.asked.push(req as { oldest: string; newest: string }), Promise.resolve({ activities: icu.activities, fromStrava: 0 }))
        : shim.invoke(channel, req)) as never
  window.crankhog = { ...shim, invoke }
}

/** An install from before the change: its settings file says auto-upload to intervals.icu and Completed activities are off. */
async function olderInstall() {
  settingsStore.setState(await patchSettings({ autoUpload: { intervals: false }, intervalsSync: { activities: false } }), true)
  expect(settingsStore.getState().upgrades).toEqual([])
}

const BOTH = ['intervals-auto-upload-on', 'intervals-activities-on']
/** Every upgrade there is, in order. */
const ALL = [...BOTH, 'journeys-on', 'intervals-climbing-backfill']

beforeEach(async () => {
  localStorage.clear()
  settingsStore.setState(DEFAULT_SETTINGS, true)
  icu = { activities: [], asked: [] }
  await db().delete()
  await db().open()
})

describe('switching intervals.icu auto-upload and Completed activities on once', () => {
  it('turns both on where a key is saved, and only the once: switched back off, they stay off', async () => {
    withIntervals(true)
    await olderInstall()
    await runSettingsUpgrades()
    expect(settingsStore.getState().autoUpload).toEqual({ strava: true, intervals: true })
    expect(settingsStore.getState().intervalsSync.activities).toBe(true)
    expect(settingsStore.getState().upgrades).toEqual(ALL)

    await patchSettings({ autoUpload: { intervals: false }, intervalsSync: { activities: false } })
    await runSettingsUpgrades()
    expect(settingsStore.getState().autoUpload.intervals).toBe(false)
    expect(settingsStore.getState().intervalsSync.activities).toBe(false)
  })

  it('turns Completed activities on for a Mac that already had 1.6.3, where auto-upload was done', async () => {
    withIntervals(true)
    await olderInstall()
    await patchSettings({ autoUpload: { intervals: false }, upgrades: ['intervals-auto-upload-on'] })
    await runSettingsUpgrades()
    // the rider turned auto-upload off after 1.6.3 switched it on: that stays
    expect(settingsStore.getState().autoUpload.intervals).toBe(false)
    expect(settingsStore.getState().intervalsSync.activities).toBe(true)
    expect(settingsStore.getState().upgrades).toEqual(ALL)
  })

  it('leaves them alone without a key, and saving one later is what turns them on (main does that)', async () => {
    withIntervals(false)
    await olderInstall()
    await runSettingsUpgrades()
    expect(settingsStore.getState().autoUpload.intervals).toBe(false)
    expect(settingsStore.getState().intervalsSync.activities).toBe(false)
    expect(settingsStore.getState().upgrades).toEqual(ALL)
  })

  it('has nothing to change on a new install without a key', async () => {
    withIntervals(false)
    await runSettingsUpgrades()
    expect(settingsStore.getState().autoUpload.intervals).toBe(true)
    expect(settingsStore.getState().intervalsSync.activities).toBe(false)
    expect(settingsStore.getState().upgrades).toEqual(ALL)
  })

  it('switches Journeys on once for a rider who had it off, keeps their No map, and leaves it off once they turn it off again', async () => {
    withIntervals(false)
    settingsStore.setState(await patchSettings({ journeys: { enabled: false, mode: 'none', view: 'road' } }), true)
    await runSettingsUpgrades()
    expect(settingsStore.getState().journeys).toMatchObject({ enabled: true, mode: 'none', view: 'road', gps: true })
    expect(settingsStore.getState().upgrades).toEqual(ALL)

    await patchSettings({ journeys: { enabled: false } })
    await runSettingsUpgrades()
    expect(settingsStore.getState().journeys.enabled).toBe(false)
  })

  it('tries a step again next launch when it fails, and still runs the ones after it', async () => {
    withIntervals(true)
    let fail = true
    const steps: SettingsUpgrade[] = [
      { id: 'flaky', patch: async () => (fail ? Promise.reject(new Error('main did not answer')) : { units: 'metric' }) },
      { id: 'steady', patch: async () => ({ weightUnit: 'kg' }) },
    ]
    await runSettingsUpgrades(steps)
    expect(settingsStore.getState().upgrades).toEqual(['steady'])
    expect(settingsStore.getState().units).toBe('imperial')
    fail = false
    await runSettingsUpgrades(steps)
    expect(settingsStore.getState().upgrades).toEqual(['steady', 'flaky'])
    expect(settingsStore.getState().units).toBe('metric')
  })
})

describe('filling in the climbing of rides synced before, once', () => {
  it('walks three years back in 90-day pages and fills in a FIT import’s climbing, leaving the rest of it alone', async () => {
    withIntervals(true)
    const at = Date.now() - 200 * 86_400_000
    await db().activities.put({ id: 'act-1', startedAt: at, sport: 'cycling', subSport: null, name: 'Race day', movingS: 10_080, distanceM: 90_000, avgHr: 150, maxHr: 164, hrLoad: 150, trainingEffect: null, garminLoad: null, device: null, source: 'fit' })
    icu.activities = [{ id: 'i9', start_date_local: '2026-05-01T08:00:00', start_date: new Date(at + 20_000).toISOString(), type: 'Ride', name: 'Ride', moving_time: 10_080, distance: 90_000, average_heartrate: 150, max_heartrate: 164, icu_training_load: 140, source: 'GARMIN_CONNECT', external_id: null, total_elevation_gain: 158.4, elapsed_time: 10_186 }]
    await runSettingsUpgrades()
    expect(settingsStore.getState().upgrades).toContain('intervals-climbing-backfill')
    expect(await db().activities.get('act-1')).toMatchObject({ climbM: 158, elapsedS: 10_186, name: 'Race day', hrLoad: 150, source: 'fit' })
    expect(icu.asked.length).toBe(13)
    expect(icu.asked.every((r) => r.oldest < r.newest)).toBe(true)
    expect((await db().kv.get(CLIMB_BACKFILL_KEY))?.value).toBeTypeOf('number')
    // once only
    icu.asked = []
    await runSettingsUpgrades()
    expect(icu.asked).toEqual([])
  })
})
