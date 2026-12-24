// Where each pet lives (Ray, 24 December 2026: "each area with its own pets"). Every outdoor part of the walking
// world is home to its own pets, the gentle ones round Pen Town and the hard ones up at the Summit, and a pet only
// follows you home from a ride once you can reach where it lives: past a road guard is a new lot of pets. It then
// waits in the long grass there, not anywhere. Ids are the world's map ids (save keys: never rename).

import { ALL_KINDS, type PetKind } from './pets'

export interface Area {
  readonly map: string
  readonly name: string
  /** The road guards between Pen Town and here, all of whom must have been beaten. */
  readonly guards: readonly string[]
  /** How many of the ladder's pets live here, in ladder order. */
  readonly share: number
  /** A line for where it lives. */
  readonly line: string
  /**
   * The levels its wild pets are found at (Ray, 24 December 2026: beating the guard is the unlock, and a found pet's
   * level belongs to the area): mostly a few under the guard's, the top of the range only for the odd tough one.
   */
  readonly levels: readonly [number, number]
}

/** About one wild pet in this many is a tough one, at the top of its area's levels. */
export const TOUGH_ONE_IN = 20

/** How hard the levels lean to the bottom of an area's range: 1 is even, more is lower. */
export const LEAN_LOW = 1.4

/**
 * A wild pet's level here, from a stream of numbers in [0, 1): anywhere from the bottom of the range to one under the
 * top, the lower ones more often, and the top itself only for the odd tough one.
 */
export function wildLevel(a: Area, r: () => number): number {
  const [lo, hi] = a.levels
  if (r() < 1 / TOUGH_ONE_IN) return hi
  return lo + Math.floor(Math.pow(r(), LEAN_LOW) * (hi - lo))
}

/** In the order the world opens up, by the guards' levels. */
export const AREAS: readonly Area[] = [
  { map: 'hub.town', name: 'Pen Town', levels: [2, 5], guards: [], share: 12, line: 'in the gardens round Pen Town' },
  { map: 'hub.route1', name: 'Spoke Lane', levels: [4, 8], guards: [], share: 10, line: 'in the verges of Spoke Lane' },
  { map: 'hub.route2', name: 'Gravel Run', levels: [4, 9], guards: ['tr.guard.gravel'], share: 10, line: 'out on Gravel Run' },
  { map: 'hub.quay', name: 'Saltmarsh Quay', levels: [4, 9], guards: ['tr.guard.gravel'], share: 10, line: 'in the marsh grass by the Quay' },
  { map: 'hub.millbrook', name: 'Millbrook', levels: [6, 14], guards: ['tr.guard.millbrook'], share: 11, line: 'in the meadows of Millbrook' },
  // added later (December 2026) with no share of the ladder, so where every ladder pet lives stays as it was: the wild
  // ones whose levels meet theirs live here
  {
    map: 'hub.route6',
    name: 'Bramble Way',
    levels: [12, 18],
    guards: ['tr.guard.millbrook', 'tr.guard.bramble'],
    share: 0,
    line: 'in the brambles of Bramble Way',
  },
  {
    map: 'hub.fern',
    name: 'Fernhollow',
    levels: [16, 22],
    guards: ['tr.guard.millbrook', 'tr.guard.bramble', 'tr.guard.fern'],
    share: 0,
    line: 'under the giant ferns of Fernhollow',
  },
  { map: 'hub.route3', name: 'Pinewood Climb', levels: [22, 30], guards: ['tr.guard.pines'], share: 11, line: 'under the pines of Pinewood Climb' },
  { map: 'hub.crag', name: 'Crag End', levels: [28, 36], guards: ['tr.guard.pines', 'tr.guard.crag'], share: 10, line: 'among the rocks of Crag End' },
  { map: 'hub.route5', name: 'Flats Road', levels: [28, 36], guards: ['tr.guard.gravel', 'tr.guard.flats'], share: 10, line: 'beside the Flats Road' },
  {
    map: 'hub.saltpan',
    name: 'Saltpan',
    levels: [39, 47],
    guards: ['tr.guard.gravel', 'tr.guard.flats', 'tr.guard.saltpan'],
    share: 10,
    line: 'in the scrub round Saltpan',
  },
  {
    map: 'hub.route4',
    name: 'Switchback Pass',
    levels: [44, 52],
    guards: ['tr.guard.pines', 'tr.guard.crag', 'tr.guard.pass'],
    share: 10,
    line: 'on the slopes of Switchback Pass',
  },
  {
    map: 'hub.peak',
    name: 'The Summit',
    levels: [52, 60],
    guards: ['tr.guard.pines', 'tr.guard.crag', 'tr.guard.pass', 'tr.guard.peak'],
    share: 10,
    line: 'in the snow at the Summit',
  },
  {
    map: 'hub.route7',
    name: 'The Frostfall',
    levels: [62, 74],
    guards: ['tr.guard.pines', 'tr.guard.crag', 'tr.guard.pass', 'tr.guard.peak', 'tr.guard.frost'],
    share: 0,
    line: 'on the ice of the Frostfall',
  },
  {
    map: 'hub.sky',
    name: 'Skyhold',
    levels: [72, 88],
    guards: ['tr.guard.pines', 'tr.guard.crag', 'tr.guard.pass', 'tr.guard.peak', 'tr.guard.frost', 'tr.guard.sky'],
    share: 0,
    line: 'above the clouds at Skyhold',
  },
]

const WATER = /eel|seal|penguin|orca|kraken|leviathan|crab|ducks|frog|turtle/i
const SNOW = /yeti|ice|snow|summit|alpine|col |peak/i

/**
 * Each pet's home: the ladder dealt out in order, the gentlest first, except that water pets live by the Quay and
 * snow pets up the Pass or at the Summit when the ladder would put them anywhere easier (never somewhere harder).
 */
export const HOMES: ReadonlyMap<string, string> = (() => {
  const order = [...ALL_KINDS].sort((a, b) => a.unlockMin - b.unlockMin || a.id.localeCompare(b.id))
  const homes = new Map<string, string>()
  let at = 0
  for (const a of AREAS) for (let i = 0; i < a.share && at < order.length; i++) homes.set(order[at++]!.id, a.map)
  for (; at < order.length; at++) homes.set(order[at]!.id, 'hub.peak')
  const rank = (map: string) => AREAS.findIndex((a) => a.map === map)
  for (const k of order) {
    const was = rank(homes.get(k.id)!)
    const to = WATER.test(k.name) ? 'hub.quay' : SNOW.test(k.name) ? (was < rank('hub.route4') ? 'hub.route4' : homes.get(k.id)!) : null
    if (to && rank(to) > was) homes.set(k.id, to)
  }
  return homes
})()

export const homeOf = (kindId: string): Area => AREAS.find((a) => a.map === HOMES.get(kindId)) ?? AREAS[0]!

/** Whether the rider can walk to an area, with these road guards beaten. */
export const reachable = (a: Area, beaten: readonly string[]): boolean => a.guards.every((g) => beaten.includes(g))

/** Whether a pet can follow the rider home yet: its home is somewhere they can reach. */
export const canMeet = (k: PetKind, beaten: readonly string[]): boolean => reachable(homeOf(k.id), beaten)

/** The pets that live in an area. */
export const petsOf = (map: string): PetKind[] => ALL_KINDS.filter((k) => HOMES.get(k.id) === map)
