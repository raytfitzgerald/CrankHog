// How strong a new Hoggeymon joins (Ray, 24 December 2026: "the more you ride the more powerful you actually get",
// and a good milestone must never bring one worthless next to a map find). Each way in has its own job: the map gives
// variety, riding gives power, feats and hours ridden give the best ones.
// Since 25 December 2026 joins go by level (Ray: level means something; a rare kind starts about level with the
// rest and grows into its strength, stats.ts):
// - A map find joins at half the level it was found at, never above the team's average.
// - A feat's Hoggeymon joins at the team's average level, a few over it the rarer it is; each with a floor, so a new
//   rider's is exciting too.
// - Hours ridden (every real ride, from before Hoggeymon too) bring a special at 5, 25, 100, 250 and 500 hours,
//   at the team's top level or past it, never under the milestone's floor.
// - Riding XP is doubled for a Hoggeymon below the team's average until it catches up, so none is left behind.
// "The team" is the rider's three strongest, whichever they have on.

import type { Caught } from './catching'
import { HOURS_PETS } from './dex/text-hours'
import { grownAs } from './evolve'
import type { Rarity } from './habitats'
import { petKind } from './pets'
import { clampLevel, statsAt } from './stats'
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
  return powerAt(grownAs(kindId, level), level)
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

/**
 * A map find's level when it joins: half its own, never over the team's average level. Level is what counts
 * (stats.ts: a rare kind starts about level with the rest and grows into its strength), so a find from a hard place is
 * a little better than one from an easy place at the same level, never a jump past the team.
 */
export function mapJoinLevel(_kindId: string, foundLevel: number, pets: readonly Caught[]): number {
  const { avg } = bestTeam(pets)
  return clampLevel(Math.max(1, Math.min(Math.max(avg, 1), Math.round(foundLevel / 2))))
}

/**
 * A feat's Hoggeymon, by rarity: at the team's average level, the rarer a few levels over it, each never under its
 * floor (so a new rider's is exciting too). Feats bring kinds stronger than the map's at the same level, and map
 * finds stop at the team's average, so a feat never brings one weaker than the map can give.
 */
export const FEAT_JOIN: Readonly<Record<Rarity, { readonly over: number; readonly floor: number }>> = {
  c: { over: 0, floor: 4 },
  u: { over: 1, floor: 6 },
  r: { over: 2, floor: 9 },
  e: { over: 3, floor: 13 },
  l: { over: 5, floor: 18 },
}

/** A feat's Hoggeymon's level when it joins. */
export function featJoinLevel(_kindId: string, rarity: Rarity, pets: readonly Caught[]): number {
  const j = FEAT_JOIN[rarity]
  return clampLevel(Math.max(j.floor, bestTeam(pets).avg + j.over))
}

/** The hours-ridden milestones: each brings its special once, at the team's top level or past it, never under its floor. */
export const HOURS_MILESTONES: readonly { readonly hours: number; readonly floor: number; readonly over: number }[] = [
  { hours: 5, floor: 6, over: 0 },
  { hours: 25, floor: 12, over: 0 },
  { hours: 100, floor: 20, over: 1 },
  { hours: 250, floor: 28, over: 2 },
  { hours: 500, floor: 36, over: 3 },
]

/** The hours specials, in milestone order. */
export const HOURS_IDS: readonly string[] = HOURS_PETS.map((p) => p.id)

/** The level an hours special joins at. */
export function hoursJoinLevel(_kindId: string, m: (typeof HOURS_MILESTONES)[number], pets: readonly Caught[]): number {
  return clampLevel(Math.max(m.floor, bestTeam(pets).top + m.over))
}

/** A Hoggeymon's share of a ride's XP: double while it's below the team's average. */
export function rideXpFactor(xp: number, pets: readonly Caught[]): number {
  return levelForXp(xp) < bestTeam(pets).avg ? 2 : 1
}
