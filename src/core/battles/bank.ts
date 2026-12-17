// The charge bank (Ray, 17 December 2026): pet fights off the bike don't need
// riding in the moment. Each move holds up to three charges, banked by riding
// its ask for real on any ride (Clean 0.85 or better, the same pass mark as a
// Pen workout), and a bout off the bike spends one each time the move is used.
// Live boss fights spend none: the rider rides each move there and then.

import { judgeAsk, type Sample } from './clean'
import { askSeconds, moveById, MOVES, type Move } from './moves'

export const MAX_CHARGES = 3
export const PASS_CLEAN = 0.85

/** Charges by move id. */
export type Bank = Readonly<Record<string, number>>

export interface Banked {
  readonly moveId: string
  /** Second of the ride the effort started at. */
  readonly atS: number
  readonly clean: number
}

export const charges = (bank: Bank, moveId: string): number => Math.max(0, Math.min(MAX_CHARGES, bank[moveId] ?? 0))

/** Every time the ride rode the move's ask well enough, one after another, never overlapping. */
export function effortsIn(move: Move, ride: readonly Sample[], ftp: number, opts: { erg?: boolean } = {}): Banked[] {
  const len = askSeconds(move)
  const first = move.ask[0]
  const out: Banked[] = []
  if (!first || len <= 0 || ftp <= 0) return out
  const floor = (first.lo * ftp) / 100
  for (let t = 0; t + len <= ride.length; t++) {
    const w = ride[t]?.watts
    if (w === null || w === undefined || w < floor) continue // a quick no before judging the whole ask
    const j = judgeAsk(move, ride.slice(t, t + len), ftp, opts)
    if (j.judged && j.clean >= PASS_CLEAN) {
      out.push({ moveId: move.id, atS: t, clean: j.clean })
      t += len - 1
    }
  }
  return out
}

/** Bank a ride: each move it rode gets a charge per effort, up to three. */
export function bankRide(bank: Bank, ride: readonly Sample[], ftp: number, moveIds: readonly string[], opts: { erg?: boolean } = {}): { bank: Bank; banked: Banked[] } {
  const next: Record<string, number> = { ...bank }
  const banked: Banked[] = []
  for (const id of moveIds) {
    const move = moveById(id)
    if (!move || move.free) continue
    const room = MAX_CHARGES - charges(next, id)
    if (room <= 0) continue
    const found = effortsIn(move, ride, ftp, opts).slice(0, room)
    if (found.length) next[id] = charges(next, id) + found.length
    banked.push(...found)
  }
  return { bank: next, banked }
}

/** Spend a charge: the bank without it, or null when there's none. A free move costs nothing. */
export function spend(bank: Bank, moveId: string): Bank | null {
  if (moveById(moveId)?.free) return bank
  const n = charges(bank, moveId)
  return n > 0 ? { ...bank, [moveId]: n - 1 } : null
}

/** A recorded ride's seconds as the bank reads them: power, cadence, and whether ERG held a target. */
export function samplesOf(records: readonly { power: number | null; cadence: number | null; targetW: number | null }[]): Sample[] {
  return records.map((r) => ({ watts: r.power, rpm: r.cadence, erg: r.targetW !== null }))
}

/** Every move a ride can bank: all but the free one. */
export const BANKABLE: readonly string[] = MOVES.filter((m) => !m.free).map((m) => m.id)
