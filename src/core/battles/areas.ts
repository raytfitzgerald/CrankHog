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
}

/** In the order the world opens up, by the guards' levels. */
export const AREAS: readonly Area[] = [
  { map: 'hub.town', name: 'Pen Town', guards: [], share: 12, line: 'in the gardens round Pen Town' },
  { map: 'hub.route1', name: 'Spoke Lane', guards: [], share: 10, line: 'in the verges of Spoke Lane' },
  { map: 'hub.route2', name: 'Gravel Run', guards: ['tr.guard.gravel'], share: 10, line: 'out on Gravel Run' },
  { map: 'hub.quay', name: 'Saltmarsh Quay', guards: ['tr.guard.gravel'], share: 10, line: 'in the marsh grass by the Quay' },
  { map: 'hub.millbrook', name: 'Millbrook', guards: ['tr.guard.millbrook'], share: 11, line: 'in the meadows of Millbrook' },
  { map: 'hub.route3', name: 'Pinewood Climb', guards: ['tr.guard.pines'], share: 11, line: 'under the pines of Pinewood Climb' },
  { map: 'hub.crag', name: 'Crag End', guards: ['tr.guard.pines', 'tr.guard.crag'], share: 10, line: 'among the rocks of Crag End' },
  { map: 'hub.route5', name: 'Flats Road', guards: ['tr.guard.gravel', 'tr.guard.flats'], share: 10, line: 'beside the Flats Road' },
  { map: 'hub.saltpan', name: 'Saltpan', guards: ['tr.guard.gravel', 'tr.guard.flats', 'tr.guard.saltpan'], share: 10, line: 'in the scrub round Saltpan' },
  {
    map: 'hub.route4',
    name: 'Switchback Pass',
    guards: ['tr.guard.pines', 'tr.guard.crag', 'tr.guard.pass'],
    share: 10,
    line: 'on the slopes of Switchback Pass',
  },
  {
    map: 'hub.peak',
    name: 'The Summit',
    guards: ['tr.guard.pines', 'tr.guard.crag', 'tr.guard.pass', 'tr.guard.peak'],
    share: 10,
    line: 'in the snow at the Summit',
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
  for (; at < order.length; at++) homes.set(order[at]!.id, AREAS[AREAS.length - 1]!.map)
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
