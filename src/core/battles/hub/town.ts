// The town (the hub): where the rider walks between bouts. Trainers out on the paths, the eight gyms round the square,
// the Pen where their pets live, the noticeboard, and the live hall. It uses the campaign's walking and its tiles, but
// it's its own place: its own maps (ids start `hub.`), its own people and no story, so nothing here ever touches a
// chapter or a save of the campaign's (Ray, 21 December 2026: a world to walk around to people and gyms). Map ids are
// save keys: never rename one.

import type { Habitat } from '../habitats'
import { ahead, mapSize, tileAt } from '../../world/map'
import { DIRS, type Dir } from '../../world/types'
import { TRAINERS } from '../trainers'
import type { HubDoor, HubPerson, HubPlace, HubThing } from './kit'
import { keepClear } from './keep-clear'
import { gymMapId, PLACES, TOWNS } from './world'

export type { HubAction, HubDoor, HubPerson, HubPlace, HubThing } from './kit'
export { gymMapId, TOWNS }

export const HUB: Readonly<Record<string, HubPlace>> = Object.fromEntries(PLACES.map((p) => [p.map.id, p]))

export const HUB_START = {
  map: 'hub.town',
  x: 23,
  y: 22,
  dir: 'down' as Dir,
} as const

/** The outdoor map a room opens onto (itself when it's outdoors): where the world map says you are. */
export function outdoorOf(id: string): string {
  const place = HUB[id]
  if (!place?.map.indoors) return id
  const out = place.doors[0]?.to.map
  return out && out !== id ? outdoorOf(out) : id
}

/** Long grass under (x, y), where pets that followed the rider home hide. */
export const inGrass = (place: HubPlace, x: number, y: number): boolean => tileAt(place.map, x, y)?.art === 'tallgrass'

/** Each hiding tile's habitat (habitats.ts): the ground a Hoggeymon can be found in. */
export const HIDING: Readonly<Record<string, Habitat>> = {
  tallgrass: 'grass',
  shallows: 'water',
  mud: 'mud',
  cavefloor: 'cave',
  dunes: 'sand',
  rubble: 'rock',
  drift: 'snow',
  bracken: 'wood',
  veg: 'town',
}

/** The habitat under the rider, or null where nothing hides. */
export const hideAt = (place: HubPlace, x: number, y: number): Habitat | null => HIDING[tileAt(place.map, x, y)?.art ?? ''] ?? null

export const hubPlace = (id: string): HubPlace | undefined => HUB[id]

/** The door under a tile, if it's one. */
export const doorAt = (place: HubPlace, x: number, y: number): HubDoor | undefined => place.doors.find((d) => d.x === x && d.y === y)

/** Who or what the rider faces from (x, y) looking `dir`. Someone across a desk (the clerk) is talked to over it. */
export function facing(
  place: HubPlace,
  x: number,
  y: number,
  dir: Dir,
  people: readonly {
    readonly id: string
    readonly x: number
    readonly y: number
  }[],
): { person?: HubPerson; thing?: HubThing } {
  const [ax, ay] = ahead(x, y, dir)
  const at = people.find((q) => q.x === ax && q.y === ay)
  const person = at ? place.people.find((p) => p.id === at.id) : undefined
  if (person) return { person }
  const thing = place.things.find((t) => t.x === ax && t.y === ay)
  if (thing) return { thing }
  // over a desk: two tiles ahead
  const [bx, by] = ahead(ax, ay, dir)
  const over = people.find((q) => q.x === bx && q.y === by)
  if (over && thing === undefined && tileAt(place.map, ax, ay)?.art === 'table') return { person: place.people.find((p) => p.id === over.id) }
  return {}
}

