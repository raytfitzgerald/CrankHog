// Everyone out in the town (pet-battles): every rider with the game open on the map you're on, walking as their own
// avatar, from pet_world_now (supabase/migrations/*_pet_world.sql); friends marked as friends. Walk up to a friend to
// challenge them or wave, to anyone else to ask to be friends. Never anyone kept apart, banned or held back.
import { cleanText } from '../../community/filter'
import { tileAt } from '../../world/map'
import type { Dir } from '../../world/types'
import { guestLook } from './hall'
import type { HubPerson } from './kit'
import { HUB } from './town'

/** Say where you are at most this often while you walk... */
export const ROAM_SEND_MS = 600
/** ...and this often standing still, so you don't drop out; the database counts 20 s without one as gone. */
export const ROAM_BEAT_MS = 8_000
/** Read where friends are this often. */
export const ROAM_READ_MS = 1_200
/** Further than this from where they're shown and a friend jumps there rather than walks. */
export const ROAM_JUMP_TILES = 8

const DIRS: readonly Dir[] = ['up', 'down', 'left', 'right']

export interface RoamFriend {
  readonly userId: string
  /** Their name as the database has it, through the word filter. */
  readonly name: string
  readonly friend: boolean
  readonly map: string
  readonly x: number
  readonly y: number
  readonly dir: Dir
  readonly at: number
}

/** pet_world_now's rows for `map`, read with care. */
export function readRoamRows(value: unknown, map: string): RoamFriend[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((r: unknown) => {
    const x = r as Record<string, unknown> | null
    if (!x || typeof x.user_id !== 'string') return []
    if (typeof x.x !== 'number' || typeof x.y !== 'number' || !Number.isInteger(x.x) || !Number.isInteger(x.y)) return []
    const at = typeof x.at === 'string' ? Date.parse(x.at) : typeof x.at === 'number' ? x.at : NaN
    if (!Number.isFinite(at)) return []
    const dir = DIRS.includes(x.dir as Dir) ? (x.dir as Dir) : 'down'
    const name = typeof x.name === 'string' && x.name.trim() ? cleanText(x.name.trim()).slice(0, 40) : 'Rider'
    return [{ userId: x.user_id, name, friend: x.friend === true, map, x: x.x, y: x.y, dir, at }]
  })
}

/**
 * Other riders are seen only indoors (Ray, 24 December 2026): in a gym, the Pen, the post office, the café, you see
 * everyone who's in there; out on the roads the world is yours alone, and where you are isn't sent.
 */
export const sharedHere = (map: string): boolean => HUB[map]?.map.indoors === true

/** Whether a friend's place is somewhere this build can draw them: a map it has, on floor that can be walked. */
export function roamOpen(f: Pick<RoamFriend, 'map' | 'x' | 'y'>): boolean {
  const place = HUB[f.map]
  return !!place && sharedHere(f.map) && tileAt(place.map, f.x, f.y)?.walk === true
}

/** The riders on one map, as people where they stand, to walk up to; a friend by the name you know them by. */
export function roamGuests(friends: readonly RoamFriend[], mapId: string, nameOf: (userId: string) => string | null): HubPerson[] {
  return friends
    .filter((f) => f.map === mapId && roamOpen(f))
    .sort((a, b) => a.userId.localeCompare(b.userId))
    .map((f) => {
      const name = (f.friend && nameOf(f.userId)) || f.name
      return {
        id: `friend:${f.userId}`,
        who: guestLook(f.userId),
        name,
        friend: f.friend,
        x: f.x,
        y: f.y,
        dir: f.dir,
        says: `${name} is out here too.`,
        action: f.friend ? { k: 'friend' as const, userId: f.userId } : { k: 'rider' as const, userId: f.userId, name },
      }
    })
}

/** The way one step goes from where someone is toward where they should be: the longer way first, so paths look walked. */
export function stepToward(from: { x: number; y: number }, to: { x: number; y: number }): Dir | null {
  const dx = to.x - from.x
  const dy = to.y - from.y
  if (!dx && !dy) return null
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'right' : 'left'
  return dy > 0 ? 'down' : 'up'
}
