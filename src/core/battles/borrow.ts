// Borrowed charges for riders new to friend bouts (idea 9 of the multiplayer playtest, Ray's yes 26 December 2026): a
// rider's first few friend bouts off the bike can use a move they haven't banked a charge of yet, a few times a bout, so
// a first bout isn't lost to an empty bank. Nothing is owed back; the bank never goes below what it holds.
import { charges, type Bank } from './bank'
import { moveById } from './moves'
import type { BoutRow } from './match'

/** Moves a bout may borrow. */
export const BORROW_PER_BOUT = 3
/** A rider is new to bouts until this many friend bouts have finished. */
export const NEW_RIDER_BOUTS = 3

/** Friend bouts of the rider's played to an end (won or lost, not given up before a round, gone or turned down). */
export function finishedBouts(rows: readonly BoutRow[], me: string): number {
  return rows.filter((r) => (r.a === me || r.b === me) && r.status === 'over').length
}

/** How many borrows this bout has left: none once the rider has finished their first few bouts, or for a bike bout (its moves are ridden). */
export function borrowsLeft(rows: readonly BoutRow[], me: string, used: number): number {
  return finishedBouts(rows, me) >= NEW_RIDER_BOUTS ? 0 : Math.max(0, BORROW_PER_BOUT - used)
}

/** Whether a move with no charge banked would be borrowed. */
export function wouldBorrow(bank: Bank, moveId: string, left: number): boolean {
  const m = moveById(moveId)
  return !!m && !m.free && left > 0 && charges(bank, moveId) <= 0
}

/** The bank as a bout with borrows left sees it: a move with none banked shows one to use. */
export function withBorrows(bank: Bank, moveIds: readonly string[], left: number): Bank {
  if (left <= 0) return bank
  const out: Record<string, number> = { ...bank }
  for (const id of moveIds) if (wouldBorrow(bank, id, left)) out[id] = 1
  return out
}

/** The rounds each bout borrowed a move in, kept on this device by bout id: read from anything, at most `keep` bouts kept. */
export function readBorrows(value: unknown, keep = 30): Record<string, readonly number[]> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const out: Record<string, number[]> = {}
  for (const [k, v] of Object.entries(value as Record<string, unknown>).slice(-keep))
    if (Array.isArray(v)) out[k] = [...new Set(v.filter((n): n is number => Number.isInteger(n) && n > 0))].slice(0, BORROW_PER_BOUT)
  return out
}

/** The borrows with one more round of a bout's, once (a round taken twice is borrowed once). */
export function withBorrowed(borrows: Readonly<Record<string, readonly number[]>>, boutId: string, round: number): Record<string, readonly number[]> {
  const had = borrows[boutId] ?? []
  if (had.includes(round)) return { ...borrows }
  const { [boutId]: _, ...rest } = borrows
  // the bout moves to the end, so the oldest are the ones dropped
  return { ...rest, [boutId]: [...had, round] }
}

/**
 * What a rider new to bouts is told as a bout is asked or taken: what the Pen's lent Hoggeymon are, and that a few moves
 * can be borrowed. Null once there's nothing new to say.
 */
export function newcomerWords(loans: boolean, newRider: boolean, loanLevel: number): string | null {
  const lent = loans
    ? `The Pen lends Hoggeymon until you’ve caught three of your own: they fight at level ${loanLevel}, never tire and earn nothing.`
    : ''
  const borrow = newRider
    ? `In your first ${NEW_RIDER_BOUTS} bouts, a move you haven’t banked a charge of yet can be borrowed ${BORROW_PER_BOUT} times a bout.`
    : ''
  return [lent, borrow].filter(Boolean).join(' ') || null
}
