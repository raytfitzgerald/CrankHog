// The training track as it's ridden (Ray, 25 December 2026): which move each second
// belongs to and how well the rep under way is going, for the in-game training
// screen. The bank itself is still worked out from the saved ride (bank.ts), so
// this only says what it will most likely find: a rep "held" here is one ridden
// clean enough to bank, judged the same way (clean.ts), part by part.

import { MAX_CHARGES, PASS_CLEAN, type Bank } from './bank'
import { cleanFromInBand, MIN_COVERAGE, partInBand, type Sample } from './clean'
import { moveById } from './moves'
import type { TrackStep } from './track'

/** One rep's seconds so far: how many there were, how many had a reading, and how many of those were in band. */
export interface RepTally {
  readonly seen: number
  readonly read: number
  readonly inBand: number
}

export const EMPTY_TALLY: RepTally = { seen: 0, read: 0, inBand: 0 }

/** How a rep is going: the share of its read seconds in band, the Clean that gives, and whether that would bank. */
export interface RepVerdict {
  readonly share: number
  readonly clean: number
  /** Clean enough to bank, on what's been ridden so far. */
  readonly banking: boolean
  /** Readings for too few seconds to judge it yet (or at all). */
  readonly judged: boolean
}

export function repVerdict(t: RepTally): RepVerdict {
  const judged = t.seen > 0 && t.read / t.seen >= MIN_COVERAGE
  const share = t.read ? t.inBand / t.read : 0
  const clean = cleanFromInBand(share)
  return { share, clean, banking: judged && clean >= PASS_CLEAN, judged }
}

/** The training session as it goes: the rep under way, and the reps held so far, by move. */
export interface Training {
  readonly steps: readonly TrackStep[]
  readonly ftp: number
  /** The step ridden last, or null before the first second. */
  readonly at: number | null
  /** The rep under way (its parts and the rests between them), keyed `moveId:rep`, or null. */
  readonly rep: { readonly key: string; readonly tally: RepTally } | null
  /** Reps ridden clean enough to bank, by move. */
  readonly held: Readonly<Record<string, number>>
  /** Reps finished short, by move. */
  readonly missed: Readonly<Record<string, number>>
}

export function startTraining(steps: readonly TrackStep[], ftp: number): Training {
  return { steps, ftp, at: null, rep: null, held: {}, missed: {} }
}

const repKey = (s: TrackStep): string | null => (s.kind === 'move' ? `${s.moveId}:${s.rep}` : null)
const moveOfKey = (key: string): string => key.slice(0, key.lastIndexOf(':'))

/** The rep a step is part of: a rest between a move's parts belongs to the rep around it. */
function repAt(steps: readonly TrackStep[], i: number): string | null {
  const s = steps[i]
  if (!s) return null
  if (s.kind === 'move') return repKey(s)
  if (s.kind !== 'easy') return null
  const before = steps[i - 1]
  const after = steps[i + 1]
  const a = before && repKey(before)
  return a && after && repKey(after) === a ? a : null
}

/** Settle a rep that's over: held or missed. */
function settle(t: Training): Training {
  if (!t.rep) return t
  const move = moveOfKey(t.rep.key)
  const v = repVerdict(t.rep.tally)
  return v.banking
    ? { ...t, rep: null, held: { ...t.held, [move]: (t.held[move] ?? 0) + 1 } }
    : { ...t, rep: null, missed: { ...t.missed, [move]: (t.missed[move] ?? 0) + 1 } }
}

/**
 * One second of the session: the step the workout is on (null between rides or off the plan) and the second's reading.
 * A rest inside a rep counts towards nothing; a part's seconds are judged against that part's band.
 */
export function trainingSecond(t: Training, stepIndex: number | null, s: Sample): Training {
  const key = stepIndex === null ? null : repAt(t.steps, stepIndex)
  let next = t.rep && t.rep.key !== key ? settle(t) : t
  next = { ...next, at: stepIndex }
  const step = stepIndex === null ? undefined : t.steps[stepIndex]
  if (!key || !step || step.kind !== 'move') return key && next.rep ? next : key ? { ...next, rep: { key, tally: EMPTY_TALLY } } : next
  const part = moveById(step.moveId)?.ask[step.part]
  const tally = next.rep?.key === key ? next.rep.tally : EMPTY_TALLY
  if (!part) return { ...next, rep: { key, tally } }
  const read = s.watts !== null && Number.isFinite(s.watts)
  return {
    ...next,
    rep: {
      key,
      tally: {
        seen: tally.seen + 1,
        read: tally.read + (read ? 1 : 0),
        inBand: tally.inBand + (read && partInBand(part, s, t.ftp) ? 1 : 0),
      },
    },
  }
}

/** Settle whatever rep is under way, as the ride ends. */
export function endTraining(t: Training): Training {
  return settle(t)
}

/** A move's charges as they'll most likely stand once the ride is banked: what it had, plus the reps held, up to three. */
export function chargesAfter(before: Bank, t: Training, moveId: string): number {
  return Math.min(MAX_CHARGES, Math.max(0, before[moveId] ?? 0) + (t.held[moveId] ?? 0))
}

/** The moves of the session in the order they're ridden. */
export function trainingMoves(steps: readonly TrackStep[]): string[] {
  const out: string[] = []
  for (const s of steps) if (s.kind === 'move' && !out.includes(s.moveId)) out.push(s.moveId)
  return out
}
