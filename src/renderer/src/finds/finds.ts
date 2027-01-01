import { createStore, useStore } from 'zustand'
import type { FindId } from '@core/ride/finds'
import { CATALOG } from '@core/wardrobe'
import { isNative } from '../platform/native'
import { rideStore } from '../stores/ride'
import { track } from '../usage/track'
import { wardrobeStore } from '../wardrobe/store'

// Hidden things found on the ride being recorded (core/ride/finds.ts). `foundOnRide` puts one on the ride, which keeps
// it when it's saved and opens what it opens from there; `announceFind` then says so over the whole window, with the
// rider posing in what they found (features/finds). The two are apart so a find can count the moment it's done and be
// announced once the rider is back on the road.

/** Whether this build has hidden finds: never the iPhone app, as App Review takes no hidden features. */
export const findsShown = (): boolean => !isNative()

interface FindsState {
  /** The ride is on simulated devices: a find on it opens nothing, and says so. */
  simulated: boolean
  /** Found on this ride so far. */
  ride: readonly FindId[]
  /** The one being announced, and whether it counts (a simulated ride's doesn't). */
  shown: { id: FindId; counts: boolean } | null
}
export const findsStore = createStore<FindsState>(() => ({ simulated: false, ride: [], shown: null }))
export const useFinds = <T>(selector: (s: FindsState) => T): T => useStore(findsStore, selector)

/** Whether what a find opens is the rider's already, from an earlier ride. */
export const alreadyFound = (id: FindId): boolean => {
  const { unlocked } = wardrobeStore.getState().unlocks
  return CATALOG.some((i) => i.unlock.kind === 'find' && i.unlock.id === id && unlocked.has(i.id))
}

/** Done on the ride being recorded: kept with it when it's saved. */
export function foundOnRide(id: FindId): void {
  if (!findsShown() || !rideStore.getState().active) return
  const { ride, simulated } = findsStore.getState()
  if (ride.includes(id)) return
  findsStore.setState({ ride: [...ride, id] })
  if (!simulated && !alreadyFound(id)) track('ride.find', { find: id })
}

const announced = new Set<FindId>()
/** Says what was found on this ride, once: nothing for one that isn't on the ride or was the rider's before it. */
export function announceFind(id: FindId): void {
  if (announced.has(id) || !findsStore.getState().ride.includes(id) || alreadyFound(id)) return
  announced.add(id)
  findsStore.setState({ shown: { id, counts: !findsStore.getState().simulated } })
}
export const dismissFind = (): void => findsStore.setState({ shown: null })

/** A ride starting, saved or thrown away: nothing found on the next one yet. An announcement still up plays to its end. */
export function clearFinds(simulated = false): void {
  announced.clear()
  findsStore.setState({ ride: [], simulated })
}
