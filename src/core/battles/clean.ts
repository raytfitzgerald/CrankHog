// Clean: how well a rider rode a move's ask, from 0.5 to 1.00. Ride it or not
// (Ray, 24 December 2026, since so many ride in ERG): an ask held for most of
// its seconds lands at full strength, ERG or not, and only riding short of it
// weakens the move. Nothing pays more than 1.00. Watts over the band's top
// count as held, but going well over it on average is Overcooked: the next move
// costs a Grit more. Missing is not zero: a second with no power reading isn't
// judged, and an effort with readings for under 60 % of its seconds isn't
// judged at all.

import type { AskPart, Move } from './moves'

export const MIN_CLEAN = 0.5
export const MAX_CLEAN = 1
/** Held for this share of its judged seconds, an ask lands at full strength. */
export const HELD_SHARE = 0.8
/** The share of an effort's seconds that need a power reading. */
export const MIN_COVERAGE = 0.6
/** Going this far over a band's top on average is Overcooked. */
export const OVERCOOKED_OVER = 0.1

export interface Sample {
  readonly watts: number | null
  readonly rpm?: number | null
  /** The trainer was holding a target (ERG) this second. Judged the same either way. */
  readonly erg?: boolean
}

export interface Judged {
  /** Whether there were readings enough to judge it. */
  readonly judged: boolean
  readonly clean: number
  /** Share of judged seconds in band, 0 to 1. */
  readonly inBand: number
  readonly overcooked: boolean
}

const watts = (pct: number, ftp: number): number => (pct * ftp) / 100

/** Clean from the share held: 1.00 from HELD_SHARE up, falling to 0.5 with none. */
export function cleanFromInBand(inBand: number): number {
  const f = Math.min(1, Math.max(0, inBand))
  const c = f >= HELD_SHARE ? MAX_CLEAN : MIN_CLEAN + (MAX_CLEAN - MIN_CLEAN) * (f / HELD_SHARE) ** 1.5
  return Math.round(c * 100) / 100
}

/** Whether a second with a power reading rides that part of an ask. */
export function partInBand(p: AskPart, s: Sample, ftp: number): boolean {
  const w = s.watts as number
  // over the top is still riding it: only short of the band is short
  if (w < watts(p.lo, ftp)) return false
  const rpm = s.rpm
  if (rpm === null || rpm === undefined) return true
  if (p.rpmMin !== undefined && rpm < p.rpmMin) return false
  if (p.rpmMax !== undefined && rpm > p.rpmMax) return false
  return true
}

/** Judge an effort: `samples` are one a second from the start of the ask, rests included. */
export function judgeAsk(move: Move, samples: readonly Sample[], battleFtp: number): Judged {
  let t = 0
  let seen = 0
  let read = 0
  let inBand = 0
  let over = 0
  let overN = 0
  for (const p of move.ask) {
    for (let i = 0; i < p.s; i++, t++) {
      seen++
      const s = samples[t]
      if (!s || s.watts === null || !Number.isFinite(s.watts)) continue
      read++
      if (partInBand(p, s, battleFtp)) inBand++
      if (p.hi !== null) {
        over += s.watts / watts(p.hi, battleFtp) - 1
        overN++
      }
    }
    t += p.restS ?? 0
  }
  if (seen === 0 || battleFtp <= 0 || read / seen < MIN_COVERAGE) return { judged: false, clean: MIN_CLEAN, inBand: 0, overcooked: false }
  const share = inBand / read
  return { judged: true, clean: cleanFromInBand(share), inBand: share, overcooked: overN > 0 && over / overN > OVERCOOKED_OVER }
}

/** The power a bout's bands are set from: the highest of the set FTP, the 90-day estimate and intervals.icu's eFTP. */
export function battleFtp(...candidates: readonly (number | null | undefined)[]): number | null {
  let best: number | null = null
  for (const c of candidates) if (typeof c === 'number' && Number.isFinite(c) && c > 0 && (best === null || c > best)) best = c
  return best === null ? null : Math.round(best)
}

export type CleanGrade = 'perfect' | 'solid' | 'glancing' | 'weak'

/**
 * How well a ridden move landed, in a word (the multiplayer players' ask, Ray's yes, 26 December 2026): perfect at full
 * strength, solid from 85 %, glancing from 70 %, weak under that. Off the bike every move is perfect, so callers only
 * say it where the move was ridden.
 */
export function cleanGrade(clean: number): CleanGrade {
  if (clean >= 0.995) return 'perfect'
  if (clean >= 0.85) return 'solid'
  if (clean >= 0.7) return 'glancing'
  return 'weak'
}
