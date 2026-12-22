// The town (the hub): where the rider walks between bouts. Trainers out on the paths, the eight gyms round the square,
// the Pen where their pets live, the noticeboard, and the live hall. It uses the campaign's walking and its tiles, but
// it's its own place: its own maps (ids start `hub.`), its own people and no story, so nothing here ever touches a
// chapter or a save of the campaign's (Ray, 21 December 2026: a world to walk around to people and gyms). Map ids are
// save keys: never rename one.

import { ahead, mapSize, tileAt } from '../../campaign/world/map'
import { Painter } from '../../campaign/world/paint'
import { DIRS, type Dir, type GameMap, type TileDef } from '../../campaign/world/types'
import { GYMS } from '../gyms'
import { TRAINERS, trainerById } from '../trainers'

/** What happens when the rider talks to someone or looks at something. */
export type HubAction =
  | { readonly k: 'gym'; readonly gymId: string }
  | { readonly k: 'trainer'; readonly trainerId: string }
  | { readonly k: 'pen' }
  | { readonly k: 'board' }
  | { readonly k: 'desk' }
  /** A friend standing in the live hall (hall.ts): challenge them there and then. */
  | { readonly k: 'friend'; readonly userId: string }

export interface HubPerson {
  readonly id: string
  /** Their look, by the renderer's id. */
  readonly who: string
  readonly name: string
  readonly x: number
  readonly y: number
  readonly dir: Dir
  /** Wanders inside this many tiles of home. */
  readonly wander?: number
  readonly says: string
  readonly action?: HubAction
}

export interface HubThing {
  readonly x: number
  readonly y: number
  readonly says: string
  readonly action?: HubAction
}

export interface HubDoor {
  readonly x: number
  readonly y: number
  readonly to: {
    readonly map: string
    readonly x: number
    readonly y: number
    readonly dir: Dir
  }
}

export interface HubPlace {
  readonly map: GameMap
  readonly people: readonly HubPerson[]
  readonly things: readonly HubThing[]
  readonly doors: readonly HubDoor[]
}

const T = (art: string, walk: boolean): TileDef => ({ art, walk })
const OUTSIDE: Record<string, TileDef> = {
  g: T('grass', true),
  p: T('path', true),
  c: T('cobble', true),
  t: T('tree', false),
  R: T('roof', false),
  H: T('housewall', false),
  W: T('housewindow', false),
  d: T('housedoor', true),
  f: T('fence', false),
  w: T('water', false),
  F: T('flowers', true),
  s: T('sign', false),
  K: T('barnroof', false),
  B: T('barnwall', false),
  o: T('barndoor', true),
  h: T('hedge', false),
}
const INSIDE: Record<string, TileDef> = {
  '#': T('wall', false),
  x: T('window', false),
  '.': T('floor', true),
  r: T('rug', true),
  D: T('door', true),
  b: T('bench', false),
  T: T('table', false),
}
const bare = (id: string, name: string, rows: string[], legend: Record<string, TileDef>, indoors = false): GameMap => ({
  id,
  name,
  rows,
  legend,
  warps: [],
  npcs: [],
  indoors,
})

/* ---------- the town ---------- */

export const TOWN_W = 44
export const TOWN_H = 28
/** Where each gym's door is, in GYMS order: four along the top road, four along the bottom one. */
const GYM_X = [3, 13, 25, 35] as const
const gymDoor = (i: number): [number, number] => [(GYM_X[i % 4] as number) + 2, i < 4 ? 4 : 25]

