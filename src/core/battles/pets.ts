// The pets that fight, by the Locker's ids (Hoggeymon when it all ships). A
// bout is set up from ids and levels only, and every phone works the stats out
// from this list, so nobody can send a pet stronger than it is. Base stats are
// the design's (draftwork pet battles); unlock minutes are the minutes ladder's.

import type { PetDef } from './bout'
import { coreFor, loadout } from './learnset'
import type { Stats } from './stats'
import type { BattleType } from './types'
import { LADDER, type LadderPet } from './dex/text-ladder'
import { FEAT_PETS, type Rarity } from './dex/text-feats'
import { WILD_PETS } from './dex/text-wild'
import { HOURS_PETS } from './dex/text-hours'
import { GROWN_PETS, type GrownPet } from './dex/text-grown'

export interface PetKind {
  readonly id: string
  readonly name: string
  readonly type: BattleType
  readonly base: Stats
  readonly unlockMin: number
}

const kind = (
  id: string,
  name: string,
  type: BattleType,
  [legs, punch, guard, snap]: readonly [number, number, number, number],
  unlockMin: number,
): PetKind => ({
  id,
  name,
  type,
  base: { legs, punch, guard, snap },
  unlockMin,
})

export const PET_KINDS: readonly PetKind[] = [
  kind('pet.elder', 'Elder dragon', 'climb', [150, 145, 130, 115], 100000),
  kind('pet.phoenix', 'Phoenix', 'sprint', [125, 140, 105, 150], 150000),
  kind('pet.dragon', 'Dragon', 'climb', [130, 125, 115, 100], 60000),
  kind('pet.geese', 'Goose gang', 'sprint', [110, 125, 95, 125], 48000),
  kind('pet.ufo', 'UFO', 'spin', [105, 115, 110, 120], 33333),
  kind('pet.ghost', 'Friendly ghost', 'diesel', [115, 95, 115, 105], 23000),
  kind('pet.drone', 'Paparazzi drone', 'spin', [95, 105, 100, 130], 16000),
  kind('pet.ducks', 'Duck family', 'diesel', [120, 95, 110, 100], 14000),
  kind('pet.drake', 'Drake', 'climb', [105, 110, 95, 95], 45000),
  kind('pet.crab', 'Crab', 'climb', [110, 95, 125, 75], 5500),
  kind('pet.dog', 'Sausage dog', 'sprint', [90, 115, 85, 115], 2750),
  kind('pet.goose', 'The goose', 'sprint', [90, 110, 80, 110], 7500),
  kind('pet.pigeon', 'Pigeon', 'spin', [85, 85, 80, 110], 500),
  kind('pet.hatchling', 'Hatchling', 'climb', [75, 80, 70, 75], 30000),
]

/** How each type spreads its strength: Legs, Punch, Guard, Snap. */
const SPREAD: Record<BattleType, readonly [number, number, number, number]> = {
  sprint: [0.22, 0.28, 0.2, 0.3],
  climb: [0.3, 0.26, 0.28, 0.16],
  diesel: [0.3, 0.22, 0.28, 0.2],
  spin: [0.22, 0.24, 0.24, 0.3],
}

