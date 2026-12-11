// "On CrankHog" and "Active 2 h ago" for friends (*_on_crankhog.sql). A rider's
// device stamps `profiles.seen_at` while they're really using the app: on
// screen and touched lately, or a ride recording. Like the riding stamp
// (riding.ts) it's only ever a moment: a closed app, a Mac asleep or a lost
// connection just lets it age, from "On CrankHog" to "Active 12 min ago".

import { ridingNow } from './riding'

/** How often an app in use renews its stamp (the database takes one a minute at most). */
export const SEEN_BEAT_MS = 2 * 60_000
/** A stamp this fresh reads "On CrankHog": a beat, a missed one, and the minute a friend's list can lag while open. */
export const ON_NOW_MS = 5 * 60_000
/** On screen with no click, tap, key or scroll for this long, nobody's there: no stamp. */
export const IDLE_INPUT_MS = 10 * 60_000
/** Older than this, nothing is said. */
export const SEEN_SAID_MS = 7 * 86_400_000

export interface InUse {
  /** A ride is recording (riding, paused or waiting for the first stroke). */
  recording: boolean
  /** The window is up and the page visible. */
  onScreen: boolean
  /** When the rider last clicked, tapped, typed or scrolled. */
  lastInput: number
}

/** Is the rider using CrankHog now? Riding always counts; otherwise it has to be on screen and touched lately. */
export const inUse = (s: InUse, now: number): boolean => s.recording || (s.onScreen && now - s.lastInput < IDLE_INPUT_MS)

/** What this device last told the database: stamped (`on`) or cleared, and when. */
export interface SeenTold {
  on: boolean
  at: number
}

/**
 * What to tell the database now: true stamps, false clears, null says nothing.
 * In use, it stamps at once and then every beat; not in use, the stamp ages.
 * Turned off, it clears once (another device may have stamped before the
 * switch reached it), then says nothing.
 */
export function seenBeat(told: SeenTold | null, show: boolean, using: boolean, now: number): boolean | null {
  if (!show) return told === null || told.on ? false : null
  if (!using) return null
  return !told?.on || now - told.at >= SEEN_BEAT_MS ? true : null
}

export type Presence = { kind: 'riding' } | { kind: 'on' } | { kind: 'seen'; words: string }

/**
 * A friend's presence from their two stamps: riding, on CrankHog, or when they
 * were last; null when there's nothing to say (no stamp, over a week, or a
 * clock so far out it can't be read).
 */
export function presenceOf(ridingAt: number | null, seenAt: number | null, now: number): Presence | null {
  if (ridingNow(ridingAt, now)) return { kind: 'riding' }
  if (seenAt === null) return null
  const age = now - seenAt
  // a stamp from a clock running ahead counts only by as much as the window
  if (age < -ON_NOW_MS || age >= SEEN_SAID_MS) return null
  if (age < ON_NOW_MS) return { kind: 'on' }
  return { kind: 'seen', words: activeAgo(age) }
}

/** "Active 20 min ago", "Active 3 h ago", "Active 1 day ago", "Active 4 days ago": whole 24-hour days, not calendar ones. */
export function activeAgo(ageMs: number): string {
  const min = Math.floor(ageMs / 60_000)
  if (min < 60) return `Active ${Math.max(ON_NOW_MS / 60_000, min)} min ago`
  const h = Math.floor(min / 60)
  if (h < 24) return `Active ${h} h ago`
  const d = Math.floor(h / 24)
  return d === 1 ? 'Active 1 day ago' : `Active ${d} days ago`
}

/** What the presence says in words, for a list or a profile. */
export const presenceWords = (p: Presence): string => (p.kind === 'riding' ? 'Riding now' : p.kind === 'on' ? 'On CrankHog' : p.words)
