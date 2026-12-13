import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { CrankHogBridge } from '@shared/ipc/contract'
import { currentProfile } from '../db/athlete-repo'
import { db } from '../db/db'
import { dismissWeighIn, takeWeighIn, weighInOffer } from './garmin-health'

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
})

describe('the weigh-in offer', () => {
  // each case asks for a different "now", so the ten-minute read cache never carries one case's days into another
  // the review: a weigh-in written to the profile reached the coach, Claude and friends with nobody asking
  it('offers the newest Garmin weigh-in, writing nothing until the rider takes it', async () => {
    await db().profile.add({ from: 0, weightKg: 78 } as never)
    account([{ day: '2026-12-10', data: { weightKg: 76.2 } }, { day: '2026-12-11', data: { weightKg: 75.45 } }])
    expect(await weighInOffer(NOW)).toEqual({ day: '2026-12-11', weightKg: 75.5 })
    expect((await currentProfile(NOW))?.weightKg).toBe(78)
    await takeWeighIn(75.5)
    expect((await currentProfile())?.weightKg).toBe(75.5)
  })

  it('offers nothing it already matches, nothing older than a weight typed since, and not again once declined', async () => {
    account([{ day: '2026-12-11', data: { weightKg: 75 } }])
    await db().profile.add({ from: 0, weightKg: 75.04 } as never)
    expect(await weighInOffer(NOW + 1 * 86_400_000)).toBeNull()
    await db().profile.clear()
    // typed on the 12th, after the 11th's weigh-in
    await db().profile.add({ from: new Date(2026, 11, 12, 8).getTime(), weightKg: 80 } as never)
    expect(await weighInOffer(NOW + 2 * 86_400_000)).toBeNull()
    await db().profile.clear()
    expect(await weighInOffer(NOW + 3 * 86_400_000)).toEqual({ day: '2026-12-11', weightKg: 75 })
    await dismissWeighIn('2026-12-11')
    expect(await weighInOffer(NOW + 4 * 86_400_000)).toBeNull()
  })

  // the review: a weight typed on the weigh-in's own day brought the offer back
  it('lets a weight typed on the weigh-in’s day stand', async () => {
    account([{ day: '2026-12-11', data: { weightKg: 75 } }])
    await db().profile.add({ from: new Date(2026, 11, 11, 20).getTime(), weightKg: 77 } as never)
    expect(await weighInOffer(NOW + 6 * 86_400_000)).toBeNull()
  })

  it('offers nothing without Health shared', async () => {
    account([{ day: '2026-12-11', data: { weightKg: 75 } }], ['ACTIVITY_EXPORT'])
    expect(await weighInOffer(NOW + 5 * 86_400_000)).toBeNull()
  })
})
