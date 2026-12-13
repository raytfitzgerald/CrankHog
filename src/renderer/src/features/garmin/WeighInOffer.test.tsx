import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CrankHogBridge } from '@shared/ipc/contract'
import { currentProfile } from '../../db/athlete-repo'
import { db } from '../../db/db'
import { WeighInOffer } from './WeighInOffer'

const invoke = vi.fn()

beforeEach(async () => {
  await db().delete()
  await db().open()
  await db().profile.add({ from: 0, weightKg: 80 } as never)
  invoke.mockReset()
  invoke.mockImplementation(async (_channel: string, req: { op: string }) => {
    if (req.op === 'status') return { ok: true, data: { connected: true, permissions: ['HEALTH_EXPORT'], connectedAt: 0 } }
    if (req.op === 'health') return { ok: true, data: [{ day: '2026-12-11', data: { weightKg: 76 } }] }
    return { ok: false, error: 'no' }
  })
  window.crankhog = { invoke, on: () => () => undefined, send: () => undefined } as unknown as CrankHogBridge
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('WeighInOffer', () => {
  // the review: Home and Fitness didn't share a "Not now" until the app was reloaded
  it('says what taking it means, and a "Not now" on one takes it off both', async () => {
    render(
      <>
        <div data-testid="home"><WeighInOffer /></div>
        <div data-testid="fitness"><WeighInOffer /></div>
      </>,
    )
    await waitFor(() => expect(screen.getAllByTestId('weigh-in-offer')).toHaveLength(2))
    expect(screen.getAllByTestId('weigh-in-offer')[0]!.textContent).toContain('counts like a weight you type: your W/kg, your coach')
    fireEvent.click(screen.getAllByTestId('weigh-in-not-now')[0]!)
    await waitFor(() => expect(screen.queryAllByTestId('weigh-in-offer')).toHaveLength(0))
    expect((await currentProfile())?.weightKg).toBe(80)
  })

  // the review: a failed save was swallowed
  it('says so when the weight didn’t save, and keeps the offer', async () => {
    vi.spyOn(db().profile, 'add').mockRejectedValueOnce(new Error('disk full'))
    render(<WeighInOffer />)
    await waitFor(() => screen.getByTestId('weigh-in-use'))
    fireEvent.click(screen.getByTestId('weigh-in-use'))
    await waitFor(() => screen.getByTestId('weigh-in-failed'))
    expect(screen.getByTestId('weigh-in-offer')).toBeTruthy()
    expect((await currentProfile())?.weightKg).toBe(80)
    fireEvent.click(screen.getByTestId('weigh-in-use'))
    await waitFor(() => screen.getByTestId('weigh-in-done'))
    expect((await currentProfile())?.weightKg).toBe(76)
  })
})
