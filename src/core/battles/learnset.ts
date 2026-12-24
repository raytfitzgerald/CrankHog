// What a pet knows, by level: its type's four core moves and power skill from the start, then moves from the hand-
// written dex as it grows, as the old handheld games teach them. Every pet's list is fixed by its id, so every phone
// agrees on what a pet of a level knows. Signature moves are its own; the rest come from its type's pool.
//
// A pet holds five moves (and Push on), its core five to begin with; as it levels into a new one the rider forgets one
// to make room or lets it go (MoveMemory). It fights with those five where they're moves it knows, at least one a hit,
// and in a live bout only ones whose ask fits a round (LIVE_ASK_MAX_S); otherwise with its core five.

import { CORE_MOVES, DEX_MOVES, moveById, PUSH_ON, askSeconds, type Move } from './moves'
import type { BattleType } from './types'
import { grewAt, grownPet, lineOf, wildPet } from './evolve'
import type { Habitat } from './habitats'

/** The longest ask a live bout can ride in a round (a minute's effort, plus a little): longer ones are banked only. */
export const LIVE_ASK_MAX_S = 90

/** Levels a pet learns its pool moves at, then its four signatures. */
export const POOL_LEVELS: readonly number[] = [6, 12, 18, 24, 32, 40, 48, 56, 66, 78, 90]
export const SIGNATURE_LEVELS: readonly number[] = [15, 35, 60, 85]

const SKILL: Readonly<Record<BattleType, string>> = { climb: 'threshold-blast', sprint: 'breakaway', diesel: 'second-wind', spin: 'wall-of-legs' }

const hash = (s: string): number => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

/** The type's four core moves and its power skill: what every pet knows at level 1. */
export const coreFor = (type: BattleType): readonly string[] => [
  ...CORE_MOVES.filter((m) => m.type === type && m.kind !== 'skill' && !m.free).map((m) => m.id),
  SKILL[type],
]

const POOLS = new Map<BattleType, Move[]>()
function poolOf(type: BattleType): Move[] {
  let p = POOLS.get(type)
  if (!p) {
    // the type's dex moves that anyone of it can learn, that a bout can use: hits, guards and tricks, the odd mystery
    p = DEX_MOVES.filter((m) => m.type === type && !m.onlyPet && !m.habitat && m.kind !== 'dud')
    POOLS.set(type, p)
  }
  return p
}

const HABITAT_POOLS = new Map<Habitat, Move[]>()
/** What a habitat teaches the wild ones that live in it, of every type. */
function habitatPool(h: Habitat): Move[] {
  let p = HABITAT_POOLS.get(h)
  if (!p) {
    p = DEX_MOVES.filter((m) => m.habitat === h && m.kind !== 'dud')
    HABITAT_POOLS.set(h, p)
  }
  return p
}

/** What a move is for, to spread what a pet learns. */
export type MoveRole = 'hit' | 'protect' | 'heal' | 'weaken' | 'boost'

const HEALS = new Set(['heal25', 'teamHeal40'])
const WEAKENS = new Set(['foeGuardDown', 'foeSnapDown', 'foePunchDown', 'foeGritUp2'])

export const roleOf = (m: Move): MoveRole => {
  if (m.effects.some((e) => HEALS.has(e))) return 'heal'
  if (m.power > 0) return 'hit'
  if (m.kind === 'guard' || m.effects.includes('blockAll2')) return 'protect'
  if (m.effects.some((e) => WEAKENS.has(e))) return 'weaken'
  return 'boost'
}

/** The kind of move each pool level teaches, in turn. */
const SPREAD: readonly MoveRole[] = ['hit', 'protect', 'weaken', 'heal', 'hit', 'boost', 'hit', 'weaken', 'protect', 'heal', 'hit']

/**
 * Which of the pool levels a wild Hoggeymon learns from its habitat, and how strong a hit it may be there: small ones
 * early, the big ones last. The others come from its type's pool, like everyone's.
 */
const FROM_HABITAT: ReadonlyMap<number, readonly [number, number]> = new Map([
  [0, [0, 55]],
  [3, [0, 200]],
  [4, [50, 75]],
  [5, [0, 200]],
  [7, [0, 200]],
  [8, [0, 200]],
  [10, [80, 200]],
])

