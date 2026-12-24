// How a wild Hoggeymon grows into another (dex/text-wild.ts `evolves`): once it reaches the level, it can, and it's the
// same one after, with its name, its looks, its experience and the moves in its head. It keeps the same pool moves to
// come and starts on its new four signatures (learnset.ts). The app asks here after a level goes up; one that's grown
// may be due to grow again, so ask until there's nothing.

import type { MoveMemory } from './learnset'
import { WILD_PETS, type WildPet } from './dex/text-wild'

const BY_ID = new Map(WILD_PETS.map((p) => [p.id, p]))
const BEFORE = new Map(WILD_PETS.flatMap((p) => (p.evolves ? [[p.evolves.to, p] as const] : [])))

/** A wild one's own line in the list, or undefined for any other Hoggeymon. */
export const wildPet = (id: string): WildPet | undefined => BY_ID.get(id)

/** What one of this level is due to grow into next, or null: an id for petKind. */
export function evolutionOf(id: string, level: number): string | null {
  const e = BY_ID.get(id)?.evolves
  return e && level >= e.at ? e.to : null
}

/** Its line up to itself, the first form first. One that isn't wild is a line of its own. */
export function lineOf(id: string): readonly Pick<WildPet, 'id' | 'evolves'>[] {
  const out: Pick<WildPet, 'id' | 'evolves'>[] = [BY_ID.get(id) ?? { id }]
  for (let p = BEFORE.get(id); p; p = BEFORE.get(p.id)) out.unshift(p)
  return out
}

/**
 * What's in its head once it has grown into `to`: the same moves, and everything `to` learns from the level it grows at
 * still to be offered, however late the rider let it. One that grew late may be offered a move again that it was made
 * to let go.
 */
export function evolvedMemory(to: string, mem: MoveMemory): MoveMemory {
  const at = BEFORE.get(to)?.evolves?.at
  return at === undefined ? mem : { moves: mem.moves, offered: Math.min(mem.offered, at) }
}
