// The whole move dex as moves a bout can use: the draft's hand-written lines (name, kind, power, ask, what it does)
// read into an ask the bout judges (ask.ts) and effects the engine knows, picked from the words. What a move does in
// words is shown as written; the engine plays its nearest effect. A move whose ask only a real ride can show has no
// parts: it charges from that feat on a ride, and off the bike it's used from the bank like any other.

import type { BattleType } from '../types'
import type { AskPart, Effect, Move, MoveKind } from '../moves'
import { HABITATS, type Habitat } from '../habitats'
import { readAsk } from './ask'
import { HAND_MOVES } from './text-hand'
import { TYPE_POOLS } from './text-pools'
import { SIGNATURES } from './text-signatures'
import { LADDER } from './text-ladder'
import { FEAT_PETS } from './text-feats'
import { WILD_PETS } from './text-wild'
import { HOURS_PETS } from './text-hours'
import { HABITAT_MOVES } from './text-wild-moves'
import { WILD_SIGNATURES } from './text-wild-signatures'
import { GROWN_PETS } from './text-grown'
import { GROWN_SIGNATURES } from './text-grown-signatures'

/** A dex move: a Move, plus where it comes from. */
export interface DexMove extends Move {
  /** The ask as written. */
  readonly askWords: string
  /** For a move only a ride can charge: what the ride has to do, in words. */
  readonly rideOnly?: string
  /** What the ask needs beyond its efforts, in words (where, when, after what). */
  readonly needs?: string
  /** A signature move's one pet. */
  readonly onlyPet?: string
  /** Taught only to the wild Hoggeymon of this habitat, never from a type's own pool. */
  readonly habitat?: Habitat
}

const KINDS: Readonly<Record<string, MoveKind>> = {
  S: 'strike',
  Strike: 'strike',
  G: 'guard',
  Guard: 'guard',
  T: 'trick',
  Trick: 'trick',
  M: 'mystery',
  Mystery: 'mystery',
  D: 'dud',
  Dud: 'dud',
}

/** A move's id from its name: lower case, dashes. Names are unique across the dex (the draft checked). */
export const dexId = (name: string): string =>
  'dx.' +
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const hash = (s: string): number => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

// a trick whose words name no effect gets one of these in turn: healing, weakening the foe and building itself up
// each turn up as often as the old four between them (Ray, 24 December 2026: "all sorts of moves to learn")
const TRICKS: readonly Effect[] = ['foeGritUp2', 'heal25', 'foeSnapDown', 'foePunchDown', 'foeGuardDown', 'punchUp', 'snapUp', 'heal25', 'foePunchDown', 'punchUp']
const MYSTERIES: readonly Effect[][] = [
  ['hit'],
  ['hit', 'goesFirst'],
  ['halfDamage', 'gritBack2'],
  ['foeGritUp2'],
  ['snapUp'],
  ['foeGuardDown'],
  ['gritBack2'],
  ['reflectQuarter'],
]

