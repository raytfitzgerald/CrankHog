// Moves. Each is a riding effort (its ask) and what it does in a bout. The
// effort is a share of the rider's battle FTP, so a band means the same to
// every rider whatever their power. These are the 16 core moves and the five
// power skills; the full hand-written dex (2,008 moves) comes across later.

import type { BattleType } from './types'
import { readDex, type DexMove } from './dex/moves'

export type MoveKind = 'strike' | 'guard' | 'trick' | 'skill' | 'mystery' | 'dud'

/** One stretch of the ask: seconds, the band in % of battle FTP, and a cadence rule. */
export interface AskPart {
  readonly s: number
  /** Lowest % of battle FTP in band. */
  readonly lo: number
  /** Highest % in band, or null for "or more". */
  readonly hi: number | null
  readonly rpmMin?: number
  readonly rpmMax?: number
  /** Easy seconds after it before the next part (not judged). */
  readonly restS?: number
}

export type Effect =
  | 'hit'
  | 'goesFirst'
  | 'ignoresGuard'
  | 'gritBack1'
  | 'halfDamage'
  | 'gritBack2'
  | 'reflectQuarter'
  | 'blockHalf'
  | 'foeGritUp2'
  | 'foeGuardDown'
  | 'foeSnapDown'
  | 'snapUp'
  | 'guardUp'
  | 'twoHits'
  | 'nextTwoDouble'
  | 'teamHeal40'
  | 'blockAll2'
  /** The pet in the ring gets a quarter of its Legs back. */
  | 'heal25'
  /** The foe's hits land for three quarters for this round and the next two. */
  | 'foePunchDown'
  /** This pet's hits land a third harder for this round and the next two. */
  | 'punchUp'

export interface Move {
  readonly id: string
  readonly name: string
  readonly type: BattleType
  readonly kind: MoveKind
  /** Damage before stats, type, Clean and guards. 0 for moves that don't hit. */
  readonly power: number
  /** Grit it costs. */
  readonly grit: number
  readonly ask: readonly AskPart[]
  readonly effects: readonly Effect[]
  /** What it does, in words. */
  readonly does: string
  /** Every pet knows it, and off the bike it needs no charge: a bout can always go on. */
  readonly free?: boolean
}

const m = (id: string, name: string, type: BattleType, kind: MoveKind, power: number, grit: number, ask: AskPart[], effects: Effect[], does: string): Move => ({
  id,
  name,
  type,
  kind,
  power,
  grit,
  ask,
  effects,
  does,
})

/** The move any pet can always make: a light hit, so an empty bank never stalls a bout. */
export const PUSH_ON = 'push-on'

