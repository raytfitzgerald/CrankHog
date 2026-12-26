// Hoggeymon items bought with Hogbucks (December 2026, Ray: "something that will give health to hoggeymon without
// having to bike"; his four: the shake, the feed bag, the gel and the bait). The rule they all keep: Hogbucks never buy
// XP or a charged move, and no item is ever used in a fight with a friend. Bought in the Trough or any town's shop
// (core/hogbucks/shop.ts, the database's hogbucks_prices) and spent one at a time through hogbucks_use.

import { activePet, type Bout, type BoutEvent, type BoutPet, type SideId } from './bout'
import { playTurns, type Turn } from './match'

/** Gets one tired Hoggeymon ready again, no ride needed. */
export const SHAKE = 'recovery-shake'
/** Gets the whole tired team ready again. */
export const FEED_BAG = 'feed-bag'
/** Gives back part of the Legs of the Hoggeymon in the ring, once a fight: wild, gym and road guard fights only. */
export const GEL = 'energy-gel'
/** Rarer Hoggeymon come out of hiding more often for the next BAIT_FINDS finds. Legendaries stay as rare as ever. */
export const BAIT = 'scent-bait'

export const HOGGEYMON_ITEMS = [SHAKE, FEED_BAG, GEL, BAIT] as const

/** The share of its Legs the gel gives back. */
export const GEL_SHARE = 0.4
/** Gels a fight: one, so a gym or a guard is still won by riding. */
export const GELS_A_FIGHT = 1
/** Finds a bait lasts. */
export const BAIT_FINDS = 10

/**
 * The fight with a gel taken just now: the Hoggeymon in the ring gets GEL_SHARE of its Legs back, never past full.
 * Null when it wouldn't do anything (bonked, or already full).
 */
export function gelBout(bout: Bout, side: SideId): { bout: Bout; log: BoutEvent[] } | null {
  const me = bout[side]
  const p = activePet(me)
  if (p.legs <= 0 || p.legs >= p.stats.legs) return null
  const legs = Math.min(p.stats.legs, p.legs + Math.round(p.stats.legs * GEL_SHARE))
  const pets = me.pets.map((q, j): BoutPet => (j === me.active ? { ...q, legs } : q))
  return { bout: { ...bout, [side]: { ...me, pets } }, log: [{ k: 'heal', side, amount: legs - p.legs, pet: p.id, share: GEL_SHARE }] }
}

/** Why a gel can't be taken now, or null. `gels` are the rounds one was taken in this fight. */
export function gelProblem(bout: Bout, gels: readonly number[] | undefined): string | null {
  if (bout.winner) return 'The fight is over.'
  // short: it's the hint under GEL in the fight menu
  if ((gels?.length ?? 0) >= GELS_A_FIGHT) return 'One gel a fight.'
  const p = activePet(bout.a)
  if (p.legs <= 0) return 'It has bonked.'
  if (p.legs >= p.stats.legs) return 'Fresh. Save it.'
  return null
}

/** The turn a gel takes: the Hoggeymon has it instead of a move, as a rest. */
export const GEL_TURN: Turn = { kind: 'rest' }

/**
 * A fight against the computer played from the rider's turns: each round the rider's turn and the computer's answer,
 * with a gel first in the rounds listed in `gels`. Every replay of a fight with items goes through here, so every
 * device comes to the same fight.
 */
export function playFight(
  start: Bout,
  turns: readonly Turn[],
  gels: readonly number[] | undefined,
  foe: (b: Bout) => Turn,
  /** The fight's luck seed (luck.ts), for one started with luck. */
  luck?: string,
): { bout: Bout; logs: BoutEvent[][] } {
  let bout = start
  const logs: BoutEvent[][] = []
  for (let i = 0; i < turns.length; i++) {
    if (bout.winner) break
    const r = playRound(bout, turns[i]!, !!gels?.includes(i), foe, luck)
    bout = r.bout
    logs.push(r.log)
  }
  return { bout, logs }
}

/** One round of such a fight: the gel (when taken), the rider's turn and the computer's. */
export function playRound(bout: Bout, turn: Turn, gel: boolean, foe: (b: Bout) => Turn, luck?: string): { bout: Bout; log: BoutEvent[] } {
  const g = gel ? gelBout(bout, 'a') : null
  const before = g?.bout ?? bout
  const r = playTurns(before, turn, foe(before), luck)
  return { bout: r.bout, log: [...(g?.log ?? []), ...r.log] }
}

/** The gels kept with a fight, read back: whole round numbers, at most GELS_A_FIGHT. */
export function readGels(v: unknown): number[] | undefined {
  if (!Array.isArray(v)) return undefined
  const out = v.filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0).slice(0, GELS_A_FIGHT)
  return out.length ? out : undefined
}

/** A bait's finds left, by the purchase it came from (merged by the lowest each device has, so two never double up). */
export type Baits = Readonly<Record<string, number>>

/** Finds left on every bait the rider has going. */
export const baitLeft = (baits: Baits | undefined): number => Object.values(baits ?? {}).reduce((a, n) => a + Math.max(0, n), 0)

/** The baits after one find: the oldest still going loses one, and an empty one is let go. */
export function baitAfterFind(baits: Baits | undefined): Baits | undefined {
  if (!baits) return undefined
  const keys = Object.keys(baits)
    .filter((k) => (baits[k] ?? 0) > 0)
    .sort()
  if (!keys.length) return undefined
  const out: Record<string, number> = {}
  for (const k of keys) out[k] = baits[k]!
  out[keys[0]!] = out[keys[0]!]! - 1
  // a used-up bait stays at 0 so a device's older copy can't bring it back to life in a merge
  return out
}

/** Two devices' baits: every bait either has, at the fewer finds left. */
export function mergeBaits(a: Baits | undefined, b: Baits | undefined): Baits | undefined {
  if (!a && !b) return undefined
  const out: Record<string, number> = { ...(a ?? {}) }
  for (const [k, n] of Object.entries(b ?? {})) out[k] = Math.min(n, out[k] ?? n)
  return out
}

/** Baits read back. */
export function readBaits(v: unknown): Baits | undefined {
  if (typeof v !== 'object' || v === null) return undefined
  const out = Object.entries(v).filter(([k, n]) => k.length <= 64 && typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= BAIT_FINDS)
  return out.length ? Object.fromEntries(out) : undefined
}
