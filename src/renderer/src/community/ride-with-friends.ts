// Ride with friends (core/community/ride-with-friends.ts): while a ride records, every BEAT_MS this device says the
// rider is out (their watts as Settings → Community allows, paused or not) and hears which friends are out too; the
// Pixel Road and the 3D view draw them beside the rider in their own looks, from their avatar cards, read once a ride
// (features/pixel-road/use-pixel-loop.ts, FriendTags.tsx, features/journeys/TileMap.tsx), and the ride screen lists
// them (features/ride/RidingWithFriends.tsx). Each ride has a box, ticked unless the rider unticks it: on the
// Ride page before it starts, and by the list while it goes on. A ride's end ticks it again for the next one.
import { createStore, useStore } from 'zustand'
import { agreedToTerms } from '@core/community/safety'
import { BEAT_MS, FRESH_MS, beatWatts, keepOrder, ridesWithFriends, type LiveFriend } from '@core/community/ride-with-friends'
import type { Look } from '@core/wardrobe'
import { friendLook } from '../wardrobe/friend-look'
import { cloudStore } from '../cloud/runtime'
import { liveStore } from '../stores/live'
import { rideStore } from '../stores/ride'
import { settingsStore } from '../stores/settings'
import { community } from './client'

export interface RideWithFriendsState {
  /** This ride's box (or the next ride's, between rides): ticked unless the rider unticks it. */
  withFriends: boolean
  /** Whether this ride is out to friends now (the box, the switches, signed in, a ride recording). */
  out: boolean
  /** The ride the friends below were heard on. */
  rideId: string | null
  /** Friends out riding now, in the order they keep on the road. */
  friends: LiveFriend[]
  /** Each friend's look, from their avatar card, once it's in: a friend is drawn only then. */
  looks: Readonly<Record<string, Look>>
}

export const rideWithFriendsStore = createStore<RideWithFriendsState>(() => ({ withFriends: true, out: false, rideId: null, friends: [], looks: {} }))

export function useRideWithFriends<T>(selector: (s: RideWithFriendsState) => T): T {
  return useStore(rideWithFriendsStore, selector)
}

/** Ticks or unticks this ride's box (or the next ride's). */
export function setWithFriends(on: boolean): void {
  if (rideWithFriendsStore.getState().withFriends !== on) rideWithFriendsStore.setState({ withFriends: on })
  wake?.()
}

/** The friends out with this ride, for code outside React (the Pixel Road's and the 3D view's frame loops). */
export function friendsOutWith(rideId: string | null): readonly LiveFriend[] {
  const s = rideWithFriendsStore.getState()
  return s.out && rideId !== null && s.rideId === rideId ? s.friends : NONE
}

/** A friend's look, once their avatar card is in (null until then: they aren't drawn yet). */
export const friendLookOf = (userId: string): Look | null => rideWithFriendsStore.getState().looks[userId] ?? null

const NONE: readonly LiveFriend[] = []

// avatar cards asked for on this ride, so each is read once a ride (an outfit changed since shows on the next)
const asked = new Set<string>()
let askedFor: string | null = null

/** Reads the avatar cards of friends not asked about yet on this ride; one that can't be read rides in the default look. */
function readLooks(rideId: string, friends: readonly LiveFriend[]): void {
  if (askedFor !== rideId) {
    askedFor = rideId
    asked.clear()
    rideWithFriendsStore.setState({ looks: {} })
  }
  for (const f of friends) {
    if (asked.has(f.userId)) continue
    asked.add(f.userId)
    const keep = (look: Look) => {
      if (askedFor !== rideId) return
      rideWithFriendsStore.setState((s) => ({ looks: { ...s.looks, [f.userId]: look } }))
    }
    community
      .riderAvatar(f.userId)
      .then((card) => keep(friendLook(card)))
      .catch(() => keep(friendLook(null)))
  }
}

let wake: (() => void) | null = null

/** Starts beating while rides record (main.tsx). Simulated rides go out only in a development build. */
export function startRideWithFriends(opts: { simulated: boolean }): void {
  // one call at a time: a slow beat is never overtaken by the next, nor by "not any more"
  let busy = false
  let told = false
  let heardAt = 0
  let timer: ReturnType<typeof setTimeout> | null = null

  const want = (): boolean => {
    const r = rideStore.getState()
    const c = settingsStore.getState().community
    return (
      r.active &&
      !r.saving &&
      r.snapshot?.state !== 'finished' &&
      ridesWithFriends({
        signedIn: cloudStore.getState().status.signedIn,
        prefs: c.rideWithFriends,
        shareRides: c.shareRides,
        sharingPaused: c.sharingPaused,
        termsAgreed: agreedToTerms(c),
        thisRide: rideWithFriendsStore.getState().withFriends,
        simulated: opts.simulated,
        devBuild: import.meta.env.DEV,
      })
    )
  }

  const clear = () => {
    const s = rideWithFriendsStore.getState()
    if (s.out || s.friends.length > 0) rideWithFriendsStore.setState({ out: false, friends: [] })
  }

  const beat = async () => {
    if (busy) return
    const on = want()
    // signed out, there's no saying so: the database stops counting the ride within FRESH_MS anyway
    if (!on && told && !cloudStore.getState().status.signedIn) told = false
    if (!on && !told) {
      clear()
      return
    }
    busy = true
    const rideId = rideStore.getState().rideId
    try {
      if (on) {
        const live = liveStore.getState()
        const paused = rideStore.getState().snapshot?.state !== 'riding'
        const watts = paused ? null : beatWatts(settingsStore.getState().community.rideWithFriends, live.power3s ?? live.power)
        const heard = await community.rideWithFriends(true, watts, paused)
        told = true
        heardAt = Date.now()
        // the ride may have ended, or the box been unticked, while it was asked
        if (want() && rideStore.getState().rideId === rideId) {
          const prev = rideWithFriendsStore.getState()
          const order = prev.rideId === rideId ? prev.friends.map((g) => g.userId) : []
          const friends = keepOrder(order, heard)
          rideWithFriendsStore.setState({ out: true, rideId, friends })
          if (rideId) readLooks(rideId, friends)
        }
      } else {
        clear()
        await community.rideWithFriends(false, null, false)
        told = false
      }
    } catch {
      // no answer: friends last heard stay until they'd have gone anyway
      if (Date.now() - heardAt > FRESH_MS) clear()
    } finally {
      busy = false
    }
  }

  const schedule = () => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      timer = null
      void beat().finally(schedule)
    }, BEAT_MS)
  }
  wake = () => void beat()

  rideStore.subscribe((s, prev) => {
    if (s.active === prev.active && s.saving === prev.saving && s.rideId === prev.rideId) return
    // a ride over (or thrown away) ticks the box for the next one
    if (!s.active && prev.active) rideWithFriendsStore.setState({ withFriends: true })
    void beat()
  })
  settingsStore.subscribe((s, prev) => {
    if (s.community !== prev.community) void beat()
  })
  cloudStore.subscribe((s, prev) => {
    if (s.status.signedIn !== prev.status.signedIn) void beat()
  })
  schedule()
}
