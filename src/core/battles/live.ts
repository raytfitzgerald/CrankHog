// Live bouts on the bike, in the live hall (pet-battles step 5). Each round both riders pick a move in 15 s and ride
// its ask there and then; the app judges it as the rider rode it (clean.ts) and sends the move with its Clean, whether
// it was Overcooked, and the seconds spent under the floor, as the round's turn (match.ts). Neither sees the other's
// until both are in, as off the bike. Between rounds there's 30 s easy, where the floor doesn't count.
//
// The floor (Ray, 16 December 2026): every second under half of battle FTP while riding a move drains the pet in the
// ring 2 % of its Legs (bout.ts drainFloor). Never in the easy spell or a part of an ask that asks for less than the
// floor, never for a second with no power reading (a sensor dropping out holds it), and never over 95 % of the
// rider's max heart rate, where easing off is the right thing to do.

import { FLOOR_SHARE } from './bout'
import { judgeAsk, type Sample } from './clean'
import { askSeconds, bandWatts, type Move } from './moves'

/** Seconds easy between rounds. */
export const LIVE_EASY_S = 30
/** Seconds to pick a move. */
export const LIVE_PICK_S = 15
/** Seconds between picking a move and riding it, for the legs and the trainer to get there. */
export const LIVE_LEAD_S = 3
/** A heart rate this share of max lifts the floor. */
export const FLOOR_HR_SHARE = 0.95

export type LivePhase =
  | { readonly k: 'easy'; readonly left: number }
  | { readonly k: 'pick'; readonly left: number }
  | { readonly k: 'ready'; readonly left: number }
  | { readonly k: 'ride'; readonly t: number; readonly left: number }
  | { readonly k: 'done' }

/**
 * Where a rider is in a round, `s` seconds after it opened for them. The first round has no easy spell. Once they've
 * picked (`pickedAt`, seconds into the round), the ride starts LIVE_LEAD_S later; with no pick by the end of the pick time
 * the round is theirs to rest (the app sends a rest).
 */
export function livePhase(s: number, first: boolean, move: Move | null, pickedAt: number | null): LivePhase {
  const easy = first ? 0 : LIVE_EASY_S
  if (s < easy) return { k: 'easy', left: Math.ceil(easy - s) }
  if (pickedAt === null || !move) {
    const left = easy + LIVE_PICK_S - s
    return left > 0 ? { k: 'pick', left: Math.ceil(left) } : { k: 'done' }
  }
  const start = Math.max(easy, pickedAt) + LIVE_LEAD_S
  if (s < start) return { k: 'ready', left: Math.ceil(start - s) }
  const len = askSeconds(move)
  const t = s - start
  return t < len ? { k: 'ride', t: Math.max(0, Math.floor(t)), left: Math.ceil(len - Math.max(0, t)) } : { k: 'done' }
}

export interface RiddenMove {
  readonly clean: number
  readonly overcooked: boolean
  /** Seconds under the floor. */
  readonly under: number
  /** Whether there were readings enough to judge it; if not it plays at the lowest Clean. */
  readonly judged: boolean
}

/** A live sample: power, cadence, heart rate and whether ERG held a target, one a second from the ask's start. */
export interface LiveSample extends Sample {
  readonly hr?: number | null
}

/** How a move was ridden, from a sample a second from the start of its ask. */
export function rideMove(move: Move, samples: readonly LiveSample[], ftp: number, opts: { erg?: boolean; maxHr?: number | null } = {}): RiddenMove {
  const j = judgeAsk(move, samples, ftp)
  return { clean: j.clean, overcooked: j.overcooked, under: secondsUnder(move, samples, ftp, opts.maxHr ?? null), judged: j.judged }
}

