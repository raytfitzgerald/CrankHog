import { SANDWALK_FROM_M, SANDWALK_TO_M } from '@core/nature/rustback/sandwalk'
import type { JourneyTick } from '@core/journeys/types'
import type { PlanTick } from '@core/ride/plan'
import { beforeEach, describe, expect, it } from 'vitest'
import { clearFinds, dismissFind, findsStore } from '../finds/finds'
import type { RideJourney } from '../journeys/ride'
import { sandwalkNow } from '../finds/sandwalk-now'
import { liveStore } from '../stores/live'
import { rideStore } from '../stores/ride'
import { watchSandwalk } from './sandwalk'

const on = (id: string, scenery = false) => ({ course: { id }, scenery }) as unknown as RideJourney

/** Crosses the dunes at 9 m/s, two store changes a second, on uneven legs; an FTP test's effort runs until `effortTo`. What was on screen in each state. */
function cross(journey: RideJourney, effortTo = 0): Record<string, string | null> {
  const shown: Record<string, string | null> = {}
  let s = 0
  const off = watchSandwalk({ journey, movingS: () => s })
  for (let m = SANDWALK_FROM_M - 200; m < SANDWALK_TO_M + 200; m += 4.5) {
    s += 0.5
    liveStore.setState({ cadence: Math.floor(s / 5) % 2 ? 92 : 74 })
    rideStore.setState({ plan: { journey: { courseId: journey.course.id, positionM: m, scenery: journey.scenery } as JourneyTick, effort: m < effortTo ? {} : null } as unknown as PlanTick })
    shown[sandwalkNow.state] ??= findsStore.getState().shown?.id ?? null
  }
  off()
  return shown
}

describe('watching for the sandwalk', () => {
  beforeEach(() => {
    clearFinds()
    dismissFind()
    sandwalkNow.drawn = false
    rideStore.setState({ active: true, plan: null })
  })

  it('says so as it comes, where no view shows them riding it', () => {
    expect(cross(on('rustback-canyon'))).toMatchObject({ crossing: null, riding: 'sandwalk' })
    expect(findsStore.getState()).toMatchObject({ ride: ['sandwalk'], shown: { id: 'sandwalk' } })
  })

  it('says so once they’re back on the road, where one does', () => {
    sandwalkNow.drawn = true
    expect(cross(on('rustback-canyon'))).toMatchObject({ riding: null, landing: null, ridden: 'sandwalk' })
    expect(findsStore.getState().ride).toEqual(['sandwalk'])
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