/** The 16 core moves, Push on and the five power skills: the engine's own, balanced by hand. */
export const CORE_MOVES: readonly Move[] = [
  { ...m(PUSH_ON, 'Push on', 'diesel', 'strike', 25, 0, [{ s: 30, lo: 75, hi: 90 }], ['hit'], 'A light hit any Hoggeymon can make, with no charge.'), free: true },
  m('snap', 'Snap', 'sprint', 'strike', 40, 2, [{ s: 8, lo: 150, hi: null }], ['hit'], 'Quick hit.'),
  m('jump', 'Jump', 'sprint', 'strike', 65, 4, [{ s: 15, lo: 130, hi: null }], ['hit'], 'Solid hit.'),
  m(
    'double-kick',
    'Double kick',
    'sprint',
    'strike',
    45,
    6,
    [
      { s: 8, lo: 150, hi: null, restS: 20 },
      { s: 8, lo: 150, hi: null },
    ],
    ['hit', 'twoHits'],
    'Two hits.',
  ),
  m('rattle', 'Rattle', 'sprint', 'trick', 0, 3, [{ s: 12, lo: 140, hi: null }], ['foeGritUp2'], "Foe's next move costs 2 more Grit."),
  m('root', 'Root', 'climb', 'strike', 55, 3, [{ s: 40, lo: 105, hi: 115, rpmMax: 75 }], ['hit'], 'Steady hit.'),
  m(
    'grind-down',
    'Grind down',
    'climb',
    'strike',
    80,
    5,
    [{ s: 60, lo: 100, hi: 108, rpmMax: 70 }],
    ['hit', 'foeGuardDown'],
    'Hit, and the foe\u2019s guard down a step.',
  ),
  m('dig-in', 'Dig in', 'climb', 'guard', 0, 3, [{ s: 45, lo: 95, hi: 105, rpmMax: 75 }], ['blockHalf'], 'Blocks half of this round.'),
  m(
    'switchback',
    'Switchback',
    'climb',
    'trick',
    0,
    3,
    [
      { s: 10, lo: 120, hi: null, restS: 0 },
      { s: 10, lo: 85, hi: 95, restS: 0 },
      { s: 10, lo: 120, hi: null, restS: 0 },
      { s: 10, lo: 85, hi: 95, restS: 0 },
      { s: 10, lo: 120, hi: null, restS: 0 },
      { s: 10, lo: 85, hi: 95 },
    ],
    ['foeSnapDown'],
    "The foe's Snap down for 2 rounds.",
  ),
  m('steady-drip', 'Steady drip', 'diesel', 'strike', 35, 1, [{ s: 60, lo: 85, hi: 92 }], ['hit', 'gritBack1'], 'Light hit, 1 Grit back.'),
  m('long-pull', 'Long pull', 'diesel', 'strike', 75, 5, [{ s: 60, lo: 92, hi: 98 }], ['hit', 'ignoresGuard'], 'Hit that goes through a guard.'),
  m('draft', 'Draft', 'diesel', 'guard', 0, 0, [{ s: 60, lo: 55, hi: 70 }], ['halfDamage', 'gritBack2'], 'Half damage this round, 2 Grit back.'),
  m('tempo-wall', 'Tempo wall', 'diesel', 'guard', 0, 3, [{ s: 60, lo: 80, hi: 90 }], ['reflectQuarter'], 'Sends back a quarter of the hit.'),
  m('whirl', 'Whirl', 'spin', 'strike', 45, 2, [{ s: 30, lo: 75, hi: 90, rpmMin: 105 }], ['hit'], 'Hit.'),
  m('cyclone', 'Cyclone', 'spin', 'strike', 75, 5, [{ s: 45, lo: 85, hi: 95, rpmMin: 110 }], ['hit', 'goesFirst'], 'Hit, goes first.'),
  m(
    'spin-up',
    'Spin-up',
    'spin',
    'trick',
    0,
    2,
    [
      { s: 8, lo: 60, hi: null, rpmMin: 120, restS: 20 },
      { s: 8, lo: 60, hi: null, rpmMin: 120, restS: 20 },
      { s: 8, lo: 60, hi: null, rpmMin: 120 },
    ],
    ['snapUp'],
    'Snap up for 2 rounds.',
  ),
  m('smooth-operator', 'Smooth operator', 'spin', 'guard', 0, 3, [{ s: 60, lo: 85, hi: 95, rpmMin: 95, rpmMax: 100 }], ['guardUp'], 'Guard up for 2 rounds.'),
  // Power skills: earned by a riding feat, cost 8 Grit.
  m(
    'threshold-blast',
    'Threshold blast',
    'climb',
    'skill',
    150,
    8,
    [{ s: 120, lo: 100, hi: 105 }],
    ['hit', 'ignoresGuard'],
    '150 power, goes through a guard.',
  ),
  m('breakaway', 'Breakaway', 'sprint', 'skill', 130, 8, [{ s: 15, lo: 160, hi: null }], ['hit', 'goesFirst'], '130 power, always goes first.'),
  m('breakthrough', 'Breakthrough', 'sprint', 'skill', 0, 8, [{ s: 60, lo: 110, hi: null }], ['nextTwoDouble'], 'Your next two hits count double.'),
  m('second-wind', 'Second wind', 'diesel', 'skill', 0, 8, [{ s: 120, lo: 75, hi: 85 }], ['teamHeal40'], 'Every Hoggeymon on your team gets 40 % of its Legs back.'),
  m('wall-of-legs', 'Wall of legs', 'climb', 'skill', 0, 8, [{ s: 60, lo: 105, hi: null, rpmMax: 70 }], ['blockAll2'], 'Blocks every hit for 2 rounds.'),
]

/** The rest of the hand-written dex (dex/), about 2,000 moves. */
export const DEX_MOVES: readonly DexMove[] = readDex()

/** Every move: the core ones, then the dex. */
export const MOVES: readonly (Move | DexMove)[] = [...CORE_MOVES, ...DEX_MOVES]

const BY_ID = new Map<string, Move | DexMove>(MOVES.map((x) => [x.id, x]))

export function moveById(id: string): (Move & Partial<Pick<DexMove, 'askWords' | 'rideOnly' | 'needs' | 'onlyPet'>>) | undefined {
  return BY_ID.get(id)
}

/** Seconds of riding an ask takes, rests included. */
export function askSeconds(move: Move): number {
  return move.ask.reduce((a, p) => a + p.s + (p.restS ?? 0), 0)
}

