// A bout: two teams of three pets, round by round. Pure and deterministic, so
// both riders' devices (and later the database, for bouts by mail) play a
// round out the same way from the same two moves.
//
// A round: each side picks a move and rides it (live) or spends a banked
// charge (off the bike), which comes back with a Clean. Guards cover the
// whole round, whoever goes first; then the faster pet acts (a "goes first"
// move, else the higher Snap), then the other, unless it bonked (a dead heat on Snap takes turns,
// side A on odd rounds).
// Each side gets 2 Grit after the round. A pet with no Legs left has bonked and the next comes in; a side
// with all three bonked has lost.

import { MAX_CLEAN, MIN_CLEAN } from './clean'
import { hitLuck } from './luck'
import { moveById, PUSH_ON, type Effect, type Move } from './moves'
import { petKind } from './pets'
import { statsAt, straightStatsAt, type Stats } from './stats'
import { effectiveness, type BattleType } from './types'

export const TEAM_SIZE = 3
export const START_GRIT = 4
export const MAX_GRIT = 10
export const GRIT_A_ROUND = 2
/** Damage scale: a level-matched 60-power hit takes about a third of a pet's Legs. */
export const DAMAGE_SCALE = 0.6
/** On the bike, every second under the floor costs the pet in the ring this share of its Legs (Ray). */
export const FLOOR_DRAIN_A_SECOND = 0.02
/** The floor: this share of battle FTP. */
export const FLOOR_SHARE = 0.5

export type SideId = 'a' | 'b'

export interface PetDef {
  readonly id: string
  readonly name: string
  readonly type: BattleType
  readonly base: Stats
  /** Minutes it took to unlock: sets how strong it starts. */
  readonly unlockMin: number
  readonly level: number
  /** The moves it knows, up to four plus a power skill (Push on comes with every pet). */
  readonly moves: readonly string[]
}

export interface BoutPet {
  readonly id: string
  readonly name: string
  readonly type: BattleType
  readonly level: number
  readonly stats: Stats
  readonly legs: number
  readonly moves: readonly string[]
  /** A type whose strikes glance off this pet, landing for GLANCE of what they would (Gristle's hide against spinners). */
  readonly glances?: BattleType
}

/** What a strike of the type a pet `glances` lands for, on top of the type match. */
export const GLANCE = 0.5

export interface Mods {
  readonly guardUp: number
  readonly snapUp: number
  readonly snapDown: number
  readonly guardDown: number
  readonly gritTax: number
  readonly doubleHits: number
  readonly blockAll: number
  readonly punchUp: number
  readonly punchDown: number
}

export interface Side {
  readonly pets: readonly BoutPet[]
  readonly active: number
  readonly grit: number
  readonly mods: Mods
}

export interface Bout {
  readonly a: Side
  readonly b: Side
  readonly round: number
  readonly winner: SideId | null
}

export interface Action {
  readonly moveId: string
  /** How the move was ridden; a banked charge was banked at 0.85 or better and plays as 1.0. */
  readonly clean: number
  readonly overcooked?: boolean
}

export type BoutEvent =
  | { readonly k: 'move'; readonly side: SideId; readonly pet: string; readonly move: string; readonly clean: number }
  | { readonly k: 'rest'; readonly side: SideId; readonly pet: string; readonly why: 'grit' | 'unknown' }
  /** A friend bout's side missed the clock and was given a rest (match.ts; one forgiven, *_pet_bouts_together.sql). */
  | { readonly k: 'missed'; readonly side: SideId }
  | {
      readonly k: 'hit'
      readonly side: SideId
      readonly target: string
      readonly damage: number
      readonly eff: number
      readonly blocked: boolean
      /** A critical hit (luck.ts), in a fight played with luck. */
      readonly crit?: true
      /** Struck into a raised guard (`guardUp`); only there when true. */
      readonly guarded?: true
    }
  | { readonly k: 'reflect'; readonly side: SideId; readonly target: string; readonly damage: number }
  | { readonly k: 'heal'; readonly side: SideId; readonly amount: number; /** One pet healed by this share of its Legs; without, the whole team by 40 %. */ readonly pet?: string; readonly share?: number }
  | { readonly k: 'effect'; readonly side: SideId; readonly effect: Effect }
  | { readonly k: 'bonk'; readonly side: SideId; readonly pet: string }
  | { readonly k: 'in'; readonly side: SideId; readonly pet: string }
  | { readonly k: 'win'; readonly side: SideId }
  | { readonly k: 'extra'; readonly side: SideId; readonly name: string; readonly target: string; readonly damage: number; readonly eff: number }