/** A hit's whole strength, both blows of a double one. */
const strength = (m: Move): number => m.power * (m.effects.includes('twoHits') ? 2 : 1)

/**
 * The levels an evolved one learns its four signatures at, from the level it evolves at: the first right away, the
 * last by 97, closer together for one that grew late.
 */
export const evolvedSignatureLevels = (at: number): readonly number[] => {
  const room = Math.min(1, (97 - at) / 34)
  return [1, 8, 20, 34].map((n) => at + Math.max(1, Math.round(n * room)))
}

export interface Learned {
  readonly level: number
  readonly moveId: string
}

const LEARNSETS = new Map<string, readonly Learned[]>()

/** Everything a pet learns, in order: the core at 1, then its pool and signature moves at their levels. */
export function learnset(petId: string, type: BattleType): readonly Learned[] {
  const had = LEARNSETS.get(petId)
  if (had) return had
  const out: Learned[] = coreFor(type).map((moveId) => ({ level: 1, moveId }))
  const line = lineOf(petId)
  // one and what it grows into learn the same pool moves, so evolving never changes what's still to come
  const seed = line[0]!
  const wild = wildPet(seed)
  const taken = new Set<string>()
  POOL_LEVELS.forEach((level, i) => {
    const hits = wild && FROM_HABITAT.get(i)
    const pool = hits ? habitatPool(wild.habitat).filter((m) => !m.power || (strength(m) >= hits[0] && strength(m) <= hits[1])) : poolOf(type)
    if (!pool.length) return
    // a fixed walk through the pool from the pet's own seed, each level after a kind of move in turn, so every pet
    // learns some of each: hits, guards, heals, moves that weaken the foe and moves that build itself up
    const want = SPREAD[i % SPREAD.length]!
    const some = pool.filter((m) => roleOf(m) === want && !taken.has(m.id))
    const from = some.length ? some : pool.filter((m) => !taken.has(m.id))
    if (!from.length) return
    const m = from[hash(`${seed}:${i}`) % from.length]!
    taken.add(m.id)
    out.push({ level, moveId: m.id })
  })
  const at = grewAt(petId)
  const own = DEX_MOVES.filter((m) => m.onlyPet === petId)
  if (at !== null && (wildPet(petId) || grownPet(petId))) {
    const levels = evolvedSignatureLevels(at)
    own.forEach((m, i) => out.push({ level: levels[i] ?? 95, moveId: m.id }))
  } else {
    own.forEach((m, i) => out.push({ level: SIGNATURE_LEVELS[i] ?? 95, moveId: m.id }))
    // one of the ladder's is met young as well as grown into, so it learns its own as it always did, and one that grew
    // past their levels is taught them soon after
    if (at !== null) own.forEach((m, i) => (SIGNATURE_LEVELS[i] ?? 95) <= at && out.push({ level: at + 1 + 3 * i, moveId: m.id }))
  }
  out.sort((a, b) => a.level - b.level)
  LEARNSETS.set(petId, out)
  return out
}

/** Moves a pet of this level knows, oldest first. */
export const knownAt = (petId: string, type: BattleType, level: number): string[] =>
  [
    ...new Set(
      learnset(petId, type)
        .filter((l) => l.level <= level)
        .map((l) => l.moveId),
    ),
  ]

const usable = (id: string, live: boolean): boolean => {
  const m = moveById(id)
  if (!m || m.kind === 'dud') return false
  if (!m.ask.length) return !live
  return !live || askSeconds(m) <= LIVE_ASK_MAX_S
}

/**
 * A move the pet could have been taught under any learnset its type has had: its type's core and pool, and its own
 * signature moves. Learnsets change (490087b3 spread them across kinds of move), and a rider never loses a move they
 * already taught, so a held move outside today's learnset still goes into the bout as the Moves screen shows it. A wild
 * one may also hold its habitat's moves, and what it learned before it evolved.
 */
export const mayHold = (petId: string, type: BattleType, id: string): boolean => {
  if (coreFor(type).includes(id) || poolOf(type).some((m) => m.id === id)) return true
  const line = lineOf(petId)
  const wild = wildPet(line[0]!)
  if (wild && habitatPool(wild.habitat).some((m) => m.id === id)) return true
  return DEX_MOVES.some((m) => m.id === id && !!m.onlyPet && line.includes(m.onlyPet))
}

