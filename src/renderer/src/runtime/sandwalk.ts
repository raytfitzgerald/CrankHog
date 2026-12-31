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
  // found and not said yet
  let due = false
  const off = rideStore.subscribe((s) => {
    const at = s.plan?.journey
    const movingS = o.movingS()
    if (!at || at.scenery || Math.floor(movingS) === Math.floor(lastS)) return
    lastS = movingS
    const was = walk.state
    walk.update(at.positionM, movingS, liveStore.getState().cadence)
    sandwalkNow.state = walk.state
    sandwalkNow.near = walk.near
    if (walk.state === 'riding' && was !== 'riding') {
      foundOnRide('sandwalk')
      due = true
    }
    // said once they're back on the road, where they're seen to leave it; and a test's effort is never talked over
    const carried = sandwalkNow.drawn && (walk.state === 'riding' || walk.state === 'landing')
    if (due && !carried && !s.plan?.effort) {
      due = false
      announceFind('sandwalk')
    }
  })
  return () => {
    off()
    sandwalkNow.state = 'away'
    sandwalkNow.near = 0
  }
}