/** Every place's problems: rows, doors landing on floor, and everyone and everything reachable from the start. */
export function hubProblems(): string[] {
  const out: string[] = []
  const reach = new Set<string>()
  const key = (m: string, x: number, y: number) => `${m}:${x},${y}`
  const walk = (m: string, x: number, y: number) => {
    const q: [string, number, number][] = [[m, x, y]]
    while (q.length) {
      const [mid, cx, cy] = q.shift()!
      if (reach.has(key(mid, cx, cy))) continue
      const place = HUB[mid]
      if (!place || !tileAt(place.map, cx, cy)?.walk) continue
      if (place.people.some((p) => p.x === cx && p.y === cy)) continue
      reach.add(key(mid, cx, cy))
      const door = doorAt(place, cx, cy)
      if (door) q.push([door.to.map, door.to.x, door.to.y])
      for (const d of DIRS) {
        const [nx, ny] = ahead(cx, cy, d)
        q.push([mid, nx, ny])
      }
    }
  }
  walk(HUB_START.map, HUB_START.x, HUB_START.y)
  for (const place of Object.values(HUB)) {
    const { w } = mapSize(place.map)
    place.map.rows.forEach((r, y) => {
      if (r.length !== w) out.push(`${place.map.id}: row ${y} is ${r.length} wide`)
      for (const ch of r) if (!place.map.legend[ch]) out.push(`${place.map.id}: "${ch}" isn't in the legend`)
    })
    for (const d of place.doors) {
      const to = HUB[d.to.map]
      if (!to) out.push(`${place.map.id}: a door to ${d.to.map}, which isn't a place`)
      else if (!tileAt(to.map, d.to.x, d.to.y)?.walk) out.push(`${place.map.id}: the door to ${d.to.map} lands on a wall`)
      if (!tileAt(place.map, d.x, d.y)?.walk) out.push(`${place.map.id}: a door at ${d.x},${d.y} on a wall`)
    }
    const near = (x: number, y: number) =>
      DIRS.some((d) => {
        const [nx, ny] = ahead(x, y, d)
        if (reach.has(key(place.map.id, nx, ny))) return true
        const [ox, oy] = ahead(nx, ny, d) // over a desk
        return tileAt(place.map, nx, ny)?.art === 'table' && reach.has(key(place.map.id, ox, oy))
      })
    for (const p of place.people) {
      if (!tileAt(place.map, p.x, p.y)?.walk) out.push(`${place.map.id}: ${p.id} stands on a wall`)
      if (!near(p.x, p.y)) out.push(`${place.map.id}: nobody can reach ${p.id}`)
    }
    for (const t of place.things) if (!near(t.x, t.y)) out.push(`${place.map.id}: nobody can reach the thing at ${t.x},${t.y}`)
  }
  return out
}

/** Every trainer is out somewhere in the world (a test checks). */
export const TRAINERS_IN_TOWN: readonly string[] = TRAINERS.map((t) => t.id)

const CLEAR = new Map<string, Set<string>>()
/** The tiles of a hub map its wanderers keep off (keep-clear.ts), with every way in from another map. */
export function keepClearOf(place: HubPlace): Set<string> {
  const id = place.map.id
  let c = CLEAR.get(id)
  if (!c) {
    const arrivals = PLACES.flatMap((p) => p.doors.filter((d) => d.to.map === id).map((d) => d.to))
    if (HUB_START.map === id) arrivals.push({ map: id, x: HUB_START.x, y: HUB_START.y, dir: HUB_START.dir })
    c = keepClear(place, arrivals)
    CLEAR.set(id, c)
  }
  return c
}

/**
 * Where a saved place puts the rider: the place itself while it's somewhere to stand, else the way into that map
 * nearest it (a town redrawn round them since), else the start. A save is never left in a wall or the sea.
 */
const reached = new Map<string, ReadonlySet<number>>()

/**
 * Every tile of a map a rider can walk to from a way into it (its arrivals, and the town's start): a save standing
 * anywhere else (a fence gap that was closed later, say) would be stuck there.
 */
export function reachable(id: string): ReadonlySet<number> {
  const had = reached.get(id)
  if (had) return had
  const place = HUB[id]
  const out = new Set<number>()
  if (place) {
    const { w, h } = mapSize(place.map)
    const starts = PLACES.flatMap((p) => p.doors.filter((d) => d.to.map === id).map((d) => d.to))
    const todo = [...starts, ...(id === HUB_START.map ? [HUB_START] : [])].map((t) => t.y * w + t.x)
    while (todo.length) {
      const i = todo.pop()!
      if (out.has(i)) continue
      const x = i % w
      const y = (i - x) / w
      if (x < 0 || y < 0 || x >= w || y >= h || !tileAt(place.map, x, y)?.walk) continue
      out.add(i)
      if (x > 0) todo.push(i - 1)
      if (x < w - 1) todo.push(i + 1)
      todo.push(i - w, i + w)
    }
  }
  reached.set(id, out)
  return out
}

export function safeStart(at: { map: string; x: number; y: number; dir: Dir } | null | undefined): { map: string; x: number; y: number; dir: Dir } {
  const place = at ? HUB[at.map] : undefined
  if (!at || !place) return HUB_START
  if (tileAt(place.map, at.x, at.y)?.walk && !place.people.some((p) => p.x === at.x && p.y === at.y) && reachable(at.map).has(at.y * mapSize(place.map).w + at.x))
    return at
  const ways = PLACES.flatMap((p) => p.doors.filter((d) => d.to.map === at.map).map((d) => d.to))
  const best = ways.sort((a, b) => Math.abs(a.x - at.x) + Math.abs(a.y - at.y) - (Math.abs(b.x - at.x) + Math.abs(b.y - at.y)))[0]
  return best ? { map: best.map, x: best.x, y: best.y, dir: best.dir } : HUB_START
}
