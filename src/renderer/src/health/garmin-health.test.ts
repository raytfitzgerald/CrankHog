import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { CrankHogBridge } from '@shared/ipc/contract'
import { currentProfile } from '../db/athlete-repo'
import { db } from '../db/db'
import { settingsStore } from '../stores/settings'
import { syncGarminWeight } from './garmin-health'

const invoke = vi.fn()
const NOW = new Date(2026, 11, 12, 9).getTime()

function account(days: { day: string; data: Record<string, unknown> }[], permissions = ['ACTIVITY_EXPORT', 'HEALTH_EXPORT']) {
  invoke.mockImplementation(async (_channel: string, req: { op: string }) => {
    if (req.op === 'status') return { ok: true, data: { connected: true, permissions, connectedAt: 0 } }
    if (req.op === 'health') return { ok: true, data: days }
    return { ok: false, error: 'no' }
  })
}

beforeEach(async () => {
  await db().delete()
  await db().open()
  invoke.mockReset()
  window.crankhog = { invoke, on: () => () => undefined, send: () => undefined } as unknown as CrankHogBridge
  settingsStore.setState({ garmin: { weight: true } } as never)
})

describe('syncGarminWeight', () => {
  // each case asks for a different "now", so the ten-minute read cache never carries one case's days into another
  it('updates the rider’s weight from the newest Garmin weigh-in, once', async () => {
    // a weight the rider set before (the profile's row from long ago, so it's in force at NOW)
    await db().profile.add({ from: 0, weightKg: 78 } as never)
    account([{ day: '2026-12-10', data: { weightKg: 76.2 } }, { day: '2026-12-11', data: { weightKg: 75.45 } }])
    expect(await syncGarminWeight(NOW)).toBe(75.5)
    expect((await currentProfile())?.weightKg).toBe(75.5)
    // the same weigh-in again changes nothing
    expect(await syncGarminWeight(NOW + 1)).toBeNull()
  })

  // the review: a weigh-in must never become a rider's first weight (a crew race line waits for one) without them knowing
  it('never sets a first weight', async () => {
    account([{ day: '2026-12-11', data: { weightKg: 75 } }])
    expect(await syncGarminWeight(NOW + 3 * 86_400_000)).toBeNull()
    expect(await currentProfile()).toBeNull()
  })

  it('leaves the weight alone while the switch is off, or without Health shared', async () => {
    account([{ day: '2026-12-11', data: { weightKg: 75 } }])
    settingsStore.setState({ garmin: { weight: false } } as never)
    expect(await syncGarminWeight(NOW + 86_400_000)).toBeNull()
    settingsStore.setState({ garmin: { weight: true } } as never)
    account([{ day: '2026-12-11', data: { weightKg: 75 } }], ['ACTIVITY_EXPORT'])
    expect(await syncGarminWeight(NOW + 2 * 86_400_000)).toBeNull()
    expect(await currentProfile()).toBeNull()
  })
})