/**
 * A strike from outside the two pets in the ring, for the campaign: a beast
 * left standing after a boss's pet phase joins the boss's live fight and
 * strikes every third round (the campaign decides when to pass it). It hits
 * at its own stats through the same sum as any strike, after both sides'
 * moves, and the rider's deflect takes off its share.
 */
export interface ExtraAttack {
  /** The side it fights for. */
  readonly side: SideId
  readonly name: string
  readonly type: BattleType
  readonly power: number
  readonly punch: number
  /** Share of it the defender deflected, 0 to 1. */
  readonly deflected?: number
}

const NO_MODS: Mods = { guardUp: 0, snapUp: 0, snapDown: 0, guardDown: 0, gritTax: 0, doubleHits: 0, blockAll: 0, punchUp: 0, punchDown: 0 }

/** A pet ready for a bout. `levelCap` plays it at no higher than that (the ranked Level 50 rule, a campaign act's cap). */
export function petForBout(def: PetDef, opts: { levelCap?: number; level?: number } = {}): BoutPet {
  const level = opts.level ?? (opts.levelCap !== undefined ? Math.min(def.level, opts.levelCap) : def.level)
  // a Hoggeymon grows by level; the campaign's own creatures (not kinds of this list) as they always did
  const stats = (petKind(def.id) ? statsAt : straightStatsAt)(def.base, level, def.unlockMin)
  return { id: def.id, name: def.name, type: def.type, level, stats, legs: stats.legs, moves: [...def.moves.filter((id) => id !== PUSH_ON).slice(0, 5), PUSH_ON] }
}

export function newBout(a: readonly BoutPet[], b: readonly BoutPet[]): Bout {
  if (!a.length || !b.length) throw new Error('A bout needs a Hoggeymon on each side')
  const side = (pets: readonly BoutPet[]): Side => ({ pets: pets.slice(0, TEAM_SIZE), active: 0, grit: START_GRIT, mods: NO_MODS })
  return { a: side(a), b: side(b), round: 1, winner: null }
}

export const other = (s: SideId): SideId => (s === 'a' ? 'b' : 'a')
export const activePet = (side: Side): BoutPet => side.pets[side.active] as BoutPet

/** What a move costs this side now, Overcooked and Rattle included. */
export const costOf = (side: Side, move: Move): number => move.grit + side.mods.gritTax

/** Whether a side can use a move now: its pet knows it and there's Grit for it. */
export function canUse(side: Side, moveId: string): boolean {
  const move = moveById(moveId)
  return !!move && activePet(side).moves.includes(moveId) && side.grit >= costOf(side, move)
}

const effSnap = (s: Side): number => activePet(s).stats.snap * (s.mods.snapUp > 0 ? 1.5 : 1) * (s.mods.snapDown > 0 ? 0.67 : 1)
/** A side's punch with its ups and downs: a third up, a quarter down. */
const punchMod = (s: Side): number => (s.mods.punchUp > 0 ? 4 / 3 : 1) * (s.mods.punchDown > 0 ? 0.75 : 1)
const effGuard = (s: Side): number => activePet(s).stats.guard * (s.mods.guardUp > 0 ? 1.5 : 1) * 0.85 ** s.mods.guardDown

