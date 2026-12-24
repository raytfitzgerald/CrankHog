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

/**
 * A new pet's base stats from where it is on the ladder: the more minutes it takes, the more it has in all (from
 * about the Pigeon's 360 at the bottom to about the Dragon's 470 near the top), spread by its type. A big one has a
 * little more.
 */
export function ladderBase(p: Pick<LadderPet, 'id' | 'type' | 'min' | 'f'>): [number, number, number, number] {
  const total = (340 + 38 * Math.log10(Math.max(30, p.min) / 30)) * (p.f?.includes('big') ? 1.04 : 1)
  const s = SPREAD[p.type]
  return [0, 1, 2, 3].map((i) => Math.round(total * s[i]! * lean(p.id, i))) as [number, number, number, number]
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
export const FEAT_KINDS: readonly PetKind[] = FEAT_PETS.map((p) => {
  const s = SPREAD[p.type]
  const base = [0, 1, 2, 3].map((i) => Math.round(FEAT_TOTAL[p.rarity] * s[i]! * lean(p.id, i))) as [number, number, number, number]
  return kind(p.id, p.name, p.type, base, FEAT_TIER_MIN[p.rarity])
})

const BY_ID = new Map([...ALL_KINDS, ...FEAT_KINDS].map((k) => [k.id, k]))
export const petKind = (id: string): PetKind | undefined => BY_ID.get(id)

/** A type's core moves and its power skill: what every pet of it knows at level 1. */
export const movesForType = (type: BattleType): readonly string[] => coreFor(type)

/** A pet ready for a bout, from its id and level: null for an id this build doesn't know. */
/** A pet of a level, with the moves the rider picked for it (`chosen`, checked against what it knows) or its core five. */
export function petDef(id: string, level: number, chosen?: readonly string[], opts: { live?: boolean } = {}): PetDef | null {
  const k = petKind(id)
  if (!k) return null
  return { ...k, level, moves: chosen ? loadout(k.id, k.type, level, chosen, opts) : movesForType(k.type) }
}
