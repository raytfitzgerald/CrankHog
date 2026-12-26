// What the town's maps are made of: the people, things and doors on them, the tiles' letters, and the helpers that
// build a place out of rectangles and join one map to the next at their edges (December 2026: a far bigger world,
// towns and the roads between them, walked like a classic monster game; every name and map our own).

import { Painter } from '../../world/paint'
import type { Dir, GameMap, TileDef } from '../../world/types'
import type { LandmarkState } from './quests'

/** What happens when the rider talks to someone or looks at something. */
export type HubAction =
  | { readonly k: 'gym'; readonly gymId: string }
  | { readonly k: 'trainer'; readonly trainerId: string }
  | { readonly k: 'pen' }
  | { readonly k: 'board' }
  /** The training track: pick moves and ride a session of exactly those to charge them. */
  | { readonly k: 'track' }
  | { readonly k: 'desk' }
  /** The post office: bouts with friends a turn at a time, and challenging one. */
  | { readonly k: 'post' }
  /** A map of the whole world on a wall or a signpost. */
  | { readonly k: 'map' }
  /** A friend standing in the live hall (hall.ts): challenge them there and then. */
  | { readonly k: 'friend'; readonly userId: string }
  /** Someone out in the town who isn't a friend (roam.ts): ask them to be one. */
  | { readonly k: 'rider'; readonly userId: string; readonly name: string }
  /** A town's shop: Hoggeymon items and everything the Trough sells, for Hogbucks. */
  | { readonly k: 'shop' }
  /** A Hoggeymon out in the paddock: its card. */
  | { readonly k: 'pet'; readonly uid: string }
  /** Someone or something in a side quest (quests.ts): what they say depends on how far along it is. */
  | { readonly k: 'quest'; readonly questId: string; readonly part: string }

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
  /** A friend out in the town (their name tag says so); everyone else's is plain. */
  readonly friend?: boolean
  /** What they say instead once a side quest has put the town right (the mill turning, the lamp lit). */
  readonly after?: After
}

/** Words for once a quest's landmark is put right, so nobody still says the mill has stopped (the players' test). */
export interface After {
  readonly mark: keyof LandmarkState
  readonly says: string
}

export interface HubThing {
  readonly x: number
  readonly y: number
  readonly says: string
  readonly action?: HubAction
  readonly after?: After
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
  /** A road guard's trainer id: the door stays shut to the rider until they've beaten them. */
  readonly gate?: string
  /** Every trainer the door waits on, in the order they're met (gate is the first): a gym room with two on the way. */
  readonly gates?: readonly string[]
}

/** The first trainer on a door still to be beaten, or undefined when the way is open. */
export function shutBy(d: { readonly gate?: string; readonly gates?: readonly string[] }, open: (trainerId: string) => boolean): string | undefined {
  return (d.gates ?? (d.gate ? [d.gate] : [])).find((id) => !open(id))
}

/**
 * What a building is, so it looks it from outside, the same in every town (Ray, 25 December 2026: "it should be
 * obvious from the outside what it is"). A home is a plain house; the rest get their own shape, roof and picture sign
 * (features/battles/town/buildings.ts).
 */
export type BuildingKind = 'home' | 'barn' | 'gym' | 'hall' | 'pen' | 'track' | 'shop' | 'post' | 'cafe'

export interface HubBuilding {
  readonly kind: BuildingKind
  /** Its footprint: `w` tiles wide, two rows of roof over two of wall. */
  readonly x: number
  readonly y: number
  readonly w: number
  /** Its door, from its left, and how many tiles wide. */
  readonly doorDx: number
  readonly doorW: number
  /** A gym's id: each gym's outside has something of its own over the red roof and sign (buildings.ts). */
  readonly theme?: string
}

export interface HubPlace {
  readonly map: GameMap
  readonly people: readonly HubPerson[]
  readonly things: readonly HubThing[]
  readonly doors: readonly HubDoor[]
  readonly buildings: readonly HubBuilding[]
}

const T = (art: string, walk: boolean): TileDef => ({ art, walk })
export const OUTSIDE: Record<string, TileDef> = {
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
  ':': T('tallgrass', true),
  _: T('sand', true),
  L: T('lamp', false),
  M: T('mailbox', false),
  P: T('pine', false),
  O: T('oak', false),
  k: T('rock', false),
  S: T('stall', false),
  '=': T('bridge', true),
  z: T('scree', true),
  Z: T('slab', false),
  C: T('cliff', false),
  Y: T('waystone', false),
  G: T('stonewall', false),
  U: T('trough', false),
  e: T('woodpile', false),
  /** Under a town's landmark (landmarks.ts): its ground, drawn over by the landmark. */
  X: T('mark', false),
  // where Hoggeymon hide besides the long grass (habitats.ts; town.ts hideAt)
  q: T('shallows', true),
  m: T('mud', true),
  v: T('cavefloor', true),
  u: T('dunes', true),
  n: T('rubble', true),
  y: T('drift', true),
  j: T('bracken', true),
  V: T('veg', true),
  // a cave you walk into (December 2026): its mouth in a cliff's face, and the bare rock floor inside
  A: T('cavemouth', true),
  a: T('cavestone', true),
  /** A frozen lake you can walk across. */
  I: T('ice', true),
  /** The sea of clouds round Skyhold's crags: nobody walks on it. */
  Q: T('cloud', false),
}
export const INSIDE: Record<string, TileDef> = {
  '#': T('wall', false),
  x: T('window', false),
  '.': T('floor', true),
  r: T('rug', true),
  D: T('door', true),
  b: T('bench', false),
  T: T('table', false),
  c: T('chair', false),
  B: T('bed', false),
  s: T('shelf', false),
  v: T('stove', false),
  d: T('dresser', false),
  k: T('crates', false),
  h: T('hay', false),
  p: T('pigeonholes', false),
  i: T('photos', false),
}

