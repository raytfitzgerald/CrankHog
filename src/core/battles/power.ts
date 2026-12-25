// How strong a new Hoggeymon joins (Ray, 24 December 2026: "the more you ride the more powerful you actually get",
// and a good milestone must never bring one worthless next to a map find). Each way in has its own job: the map gives
// variety, riding gives power, feats and hours ridden give the best ones.
// Strength is counted as power (the four stats added up), since a hard place's kind is strong even at a low level.
// - A map find joins at half the level it was found at, never above the team's average nor stronger than the
//   rider's strongest.
// - A feat's Hoggeymon joins by its rarity: as strong as the team's three best on average for a common one, a little
//   stronger for the rarer, an epic one as strong as the strongest and a legendary one stronger; each with a floor,
//   so a new rider's is exciting too.
// - Hours ridden (every real ride, from before Hoggeymon too) bring a special at 5, 25, 100, 250 and 500 hours,
//   as strong as the strongest or stronger, never under the milestone's floor.
// - Riding XP is doubled for a Hoggeymon below the team's average until it catches up, so none is left behind.
// "The team" is the rider's three strongest, whichever they have on.

import type { Caught } from './catching'
import { HOURS_PETS } from './dex/text-hours'
import { evolutionOf } from './evolve'
import type { Rarity } from './habitats'
import { petKind } from './pets'
import { clampLevel, MAX_LEVEL, statsAt } from './stats'
import { levelForXp } from './xp'

/** A Hoggeymon's strength at a level: its four stats added up (0 for an id this build doesn't know). */
export function powerAt(kindId: string, level: number): number {
  const k = petKind(kindId)
  if (!k) return 0
  const s = statsAt(k.base, clampLevel(level), k.unlockMin)
  return s.legs + s.punch + s.guard + s.snap
}

/**
 * Its strength at a level once it has grown as far as that level takes it: what it is a moment after joining, since the
 * app asks it to evolve straight away. Joins are matched on this, or a Hoggeymon joining a team that has evolved would be
 * placed at the level its first stage needs to match them, and then grow past them.
 */
export function grownPowerAt(kindId: string, level: number): number {
  let kind = kindId
  for (let next = evolutionOf(kind, level), n = 0; next && n < 8; next = evolutionOf(kind, level), n++) kind = next
  return powerAt(kind, level)
}

/** The rider's three highest levels' average, their top level, the strongest one's power and the three strongest's average power. */
export function bestTeam(pets: readonly Caught[]): { avg: number; top: number; power: number; avgPower: number } {
  const levels = pets.map((p) => levelForXp(p.xp)).sort((a, b) => b - a)
  const three = levels.slice(0, 3)
  if (!three.length) return { avg: 1, top: 1, power: 0, avgPower: 0 }
  const powers = pets.map((p) => powerAt(p.kind, levelForXp(p.xp))).sort((a, b) => b - a)
  const strongest = powers.slice(0, 3)
  return {
    avg: Math.round(three.reduce((a, l) => a + l, 0) / three.length),
    top: three[0]!,
    power: powers[0]!,
    avgPower: strongest.reduce((a, p) => a + p, 0) / strongest.length,
  }
}

/** The lowest level from `from` up at which a kind has at least this power. */
function levelForPower(kindId: string, power: number, from: number): number {
  let L = clampLevel(from)
  while (L < MAX_LEVEL && grownPowerAt(kindId, L) < power) L++
  return L
}

/**
 * A map find's level when it joins: half its own, never over the team's average level nor
 * its average power (a hard place's kind is strong even at a low level).
 */
export function mapJoinLevel(kindId: string, foundLevel: number, pets: readonly Caught[]): number {
  const { avg, avgPower } = bestTeam(pets)
  let L = clampLevel(Math.max(1, Math.min(Math.max(avg, 1), Math.round(foundLevel / 2))))
  while (L > 1 && avgPower > 0 && grownPowerAt(kindId, L) > avgPower) L--
  return L
}

/**
 * A feat's Hoggeymon, by rarity: a common one as strong as the team's three best on average, the rarer a little
 * stronger, an epic one as strong as the strongest and a legendary one past it; each with a floor. So a feat never
 * brings one weaker than the map can give (map finds stop at the team's average power).
 */
export const FEAT_JOIN: Readonly<Record<Rarity, { readonly share: number; readonly floor: number; readonly ofStrongest?: true }>> = {
  c: { share: 1, floor: 5 },
  u: { share: 1.05, floor: 10 },
  r: { share: 1.1, floor: 18 },
  e: { share: 1, floor: 26, ofStrongest: true },
  l: { share: 1.1, floor: 35, ofStrongest: true },
}

/** A feat's Hoggeymon: as strong as its share of the team's average (epic and legendary: of the strongest), never under its floor. */
export function featJoinLevel(kindId: string, rarity: Rarity, pets: readonly Caught[]): number {
  const j = FEAT_JOIN[rarity]
  const t = bestTeam(pets)
  return levelForPower(kindId, j.share * (j.ofStrongest ? t.power : t.avgPower), j.floor)
}

/** The hours-ridden milestones: each brings its special once, as strong as the strongest or past it, never under its floor. */
export const HOURS_MILESTONES: readonly { readonly hours: number; readonly floor: number; readonly share: number }[] = [
  { hours: 5, floor: 8, share: 1 },
  { hours: 25, floor: 14, share: 1 },
  { hours: 100, floor: 22, share: 1 },
  { hours: 250, floor: 30, share: 1.05 },
  { hours: 500, floor: 38, share: 1.1 },
]

/** The hours specials, in milestone order. */
export const HOURS_IDS: readonly string[] = HOURS_PETS.map((p) => p.id)

/** The level an hours special joins at. */
export function hoursJoinLevel(kindId: string, m: (typeof HOURS_MILESTONES)[number], pets: readonly Caught[]): number {
  return levelForPower(kindId, m.share * bestTeam(pets).power, m.floor)
}

/** A Hoggeymon's share of a ride's XP: double while it's below the team's average. */
export function rideXpFactor(xp: number, pets: readonly Caught[]): number {
  return levelForXp(xp) < bestTeam(pets).avg ? 2 : 1
}