/** A small, fixed lean of its own from its id, so two pets of a type and a rung aren't twins. */
function lean(id: string, i: number): number {
  let h = 2166136261
  for (const c of `${id}:${i}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return 0.95 + ((h >>> 0) % 1000) / 10000
}

/** A strength in all, spread over the four by type and its own lean. */
function spread(id: string, type: BattleType, total: number): [number, number, number, number] {
  return [0, 1, 2, 3].map((i) => Math.round(total * SPREAD[type][i]! * lean(id, i))) as [number, number, number, number]
}

/**
 * A new pet's base stats from where it is on the ladder: the more minutes it takes, the more it has in all (from
 * about the Pigeon's 360 at the bottom to about the Dragon's 470 near the top), spread by its type. A big one has a
 * little more.
 */
export function ladderBase(p: Pick<LadderPet, 'id' | 'type' | 'min' | 'f'>): [number, number, number, number] {
  const total = (340 + 38 * Math.log10(Math.max(30, p.min) / 30)) * (p.f?.includes('big') ? 1.04 : 1)
  return spread(p.id, p.type, total)
}

/** The ladder's new pets (the Locker's own are already above, at their own minutes). */
export const LADDER_KINDS: readonly PetKind[] = LADDER.filter((p) => p.body).map((p) => kind(p.id, p.name, p.type, ladderBase(p), p.min))

/** Every pet that fights: the Locker's fourteen and the ladder's new hundred. */
export const ALL_KINDS: readonly PetKind[] = [...PET_KINDS, ...LADDER_KINDS]

/** A feat pet's strength from its rarity: a common one about a mid-ladder pet, a legendary one about the Dragon. */
const FEAT_TOTAL: Readonly<Record<Rarity, number>> = { c: 430, u: 450, r: 470, e: 500, l: 540 }

/**
 * Where a feat Hoggeymon starts, as if it had taken this many minutes on the old ladder (Ray, 24 December 2026: a good
 * milestone should never bring one that's worthless next to what the map gives): it sets the share of its level 100
 * stats it has at level 1 (stats.ts), a common one about a mid-ladder Hoggeymon's, a legendary one near the Phoenix's.
 */
export const FEAT_TIER_MIN: Readonly<Record<Rarity, number>> = { c: 120_000, u: 135_000, r: 150_000, e: 150_000, l: 150_000 }

/**
 * The feat pets (dex/text-feats.ts): unlocked by a feat on a ride (feats.ts), never by minutes, so they're kept out
 * of ALL_KINDS, which the areas deal from. Their `unlockMin` is their rarity's FEAT_TIER_MIN.
 */
export const FEAT_KINDS: readonly PetKind[] = FEAT_PETS.map((p) =>
  kind(p.id, p.name, p.type, spread(p.id, p.type, FEAT_TOTAL[p.rarity]), FEAT_TIER_MIN[p.rarity]),
)

/** A wild one's strength from its rarity, before its own `might`: the commonest under a Pigeon, a legendary past the Dragon. */
const WILD_TOTAL: Readonly<Record<Rarity, number>> = { c: 360, u: 400, r: 440, e: 470, l: 530 }
/** The minutes a wild one counts as, for how strong it starts out at level 1 (stats.ts): nobody unlocks it by riding them. */
const WILD_MIN: Readonly<Record<Rarity, number>> = { c: 60, u: 1000, r: 8000, e: 40000, l: 90000 }

/**
 * The wild ones (dex/text-wild.ts): found out in the walking world by habitat and rarity (roamers.ts), never dealt a
 * home by the minutes ladder or sent home after a ride, so they're kept out of ALL_KINDS.
 */
export const WILD_KINDS: readonly PetKind[] = WILD_PETS.map((p) =>
  kind(p.id, p.name, p.type, spread(p.id, p.type, (WILD_TOTAL[p.rarity] * p.might) / 100), WILD_MIN[p.rarity]),
)

/**
 * The minutes each hours one counts as, by its hours: the later ones are strong from the level they join at, the first
 * grows with the rider, so a new rider's floor (power.ts) doesn't walk them past the first road guards.
 */
const HOURS_MIN: Readonly<Record<number, number>> = { 5: 20_000, 25: 40_000, 100: 70_000, 250: 110_000, 500: 150_000 }

/** The five that hours of riding bring (dex/text-hours.ts), out of ALL_KINDS as well. */
export const HOURS_KINDS: readonly PetKind[] = HOURS_PETS.map((p) => kind(p.id, p.name, p.type, spread(p.id, p.type, p.total), HOURS_MIN[p.hours]!))

/** A grown one's strength from how grand a stage it is; a ladder one is always a good step past what it grew from. */
const GROWN_TOTAL: Readonly<Record<GrownPet['stage'], number>> = { u: 415, r: 445, e: 485 }
const LADDER_STEP = 40
const LADDER_GROWN_MAX = 525
/** What a feat's grows to, by its feat's rarity: past anything common the map gives, however far that has grown. */
const FEAT_GROWN_TOTAL: Readonly<Record<Rarity, number>> = { c: 520, u: 524, r: 529, e: 535, l: 540 }
/** The first hours one grown: just under the next, which takes twenty hours more. */
const HOURS_GROWN_TOTAL = 516
/** The minutes a grown one counts as at the least, for how strong it is at a level (stats.ts), by its stage. */
const GROWN_MIN: Readonly<Record<GrownPet['stage'], number>> = { u: 1000, r: 8000, e: 40000 }

const FEAT_RARITY = new Map(FEAT_PETS.map((p) => [p.id, p.rarity]))
const HOURS_IDS = new Set(HOURS_PETS.map((p) => p.id))
const sum = (b: Stats): number => b.legs + b.punch + b.guard + b.snap

/**
 * The ones you can only grow (dex/text-grown.ts), out of ALL_KINDS too: never dealt a home, found or brought. Each starts
 * from what it grew from, so growing never makes one weaker, and what a feat brought stays ahead of the map's.
 */
export const GROWN_KINDS: readonly PetKind[] = (() => {
  const known = new Map([...ALL_KINDS, ...FEAT_KINDS, ...WILD_KINDS, ...HOURS_KINDS].map((k) => [k.id, k]))
  const ladder = new Set(ALL_KINDS.map((k) => k.id))
  return GROWN_PETS.map((p) => {
    const from = known.get(p.from)!
    const feat = FEAT_RARITY.get(p.from)
    let total = GROWN_TOTAL[p.stage]
    if (feat) total = FEAT_GROWN_TOTAL[feat]
    else if (HOURS_IDS.has(p.from)) total = HOURS_GROWN_TOTAL
    else if (ladder.has(p.from)) total = Math.min(LADDER_GROWN_MAX, Math.max(total, sum(from.base) + LADDER_STEP))
    // its lean moves the four about, not the sum, so no grown one ends past the Elder dragon
    const leaned = spread(p.id, p.type, total)
    const even = spread(p.id, p.type, (total * total) / leaned.reduce((a, b) => a + b, 0))
    const k = kind(p.id, p.name, p.type, even, Math.max(from.unlockMin, GROWN_MIN[p.stage]))
    known.set(k.id, k)
    if (ladder.has(p.from)) ladder.add(k.id)
    return k
  })
})()

/** Every kind there is. */
export const EVERY_KIND: readonly PetKind[] = [...ALL_KINDS, ...FEAT_KINDS, ...WILD_KINDS, ...HOURS_KINDS, ...GROWN_KINDS]

const BY_ID = new Map(EVERY_KIND.map((k) => [k.id, k]))
export const petKind = (id: string): PetKind | undefined => BY_ID.get(id)

/**
 * A name as it reads after other words: a leading "The" goes, so it's "a level 22 Goose" and "Your Goose", never "Your
 * The goose". For kinds' names in sentences, and a pet's name where it's the kind's own.
 */
export const plainName = (name: string): string => (/^The \S/.test(name) ? name.charAt(4).toUpperCase() + name.slice(5) : name)
/** A kind's name for a sentence (plainName), or `or` for a kind this build doesn't know. */
export const kindWords = (id: string, or = 'Hoggeymon'): string => {
  const k = BY_ID.get(id)
  return k ? plainName(k.name) : or
}

/** "a" or "an" before a name, by how it's said: an Elder dragon, a UFO, a Unicorn. */
export const aOrAn = (name: string): string => (/^(?!ufo|uni|eu|one)[aeiou]/i.test(name) ? 'an' : 'a')

/** A type's core moves and its power skill: what every pet of it knows at level 1. */
export const movesForType = (type: BattleType): readonly string[] => coreFor(type)

/** A pet ready for a bout, from its id and level: null for an id this build doesn't know. */
/** A pet of a level, with the moves the rider picked for it (`chosen`, checked against what it knows) or its core five. */
export function petDef(id: string, level: number, chosen?: readonly string[], opts: { live?: boolean } = {}): PetDef | null {
  const k = petKind(id)
  if (!k) return null
  return { ...k, level, moves: chosen ? loadout(k.id, k.type, level, chosen, opts) : movesForType(k.type) }
}