/** A place being drawn: its painter, and the doors, people and things put on it. */
export class Draft {
  readonly doors: HubDoor[] = []
  readonly people: HubPerson[] = []
  readonly things: HubThing[] = []
  readonly buildings: HubBuilding[] = []
  constructor(
    readonly id: string,
    readonly name: string,
    readonly p: Painter,
    readonly indoors = false,
    /** A cave: indoors (it belongs to the place outside), but drawn with the outdoor tiles. */
    readonly cave = false,
  ) {}
  get w(): number {
    return this.p.w
  }
  get h(): number {
    return this.p.h
  }
  person(p: HubPerson): this {
    this.people.push(p)
    return this
  }
  /** Someone here by name, or the thing at x, y, says this once `mark`'s quest is done. Throws when there's no such one. */
  after(who: string | readonly [number, number], mark: keyof LandmarkState, says: string): this {
    const list: { says: string; after?: After }[] = typeof who === 'string' ? this.people.filter((p) => p.name === who) : this.things.filter((t) => t.x === who[0] && t.y === who[1])
    if (list.length !== 1) throw new Error(`after: ${String(who)} in ${this.id} matches ${list.length}`)
    const i = typeof who === 'string' ? this.people.indexOf(list[0] as HubPerson) : this.things.indexOf(list[0] as HubThing)
    if (typeof who === 'string') this.people[i] = { ...this.people[i]!, after: { mark, says } }
    else this.things[i] = { ...this.things[i]!, after: { mark, says } }
    return this
  }
  thing(x: number, y: number, says: string, action?: HubAction): this {
    this.things.push(action ? { x, y, says, action } : { x, y, says })
    return this
  }
  door(x: number, y: number, map: string, tx: number, ty: number, dir: Dir): this {
    this.doors.push({ x, y, to: { map, x: tx, y: ty, dir } })
    return this
  }
  /** Shuts every door from here to `map` until the rider beats the guard `trainerId` (again for each more on the way). */
  gate(map: string, trainerId: string): this {
    this.doors.forEach((d, i) => {
      if (d.to.map === map) this.doors[i] = { ...d, gate: d.gate ?? trainerId, gates: [...(d.gates ?? (d.gate ? [d.gate] : [])), trainerId] }
    })
    return this
  }
  /** Says what the building with its door at (x, y) is. */
  callIt(door: readonly [number, number], kind: BuildingKind, theme?: string): this {
    const i = this.buildings.findIndex((b) => b.y + 3 === door[1] && door[0] >= b.x + b.doorDx && door[0] < b.x + b.doorDx + b.doorW)
    if (i >= 0) this.buildings[i] = { ...this.buildings[i]!, kind, ...(theme ? { theme } : {}) }
    return this
  }
  place(): HubPlace {
    return {
      map: {
        id: this.id,
        name: this.name,
        rows: this.p.rows(),
        legend: this.indoors && !this.cave ? INSIDE : OUTSIDE,
        warps: [],
        npcs: [],
        indoors: this.indoors,
      },
      people: this.people,
      things: this.things,
      doors: this.doors,
      buildings: this.buildings,
    }
  }
}

/** Trees (or `ch`) all the way round the edge. */
export function outdoors(id: string, name: string, w: number, h: number, ground = 'g', edge = 't'): Draft {
  const p = new Painter(w, h, ground)
    .rect(0, 0, w, 1, edge)
    .rect(0, h - 1, w, 1, edge)
    .rect(0, 0, 1, h, edge)
    .rect(w - 1, 0, 1, h, edge)
  return new Draft(id, name, p)
}

/** A room: walls round it, the door in the bottom wall at `doorX`, windows in the top wall. */
export function room(id: string, name: string, w: number, h: number, doorX: number): Draft {
  const p = new Painter(w, h, '.')
    .rect(0, 0, w, 1, '#')
    .rect(0, 0, 1, h, '#')
    .rect(w - 1, 0, 1, h, '#')
    .rect(0, h - 1, w, 1, '#')
    .set(doorX, h - 1, 'D')
  for (let x = 3; x < w - 2; x += 4) p.set(x, 0, 'x')
  return new Draft(id, name, p, true)
}

