// Road on a free ride (December 2026, Ray's decision): on a journey the ride
// really rides, the trainer gets the road's grade under the dot, so the rider
// feels its climbs and descents (src/core/journeys/layer.ts). A free ride on a
// journey starts in Road; a rider who picks another mode keeps it, while the
// app runs, until they pick Road again (the other modes are remembered by the
// trainer controller, as before). Never offered on scenery or with no journey.
import { createStore, useStore } from 'zustand'
import type { JourneyPrefs } from '@shared/settings'
import type { JourneyChoice } from './choice'
import { defaultChoice } from './ride'

/** The rider's last pick on a journey: Road (true), another mode (false), or none yet (null, which is Road). */
export const freeRideRoadStore = createStore<{ road: boolean | null }>(() => ({ road: null }))

export const chooseRoad = (road: boolean) => freeRideRoadStore.setState({ road })
/** Whether a free ride on a journey rides in Road (asked by the free ride's plan every tick). */
export const wantsRoad = (): boolean => freeRideRoadStore.getState().road !== false
export const useWantsRoad = (): boolean => useStore(freeRideRoadStore, (s) => s.road !== false)

/** Whether the next ride, not started yet, goes on a journey it really rides: Journeys on, and somewhere chosen. */
export function nextRideOnJourney(prefs: JourneyPrefs, choice: JourneyChoice | null): boolean {
  return prefs.enabled && (choice ?? defaultChoice(prefs)).kind !== 'none'
}
