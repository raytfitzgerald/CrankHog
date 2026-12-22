// The live hall (pet-battles step 8): friends standing in it right now, from pet_hall_now
// (supabase/migrations/*_pet_hall.sql), each on a spot of their own on the hall's floor, to walk up to and challenge.
import { tileAt } from '../../campaign/world/map'
import type { Dir } from '../../campaign/world/types'
import { TURN_CLOCKS, type BoutRow } from '../match'
import type { HubPerson } from './town'
import { HUB } from './town'

/** Say you're here this often while in the hall; the database counts a stamp over 45 s old as gone. */
export const HALL_BEAT_MS = 20_000
/** Read who's here this often while in the hall. */
export const HALL_READ_MS = 5_000
/** Looks for friends, by the renderer's id: `guest.0` to `guest.7`. */
export const GUEST_LOOKS = 8

export interface HallFriend {
  readonly userId: string
  readonly at: number
}

/** pet_hall_now's rows, read with care. */
export function readHallRows(value: unknown): HallFriend[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((r: unknown) => {
    const x = r as Record<string, unknown> | null
    if (!x || typeof x.user_id !== 'string') return []
    const at = typeof x.at === 'string' ? Date.parse(x.at) : typeof x.at === 'number' ? x.at : NaN
    return Number.isFinite(at) ? [{ userId: x.user_id, at }] : []
  })
}

/** Where friends stand, in order: round the edges and the benches, never in the way from the door to the desk. */
export const HALL_SPOTS: readonly (readonly [number, number, Dir])[] = [
  [3, 4, 'right'],
  [13, 4, 'left'],
  [2, 8, 'right'],
  [14, 8, 'left'],
  [5, 5, 'down'],
  [11, 5, 'down'],
  [4, 8, 'up'],
  [12, 8, 'up'],
  [2, 4, 'down'],
  [14, 4, 'down'],
]

/** A stable look for a rider, from their id. */
export function guestLook(userId: string): string {
  let h = 0
  for (let i = 0; i < userId.length; i++) h = (h * 31 + userId.charCodeAt(i)) >>> 0
  return `guest.${h % GUEST_LOOKS}`
}

/**
 * The friends in the hall as people on its floor, placed in order of their ids so the same friends always stand in
 * the same spots. As many as there are spots; the rest are still listed at the desk.
 */
export function hallGuests(friends: readonly HallFriend[], nameOf: (userId: string) => string): HubPerson[] {
  const byId = [...friends].sort((a, b) => a.userId.localeCompare(b.userId))
  return byId.slice(0, HALL_SPOTS.length).map((f, i) => {
    const [x, y, dir] = HALL_SPOTS[i]!
    const name = nameOf(f.userId)
    return { id: `friend:${f.userId}`, who: guestLook(f.userId), name, x, y, dir, says: `${name} is here for a bout.`, action: { k: 'friend', userId: f.userId } }
  })
}

/** Every spot is floor the hall's walls leave open (a test keeps it so). */
export const hallSpotsOpen = (): boolean => {
  const hall = HUB['hub.hall']!
  return HALL_SPOTS.every(([x, y]) => tileAt(hall.map, x, y)?.walk === true)
}

/** Whether a bout is one for the hall: on the quick clock, and waiting on an answer or still being fought. */
export const liveRow = (r: BoutRow): boolean => r.turnS <= TURN_CLOCKS.quick && (r.status === 'asked' || r.status === 'on')
