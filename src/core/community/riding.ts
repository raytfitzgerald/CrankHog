// "Riding now" on a friend's profile and the Friends list. The rider's device
// stamps `profiles.riding_at` while they pedal and clears it when they stop;
// readers trust a stamp only while it's fresh. A stamp is only ever a moment,
// never "on until cleared": an app quit mid-ride, a Mac asleep on the trainer or
// a lost connection would otherwise leave the dot on for hours.

/** How often a ride being pedalled renews its stamp. */
export const RIDING_BEAT_MS = 5 * 60_000
/** Stopped pedalling this long (paused, or started and never pedalled) clears the stamp. */
export const RIDING_IDLE_MS = 3 * 60_000
/**
 * How long readers trust a stamp: a beat, plus the 15 minutes a reader's
 * friends list can go between refreshes, plus slack. A ride that ends properly
 * clears it at once; this only bounds a ride that couldn't say so.
 */
export const RIDING_STALE_MS = 25 * 60_000

/** Is a friend riding, from their stamp? A stamp from a clock running ahead counts only by as much as the window. */
export function ridingNow(ridingAt: number | null, now: number): boolean {
  if (ridingAt === null) return false
  const age = now - ridingAt
  return age < RIDING_STALE_MS && age > -RIDING_STALE_MS
}

/** What this device last told friends: riding (`on`) or not, and when. */
export interface RidingTold {
  on: boolean
  at: number
}

export interface RidingNowState {
  /** A ride is recording (riding, paused, or waiting for the first stroke). */
  recording: boolean
  /** The ride's clock is running: the rider is pedalling. */
  pedalling: boolean
  /** When pedalling last stopped (or the ride started without it); null while pedalling. */
  idleSince: number | null
}

/**
 * What to tell friends now: true stamps "riding", false clears it, null says
 * nothing. Pedalling stamps at once and then every beat; a ride that ends
 * clears it; one left paused clears it after RIDING_IDLE_MS.
 */
export function ridingBeat(told: RidingTold | null, ride: RidingNowState, now: number): boolean | null {
  if (ride.recording && ride.pedalling) return !told?.on || now - told.at >= RIDING_BEAT_MS ? true : null
  if (!told?.on) return null
  if (!ride.recording) return false
  return ride.idleSince !== null && now - ride.idleSince >= RIDING_IDLE_MS ? false : null
}
