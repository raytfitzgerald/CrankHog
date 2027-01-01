// The ride over the lava on Cindermaw Island (core/nature/lava-walk.ts): watches the ride for the hold beside the
// lake, says when the bike is over the lava, and has the find announced once it's back on the road. The 3D view reads
// `lavaWalk` to draw it (features/journeys/nature/cindermaw/lava-ride.ts); nothing here changes the ride.
import { LAVA_ROUTE, ON_ROAD, stepWalk, WALK_BACK_M, type Walk } from '@core/nature'
import type { JourneyTick } from '@core/journeys/types'
import { announceFind, findsShown, foundOnRide } from '../finds/finds'
import { liveStore } from '../stores/live'
import { rideStore } from '../stores/ride'

let walk: Walk = ON_ROAD
/** The hold and the walk now: ON_ROAD whenever there's nothing going on. */
export const lavaWalk = (): Walk => walk

/** Starts watching a ride about to start. The answer stops it. */
export function trackLavaWalk(o: { ftpW: number; movingS: () => number }): () => void {
  walk = ON_ROAD
  if (!findsShown() || o.ftpW <= 0) return () => {}
  let last: JourneyTick | null = null
  let lastS = 0
  const off = rideStore.subscribe((s) => {
    const at = s.plan?.journey ?? null
    if (!at || at === last || at.courseId !== LAVA_ROUTE || at.reversed) return
    last = at
    const now = o.movingS()
    const dtS = Math.min(2, Math.max(0, now - lastS))
    lastS = now
    const w = liveStore.getState().power3s
    const was = walk
    walk = stepWalk(walk, { m: at.positionM, lapM: at.lengthM, dtS, share: w === null ? null : w / o.ftpW })
    if (was.turnM === null && walk.turnM !== null) foundOnRide('lavawalk')
    if (was.turnM !== null && walk.turnM === null && at.positionM % at.lengthM >= WALK_BACK_M) announceFind('lavawalk')
  })
  return () => {
    off()
    walk = ON_ROAD
  }
}
