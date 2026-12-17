// Clean: how well a rider rode a move's ask, from 0.5 to 1.15. Watts over the
// band earn nothing (no reward for being stronger, only for riding what was
// asked), and going well over it is Overcooked: the next move costs a Grit
// more. Missing is not zero: a second with no power reading isn't judged, and
// an effort with readings for under 60 % of its seconds isn't judged at all.
// Under ERG the trainer holds the band, so Clean is judged on power as ever
// but tops out at 1.00 (Ray, 16 December 2026): an effort counts as ERG when
// the trainer held a target for most of its seconds.

import type { AskPart, Move } from './moves'

export const MIN_CLEAN = 0.5
export const MAX_CLEAN = 1.15
export const ERG_MAX_CLEAN = 1
/** The share of an effort's seconds that need a power reading. */
export const MIN_COVERAGE = 0.6
/** Going this far over a band's top on average is Overcooked. */
export const OVERCOOKED_OVER = 0.1
/** A Clean this good earns a Grit back. */
export const CLEAN_BONUS_AT = 1.05

export interface Sample {
  readonly watts: number | null
  readonly rpm?: number | null
  /** The trainer was holding a target (ERG) this second. */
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

/** Clean from the share in band: 0.5 with none, 1.0 at about 83 %, 1.15 with all of it. */
export function cleanFromInBand(inBand: number, erg = false): number {
  const f = Math.min(1, Math.max(0, inBand))
  const c = MIN_CLEAN + (MAX_CLEAN - MIN_CLEAN) * f ** 1.5
  return Math.round(Math.min(erg ? ERG_MAX_CLEAN : MAX_CLEAN, c) * 100) / 100
}

function partInBand(p: AskPart, s: Sample, ftp: number): boolean {
  const w = s.watts as number
  if (w < watts(p.lo, ftp)) return false
  if (p.hi !== null && w > watts(p.hi, ftp)) return false
  const rpm = s.rpm
  if (rpm === null || rpm === undefined) return true
  if (p.rpmMin !== undefined && rpm < p.rpmMin) return false
  if (p.rpmMax !== undefined && rpm > p.rpmMax) return false
  return true
}

/** Judge an effort: `samples` are one a second from the start of the ask, rests included. */
export function judgeAsk(move: Move, samples: readonly Sample[], battleFtp: number, opts: { erg?: boolean } = {}): Judged {
  let t = 0
  let seen = 0
  let read = 0
  let inBand = 0
  let over = 0
  let overN = 0
  let ergN = 0
  for (const p of move.ask) {
    for (let i = 0; i < p.s; i++, t++) {
      seen++
      const s = samples[t]
      if (!s || s.watts === null || !Number.isFinite(s.watts)) continue
      read++
      if (s.erg) ergN++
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
  return { judged: true, clean: cleanFromInBand(share, opts.erg || ergN * 2 > read), inBand: share, overcooked: overN > 0 && over / overN > OVERCOOKED_OVER }
}

/** The power a bout's bands are set from: the highest of the set FTP, the 90-day estimate and intervals.icu's eFTP. */
export function battleFtp(...candidates: readonly (number | null | undefined)[]): number | null {
  let best: number | null = null
  for (const c of candidates) if (typeof c === 'number' && Number.isFinite(c) && c > 0 && (best === null || c > best)) best = c
  return best === null ? null : Math.round(best)
}
