// The rider's planned training, mirrored into a Google calendar CrankHog
// owns. Each sync sends every planned entry from the window on, and main makes
// the Google calendar match it, whatever happened in between (moves, renames,
// removals, a plan re-laid, changes made offline). No log of changes is kept,
// so none can be lost.
//
// An entry's day goes both ways. Each event remembers the day CrankHog last
// gave it, so an event on another day was moved in Google, and an entry on
// another day was moved here. A move in Google comes back to CrankHog's
// calendar; moved in both, CrankHog's day wins. Everything else about an
// event (its name, its text, whether it's there at all) follows CrankHog.
//
// Days are local calendar dates ("2026-11-18") and the events are all-day,
// so a session stays on its day across time zones.
import { addDays, dateKeyToMs, type DateKey } from '../workout/schedule'

/** One planned entry as an all-day event. `key` is the calendar entry's id. */
export interface MirrorEvent {
  key: string
  date: DateKey
  title: string
  description: string
}

/** An event found in the mirrored calendar: one CrankHog put there carries its entry's key and fingerprint. */
export interface MirroredEvent {
  eventId: string
  date: DateKey
  key: string | null
  fingerprint: string | null
  /** The day CrankHog last put it on. None on an event from before this was kept. */
  day: DateKey | null
  /** Google's version of the event, so a write never goes over a change made since it was read. */
  etag?: string
  /** Its start and end in the rider's own time ("2026-11-18T18:00:00"), once they gave it a time of day in Google. */
  times?: EventTimes
}

export interface EventTimes {
  start: string
  end: string
}

/** An entry whose event was moved to another day in Google. */
export interface MirrorMove {
  key: string
  from: DateKey
  to: DateKey
}

export interface MirrorDiff {
  insert: MirrorEvent[]
  update: { have: MirroredEvent; event: MirrorEvent }[]
  delete: string[]
  /** Moves made in Google, for CrankHog's calendar to follow. Their events are left alone until it has. */
  moved: MirrorMove[]
}

/** How far back the mirror reaches: older events are left as they are, so the past isn't rewritten. */
export const MIRROR_PAST_DAYS = 30

export function mirrorWindowStart(today: DateKey): DateKey {
  return addDays(today, -MIRROR_PAST_DAYS)
}

/**
 * The event id CrankHog asks Google for, from the entry's key. Google takes
 * 5 to 1024 characters of base32hex (a-v, 0-9); each UTF-16 unit as four hex
 * digits stays inside that, and the same entry always gets the same id, so a
 * retried insert can't make a duplicate.
 */
export function googleEventId(key: string): string {
  let hex = ''
  for (let i = 0; i < key.length; i++) hex += key.charCodeAt(i).toString(16).padStart(4, '0')
  return `ch${hex}`
}

/** A short hash of what the event shows (FNV-1a), stored with it so an unchanged event costs nothing. */
export function fingerprint(e: MirrorEvent): string {
  const s = `${e.date}\u0000${e.title}\u0000${e.description}`
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(36)
}

/** The exclusive end day of an all-day event on `date`. */
export const allDayEnd = (date: DateKey): DateKey => addDays(date, 1)

/** An event's times on another day: the same time of day, for as long. */
export function timesOn(times: EventTimes, date: DateKey): EventTimes {
  const day = (t: string) => t.slice(0, 10)
  const nights = Math.round((dateKeyToMs(day(times.end)) - dateKeyToMs(day(times.start))) / 86_400_000)
  return { start: date + times.start.slice(10), end: addDays(date, nights) + times.end.slice(10) }
}

/**
 * What to change in the mirrored calendar so it shows `desired`.
 * - Only events CrankHog put there (they carry a key) are touched, so
 *   anything the rider adds to the calendar themselves stays.
 * - Events before `windowStart` are left alone, and so are desired entries
 *   before it.
 * - An event moved in Google since CrankHog last wrote it is a move to follow,
 *   unless its entry moved here too, or is in `hold` (CrankHog couldn't follow).
 * - Otherwise an event is rewritten when its fingerprint or its day differs.
 * - A second event for the same key goes: a leftover, or a copy made in Google.
 *   The one under CrankHog's own id is kept.
 */
export function diffMirror(desired: readonly MirrorEvent[], actual: readonly MirroredEvent[], windowStart: DateKey, hold: ReadonlySet<string> = new Set()): MirrorDiff {
  const out: MirrorDiff = { insert: [], update: [], delete: [], moved: [] }
  const ours = new Map<string, MirroredEvent>()
  for (const a of actual) {
    if (a.key === null || a.date < windowStart) continue
    const other = ours.get(a.key)
    const keep = !other || a.eventId === googleEventId(a.key)
    if (other) out.delete.push(keep ? other.eventId : a.eventId)
    if (keep) ours.set(a.key, a)
  }
  const wanted = new Set<string>()
  for (const e of desired) {
    if (e.date < windowStart || wanted.has(e.key)) continue
    wanted.add(e.key)
    const have = ours.get(e.key)
    if (!have) out.insert.push(e)
    else if (have.date !== e.date && have.day === e.date && !hold.has(e.key)) out.moved.push({ key: e.key, from: e.date, to: have.date })
    else if (have.fingerprint !== fingerprint(e) || have.date !== e.date || have.day !== e.date) out.update.push({ have, event: e })
  }
  for (const [key, a] of ours) if (!wanted.has(key)) out.delete.push(a.eventId)
  return out
}
