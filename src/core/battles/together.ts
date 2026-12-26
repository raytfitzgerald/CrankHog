// Bouts with friends, the parts the multiplayer playtest asked for (Ray's yes, 26 December 2026;
// supabase/migrations/*_pet_bouts_together.sql): records against friends, effort in a live round, friends' bouts to
// watch and cheers, and fight night with its belt. Readers for what the database sends back, and the rules for them.
import type { BoutEvent, SideId } from './bout'
import { DEFAULT_CLOCK, TURN_CLOCKS, type TurnClock } from './match'

/** One rider's record against one friend, all time. Knockouts are bouts played to the end. */
export interface Rival {
  readonly friend: string
  readonly wins: number
  readonly losses: number
  readonly koWins: number
  readonly koLosses: number
  readonly lastAt: number
}

const num = (x: unknown): number => (typeof x === 'number' && Number.isFinite(x) ? x : 0)

export function readRivals(value: unknown): Rival[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((r: Record<string, unknown>): Rival[] =>
    r && typeof r.friend === 'string'
      ? [{ friend: r.friend, wins: num(r.wins), losses: num(r.losses), koWins: num(r.ko_wins), koLosses: num(r.ko_losses), lastAt: typeof r.last_at === 'string' ? Date.parse(r.last_at) : 0 }]
      : [],
  )
}

/** "You lead Jo 3–2, 2 of them by knockout." and the like, for a profile, the Inbox or a bout's end. */
export function rivalWords(r: Rival | null | undefined, name: string): string {
  if (!r || r.wins + r.losses === 0) return `Your first bout with ${name}.`
  const score = `${r.wins}–${r.losses}`
  const lead = r.wins > r.losses ? `You lead ${name} ${score}` : r.wins < r.losses ? `${name} leads you ${r.losses}–${r.wins}` : `You and ${name} are level at ${score}`
  const ko = r.wins > r.losses ? r.koWins : r.wins < r.losses ? r.koLosses : r.koWins + r.koLosses
  return ko > 0 ? `${lead}, ${ko} of ${r.wins > r.losses ? 'your wins' : r.wins < r.losses ? 'theirs' : 'them'} by knockout.` : `${lead}.`
}

/** Each side's effort this round as a share of their own target, 0 to 250, or null when it hasn't said lately. */
export function readEfforts(value: unknown): { a: number | null; b: number | null } {
  const out: { a: number | null; b: number | null } = { a: null, b: null }
  if (!Array.isArray(value)) return out
  for (const r of value as Record<string, unknown>[]) if (r && (r.side === 'a' || r.side === 'b') && typeof r.pct === 'number') out[r.side] = Math.max(0, Math.min(250, r.pct))
  return out
}

/** How often a live round says and reads effort. */
export const EFFORT_SEND_MS = 1_000
export const EFFORT_READ_MS = 2_000

/** A friend's bout under way that the rider may watch. */
export interface WatchableBout {
  readonly id: string
  readonly a: string
  readonly b: string
  readonly ranked: boolean
  readonly turnS: number
  readonly round: number
  readonly size: 1 | 3
}

export function readWatchable(value: unknown): WatchableBout[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((r: Record<string, unknown>): WatchableBout[] =>
    r && typeof r.id === 'string' && typeof r.a === 'string' && typeof r.b === 'string'
      ? [{ id: r.id, a: r.a, b: r.b, ranked: r.ranked === true, turnS: num(r.turn_s), round: num(r.round) || 1, size: r.size === 1 ? 1 : 3 }]
      : [],
  )
}

/** A cheer: a sticker from the smack board's set, from a watcher or a fighter. */
export interface Cheer {
  readonly id: number
  readonly from: string
  readonly sticker: string
  readonly at: number
}

export function readCheers(value: unknown): Cheer[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((r: Record<string, unknown>): Cheer[] =>
    r && typeof r.id === 'number' && typeof r.from_id === 'string' && typeof r.sticker === 'string'
      ? [{ id: r.id, from: r.from_id, sticker: r.sticker, at: typeof r.at === 'string' ? Date.parse(r.at) : 0 }]
      : [],
  )
}

/** The stickers a bout can be cheered with (ids from core/crew-race/stickers.ts). */
export const CHEER_STICKERS = ['fire', 'rocket', 'strong-legs', 'crown', 'chapeau', 'sir-loin', 'side-eye', 'snail'] as const
export const CHEER_EVERY_MS = 5_000

/** Who holds the belt among the rider and their friends, from the last fight night anyone won at. */
export interface Belt {
  readonly holder: string
  readonly wins: number
  readonly night: number
}

export function readBelt(value: unknown): Belt | null {
  const r = (Array.isArray(value) ? value[0] : null) as Record<string, unknown> | null
  return r && typeof r.holder === 'string' ? { holder: r.holder, wins: num(r.wins), night: typeof r.night === 'string' ? Date.parse(r.night) : 0 } : null
}

/**
 * Fight night (the database's pet_night_of): Fridays 01:00 to 02:00 UTC, Thursday 8 to 9 PM US Eastern in winter.
 * Ranked bouts taken in the hour count for the belt.
 */
export const NIGHT_UTC_DAY = 5
export const NIGHT_UTC_HOUR = 1
const HOUR = 3_600_000

/** The fight night under way at `now` (its start), or null. */
export function nightNow(now: number): number | null {
  const d = new Date(now)
  return d.getUTCDay() === NIGHT_UTC_DAY && d.getUTCHours() === NIGHT_UTC_HOUR ? Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), NIGHT_UTC_HOUR) : null
}

/** When the next fight night starts, at or after `now` (the one under way counts). */
export function nextNight(now: number): number {
  const on = nightNow(now)
  if (on !== null) return on
  const d = new Date(now)
  let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), NIGHT_UTC_HOUR)
  while (new Date(t).getUTCDay() !== NIGHT_UTC_DAY || t + HOUR <= now) t += 24 * HOUR
  return t
}

/** A side's hardest hit of a bout: which of its Hoggeymon, the move, how much and whether it was a critical. */
export interface BestHit {
  readonly pet: string
  readonly move: string
  readonly damage: number
  readonly crit: boolean
  /** Counted from 1. */
  readonly round: number
}

/** The hardest hit `side` landed, from the bout's logs (a strike from outside the ring, `extra`, isn't theirs); null if it never hit. */
export function bestHit(logs: readonly (readonly BoutEvent[])[], side: SideId): BestHit | null {
  let best: BestHit | null = null
  logs.forEach((round, i) => {
    let pet = ''
    let move = ''
    for (const e of round) {
      if (e.k === 'move' && e.side === side) {
        pet = e.pet
        move = e.move
      } else if (e.k === 'hit' && e.side === side && move && (!best || e.damage > best.damage)) {
        best = { pet, move, damage: e.damage, crit: !!e.crit, round: i + 1 }
      }
    }
  })
  return best
}

/** The clock a rematch of this bout goes on: the same as the bout's. */
export function clockOf(turnS: number): TurnClock {
  const hit = (Object.keys(TURN_CLOCKS) as TurnClock[]).find((k) => TURN_CLOCKS[k] === turnS)
  return hit ?? DEFAULT_CLOCK
}
