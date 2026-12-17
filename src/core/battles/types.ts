// Pet battles (December 2026, Ray's design; the creatures are "pets" until the
// whole thing ships, then Hoggeymon). The four types and what beats what:
// Sprint > Diesel > Climb > Spin > Sprint. A move against the type it beats
// lands for half again; against the type that beats it, for two thirds.

export type BattleType = 'sprint' | 'climb' | 'diesel' | 'spin'

export const BATTLE_TYPES: readonly BattleType[] = ['sprint', 'climb', 'diesel', 'spin']

/** The type each type beats. */
export const BEATS: Readonly<Record<BattleType, BattleType>> = { sprint: 'diesel', diesel: 'climb', climb: 'spin', spin: 'sprint' }

export const SUPER = 1.5
export const RESISTED = 0.67

/** How hard a move of type `move` lands on a pet of type `target`. */
export function effectiveness(move: BattleType, target: BattleType): number {
  if (BEATS[move] === target) return SUPER
  if (BEATS[target] === move) return RESISTED
  return 1
}
