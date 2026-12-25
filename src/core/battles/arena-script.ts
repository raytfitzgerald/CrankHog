// What the arena plays for a round: the bout's events turned into beats, each with
// what the Legs bars should read once it's done. The rules never come from here:
// the round is already played (bout.ts); this only says how to show it.

import { type Bout, type BoutEvent, type BoutPet, type SideId } from './bout'
import type { Effect } from './moves'
import type { BattleType } from './types'

/** A pet as the arena shows it: who it is and how much of its Legs is left, 0 to 100. */
export interface ArenaPet {
  readonly id: string
  readonly name: string
  readonly type: BattleType
  readonly level: number
  readonly pct: number
  /** Its most Legs, to show its health as a number. */
  readonly max?: number
}

export interface ArenaHit {
  readonly damage: number
  readonly eff: number
  readonly blocked: boolean
  /** The target's Legs after it, 0 to 100. */
  readonly pct: number
  /** A critical hit (luck.ts). */
  readonly crit?: boolean
}

export type ArenaBeat =
  | {
      readonly k: 'move'
      readonly side: SideId
      readonly move: string
      readonly clean: number
      readonly hits: readonly ArenaHit[]
      /** Sent back by a Tempo wall: the damage and the attacker's Legs after it. */
      readonly reflect: { readonly damage: number; readonly pct: number } | null
      /** Second wind: the mover's Legs after it. */
      readonly heal: { readonly amount: number; readonly pct: number } | null
      readonly effects: readonly Effect[]
    }
  | { readonly k: 'rest'; readonly side: SideId; readonly why: 'grit' | 'unknown' }
  | { readonly k: 'in'; readonly side: SideId; readonly pet: ArenaPet }
  | { readonly k: 'bonk'; readonly side: SideId }
  | { readonly k: 'extra'; readonly side: SideId; readonly name: string; readonly damage: number; readonly eff: number; readonly pct: number }
  | { readonly k: 'win'; readonly side: SideId }

const other = (s: SideId): SideId => (s === 'a' ? 'b' : 'a')
const pctOf = (p: BoutPet): number => (p.stats.legs > 0 ? Math.max(0, Math.min(100, (p.legs / p.stats.legs) * 100)) : 0)

/** The pet in the ring on one side, as the arena shows it. */
export function arenaPet(bout: Bout, side: SideId): ArenaPet {
  const s = bout[side]
  const p = s.pets[s.active] as BoutPet
  return { id: p.id, name: p.name, type: p.type, level: p.level, pct: pctOf(p), max: Math.round(p.stats.legs) }
}

/**
 * The beats for one round, from the bout before it, its events and the bout after it. Swaps aren't in the events
 * (they happen before the round), so a move by a pet that isn't the one showing brings it in first; a bonk waits for
 * the move that caused it to finish; and the round ends on whoever is in the ring after it, and the winner.
 */
export function arenaBeats(before: Bout, log: readonly BoutEvent[], after: Bout): ArenaBeat[] {
  const live = { a: before.a.pets.map((p) => ({ ...p })), b: before.b.pets.map((p) => ({ ...p })) }
  const active = { a: before.a.active, b: before.b.active }
  const pet = (side: SideId): BoutPet => live[side][active[side]] as BoutPet
  const show = (side: SideId): ArenaPet => {
    const p = pet(side)
    return { id: p.id, name: p.name, type: p.type, level: p.level, pct: pctOf(p), max: Math.round(p.stats.legs) }
  }
  const hurt = (side: SideId, damage: number): number => {
    const p = pet(side)
    live[side][active[side]] = { ...p, legs: Math.max(0, p.legs - damage) }
    return pctOf(live[side][active[side]] as BoutPet)
  }
  const beats: ArenaBeat[] = []
  const later: ArenaBeat[] = [] // bonks, after the move that caused them
  let open: {
    k: 'move'
    side: SideId
    move: string
    clean: number
    hits: ArenaHit[]
    reflect: { damage: number; pct: number } | null
    heal: { amount: number; pct: number } | null
    effects: Effect[]
  } | null = null
  const close = () => {
    if (open) beats.push(open)
    open = null
    beats.push(...later)
    later.length = 0
  }
  const bringIn = (side: SideId, id: string) => {
    if (pet(side).id === id && pet(side).legs > 0) return
    const i = live[side].findIndex((p) => p.id === id && p.legs > 0)
    if (i < 0) return
    active[side] = i
    beats.push({ k: 'in', side, pet: show(side) })
  }
  let won = false

  for (const e of log) {
    switch (e.k) {
      case 'move':
        close()
        bringIn(e.side, e.pet)
        open = { k: 'move', side: e.side, move: e.move, clean: e.clean, hits: [], reflect: null, heal: null, effects: [] }
        break
      case 'rest':
        close()
        bringIn(e.side, e.pet)
        beats.push({ k: 'rest', side: e.side, why: e.why })
        break
      case 'hit': {
        const pct = hurt(other(e.side), e.damage)
        open?.hits.push({ damage: e.damage, eff: e.eff, blocked: e.blocked, pct, ...(e.crit ? { crit: true } : {}) })
        break
      }
      case 'reflect': {
        const pct = hurt(other(e.side), e.damage)
        if (open) open.reflect = { damage: e.damage, pct }
        break
      }
      case 'heal': {
        const share = e.share ?? 0.4
        live[e.side] = live[e.side].map((p) =>
          p.legs <= 0 || (e.pet !== undefined && p.id !== e.pet) ? p : { ...p, legs: Math.min(p.stats.legs, p.legs + Math.round(p.stats.legs * share)) },
        )
        if (open) open.heal = { amount: e.amount, pct: pctOf(pet(e.side)) }
        break
      }
      case 'effect':
        if (open && e.effect !== 'teamHeal40' && e.effect !== 'heal25') open.effects.push(e.effect)
        break
      case 'bonk':
        ;(open ? later : beats).push({ k: 'bonk', side: e.side })
        break
      case 'extra': {
        close()
        const pct = hurt(other(e.side), e.damage)
        beats.push({ k: 'extra', side: e.side, name: e.name, damage: e.damage, eff: e.eff, pct })
        break
      }
      case 'in':
        close()
        bringIn(e.side, e.pet)
        break
      case 'win':
        close()
        won = true
        beats.push({ k: 'win', side: e.side })
        break
    }
  }
  close()
  // whoever is in the ring after the round (a swap with no move to show it), and a win on points
  for (const side of ['a', 'b'] as const) {
    const s = after[side]
    const p = s.pets[s.active] as BoutPet
    if (p.legs > 0 && (active[side] !== s.active || pet(side).id !== p.id)) {
      active[side] = s.active
      live[side] = s.pets.map((q) => ({ ...q }))
      const i = won ? beats.findIndex((b) => b.k === 'win') : -1
      const beat: ArenaBeat = { k: 'in', side, pet: show(side) }
      if (i >= 0) beats.splice(i, 0, beat)
      else beats.push(beat)
    }
  }
  if (after.winner && !won) beats.push({ k: 'win', side: after.winner })
  return beats
}
