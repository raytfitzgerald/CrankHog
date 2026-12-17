// The pets that fight, by the Locker's ids (Hoggeymon when it all ships). A
// bout is set up from ids and levels only, and every phone works the stats out
// from this list, so nobody can send a pet stronger than it is. Base stats are
// the design's (draftwork pet battles); unlock minutes are the minutes ladder's.

import type { PetDef } from './bout'
import { MOVES } from './moves'
import type { Stats } from './stats'
import type { BattleType } from './types'

export interface PetKind {
  readonly id: string
  readonly name: string
  readonly type: BattleType
  readonly base: Stats
  readonly unlockMin: number
}

const kind = (id: string, name: string, type: BattleType, [legs, punch, guard, snap]: readonly [number, number, number, number], unlockMin: number): PetKind => ({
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

export const petKind = (id: string): PetKind | undefined => PET_KINDS.find((k) => k.id === id)

const SKILL: Readonly<Record<BattleType, string>> = { climb: 'threshold-blast', sprint: 'breakaway', diesel: 'second-wind', spin: 'wall-of-legs' }

/** A type's moves for now: its four core moves and its power skill (moves by pet come with the move dex). */
export const movesForType = (type: BattleType): readonly string[] => [
  ...MOVES.filter((m) => m.type === type && m.kind !== 'skill' && !m.free).map((m) => m.id),
  SKILL[type],
]

/** A pet ready for a bout, from its id and level: null for an id this build doesn't know. */
export function petDef(id: string, level: number): PetDef | null {
  const k = petKind(id)
  if (!k) return null
  return { ...k, level, moves: movesForType(k.type) }
}
