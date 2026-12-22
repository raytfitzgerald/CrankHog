// A live bout on the bike is a ride: the app records it like a free ride (so it's saved, banks moves, heals the team and
// can turn up a wild pet like any other), and its plan has the trainer hold what the bout asks (core/battles/live.ts
// liveDesired), set by the bout screen as each phase comes. Only a ride this starts is driven: a rider already riding
// something keeps it, and the bout judges their power as it comes.

import type { LiveDesired } from '@core/battles/live'
import { IDLE_TICK, type PlanTick, type RidePlan } from '@core/ride/plan'
import { getRuntime } from '../runtime/composition'
import { rideStore } from '../stores/ride'

let target: LiveDesired | null = null
let label: string | null = null
let mine: string | null = null

/** A free ride whose trainer follows the bout. */
export function boutRidePlan(name: string): RidePlan {
  return {
    kind: 'free',
    name,
    tick: (): PlanTick => ({
      ...IDLE_TICK,
      desired: target,
      targetW: target?.mode === 'erg' ? target.watts : null,
      segmentLabel: label,
    }),
  }
}

/** Whether a ride is recording now that this bout started (and so drives). */
export function boutRideOn(): boolean {
  return mine !== null && rideStore.getState().active && rideStore.getState().rideId === mine
}

/** Starts the bout's ride, unless something is already recording. True when the bout drives the trainer. */
export async function startBoutRide(name: string): Promise<boolean> {
  if (rideStore.getState().active) return boutRideOn()
  target = null
  label = null
  await getRuntime().rides.start({ plan: boutRidePlan(name) })
  mine = rideStore.getState().rideId
  return boutRideOn()
}

/** What the trainer holds now, or null to leave it where it is (the rider turned it off). */
export function setBoutTarget(next: LiveDesired | null, words: string | null = null): void {
  target = next
  label = words
}

let holds = 0

/**
 * The bout screen holds its ride while it's open: the first hold starts it, and the last let go saves it a moment later
 * (so a screen that's drawn again, as React does in development, doesn't end one ride and start another).
 */
export function holdBoutRide(name: string, onStarted: (driving: boolean) => void, onError: (e: unknown) => void): () => void {
  holds++
  if (holds === 1 && !boutRideOn()) startBoutRide(name).then(onStarted, onError)
  else onStarted(boutRideOn())
  return () => {
    holds--
    setTimeout(() => {
      if (holds === 0) void finishBoutRide().catch(onError)
    }, 1000)
  }
}

/** Ends and saves the bout's ride, if this bout started the one recording. */
export async function finishBoutRide(): Promise<void> {
  const on = boutRideOn()
  mine = null
  target = null
  label = null
  if (on) await getRuntime().rides.finish()
}