const clock = (s: number): string => (s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s} s`)

/** A cadence rule in words: "75 rpm or less", "90–110 rpm", or null with none. */
export function rpmWords(p: Pick<AskPart, 'rpmMin' | 'rpmMax'>): string | null {
  if (p.rpmMin && p.rpmMax) return `${p.rpmMin}–${p.rpmMax} rpm`
  if (p.rpmMin) return `${p.rpmMin} rpm or more`
  if (p.rpmMax) return `${p.rpmMax} rpm or less`
  return null
}

/** A band in words: in watts from the rider's battle FTP ("260–290 W", "375 W or more"), else in % of FTP. */
/**
 * A band's edge in whole watts, as shown: the bottom rounded up and the top down, so riding the number shown always
 * counts. The bank judges against the exact share of FTP: at an FTP of 137, 130 % is 178.1 W, and a bottom shown as
 * 178 left a rider holding 178 with nothing banked (the Mac's check, December 2026). The tiny allowance keeps a share
 * that comes out whole (110 % of 200) from going a watt up on floating point.
 */
export function bandWatts(pct: number, ftp: number, edge: 'lo' | 'hi'): number {
  const w = (pct * ftp) / 100
  return edge === 'lo' ? Math.ceil(w - 1e-9) : Math.floor(w + 1e-9)
}

export function bandWords(p: Pick<AskPart, 'lo' | 'hi'>, ftp: number | null): string {
  if (ftp && ftp > 0)
    return p.hi === null ? `${bandWatts(p.lo, ftp, 'lo')} W or more` : `${bandWatts(p.lo, ftp, 'lo')}–${bandWatts(p.hi, ftp, 'hi')} W`
  return p.hi === null ? `${p.lo} % of FTP or more` : `${p.lo}–${p.hi} % of FTP`
}

const partWords = (p: AskPart, ftp: number | null): string => {
  const rpm = rpmWords(p)
  return `${clock(p.s)} at ${bandWords(p, ftp)}${rpm ? `, ${rpm}` : ''}`
}
const samePart = (a: AskPart, b: AskPart, last: boolean): boolean =>
  a.s === b.s && a.lo === b.lo && a.hi === b.hi && a.rpmMin === b.rpmMin && a.rpmMax === b.rpmMax && (last || (a.restS ?? 0) === (b.restS ?? 0))

/**
 * The ride that charges a move, in words (December 2026, the players' ask): how long, how many watts and what cadence,
 * with the easy spin between parts, and a repeated pattern said once with its count. "40 s at 263–288 W, 75 rpm or
 * less"; "2 × 8 s at 300 W or more, 20 s easy between"; "3 × (10 s at 300 W or more, then 10 s at 170–190 W)". Watts
 * from `ftp`, the rider's battle FTP, or % of FTP without one.
 */
export function askLine(ask: readonly AskPart[], ftp: number | null): string {
  const run = (parts: readonly AskPart[]) =>
    parts.map((p, i) => partWords(p, ftp) + (p.restS && i < parts.length - 1 ? `, then ${clock(p.restS)} easy` : '')).join(', then ')
  const n = ask.length
  for (let k = 1; k <= n / 2; k++) {
    if (n % k) continue
    if (!ask.every((p, i) => samePart(p, ask[i % k]!, i === n - 1))) continue
    const unit = ask.slice(0, k)
    const between = unit[k - 1]!.restS ?? 0
    const inner = run(unit.map((p, i) => (i === k - 1 ? { ...p, restS: 0 } : p)))
    return `${n / k} × ${k > 1 ? `(${inner})` : inner}${between ? `, ${clock(between)} easy between` : ''}`
  }
  // a ladder: the same length each, no rests, each band a step up from the last
  const first = ask[0]
  if (n > 2 && first && ask.every((p, i) => p.s === first.s && !p.restS && p.hi !== null && p.rpmMin === first.rpmMin && p.rpmMax === first.rpmMax && (i === 0 || p.lo > ask[i - 1]!.lo))) {
    const rpm = rpmWords(first)
    return `${n} × ${clock(first.s)}, stepping up from ${bandWords(first, ftp)} to ${bandWords(ask[n - 1]!, ftp)}${rpm ? `, ${rpm}` : ''}`
  }
  return run(ask)
}

const EFFECT_WORDS: Partial<Record<Effect, string>> = {
  goesFirst: 'goes first',
  ignoresGuard: 'goes through a guard',
  gritBack1: '1 Grit back',
  gritBack2: '2 Grit back',
  halfDamage: 'takes half damage',
  reflectQuarter: 'sends a quarter back',
  blockHalf: 'blocks half',
  foeGritUp2: 'foe’s moves cost 2 Grit more',
  foeGuardDown: 'foe’s guard down',
  foeSnapDown: 'foe slower',
  snapUp: 'quicker',
  guardUp: 'guard up',
  twoHits: 'hits twice',
  nextTwoDouble: 'next two hits double',
  teamHeal40: 'whole team 40 % Legs back',
  blockAll2: 'blocks everything 2 rounds',
  heal25: '25 % Legs back',
  foePunchDown: 'foe hits softer',
  punchUp: 'hits harder',
}

/** What a move does in the bout, in a few words, from the engine's own effects. */
export function effectWords(m: Move): string {
  const fx = m.effects.flatMap((e) => (EFFECT_WORDS[e] ? [EFFECT_WORDS[e]!] : []))
  const hit = m.power > 0 ? [`${m.power} power`] : []
  return [...hit, ...fx].join(', ') || (m.kind === 'dud' ? 'does nothing' : 'a surprise')
}