/** The engine's effects for a move, from its kind and its words. */
export function effectsOf(kind: MoveKind, power: number, does: string): Effect[] {
  const d = does.toLowerCase()
  const fx = new Set<Effect>()
  if (kind === 'strike' || power > 0) fx.add('hit')
  if (/goes first|go first|first\b.*\bhit|before the foe/.test(d)) fx.add('goesFirst')
  if (/ignores? (a |the )?guard|through (a |the )?guard|reaches past a guard|guard can'?t/.test(d)) fx.add('ignoresGuard')
  if (/\btwo hits\b|\bhits twice\b|\bthree (little |small )?hits\b|\bfour little\b|\bdouble hit\b/.test(d) && power > 0) fx.add('twoHits')
  if (/\b1 grit back\b|\bgrit back\b/.test(d)) fx.add(kind === 'guard' ? 'gritBack2' : 'gritBack1')
  if (/guard down/.test(d)) fx.add('foeGuardDown')
  if (/snap down|goes last|slows? the foe|foe.*slower/.test(d)) fx.add('foeSnapDown')
  if (/snap up|faster/.test(d) && kind !== 'strike') fx.add('snapUp')
  if (/guard up/.test(d)) fx.add('guardUp')
  if (/more grit/.test(d)) fx.add('foeGritUp2')
  if (kind !== 'strike' && kind !== 'dud' && /legs back|\bheals?\b(?! nothing)|\brecover|patch(es)? (it |you )?up|tops? up|refuel|bandage/.test(d)) fx.add('heal25')
  if (/punch down|(foe|their)\b.{0,24}\b(weaker|softer|hit less|hits less)|\bsaps?\b|\bblunts?\b/.test(d) && !/guard/.test(d)) fx.add('foePunchDown')
  if (kind !== 'strike' && /punch up|hits? harder|harder hits|\bstronger\b|pumps? (it |you )?up/.test(d)) fx.add('punchUp')
  if (kind === 'guard') {
    if (/half damage/.test(d)) {
      fx.add('halfDamage')
      fx.add('gritBack2')
    } else if (/sends? (back|it back)|bounces?|reflect|back at the foe/.test(d)) fx.add('reflectQuarter')
    else if (!fx.has('guardUp')) fx.add('blockHalf')
  }
  if (kind === 'trick' && fx.size === 0) fx.add(TRICKS[hash(does) % TRICKS.length]!)
  return [...fx]
}

/** Grit a move costs: a strike by its power, a guard or trick 3, a mystery 3, a dud nothing. */
export function gritOf(kind: MoveKind, power: number): number {
  if (kind === 'dud') return 0
  if (kind === 'strike') return Math.max(1, Math.min(8, Math.round(power / 15)))
  return 3
}

function build(name: string, type: BattleType, kindWord: string, power: number, askWords: string, does: string, onlyPet?: string, habitat?: Habitat): DexMove {
  const kind = KINDS[kindWord] ?? 'trick'
  const read = readAsk(askWords)
  let effects = kind === 'mystery' ? MYSTERIES[hash(name) % MYSTERIES.length]! : kind === 'dud' ? [] : effectsOf(kind, power, does)
  let pow = kind === 'mystery' ? (effects.includes('hit') ? 60 : 0) : kind === 'dud' ? 0 : power
  if (kind === 'strike' && pow <= 0) pow = 30
  if (effects.includes('twoHits')) pow = Math.round(pow / 2)
  if (!effects.includes('hit')) pow = 0
  if (pow === 0) effects = effects.filter((e) => e !== 'hit' && e !== 'twoHits')
  const ask: readonly AskPart[] = read?.parts ?? []
  return {
    id: dexId(name),
    name,
    type,
    kind,
    power: pow,
    grit: gritOf(kind, pow),
    ask,
    effects,
    does,
    askWords,
    ...(read ? (read.needs ? { needs: read.needs } : {}) : { rideOnly: askWords }),
    ...(onlyPet ? { onlyPet } : {}),
    ...(habitat ? { habitat } : {}),
  }
}

const TYPES = new Set(['sprint', 'climb', 'diesel', 'spin'])
const asType = (t: string): BattleType => (TYPES.has(t) ? (t as BattleType) : 'diesel')

/** The dex's own lines (past the 16 core moves), the type pools, the habitats' lists and the signatures, in order. */
export function readDex(): DexMove[] {
  const types = new Map<string, BattleType>([...LADDER, ...FEAT_PETS, ...WILD_PETS, ...HOURS_PETS, ...GROWN_PETS].map((p) => [p.id, p.type]))
  const petType = (id: string) => types.get(id)
  const out: DexMove[] = []
  for (const l of HAND_MOVES.trim().split('\n')) {
    const [n, t, k, p, a, d] = l.split('|')
    out.push(build(n!, asType(t!), k!, +p!, a!, d!))
  }
  for (const [t, txt] of TYPE_POOLS)
    for (const l of txt.trim().split('\n')) {
      const [n, k, p, a, d] = l.split('|')
      out.push(build(n!, asType(t), k!, +p!, a!, d!))
    }
  for (const h of HABITATS)
    for (const l of HABITAT_MOVES[h].trim().split('\n')) {
      const [t, n, k, p, a, d] = l.split('|')
      out.push(build(n!, asType(t!), k!, +p!, a!, d!, undefined, h))
    }
  for (const txt of [...SIGNATURES, ...WILD_SIGNATURES, GROWN_SIGNATURES])
    for (const l of txt.trim().split('\n')) {
      const i = l.indexOf('>')
      const pid = 'pet.' + l.slice(0, i)
      const [n, k, p, a, d] = l.slice(i + 1).split('|')
      out.push(build(n!, petType(pid) ?? 'diesel', k!, +p!, a!, d!, pid))
    }
  return out
}
