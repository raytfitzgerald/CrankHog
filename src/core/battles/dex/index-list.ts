// The Hoggeymon index (Ray, 26 December 2026: "a hoggeymon index that the user can look through and every time they
// encounter a new hoggeymon the greyed out hoggeymon in the index can be selected"): every kind in the order the index
// lists them, by where a line starts (a habitat, a feat, hours ridden) with each line's stages side by side, and which
// of them a save says the rider has met. The pen keeps the record (evolution.ts `seenKinds`); `metFromSave` fills in
// what was met before it was kept.
import type { Bout, SideId } from '../bout'
import { grewAt, grownAs, lineOf } from '../evolve'
import { GYMS } from '../gyms'
import { HABITATS, type Habitat } from '../habitats'
import { EVERY_KIND, petKind } from '../pets'
import { ROAMERS } from '../roamers'
import { clampLevel } from '../stats'
import { isGuard, trainerById } from '../trainers'
import { FEAT_PETS } from './text-feats'
import { HOURS_PETS } from './text-hours'

export type IndexGroup = Habitat | 'feat' | 'hours'
export const INDEX_GROUPS: readonly IndexGroup[] = [...HABITATS, 'feat', 'hours']

export interface IndexEntry {
  readonly id: string
  readonly name: string
  readonly group: IndexGroup
  /** Never found or brought: only grown from the stage before it. */
  readonly grownOnly: boolean
}

const ROAM = new Map(ROAMERS.map((r) => [r.id, r]))
const FEATS = new Set(FEAT_PETS.map((p) => p.id))
const HOURS = new Map(HOURS_PETS.map((p) => [p.id, p.hours]))

function groupOf(id: string): IndexGroup {
  const base = lineOf(id)[0]!
  if (FEATS.has(base)) return 'feat'
  if (HOURS.has(base)) return 'hours'
  return ROAM.get(base)?.habitat ?? 'grass'
}

/** Every kind, in the index's order: by group, the lowest levels first, and a line's stages together. */
export const INDEX: readonly IndexEntry[] = (() => {
  const order = new Map(EVERY_KIND.map((k, i) => [k.id, i]))
  const rows = EVERY_KIND.map((k) => {
    const line = lineOf(k.id)
    const base = line[0]!
    return {
      entry: { id: k.id, name: k.name, group: groupOf(k.id), grownOnly: !ROAM.has(k.id) && !FEATS.has(k.id) && !HOURS.has(k.id) },
      from: ROAM.get(base)?.levels[0] ?? HOURS.get(base) ?? 0,
      base: order.get(base) ?? 0,
      stage: line.length,
      at: order.get(k.id)!,
    }
  })
  rows.sort(
    (a, b) =>
      INDEX_GROUPS.indexOf(a.entry.group) - INDEX_GROUPS.indexOf(b.entry.group) || a.from - b.from || a.base - b.base || a.stage - b.stage || a.at - b.at,
  )
  return rows.map((r) => r.entry)
})()

const PLACE: Readonly<Record<Habitat, string>> = {
  grass: 'the long grass',
  water: 'the water',
  mud: 'the mud',
  cave: 'the caves',
  sand: 'the dunes',
  rock: 'the rubble and rock',
  snow: 'the snow',
  wood: 'the woods',
  town: 'the towns',
}

/** What the index says of one not met yet: roughly where to look, never its name. */
export function whereToLook(e: IndexEntry): string {
  if (e.grownOnly) return 'Only ever grown from the one before it.'
  if (e.group === 'feat') return 'Comes to you for something you do on a ride.'
  if (e.group === 'hours') return 'Comes to you for hours ridden.'
  const lives = ROAM.get(e.id)?.habitat ?? e.group
  return `Look in ${PLACE[lives]}.${grewAt(e.id) === null ? '' : ' It can be grown, too.'}`
}

/** The kinds on a side that have been in the ring so far: its first, and whoever came in after each bonk. */
export const cameOut = (bout: Bout, side: SideId): string[] => bout[side].pets.slice(0, bout[side].active + 1).map((p) => p.id)

/**
 * The kinds a save proves the rider has met, from before the pen kept them all: the teams of the road guards and gym
 * trainers beaten, of the leaders whose badges are held, and of the trainers beaten for XP (`wins`, the pen's
 * `day|trainer:<id>`). A trainer who fights at the rider's own level fielded theirs as grown as that took them, which
 * wasn't written down, so one of theirs counts only if it hasn't grown even at `topLevel`, the rider's highest.
 */
export function metFromSave(save: {
  readonly guards: readonly string[]
  readonly badges: Readonly<Record<string, unknown>>
  readonly wins: readonly string[]
  readonly topLevel: number
}): string[] {
  const out = new Set<string>()
  const beaten = [...save.guards, ...save.wins.flatMap((w) => (w.includes('|trainer:') ? [w.slice(w.indexOf('|trainer:') + 9)] : []))]
  for (const id of beaten) {
    const t = trainerById(id)
    if (!t) continue
    if (isGuard(t)) for (const p of t.team) out.add(grownAs(p, clampLevel(t.level!)))
    else for (const p of t.team) if (grownAs(p, clampLevel(save.topLevel + Math.max(0, t.over))) === p) out.add(p)
  }
  for (const g of GYMS) if (g.id in save.badges) for (const p of g.team) out.add(grownAs(p, g.level))
  return [...out].filter((id) => !!petKind(id))
}
