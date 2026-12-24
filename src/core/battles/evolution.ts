// Evolving (Ray, 24 December 2026: "make sure every single hoggemon goes through some sort of evolution cycle").
// A Hoggeymon that reaches its next stage's level asks to evolve: the rider says yes (it changes kind, keeping its
// name, look, level and XP) or not now, and a pet told not now asks again once it has gone up a level. What each kind
// becomes comes from the evolution lines (evolve.ts): the wild ones' lines are in; for the rest, until theirs land,
// only the dragon line stands in. The pen remembers every kind the rider has seen (caught, evolved into, or fought), so a stage not seen yet
// is drawn as a silhouette.

import type { Caught, Pen } from './catching'
import { wildPet } from './evolve'
import { levelForXp as levelOf } from './xp'

/** A direct next stage of a kind: what it becomes, and from which level. */
export interface EvolveStep {
  readonly into: string
  readonly level: number
}

/** What a kind's lines say: its next stages. */
export type StagesOf = (kindId: string) => readonly EvolveStep[]

/** Stand-in lines until evolve.ts lands: the dragon line. */
const STAND_IN: Readonly<Record<string, readonly EvolveStep[]>> = {
  'pet.hatchling': [{ into: 'pet.drake', level: 30 }],
  'pet.drake': [{ into: 'pet.dragon', level: 50 }],
  'pet.dragon': [{ into: 'pet.elder', level: 75 }],
}
export const standInStages: StagesOf = (id) => STAND_IN[id] ?? []

/** The lines as far as they've landed: the wild ones' own (evolve.ts), and the stand-in for the rest. */
export const knownStages: StagesOf = (id) => {
  const e = wildPet(id)?.evolves
  return e ? [{ into: e.to, level: e.at }] : standInStages(id)
}

/** What a kind can become at this level: the first stage it has reached, or null. */
export const evolutionAt = (stages: StagesOf, kindId: string, level: number): string | null => stages(kindId).find((s) => level >= s.level)?.into ?? null

/** The whole line a kind is on, from it onward (first branch at each stage), for its screen. */
export function lineFrom(stages: StagesOf, kindId: string): EvolveStep[] {
  const out: EvolveStep[] = []
  const seen = new Set([kindId])
  let at = kindId
  for (;;) {
    const next = stages(at)[0]
    if (!next || seen.has(next.into)) return out
    out.push(next)
    seen.add(next.into)
    at = next.into
  }
}

/** A pet ready to evolve: the stage it can take, unless the rider said not now at this level. */
export function readyToEvolve(p: Caught, stages: StagesOf): string | null {
  const level = levelOf(p.xp)
  if (p.notNowAt !== undefined && level <= p.notNowAt) return null
  return evolutionAt(stages, p.kind, level)
}

/** Every pet in the pen ready to evolve, in pen order. */
export const pendingEvolutions = (pen: Pen, stages: StagesOf): { pet: Caught; into: string }[] =>
  pen.pets.flatMap((pet) => {
    const into = readyToEvolve(pet, stages)
    return into ? [{ pet, into }] : []
  })

const seenWith = (pen: Pen, ...kinds: string[]): readonly string[] => [...new Set([...(pen.seen ?? []), ...kinds])]

/** Yes: the pet becomes its next stage, keeping everything else, and the new kind counts as seen. */
export function evolve(pen: Pen, uid: string, stages: StagesOf, now: number): Pen {
  const p = pen.pets.find((x) => x.uid === uid)
  const into = p ? readyToEvolve(p, stages) : null
  if (!p || !into) return pen
  const { notNowAt: _, ...rest } = p
  return { ...pen, pets: pen.pets.map((x) => (x.uid === uid ? { ...rest, kind: into, evolvedAt: now } : x)), seen: seenWith(pen, p.kind, into) }
}

/** Not now: it asks again once it has gone up a level. */
export function notNow(pen: Pen, uid: string): Pen {
  return { ...pen, pets: pen.pets.map((x) => (x.uid === uid ? { ...x, notNowAt: levelOf(x.xp) } : x)) }
}

/** Kinds the rider has seen: the pen's record and every pet in it now. */
export const seenKinds = (pen: Pen): ReadonlySet<string> => new Set([...(pen.seen ?? []), ...pen.pets.map((p) => p.kind)])

/** Marks kinds as seen (met in a fight, say). */
export const markSeen = (pen: Pen, ...kinds: string[]): Pen => (kinds.every((k) => pen.seen?.includes(k)) ? pen : { ...pen, seen: seenWith(pen, ...kinds) })