/** Most moves a pet takes into a bout, besides Push on. */
export const PICK_MAX = 5

/** Why this pick of moves can't go into a bout, in words, or null when it can. */
export function pickProblem(petId: string, type: BattleType, level: number, chosen: readonly string[], opts: { live?: boolean } = {}): string | null {
  const known = new Set(knownAt(petId, type, level))
  const pick = [...new Set(chosen)].filter((id) => id !== PUSH_ON)
  if (pick.length === 0) return 'Pick at least one move.'
  if (pick.length > PICK_MAX) return 'Five moves at most.'
  if (!pick.every((id) => known.has(id) || mayHold(petId, type, id))) return "It doesn't know one of these moves yet."
  if (pick.some((id) => moveById(id)?.kind === 'dud')) return 'One of these moves does nothing.'
  if (opts.live && pick.some((id) => !usable(id, true))) return 'One of these moves is too long for a bout on the bike.'
  if (!pick.some((id) => (moveById(id)?.power ?? 0) > 0)) return 'Pick at least one move that hits.'
  return null
}

/**
 * The five moves a pet takes into a bout, and Push on: the rider's own pick where every one is a move it knows that the
 * bout can use, else its type's core moves and power skill, as before the dex.
 */
export function loadout(petId: string, type: BattleType, level: number, chosen?: readonly string[], opts: { live?: boolean } = {}): string[] {
  const ok = !!chosen && pickProblem(petId, type, level, chosen, opts) === null
  return [...(ok ? [...new Set(chosen)].filter((id) => id !== PUSH_ON) : coreFor(type)), PUSH_ON]
}

/**
 * What a pet holds in its head: five moves at most (Push on besides), and how far through its learnset the rider has
 * been asked. As it levels into a new move, the rider either finds room for it by forgetting one, or lets it go; a move
 * forgotten or let go is gone (Ray, 24 December 2026).
 */
export interface MoveMemory {
  readonly moves: readonly string[]
  /** The learnset level up to which every move has been offered and answered. */
  readonly offered: number
}

/** A pet that's never been asked holds its type's core five. */
export const freshMemory = (type: BattleType): MoveMemory => ({ moves: coreFor(type), offered: 1 })

/** The moves waiting for an answer, oldest first: learned on the way up to `level`, past what's been offered. */
export function waitingMoves(petId: string, type: BattleType, level: number, mem: MoveMemory): Learned[] {
  // a dud is a joke in the dex, never offered: it would leave the pet fighting with its core five
  return learnset(petId, type).filter((l) => l.level > mem.offered && l.level <= level && !mem.moves.includes(l.moveId) && moveById(l.moveId)?.kind !== 'dud')
}

export type LearnChoice = { readonly forget: string } | { readonly letGo: true }

/** Why this answer to the first waiting move can't be taken, or null when it can. */
export function learnProblem(petId: string, type: BattleType, level: number, mem: MoveMemory, choice: LearnChoice): string | null {
  const next = waitingMoves(petId, type, level, mem)[0]
  if (!next) return 'Nothing to learn.'
  if ('letGo' in choice) return null
  if (mem.moves.length < PICK_MAX) return null
  if (!mem.moves.includes(choice.forget)) return 'It doesn’t know that move.'
  const hits = (id: string) => (moveById(id)?.power ?? 0) > 0
  const left = mem.moves.filter((id) => id !== choice.forget)
  if (!hits(next.moveId) && !left.some(hits)) return 'That would leave it with nothing that hits.'
  return null
}

/** Answer the first waiting move: learn it, forgetting one when the five are full, or let it go. */
export function answerLearn(petId: string, type: BattleType, level: number, mem: MoveMemory, choice: LearnChoice): MoveMemory {
  if (learnProblem(petId, type, level, mem, choice)) return mem
  const next = waitingMoves(petId, type, level, mem)[0]!
  if ('letGo' in choice) return { moves: mem.moves, offered: next.level }
  const kept = mem.moves.length < PICK_MAX ? mem.moves : mem.moves.filter((id) => id !== choice.forget)
  return { moves: [...kept, next.moveId], offered: next.level }
}