const town = new Painter(TOWN_W, TOWN_H, 'g')
  .rect(0, 0, TOWN_W, 1, 't')
  .rect(0, TOWN_H - 1, TOWN_W, 1, 't')
  .rect(0, 0, 1, TOWN_H, 't')
  .rect(TOWN_W - 1, 0, 1, TOWN_H, 't')
  // the roads: along the top gyms, along the bottom ones, down both sides, and into the square from all four ways
  .rect(2, 6, 40, 1, 'p')
  .rect(2, 26, 40, 1, 'p')
  .rect(2, 6, 1, 21, 'p')
  .rect(41, 6, 1, 21, 'p')
  .rect(1, 13, 13, 2, 'p')
  .rect(30, 13, 12, 2, 'p')
  .rect(21, 7, 2, 3, 'p')
  .rect(21, 18, 2, 8, 'p')
  // the square, and the fountain in it
  .rect(14, 10, 16, 8, 'c')
  .rect(20, 12, 4, 3, 'w')
  // the noticeboard
  .set(17, 10, 's')
  // the Pen: a house on the west road
  .rect(4, 9, 7, 2, 'R')
  .rect(4, 11, 7, 2, 'H')
  .set(5, 12, 'W')
  .set(9, 12, 'W')
  .set(7, 12, 'd')
  // the live hall: the big barn on the east road
  .rect(32, 9, 9, 2, 'K')
  .rect(32, 11, 9, 2, 'B')
  .rect(35, 12, 2, 1, 'o')
  // flowers and hedges
  .rect(14, 9, 3, 1, 'F')
  .rect(27, 9, 3, 1, 'F')
  .rect(14, 18, 3, 1, 'F')
  .rect(27, 18, 3, 1, 'F')
  .rect(3, 17, 8, 1, 'h')
  .rect(33, 17, 8, 1, 'h')

// the gyms: a house each, the door onto a road, a sign beside it
GYMS.forEach((_, i) => {
  const x = GYM_X[i % 4] as number
  const roof = i < 4 ? 1 : 22
  const [dx, dy] = gymDoor(i)
  town
    .rect(x, roof, 6, 2, 'R')
    .rect(x, roof + 2, 6, 2, 'H')
    .set(x + 1, roof + 3, 'W')
    .set(x + 4, roof + 3, 'W')
    .set(dx, dy, 'd')
    .set(dx, dy + 1, 'p')
    .set(x + 5, dy + 1, 's')
})

const gymIdTail = (gymId: string) => gymId.replace(/^gym\./, '')
export const gymMapId = (gymId: string): string => `hub.gym.${gymIdTail(gymId)}`

const trainerSays = (id: string): string => trainerById(id)?.says ?? ''

const TOWN: HubPlace = {
  map: bare('hub.town', 'Pen Town', town.rows(), OUTSIDE),
  doors: [
    { x: 7, y: 12, to: { map: 'hub.pen', x: 6, y: 7, dir: 'up' } },
    { x: 35, y: 12, to: { map: 'hub.hall', x: 8, y: 9, dir: 'up' } },
    { x: 36, y: 12, to: { map: 'hub.hall', x: 9, y: 9, dir: 'up' } },
    ...GYMS.map((g, i) => {
      const [x, y] = gymDoor(i)
      return {
        x,
        y,
        to: { map: gymMapId(g.id), x: 7, y: 9, dir: 'up' as Dir },
      }
    }),
  ],
  people: [
    {
      id: 'tr.kit',
      who: 'tr.kit',
      name: 'Kit',
      x: 8,
      y: 14,
      dir: 'right',
      wander: 2,
      says: trainerSays('tr.kit'),
      action: { k: 'trainer', trainerId: 'tr.kit' },
    },
    {
      id: 'tr.moss',
      who: 'tr.moss',
      name: 'Moss',
      x: 18,
      y: 16,
      dir: 'up',
      wander: 2,
      says: trainerSays('tr.moss'),
      action: { k: 'trainer', trainerId: 'tr.moss' },
    },
    {
      id: 'tr.vee',
      who: 'tr.vee',
      name: 'Vee',
      x: 27,
      y: 11,
      dir: 'left',
      wander: 2,
      says: trainerSays('tr.vee'),
      action: { k: 'trainer', trainerId: 'tr.vee' },
    },
    {
      id: 'tr.gus',
      who: 'tr.gus',
      name: 'Gus',
      x: 12,
      y: 21,
      dir: 'down',
      wander: 3,
      says: trainerSays('tr.gus'),
      action: { k: 'trainer', trainerId: 'tr.gus' },
    },
    {
      id: 'tr.ash',
      who: 'tr.ash',
      name: 'Ash',
      x: 31,
      y: 7,
      dir: 'down',
      wander: 3,
      says: trainerSays('tr.ash'),
      action: { k: 'trainer', trainerId: 'tr.ash' },
    },
  ],
  things: [
    {
      x: 17,
      y: 10,
      says: 'The noticeboard: who’s top among your friends.',
      action: { k: 'board' },
    },
    ...GYMS.map((g, i) => {
      const x = (GYM_X[i % 4] as number) + 5
      return {
        x,
        y: gymDoor(i)[1] + 1,
        says: `Gym ${i + 1}: ${g.leader}, ${g.place}. Level ${g.level}.`,
      }
    }),
  ],
}

