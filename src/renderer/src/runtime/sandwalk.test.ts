import { SANDWALK_FROM_M, SANDWALK_TO_M } from '@core/nature/rustback/sandwalk'
import type { JourneyTick } from '@core/journeys/types'
import type { PlanTick } from '@core/ride/plan'
import { beforeEach, describe, expect, it } from 'vitest'
import { clearFinds, dismissFind, findsStore } from '../finds/finds'
import type { RideJourney } from '../journeys/ride'
import { liveStore } from '../stores/live'
import { rideStore } from '../stores/ride'
import { watchSandwalk } from './sandwalk'

const on = (id: string, scenery = false) => ({ course: { id }, scenery }) as unknown as RideJourney

/** Crosses the dunes at 9 m/s, two store changes a second, on uneven legs; an FTP test's effort runs until `effortTo`. */
function cross(journey: RideJourney, effortTo = 0): void {
  let s = 0
  const off = watchSandwalk({ journey, movingS: () => s })
  for (let m = SANDWALK_FROM_M - 200; m < SANDWALK_TO_M + 200; m += 4.5) {
    s += 0.5
    liveStore.setState({ cadence: Math.floor(s / 5) % 2 ? 92 : 74 })
    rideStore.setState({ plan: { journey: { courseId: journey.course.id, positionM: m, scenery: journey.scenery } as JourneyTick, effort: m < effortTo ? {} : null } as unknown as PlanTick })
  }
  off()
}

describe('watching for the sandwalk', () => {
  beforeEach(() => {
    clearFinds()
    dismissFind()
    rideStore.setState({ active: true, plan: null })
  })

  it('puts it on the ride and says so as the last of the sand goes by', () => {
    cross(on('rustback-canyon'))
    expect(findsStore.getState()).toMatchObject({ ride: ['sandwalk'], shown: { id: 'sandwalk' } })
  })

  it('waits out an FTP test’s effort before it says so', () => {
    cross(on('rustback-canyon'), Infinity)
    expect(findsStore.getState()).toMatchObject({ ride: ['sandwalk'], shown: null })
  })

  it('is only in Rustback Canyon, and never on a road just to look at', () => {
    cross(on('tuskhorn-loop'))
    cross(on('rustback-canyon', true))
    expect(findsStore.getState().ride).toEqual([])
  })
})
