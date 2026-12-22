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
import { askSeconds, type Move } from './moves'

/** Seconds easy between rounds. */
export const LIVE_EASY_S = 30
/** Seconds to pick a move. */
export const LIVE_PICK_S = 15
/** A heart rate this share of max lifts the floor. */
export const FLOOR_HR_SHARE = 0.95

export type LivePhase =
  | { readonly k: 'easy'; readonly left: number }
  | { readonly k: 'pick'; readonly left: number }
  | { readonly k: 'ride'; readonly t: number; readonly left: number }
  | { readonly k: 'done' }

/**
 * Where a rider is in a round, `s` seconds after it opened for them. The first round has no easy spell. Once they've
 * picked (`pickedAt`, seconds into the round), the ride starts at once; with no pick by the end of the pick time
 * the round is theirs to rest (the app sends a rest).
 */
export function livePhase(s: number, first: boolean, move: Move | null, pickedAt: number | null): LivePhase {
  const easy = first ? 0 : LIVE_EASY_S
  if (s < easy) return { k: 'easy', left: Math.ceil(easy - s) }
  if (pickedAt === null || !move) {
    const left = easy + LIVE_PICK_S - s
    return left > 0 ? { k: 'pick', left: Math.ceil(left) } : { k: 'done' }
  }
  const start = Math.max(easy, pickedAt)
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
  const j = judgeAsk(move, samples, ftp, { erg: opts.erg })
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
      return { lo: Math.round((p.lo * ftp) / 100), hi: p.hi === null ? null : Math.round((p.hi * ftp) / 100), rest: false, rpmMin: p.rpmMin, rpmMax: p.rpmMax }
    at += p.s
    if (t < at + (p.restS ?? 0)) return { lo: 0, hi: null, rest: true }
    at += p.restS ?? 0
  }
  return null
}

/** What the trainer is asked for in a live bout: ERG at watts, or a fixed level for a sprint ERG can't hold. */
export type LiveDesired = { readonly mode: 'erg'; readonly watts: number } | { readonly mode: 'resistance'; readonly pct: number }

/** Easy spells, the pick and a move's breathers ride at this share of battle FTP. */
export const LIVE_EASY_SHARE = 0.55
/** A part asking more than this share of FTP is a sprint: ERG would spiral the rider down, so it goes to a level. */
export const LIVE_SPRINT_SHARE = 1.5
/** The level a sprint is ridden on, %. */
export const LIVE_SPRINT_LEVEL = 40

/**
 * What the trainer holds at a point in a live bout (the rider can turn this off): easy between moves, each part of a
 * move at the middle of its band (its bottom when it asks for "or more"), a sprint on a fixed level.
 */
export function liveDesired(phase: LivePhase, move: Move | null, ftp: number): LiveDesired {
  const easy: LiveDesired = { mode: 'erg', watts: Math.round(ftp * LIVE_EASY_SHARE) }
  if (phase.k !== 'ride' || !move) return easy
  const band = bandAt(move, phase.t, ftp)
  if (!band || band.rest) return easy
  if (band.lo > ftp * LIVE_SPRINT_SHARE) return { mode: 'resistance', pct: LIVE_SPRINT_LEVEL }
  return { mode: 'erg', watts: band.hi === null ? band.lo : Math.round((band.lo + band.hi) / 2) }
}
