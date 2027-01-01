import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { JourneyTick } from '@core/journeys/types'
import { WALK_BACK_M, WALK_FROM_M, WALK_HOLD_S } from '@core/nature/lava-walk'
import type { PlanTick } from '@core/ride/plan'
import { clearFinds, dismissFind, findsStore } from '../finds/finds'
import { liveStore } from '../stores/live'
import { rideStore } from '../stores/ride'
import { lavaWalk, trackLavaWalk } from './lava-walk'

const LAP_M = 36_700
let clock = 0
let stop = (): void => {}

/** Rides the island at 8 m/s from `from` to `to`, metres round the lap, at `watts`. */
function ride(from: number, to: number, watts: number | null, over: Partial<JourneyTick> = {}): void {
  liveStore.setState({ power3s: watts })
  for (let m = from; m < to; m += 8) {
    clock++
    const journey = { courseId: 'cindermaw-island', positionM: m, lengthM: LAP_M, rideM: m, startM: 0, reversed: false, scenery: false, ...over } as JourneyTick
    rideStore.setState({ plan: { journey } as PlanTick })
  }
}

beforeEach(() => {
  clock = 0
  dismissFind()
  clearFinds(false)
  rideStore.setState({ plan: null, active: true })
  stop = trackLavaWalk({ ftpW: 200, movingS: () => clock })
})
afterEach(() => stop())

describe('trackLavaWalk', () => {
  it('leaves the road once FTP has been held beside the lake, and has it announced back on the road', () => {
    ride(WALK_FROM_M + 5, WALK_FROM_M + 8 * WALK_HOLD_S + 420, 205)
    expect(lavaWalk().turnM).not.toBeNull()
    expect(findsStore.getState().ride).toEqual(['lavawalk'])
    // easing off over the lava is fine, and nothing's said until the road's back under the wheels
    ride(WALK_FROM_M + 600, WALK_BACK_M - 8, 90)
    expect(lavaWalk().turnM).not.toBeNull()
    expect(findsStore.getState().shown).toBeNull()
    ride(WALK_BACK_M - 4, WALK_BACK_M + 40, 90)
    expect(lavaWalk().turnM).toBeNull()
    expect(findsStore.getState().shown?.id).toBe('lavawalk')
  })

  it('stays on the road under FTP, with no power, elsewhere, backwards or on another course', () => {
    ride(WALK_FROM_M, WALK_BACK_M + 40, 190)
    ride(WALK_FROM_M, WALK_BACK_M + 40, null)
    ride(5000, 6500, 300)
    ride(WALK_FROM_M, WALK_BACK_M + 40, 300, { reversed: true })
    ride(WALK_FROM_M, WALK_BACK_M + 40, 300, { courseId: 'tuskhorn-loop' })
    expect(lavaWalk().turnM).toBeNull()
    expect(findsStore.getState()).toMatchObject({ ride: [], shown: null })
  })

  it('takes a later lap over it too', () => {
    ride(LAP_M + WALK_FROM_M, LAP_M + WALK_BACK_M + 40, 210)
    expect(findsStore.getState()).toMatchObject({ ride: ['lavawalk'], shown: { id: 'lavawalk', counts: true } })
  })
})
