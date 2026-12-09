// A workout sent to a friend travels as Zwift's .zwo text, the app's own
// tested export, and is read back with the importer, so whatever arrives is
// checked like any imported file before it reaches the library.
import { contentId } from '../workout/ids'
import { parseZwo, toZwo } from '../workout/io/zwo'
import type { Workout } from '../workout/model'
import { workoutIssues } from '../workout/validate'

export const GIFT_TAG = 'gift'

export interface GiftPayload {
  v: 1
  format: 'zwo'
  zwo: string
  /** Whole minutes, for the gift card before it's opened. */
  minutes: number
}

/** What goes up for a workout sent to a friend. */
export function giftPayload(w: Workout, durationS: number): GiftPayload {
  return { v: 1, format: 'zwo', zwo: toZwo(w), minutes: Math.round(durationS / 60) }
}

/** The workout in a gift, ready for the library (a new id, tagged 'gift', from `from`); null when it doesn't read as a workout. */
export function workoutFromGift(raw: unknown, name: string, from: string, now: number): Workout | null {
  if (!raw || typeof raw !== 'object') return null
  const g = raw as Partial<GiftPayload>
  if (g.v !== 1 || g.format !== 'zwo' || typeof g.zwo !== 'string' || g.zwo.length > 120_000) return null
  try {
    const w = parseZwo(g.zwo, { source: 'import', newId: () => contentId('gift', `${g.zwo}|${now}`) })
    const out: Workout = { ...w, name: name.trim().slice(0, 120) || w.name, author: from.slice(0, 60), tags: [...new Set([...w.tags, GIFT_TAG])], source: 'import', folder: 'custom' }
    delete out.planId
    return workoutIssues(out).some((i) => i.severity === 'error') ? null : out
  } catch {
    return null
  }
}

/** Gift minutes for the card, when the payload has them. */
export function giftMinutes(raw: unknown): number | null {
  const m = (raw as Partial<GiftPayload> | null)?.minutes
  return typeof m === 'number' && Number.isFinite(m) && m > 0 ? Math.round(m) : null
}
