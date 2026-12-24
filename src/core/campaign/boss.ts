// A boss in two phases (Ray, 17 December 2026). Phase one: the rider's team
// against the boss's beasts, off the bike, as often as they like. Phase two:
// Loin against the boss, live. Every beast still standing after phase one
// joins phase two and strikes every third round, through the bout's own
// `extra` hook, and the rider's deflect takes its share off. Win phase one
// outright and Loin faces the man alone; lose it and he can still ride him,
// with every beast at his side. Levels make a boss easier; they never lock
// the ride.

import { petForBout, type Bout, type BoutPet, type ExtraAttack, type PetDef, type SideId } from '../battles/bout'
import type { BattleType } from '../battles/types'
import { actOf } from './acts'
import type { Beast, Man } from './fights'

/** A beast joining the man phase strikes on rounds 3, 6, 9… */
export const BEAST_EVERY = 3
/** The power of a beast's strike in the man phase. */
export const BEAST_STRIKE_POWER = 50

/** Every story beast's base stats: even, with its type's stat a little up. */
const TILT: Record<BattleType, keyof PetDef['base']> = { sprint: 'snap', climb: 'guard', diesel: 'legs', spin: 'punch' }
const BEAST_MOVES: Record<BattleType, string[]> = {
  sprint: ['snap', 'jump', 'rattle'],
  climb: ['root', 'dig-in', 'grind-down'],
  diesel: ['steady-drip', 'long-pull', 'tempo-wall'],
  spin: ['whirl', 'spin-up', 'smooth-operator'],
}

/** A story beast as a pet for a bout. Beasts start as a pet that came free. */
export function beastPet(beast: Beast, index = 0): BoutPet {
  const base = { legs: 100, punch: 100, guard: 100, snap: 100, [TILT[beast.type]]: 115 }
  const def: PetDef = { id: `beast-${index}-${beast.name}`, name: beast.name, type: beast.type, base, unlockMin: 0, level: beast.level, moves: [...(beast.moves ?? BEAST_MOVES[beast.type])] }
  const raw = petForBout(def)
  const more = beast.extraLegs ?? 0
  const punch = Math.round(raw.stats.punch * (1 - (beast.softer ?? 0)))
  const pet = more || beast.softer ? { ...raw, legs: raw.legs + more, stats: { ...raw.stats, legs: raw.stats.legs + more, punch } } : raw
  const looks = beast.shown !== undefined ? { ...pet, level: beast.shown } : pet
  return beast.glances ? { ...looks, glances: beast.glances } : looks
}

/** The rider's team for a fight in a chapter, at the act's cap. Empty in Act IV. */
export function teamFor(chapter: number, team: readonly PetDef[]): BoutPet[] {
  const cap = actOf(chapter).teamCap
  if (cap === null) return []
  return team.slice(0, 3).map((p) => petForBout(p, { levelCap: cap }))
}

/** The beasts still standing when phase one ends, on the boss's side. */
export function standingBeasts(phaseOne: Bout, bossSide: SideId = 'b'): BoutPet[] {
  return phaseOne[bossSide].pets.filter((p) => p.legs > 0)
}

/**
 * The extra strikes for a round of phase two. `deflected` is the share of each
 * one the rider rode off, in the beasts' order (missing means none).
 */
export function beastStrikes(round: number, standing: readonly BoutPet[], bossSide: SideId, deflected: readonly number[] = []): ExtraAttack[] {
  if (round <= 0 || round % BEAST_EVERY !== 0) return []
  return standing.map((p, i) => ({ side: bossSide, name: p.name, type: p.type, power: BEAST_STRIKE_POWER, punch: p.stats.punch, deflected: deflected[i] ?? 0 }))
}

/**
 * Loin and the men he fights are set so a strike lands for its move's power:
 * 0.6 × power/100 × Punch × √(Punch/Guard) is the power itself when Punch and
 * Guard are both MAN_STAT. A man's Legs in the fight list are then the points
 * Loin's moves hit for (Market Haul 30, Dawn Raid 110). Loin has no levels.
 */
export const MAN_STAT = Math.round(100 / 0.6)
export const LOIN_LEGS = 300

const person = (id: string, name: string, legs: number, moves: readonly string[], type: BattleType = 'diesel'): BoutPet => ({
  id, name, type, level: 1, stats: { legs, punch: MAN_STAT, guard: MAN_STAT, snap: MAN_STAT }, legs, moves,
})

/** Loin in a man fight, with the moves the story has given him so far. */
export const loinPet = (moves: readonly string[]): BoutPet => person('loin', 'Loin', LOIN_LEGS, moves)

/** A man as the other side of a live fight. A fight that can't be won has no Legs to take. */
export function manPet(man: Man, moves: readonly string[], type: BattleType = 'diesel'): BoutPet {
  return person(`man-${man.name}`, man.name, man.legs ?? Number.MAX_SAFE_INTEGER, moves, type)
}
