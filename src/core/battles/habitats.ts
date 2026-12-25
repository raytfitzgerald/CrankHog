// Where Hoggeymon hide and how often each turns up (Ray, 24 December 2026: "they should be able to be found in the
// water / mud / caves / long grass… it should be way more common to run into… a magikarp low level than… a high level
// charizard"). Every Hoggeymon that roams has a habitat, a rarity and the levels it lives at; a map lists the habitats
// it has, and a find at a (map, habitat) picks by rarity from everything living there whose levels meet the area's.
// The 108 feat Hoggeymon don't roam: a ride's feat brings them (feats.ts), so they're not here.

import type { Area } from './areas'

/** What a Hoggeymon hides in. 'town' is bins, sheds and gardens. Ids are persisted: never rename. */
export type Habitat = 'grass' | 'water' | 'mud' | 'cave' | 'sand' | 'rock' | 'snow' | 'wood' | 'town'
export const HABITATS: readonly Habitat[] = ['grass', 'water', 'mud', 'cave', 'sand', 'rock', 'snow', 'wood', 'town']

/** Common, uncommon, rare, epic, legendary: the feats' own letters. */
export type Rarity = 'c' | 'u' | 'r' | 'e' | 'l'

/** How much more often one turns up than another of the same place: a common one about 170 times a legendary. */
export const RARITY_WEIGHT: Readonly<Record<Rarity, number>> = { c: 100, u: 35, r: 10, e: 3, l: 0.6 }
/**
 * The weights with a scent bait going (items.ts): uncommon, rare and epic about twice as likely, legendary exactly as
 * rare as ever, so Hogbucks never make legendaries common.
 */
export const BAITED_WEIGHT: Readonly<Record<Rarity, number>> = { c: 100, u: 70, r: 22, e: 7, l: 0.6 }

export interface Roamer {
  readonly id: string
  readonly habitat: Habitat
  readonly rarity: Rarity
  /** The levels it lives at: found wherever an area's levels meet these, at a level in both. */
  readonly levels: readonly [number, number]
  /** One-place specials: only on these maps. */
  readonly only?: readonly string[]
}

/** The habitats on each outdoor map (the hiding tiles world.ts paints there). */
export const MAP_HABITATS: Readonly<Record<string, readonly Habitat[]>> = {
  'hub.town': ['grass', 'town', 'mud', 'wood', 'water'],
  'hub.route1': ['grass', 'wood', 'town', 'mud'],
  'hub.route2': ['grass', 'sand', 'rock', 'mud', 'wood', 'water'],
  'hub.quay': ['water', 'mud', 'sand', 'grass'],
  'hub.millbrook': ['grass', 'water', 'mud', 'wood', 'town'],
  'hub.route3': ['wood', 'grass', 'rock', 'water', 'snow'],
  'hub.crag': ['rock', 'cave', 'grass', 'town'],
  'hub.route5': ['grass', 'sand', 'mud', 'water'],
  'hub.saltpan': ['sand', 'water', 'rock'],
  'hub.route4': ['rock', 'snow', 'cave'],
  'hub.peak': ['snow', 'rock', 'cave'],
  'hub.route6': ['wood', 'grass', 'mud', 'water'],
  'hub.fern': ['wood', 'water', 'mud', 'cave', 'grass'],
  'hub.route7': ['snow', 'rock', 'cave', 'water', 'wood', 'mud'],
  'hub.sky': ['snow', 'rock', 'cave', 'grass', 'town'],
}

/**
 * Who lives in a map's long grass: its own grass dwellers, or on a map with none (salt flats, mountain passes) the
 * first habitat it has, so long grass there is never empty (players' test: 480 steps in Saltpan's grass found nothing).
 */
export function grassStandsIn(map: string): Habitat {
  const hs = MAP_HABITATS[map] ?? []
  return hs.includes('grass') || !hs.length ? 'grass' : hs[0]!
}

/** A find at its spot: which Hoggeymon and at what level. */
export interface Find {
  readonly id: string
  readonly level: number
}

/** Where two level ranges meet, or null. */
export function overlap(a: readonly [number, number], b: readonly [number, number]): [number, number] | null {
  const lo = Math.max(a[0], b[0])
  const hi = Math.min(a[1], b[1])
  return lo <= hi ? [lo, hi] : null
}

/** Everything that can turn up in this habitat of this area, each with its weight before the rider's own count. */
export function livingAt(roamers: readonly Roamer[], area: Area, habitat: Habitat): { r: Roamer; levels: [number, number] }[] {
  if (!(MAP_HABITATS[area.map] ?? []).includes(habitat)) return []
  const out: { r: Roamer; levels: [number, number] }[] = []
  for (const r of roamers) {
    if (r.habitat !== habitat || (r.only && !r.only.includes(area.map))) continue
    const levels = overlap(r.levels, area.levels)
    if (levels) out.push({ r, levels })
  }
  return out
}

/** About one find in this many is at the top of what it could be. */
export const TOP_ONE_IN = 20
/** How hard levels lean low inside the range: 1 is even, more is lower. */
export const LEVEL_LEAN = 1.4

/**
 * A find in this habitat of this area, from a stream of numbers in [0, 1): picked by rarity (kinds the rider owns
 * already at `ownedWeight` of their weight), at a level where its levels and the area's meet, leaning low. Null where
 * nothing lives.
 */
export function findIn(
  roamers: readonly Roamer[],
  area: Area,
  habitat: Habitat,
  owned: ReadonlySet<string>,
  ownedWeight: number,
  r: () => number,
  rarity: Readonly<Record<Rarity, number>> = RARITY_WEIGHT,
): Find | null {
  const here = livingAt(roamers, area, habitat)
  if (!here.length) return null
  const weights = here.map(({ r: x }) => rarity[x.rarity] * (owned.has(x.id) ? ownedWeight : 1))
  let pick = r() * weights.reduce((a, w) => a + w, 0)
  let at = here.length - 1
  for (let i = 0; i < here.length; i++) {
    pick -= weights[i]!
    if (pick < 0) {
      at = i
      break
    }
  }
  const [lo, hi] = here[at]!.levels
  const level = r() < 1 / TOP_ONE_IN ? hi : lo + Math.floor(Math.pow(r(), LEVEL_LEAN) * (hi - lo))
  return { id: here[at]!.r.id, level }
}
