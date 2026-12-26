// How a Hoggeymon grows into another (Ray, 24 December 2026: "every single hoggemon goes through some sort of evolution
// cycle (or at least most of them...)"): once it reaches the level, it can, and it's the same one after, with its name,
// its looks, its experience and the moves in its head. The wild ones' lines are in dex/text-wild.ts (`evolves`), and
// dex/text-grown.ts has the ladder's own lines and the stages that can only be grown. A line stays one type. The app
// asks here after a level goes up; one that's grown may be due to grow again, so ask until there's nothing.

import type { MoveMemory } from './learnset'
import { GROWN_PETS, LADDER_LINES, type GrownPet } from './dex/text-grown'
import { WILD_PETS, type WildPet } from './dex/text-wild'

const WILD = new Map(WILD_PETS.map((p) => [p.id, p]))
const GROWN = new Map(GROWN_PETS.map((p) => [p.id, p]))

interface Step {
  readonly from: string
  readonly to: string
  readonly at: number
}

const STEPS: readonly Step[] = [
  ...WILD_PETS.flatMap((p) => (p.evolves ? [{ from: p.id, to: p.evolves.to, at: p.evolves.at }] : [])),
  ...LADDER_LINES.map((l) => {
    const [from, rest] = l.split('>') as [string, string]
    const [to, at] = rest.split('@') as [string, string]
    return { from: `pet.${from}`, to: `pet.${to}`, at: Number(at) }
  }),
  ...GROWN_PETS.map((p) => ({ from: p.from, to: p.id, at: p.at })),
]
const NEXT = new Map(STEPS.map((s) => [s.from, s]))
const BEFORE = new Map(STEPS.map((s) => [s.to, s]))

/** A wild one's own line in the list, or undefined for any other Hoggeymon. */
export const wildPet = (id: string): WildPet | undefined => WILD.get(id)

/** One that can only be grown, or undefined for any that's met, earned or brought by hours. */
export const grownPet = (id: string): GrownPet | undefined => GROWN.get(id)

/** What one of this level is due to grow into next, or null: an id for petKind. */
export function evolutionOf(id: string, level: number): string | null {
  const s = NEXT.get(id)
  return s && level >= s.at ? s.to : null
}

/** Every stage it can grow into directly, and the level it does: none for one that never changes. */
export function nextStages(id: string): readonly { readonly into: string; readonly level: number }[] {
  const s = NEXT.get(id)
  return s ? [{ into: s.to, level: s.at }] : []
}

/** The kind a Hoggeymon of this kind is once grown as far as a level takes it: how the computer's teams field theirs. */
export function grownAs(id: string, level: number): string {
  let kind = id
  for (let next = evolutionOf(kind, level), n = 0; next && n < 8; next = evolutionOf(kind, level), n++) kind = next
  return kind
}

/** The level it grew into this stage at, or null for a first stage. */
export const grewAt = (id: string): number | null => BEFORE.get(id)?.at ?? null

/** Its line up to itself, the first stage first. */
export function lineOf(id: string): readonly string[] {
  const out = [id]
  for (let s = BEFORE.get(id); s; s = BEFORE.get(s.from)) out.unshift(s.from)
  return out
}

/**
 * What's in its head once it has grown into `to`: the same moves, and everything `to` learns from the level it grows at
 * still to be offered, however late the rider let it. One that grew late may be offered a move again that it was made
 * to let go.
 */
export function evolvedMemory(to: string, mem: MoveMemory): MoveMemory {
  const at = grewAt(to)
  return at === null ? mem : { moves: mem.moves, offered: Math.min(mem.offered, at) }
}