/** Seconds under the floor while riding a move, by the rules above. */
export function secondsUnder(move: Move, samples: readonly LiveSample[], ftp: number, maxHr: number | null): number {
  const floorPct = FLOOR_SHARE * 100
  const floor = ftp * FLOOR_SHARE
  let t = 0
  let under = 0
  for (const p of move.ask) {
    const counts = p.lo >= floorPct
    for (let i = 0; i < p.s; i++, t++) {
      const s = samples[t]
      if (!counts || !s || s.watts === null || !Number.isFinite(s.watts)) continue
      if (maxHr && s.hr && s.hr >= maxHr * FLOOR_HR_SHARE) continue
      if (s.watts < floor) under++
    }
    t += p.restS ?? 0
  }
  return under
}

/** The band to show for a second of an ask, in watts: what to ride now, and what's next. */
export function bandAt(move: Move, t: number, ftp: number): { lo: number; hi: number | null; rest: boolean; rpmMin?: number; rpmMax?: number } | null {
  let at = 0
  for (const p of move.ask) {
    if (t < at + p.s)
      return { lo: bandWatts(p.lo, ftp, 'lo'), hi: p.hi === null ? null : bandWatts(p.hi, ftp, 'hi'), rest: false, rpmMin: p.rpmMin, rpmMax: p.rpmMax }
    at += p.s
    if (t < at + (p.restS ?? 0)) return { lo: 0, hi: null, rest: true }
    at += p.restS ?? 0
  }
  return null
}

/** Whether a move picked now can be ridden and sent before the round's clock runs out, `left` seconds from now. */
export const fitsClock = (move: Move, left: number): boolean => LIVE_LEAD_S + askSeconds(move) + SEND_S <= left
/** Seconds kept at the end of a round for the turn to go. */
const SEND_S = 5

/**
 * How far into the round a rider is as it opens for them, in seconds. A round opened late (the app was closed, or lost
 * its connection) has less easy or none, never less time to pick.
 */
export function openedIn(first: boolean, sinceStart: number): number {
  return first ? 0 : Math.min(LIVE_EASY_S, Math.max(0, sinceStart))
}

/** The easy spell's effort, a share of battle FTP: just over the floor. */
export const EASY_SHARE = 0.55
/** From here an effort with no top is ridden on a slope: ERG is too slow to a sprint, and caps Clean. */
const SLOPE_FROM_PCT = 105

/** What the trainer is asked for when it holds the watts for the rider. */
export type LiveTarget =
  | { readonly k: 'erg'; readonly watts: number }
  /** A slope that takes these watts at the rider's speed as the part starts (worked out by the runtime). */
  | { readonly k: 'slope'; readonly watts: number; /** The part, so it's set once for each. */ readonly part: number }

/**
 * The trainer's target now: the easy effort between moves, the middle of the band while riding one (already there
 * for the lead-in), and a slope for a sprint. `slopes` false for a trainer that only takes ERG.
 */
export function liveTarget(phase: LivePhase, move: Move | null, ftp: number, slopes = true): LiveTarget {
  const easy: LiveTarget = { k: 'erg', watts: Math.round(ftp * EASY_SHARE) }
  if (!move || (phase.k !== 'ride' && phase.k !== 'ready')) return easy
  const t = phase.k === 'ride' ? phase.t : 0
  let at = 0
  for (const [part, p] of move.ask.entries()) {
    if (t < at + p.s) {
      const pct = p.hi === null ? p.lo * 1.05 : (p.lo + p.hi) / 2
      const watts = Math.round((pct * ftp) / 100)
      return slopes && p.hi === null && p.lo >= SLOPE_FROM_PCT ? { k: 'slope', watts, part } : { k: 'erg', watts }
    }
    at += p.s + (p.restS ?? 0)
    if (t < at) return easy
  }
  return easy
}

/**
 * How hard the rider is going this second as a share of what the round asks of them now, %, for the other rider's
 * effort bar (idea 3). Null with no reading: missing is never zero. Held to 0–250, the database's own range.
 */
export function effortPct(watts: number | null, target: number | null): number | null {
  if (watts === null || !target || target <= 0) return null
  return Math.max(0, Math.min(250, Math.round((watts / target) * 100)))
}