/* ---------- inside ---------- */

const room = (w: number, h: number, doorX: number) =>
  new Painter(w, h, '.')
    .rect(0, 0, w, 1, '#')
    .rect(0, 0, 1, h, '#')
    .rect(w - 1, 0, 1, h, '#')
    .rect(0, h - 1, w, 1, '#')
    .set(doorX, h - 1, 'D')

function gymPlace(gymId: string, i: number): HubPlace {
  const g = GYMS[i]!
  const p = room(15, 11, 7).rect(4, 3, 7, 5, 'r').set(3, 0, 'x').set(11, 0, 'x')
  const [tx, ty] = gymDoor(i)
  return {
    map: bare(gymMapId(gymId), g.place, p.rows(), INSIDE, true),
    doors: [{ x: 7, y: 10, to: { map: 'hub.town', x: tx, y: ty + 1, dir: 'down' } }],
    people: [
      {
        id: `leader.${gymIdTail(gymId)}`,
        who: `leader.${gymIdTail(gymId)}`,
        name: g.leader,
        x: 7,
        y: 2,
        dir: 'down',
        says: g.says,
        action: { k: 'gym', gymId },
      },
    ],
    things: [],
  }
}

const PEN: HubPlace = {
  map: bare('hub.pen', 'Your pen', room(13, 9, 6).rect(1, 1, 3, 1, 'b').rect(9, 1, 3, 1, 'b').set(4, 0, 'x').set(8, 0, 'x').rows(), INSIDE, true),
  doors: [{ x: 6, y: 8, to: { map: 'hub.town', x: 7, y: 13, dir: 'down' } }],
  people: [
    {
      id: 'keeper',
      who: 'keeper',
      name: 'Fen',
      x: 6,
      y: 2,
      dir: 'down',
      says: 'Your pets are fed and in. Want to see them?',
      action: { k: 'pen' },
    },
  ],
  things: [
    {
      x: 1,
      y: 1,
      says: 'Your pets’ beds. Straw, mostly.',
      action: { k: 'pen' },
    },
    {
      x: 9,
      y: 1,
      says: 'The other beds. Room for plenty more.',
      action: { k: 'pen' },
    },
  ],
}

const HALL: HubPlace = {
  map: bare(
    'hub.hall',
    'The live hall',
    room(17, 11, 8).set(9, 10, 'D').rect(5, 2, 7, 1, 'T').rect(1, 6, 3, 1, 'b').rect(13, 6, 3, 1, 'b').set(4, 0, 'x').set(12, 0, 'x').rows(),
    INSIDE,
    true,
  ),
  doors: [
    { x: 8, y: 10, to: { map: 'hub.town', x: 35, y: 13, dir: 'down' } },
    { x: 9, y: 10, to: { map: 'hub.town', x: 36, y: 13, dir: 'down' } },
  ],
  people: [
    {
      id: 'clerk',
      who: 'clerk',
      name: 'Ivy',
      x: 8,
      y: 1,
      dir: 'down',
      says: 'Welcome to the live hall. Challenges from your friends wait here.',
      action: { k: 'desk' },
    },
  ],
  things: [
    ...[5, 6, 7, 9, 10, 11].map((x) => ({
      x,
      y: 2,
      says: 'The front desk.',
      action: { k: 'desk' } as HubAction,
    })),
  ],
}

export const HUB: Readonly<Record<string, HubPlace>> = Object.fromEntries([TOWN, PEN, HALL, ...GYMS.map((g, i) => gymPlace(g.id, i))].map((p) => [p.map.id, p]))

export const HUB_START = {
  map: 'hub.town',
  x: 7,
  y: 14,
  dir: 'down' as Dir,
} as const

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

/** Every trainer has someone in town (a test checks). */
export const TRAINERS_IN_TOWN: readonly string[] = TRAINERS.map((t) => t.id)