/** What a move of `side`'s would land on the other side's pet in the ring now, before luck, guards and doubles (0 for one that doesn't strike). */
export function moveDamage(bout: Bout, side: SideId, moveId: string): number {
  const move = moveById(moveId)
  if (!move || move.power <= 0) return 0
  const me = bout[side]
  const foe = bout[side === 'a' ? 'b' : 'a']
  const atk = activePet(me)
  const target = activePet(foe)
  const pierce = move.effects.includes('ignoresGuard')
  const eff = effectiveness(move.type, target.type) * (target.glances === move.type ? GLANCE : 1)
  return Math.max(1, Math.round(strikeDamage(move.power, atk.stats.punch, pierce ? atk.stats.punch : effGuard(foe), eff, 1) * punchMod(me)))
}

/** A strike's damage before guard moves: power, the attacker's Punch against the defender's Guard, type, Clean. */
export function strikeDamage(power: number, punch: number, guard: number, eff: number, clean: number): number {
  if (power <= 0) return 0
  return Math.max(1, Math.round(DAMAGE_SCALE * (power / 100) * punch * Math.sqrt(punch / Math.max(1, guard)) * eff * clean))
}

interface Live {
  a: { pets: BoutPet[]; active: number; grit: number; mods: { -readonly [K in keyof Mods]: Mods[K] } }
  b: { pets: BoutPet[]; active: number; grit: number; mods: { -readonly [K in keyof Mods]: Mods[K] } }
}

const thaw = (s: Side): Live['a'] => ({ pets: s.pets.map((p) => ({ ...p })), active: s.active, grit: s.grit, mods: { ...s.mods } })
const freeze = (s: Live['a']): Side => ({ pets: s.pets, active: s.active, grit: s.grit, mods: { ...s.mods } })

/** Take Legs off a side's pet in the ring; it bonks at none. */
function hurt(live: Live, side: SideId, damage: number, log: BoutEvent[]): void {
  const s = live[side]
  const p = s.pets[s.active] as BoutPet
  const legs = Math.max(0, p.legs - damage)
  s.pets[s.active] = { ...p, legs }
  if (legs === 0) log.push({ k: 'bonk', side, pet: p.id })
}

/** Bring in the next pet with Legs, if any. Returns false when the side has none left. */
function nextIn(live: Live, side: SideId, log: BoutEvent[]): boolean {
  const s = live[side]
  if ((s.pets[s.active] as BoutPet).legs > 0) return true
  const i = s.pets.findIndex((p) => p.legs > 0)
  if (i < 0) return false
  s.active = i
  s.mods = { ...NO_MODS, gritTax: s.mods.gritTax }
  log.push({ k: 'in', side, pet: (s.pets[i] as BoutPet).id })
  return true
}

