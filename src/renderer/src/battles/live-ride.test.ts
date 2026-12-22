import { describe, expect, it, vi } from 'vitest'
import { IDLE_TICK } from '@core/ride/plan'

vi.mock('../runtime/composition', () => ({ getRuntime: () => ({ rides: { start: vi.fn(), finish: vi.fn() } }) }))
vi.mock('../stores/ride', () => ({ rideStore: { getState: () => ({ active: false, rideId: null }) } }))
const { boutRidePlan, setBoutTarget } = await import('./live-ride')

describe('the ride a live bout records', () => {
  it('has the trainer hold what the bout asks, and nothing when the rider turned it off', () => {
    const plan = boutRidePlan('Live bout with Sam')
    expect(plan.kind).toBe('free')
    setBoutTarget({ mode: 'erg', watts: 260 }, 'Snap')
    const tick = plan.tick({} as never)
    expect(tick.desired).toEqual({ mode: 'erg', watts: 260 })
    expect(tick.targetW).toBe(260)
    expect(tick.segmentLabel).toBe('Snap')
    setBoutTarget(null)
    expect(plan.tick({} as never)).toEqual(IDLE_TICK)
  })
})
