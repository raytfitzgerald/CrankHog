// Watches a ride in Rustback Canyon for the sandwalk (core/nature/rustback/sandwalk.ts), the hidden thing to find there:
// a reading a second from the ride store, never work in the ride's own tick.
import { Sandwalk } from '@core/nature/rustback/sandwalk'
import { sandwalkNow } from '../finds/sandwalk-now'
import { announceFind, findsShown, foundOnRide } from '../finds/finds'
import type { RideJourney } from '../journeys/ride'
import { liveStore } from '../stores/live'
import { rideStore } from '../stores/ride'

/** Starts watching; the function it gives stops it. Nothing on another road, with Journeys off, or on the iPhone. */
export function watchSandwalk(o: { journey: RideJourney | null; movingS: () => number }): () => void {
  if (!findsShown() || !o.journey || o.journey.scenery || o.journey.course.id !== 'rustback-canyon') return () => undefined
  const walk = new Sandwalk()
  let lastS = -1
  let made = false
  const off = rideStore.subscribe((s) => {
    const at = s.plan?.journey
    const movingS = o.movingS()
    if (!at || at.scenery || Math.floor(movingS) === Math.floor(lastS)) return
    lastS = movingS
    if (walk.update(at.positionM, movingS, liveStore.getState().cadence)) {
      foundOnRide('sandwalk')
      made = true
    }
    sandwalkNow.state = walk.state
    sandwalkNow.near = walk.near
    // a test's effort is never talked over: it's said once that's done
    if (made && !s.plan?.effort) {
      made = false
      announceFind('sandwalk')
    }
  })
  return () => {
    off()
    sandwalkNow.state = 'away'
    sandwalkNow.near = 0
  }
}