/** Play one round. Each action is the move the side's pet used and how clean it was, or null for a rest. */
export function playRound(
  bout: Bout,
  actA: Action | null,
  actB: Action | null,
  /** `luck`: this round's seed, for a fight played with luck (luck.ts); without it every hit lands as it always did. */
  opts: { extra?: readonly ExtraAttack[]; luck?: string } = {},
): { bout: Bout; log: BoutEvent[] } {
  if (bout.winner) return { bout, log: [] }
  const log: BoutEvent[] = []
  const live: Live = { a: thaw(bout.a), b: thaw(bout.b) }
  const acts: Record<SideId, { move: Move; clean: number; overcooked: boolean } | null> = { a: null, b: null }
  const said: Record<SideId, BoutEvent | null> = { a: null, b: null } // each move is told as it acts

  for (const side of ['a', 'b'] as const) {
    const act = side === 'a' ? actA : actB
    const s = freeze(live[side])
    const pet = activePet(s)
    if (!act) continue
    const move = moveById(act.moveId)
    if (!move || !pet.moves.includes(move.id)) {
      log.push({ k: 'rest', side, pet: pet.id, why: 'unknown' })
      continue
    }
    if (!canUse(s, move.id)) {
      log.push({ k: 'rest', side, pet: pet.id, why: 'grit' })
      continue
    }
    const clean = Math.min(MAX_CLEAN, Math.max(MIN_CLEAN, Number.isFinite(act.clean) ? act.clean : MIN_CLEAN))
    live[side].grit -= costOf(s, move)
    live[side].mods.gritTax = act.overcooked ? 1 : 0
    acts[side] = { move, clean, overcooked: !!act.overcooked }
    said[side] = { k: 'move', side, pet: pet.id, move: move.id, clean }
  }

  // guards first: they cover the whole round
  const guard: Record<SideId, { half: boolean; blockHalf: boolean; reflect: boolean }> = { a: { half: false, blockHalf: false, reflect: false }, b: { half: false, blockHalf: false, reflect: false } }
  for (const side of ['a', 'b'] as const) {
    const act = acts[side]
    if (!act) continue
    for (const e of act.move.effects) {
      if (e === 'halfDamage') guard[side].half = true
      if (e === 'blockHalf') guard[side].blockHalf = true
      if (e === 'reflectQuarter') guard[side].reflect = true
      if (e === 'gritBack2') live[side].grit += 2
      if (e === 'guardUp') live[side].mods.guardUp = 3 // this round and the next two
      if (e === 'blockAll2') live[side].mods.blockAll = 3
    }
  }

  const first = ((): SideId => {
    const fa = acts.a?.move.effects.includes('goesFirst') ?? false
    const fb = acts.b?.move.effects.includes('goesFirst') ?? false
    if (fa !== fb) return fa ? 'a' : 'b'
    const sa = effSnap(freeze(live.a))
    const sb = effSnap(freeze(live.b))
    if (sa !== sb) return sb > sa ? 'b' : 'a'
    return bout.round % 2 === 1 ? 'a' : 'b' // a dead heat takes turns
  })()

  for (const side of [first, other(first)]) {
    const act = acts[side]
    if (!act) continue
    const me = live[side]
    if ((me.pets[me.active] as BoutPet).legs <= 0) continue // bonked before it could act
    if (said[side]) log.push(said[side])
    const foeId = other(side)
    const foe = live[foeId]
    const { move, clean } = act
    const fx = move.effects
    if (move.power > 0) {
      const hits = fx.includes('twoHits') ? 2 : 1
      for (let h = 0; h < hits; h++) {
        const target = foe.pets[foe.active] as BoutPet
        if (target.legs <= 0) break
        const atk = me.pets[me.active] as BoutPet
        const pierce = fx.includes('ignoresGuard')
        const eff = effectiveness(move.type, target.type) * (target.glances === move.type ? GLANCE : 1)
        let dmg = Math.max(1, Math.round(strikeDamage(move.power, atk.stats.punch, pierce ? atk.stats.punch : effGuard(freeze(foe)), eff, clean) * punchMod(freeze(me))))
        if (me.mods.doubleHits > 0) {
          dmg *= 2
          me.mods.doubleHits--
        }
        const luck = opts.luck === undefined ? null : hitLuck(`${opts.luck}|${side}|${h}`)
        if (luck) dmg = Math.max(1, Math.round(dmg * luck.times))
        let blocked = false
        if (foe.mods.blockAll > 0) {
          dmg = 0
          blocked = true
        } else if (!pierce && (guard[foeId].half || guard[foeId].blockHalf)) {
          dmg = Math.round(dmg / 2)
          blocked = true
        }
        // a raised guard (guardUp) already took its share in the sum; said so, never in the numbers
        const raised = !pierce && foe.mods.guardUp > 0
        log.push({ k: 'hit', side, target: target.id, damage: dmg, eff, blocked, ...(luck?.crit && dmg > 0 ? { crit: true as const } : {}), ...(raised ? { guarded: true as const } : {}) })
        hurt(live, foeId, dmg, log)
        if (!pierce && guard[foeId].reflect && dmg > 0) {
          const back = Math.round(dmg / 4)
          log.push({ k: 'reflect', side: foeId, target: atk.id, damage: back })
          hurt(live, side, back, log)
        }
      }
    }
    for (const e of fx) {
      if (e === 'gritBack1') live[side].grit += 1
      else if (e === 'foeGritUp2') foe.mods.gritTax += 2
      else if (e === 'foeGuardDown') foe.mods.guardDown = Math.min(3, foe.mods.guardDown + 1)
      else if (e === 'foeSnapDown') foe.mods.snapDown = 3
      else if (e === 'snapUp') me.mods.snapUp = 3
      else if (e === 'punchUp') me.mods.punchUp = 3
      else if (e === 'foePunchDown') foe.mods.punchDown = 3
      else if (e === 'heal25') {
        const i = me.active
        const p = me.pets[i] as BoutPet
        const legs = Math.min(p.stats.legs, p.legs + Math.round(p.stats.legs * 0.25))
        me.pets = me.pets.map((q, j) => (j === i ? { ...q, legs } : q))
        log.push({ k: 'heal', side, amount: legs - p.legs, pet: p.id, share: 0.25 })
      }
      else if (e === 'nextTwoDouble') me.mods.doubleHits = 2
      else if (e === 'teamHeal40') {
        let healed = 0
        me.pets = me.pets.map((p) => {
          if (p.legs <= 0) return p
          const legs = Math.min(p.stats.legs, p.legs + Math.round(p.stats.legs * 0.4))
          healed += legs - p.legs
          return { ...p, legs }
        })
        log.push({ k: 'heal', side, amount: healed })
      } else continue
      log.push({ k: 'effect', side, effect: e })
    }
  }

  for (const x of opts.extra ?? []) {
    const foeId = other(x.side)
    const target = live[foeId].pets[live[foeId].active] as BoutPet
    if (target.legs <= 0) continue
    const eff = effectiveness(x.type, target.type)
    const full = live[foeId].mods.blockAll > 0 ? 0 : strikeDamage(x.power, x.punch, effGuard(freeze(live[foeId])), eff, 1)
    const damage = Math.round(full * (1 - Math.min(1, Math.max(0, x.deflected ?? 0))))
    log.push({ k: 'extra', side: x.side, name: x.name, target: target.id, damage, eff })
    hurt(live, foeId, damage, log)
  }

  // end of round: Grit, mods tick down, bonked pets replaced
  for (const side of ['a', 'b'] as const) {
    const s = live[side]
    s.grit = Math.min(MAX_GRIT, s.grit + GRIT_A_ROUND)
    for (const k of ['guardUp', 'snapUp', 'snapDown', 'blockAll', 'punchUp', 'punchDown'] as const) s.mods[k] = Math.max(0, s.mods[k] - 1)
  }
  let winner: SideId | null = null
  const aLeft = nextIn(live, 'a', log)
  const bLeft = nextIn(live, 'b', log)
  if (!aLeft || !bLeft) {
    winner = aLeft ? 'a' : bLeft ? 'b' : first // both out in one round: whoever struck first lands the last blow
    log.push({ k: 'win', side: winner })
  }
  return { bout: { a: freeze(live.a), b: freeze(live.b), round: bout.round + 1, winner }, log }
}

