// The rider's own names for their Hoggeymon in a fight: by place on the team, else by kind for a kind they have one of,
// so a team changed or tired since the fight began keeps its names (the players' test, December 2026).
import type { Bout, SideId } from '@core/battles/bout'

/** The name the rider gave the Hoggeymon in one place on the team (none: it goes by its kind). */
export interface FightName {
  readonly id: string
  readonly name?: string
}

/** The bout with the rider's side under the rider's own names. */
export function named(bout: Bout, side: SideId, names: readonly FightName[] | undefined, byKind: Readonly<Record<string, string>> = {}): Bout {
  const nameAt = (id: string, i: number) => (names?.[i]?.id === id && names[i].name) || byKind[id]
  if (!bout[side].pets.some((q, i) => nameAt(q.id, i))) return bout
  const own = bout[side]
  return { ...bout, [side]: { ...own, pets: own.pets.map((q, i) => (nameAt(q.id, i) ? { ...q, name: nameAt(q.id, i)! } : q)) } }
}

/** Names for what a round says, by kind: only a kind the rider has one of in the fight (two Crabs are each "Your Crab"). */
export function namesByKind(bout: Bout, side: SideId, names: readonly FightName[] | undefined, byKind: Readonly<Record<string, string>> = {}): Readonly<Record<string, string>> {
  const out: Record<string, string> = {}
  const pets = bout[side].pets
  pets.forEach((q, i) => {
    const n = names?.[i]
    const name = (n?.id === q.id && n.name) || byKind[q.id]
    if (name && pets.filter((x) => x.id === q.id).length === 1) out[q.id] = name
  })
  return out
}