/** A cave: rock all round, bare stone underfoot, its way out at the bottom at `doorX`, lit from that mouth. */
export function cave(id: string, name: string, w: number, h: number, doorX: number): Draft {
  const p = new Painter(w, h, 'a')
    .rect(0, 0, w, 1, 'C')
    .rect(0, 0, 1, h, 'C')
    .rect(w - 1, 0, 1, h, 'C')
    .rect(0, h - 1, w, 1, 'C')
    .set(doorX, h - 1, 'A')
  return new Draft(id, name, p, true, true)
}

/**
 * A fenced field out the back of a building (the Pen's paddock): trees round the edge and a fence inside them, drawn
 * with the outdoor tiles but belonging to the building it's behind, as a cave does. Its gate is in the bottom fence.
 */
export function field(id: string, name: string, w: number, h: number, gateX: number): Draft {
  const p = new Painter(w, h, 'g')
    .rect(0, 0, w, 1, 't')
    .rect(0, h - 1, w, 1, 't')
    .rect(0, 0, 1, h, 't')
    .rect(w - 1, 0, 1, h, 't')
    .rect(1, 1, w - 2, 1, 'f')
    .rect(1, h - 2, w - 2, 1, 'f')
    .rect(1, 1, 1, h - 2, 'f')
    .rect(w - 2, 1, 1, h - 2, 'f')
    .set(gateX, h - 2, 'p')
    .set(gateX, h - 1, 'p')
  return new Draft(id, name, p, true, true)
}

/** Joins a cave mouth in an outdoor cliff's face at (x, y) to a cave: in at its mouth, out onto the tile below. */
export function enterCave(out: Draft, x: number, y: number, inside: Draft): void {
  out.p.set(x, y, 'A')
  const dx = inside.p.rows()[inside.h - 1]!.indexOf('A')
  out.door(x, y, inside.id, dx, inside.h - 2, 'up')
  inside.door(dx, inside.h - 1, out.id, x, y + 1, 'down')
}

/**
 * A house: two rows of roof over two of wall, windows in the wall and the door at `doorDx` from its left, opening onto
 * the tile under it. `barn` draws it as a barn. Returns the door's tile.
 */
export function house(d: Draft, x: number, y: number, w: number, doorDx: number, barn = false, doorW = 1): [number, number] {
  d.p.rect(x, y, w, 2, barn ? 'K' : 'R').rect(x, y + 2, w, 2, barn ? 'B' : 'H')
  if (!barn)
    for (let i = 1; i < w - 1; i += 3) {
      if (i < doorDx - 1 || i > doorDx + doorW) d.p.set(x + i, y + 3, 'W')
    }
  for (let i = 0; i < doorW; i++) d.p.set(x + doorDx + i, y + 3, barn ? 'o' : 'd')
  d.buildings.push({ kind: barn ? 'barn' : 'home', x, y, w, doorDx, doorW })
  return [x + doorDx, y + 3]
}

/** Joins an outdoor door at (x, y) to a room: in at the room's door, out onto the tile under the house's door. */
export function enter(out: Draft, x: number, y: number, inside: Draft): void {
  const dx = inside.p.rows()[inside.h - 1]!.indexOf('D')
  out.door(x, y, inside.id, dx, inside.h - 2, 'up')
  inside.door(dx, inside.h - 1, out.id, x, y + 1, 'down')
}

/**
 * Joins the bottom edge of `north` to the top edge of `south`, `n` tiles wide, at `xn` on the one and `xs` on the
 * other: the edge opened up with path (or `ground`), each tile a door to the matching one a step in on the other side.
 */
export function joinNS(north: Draft, xn: number, south: Draft, xs: number, n = 2, ground = 'p'): void {
  for (let i = 0; i < n; i++) {
    north.p.set(xn + i, north.h - 1, ground).set(xn + i, north.h - 2, ground)
    south.p.set(xs + i, 0, ground).set(xs + i, 1, ground)
    north.door(xn + i, north.h - 1, south.id, xs + i, 1, 'down')
    south.door(xs + i, 0, north.id, xn + i, north.h - 2, 'up')
  }
}

/** Joins the right edge of `west` to the left edge of `east`, `n` tiles tall, at `yw` and `ye`. */
export function joinWE(west: Draft, yw: number, east: Draft, ye: number, n = 2, ground = 'p'): void {
  for (let i = 0; i < n; i++) {
    west.p.set(west.w - 1, yw + i, ground).set(west.w - 2, yw + i, ground)
    east.p.set(0, ye + i, ground).set(1, ye + i, ground)
    west.door(west.w - 1, yw + i, east.id, 1, ye + i, 'right')
    east.door(0, ye + i, west.id, west.w - 2, yw + i, 'left')
  }
}