/** On the bike, seconds under the floor (half of battle FTP) drain the pet in the ring 2 % of its Legs each. */
export function drainFloor(bout: Bout, side: SideId, seconds: number): { bout: Bout; log: BoutEvent[] } {
  if (bout.winner || !(seconds > 0)) return { bout, log: [] }
  const log: BoutEvent[] = []
  const live: Live = { a: thaw(bout.a), b: thaw(bout.b) }
  const pet = live[side].pets[live[side].active] as BoutPet
  hurt(live, side, Math.round(pet.stats.legs * FLOOR_DRAIN_A_SECOND * seconds), log)
  let winner: SideId | null = null
  if (!nextIn(live, side, log)) {
    winner = other(side)
    log.push({ k: 'win', side: winner })
  }
  return { bout: { ...bout, a: freeze(live.a), b: freeze(live.b), winner }, log }
}

/** The floor in watts for a battle FTP. */
export const floorWatts = (ftp: number): number => Math.round(ftp * FLOOR_SHARE)

/** Swap the pet in the ring for another with Legs (costs the round's move: the caller plays the round with null). */
export function swapIn(bout: Bout, side: SideId, index: number): Bout {
  const s = bout[side]
  const p = s.pets[index]
  if (!p || p.legs <= 0 || index === s.active || bout.winner) return bout
  return { ...bout, [side]: { ...s, active: index, mods: { ...NO_MODS, gritTax: s.mods.gritTax } } }
}
