// The charge bank (Ray, 17 December 2026): pet fights off the bike don't need
// riding in the moment. Each move holds up to three charges, banked by riding
// its ask for real on any ride (Clean 0.85 or better, the same pass mark as a
// Pen workout), and a bout off the bike spends one each time the move is used.
// Live boss fights spend none: the rider rides each move there and then.

import { cleanFromInBand, judgeAsk, partInBand, type Sample } from './clean'
import { askSeconds, moveById, MOVES, type AskPart, type Move } from './moves'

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

/** The most of an ask's seconds that can fall short with it still banked. */
const MOST_SHORT = (() => {
  let share = 1
  while (share > 0 && cleanFromInBand(share - 0.01) >= PASS_CLEAN) share -= 0.01
  return 1 - share + 0.011
})()

/**
 * How many of a ride's seconds up to each one fell short of a part of an ask, kept while the ride is: with thousands of moves
 * to look for, a stretch is counted in one step rather than second by second.
 */
const shortOf = new WeakMap<readonly Sample[], Map<string, Int32Array>>()
function shortUpTo(ride: readonly Sample[], p: AskPart, ftp: number): Int32Array {
  let by = shortOf.get(ride)
  if (!by) shortOf.set(ride, (by = new Map()))
  const key = `${p.lo}|${p.rpmMin}|${p.rpmMax}|${ftp}`
  let n = by.get(key)
  if (!n) {
    n = new Int32Array(ride.length + 1)
    ride.forEach((s, i) => (n![i + 1] = n![i]! + (s.watts !== null && !partInBand(p, s, ftp) ? 1 : 0)))
    by.set(key, n)
  }
  return n
}

/** Every time the ride rode the move's ask well enough, one after another, never overlapping, up to `most`. */
export function effortsIn(move: Move, ride: readonly Sample[], ftp: number, most = Infinity): Banked[] {
  const len = askSeconds(move)
  const first = move.ask[0]
  const out: Banked[] = []
  if (!first || len <= 0 || ftp <= 0) return out
  const floor = (first.lo * ftp) / 100
  let from = 0
  let seen = 0
  const parts = move.ask.map((p) => {
    const part = { from, to: from + p.s, short: shortUpTo(ride, p, ftp) }
    from += p.s + (p.restS ?? 0)
    seen += p.s
    return part
  })
  const spare = seen * MOST_SHORT
  for (let t = 0; t + len <= ride.length && out.length < most; t++) {
    const w = ride[t]?.watts
    if (w === null || w === undefined || w < floor) continue // a quick no before judging the whole ask
    // too many of its seconds short to pass, whatever the rest did
    let short = 0
    for (const p of parts) short += p.short[t + p.to]! - p.short[t + p.from]!
    if (short > spare) continue
    const j = judgeAsk(move, ride.slice(t, t + len), ftp)
    if (j.judged && j.clean >= PASS_CLEAN) {
      out.push({ moveId: move.id, atS: t, clean: j.clean })
      t += len - 1
    }
  }
  return out
}

/** Bank a ride: each move it rode gets a charge per effort, up to three. */
export function bankRide(
  bank: Bank,
  ride: readonly Sample[],
  ftp: number,
  moveIds: readonly string[],
): { bank: Bank; banked: Banked[] } {
  const next: Record<string, number> = { ...bank }
  const banked: Banked[] = []
  for (const id of moveIds) {
    const move = moveById(id)
    if (!move || move.free) continue
    const room = MAX_CHARGES - charges(next, id)
    if (room <= 0) continue
    const found = effortsIn(move, ride, ftp, room)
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
/** Moves a ride can bank: everything with an effort to ride (ride-only moves are charged by feats, not efforts). */
export const BANKABLE: readonly string[] = MOVES.filter((m) => !m.free && m.ask.length > 0).map((m) => m.id)

/**
 * The bank as it's kept (the app's kv `battles.bank`, synced to the rider's
 * account): the charges, and what each of the last rides banked, so a ride is
 * banked once however many devices see it and its card can say what it gave.
 */
export interface BankRecord {
  readonly charges: Bank
  /** By ride id, oldest first, the last KEPT_RIDES rides banked. */
  readonly rides: Readonly<Record<string, readonly Banked[]>>
  /** Turns against friends already paid for (`<bout>:<round>`), the last KEPT_PAID, so a turn costs one charge however often it's looked at. */
  readonly paid?: readonly string[]
}

export const KEPT_RIDES = 60
export const KEPT_PAID = 200
export const EMPTY_BANK_RECORD: BankRecord = { charges: {}, rides: {} }

const isBanked = (b: unknown): b is Banked =>
  typeof b === 'object' && b !== null && typeof (b as Banked).moveId === 'string' && Number.isFinite((b as Banked).atS) && Number.isFinite((b as Banked).clean)

/** A kept record read back: anything it can't read is left out, never thrown. */
export function readBankRecord(value: unknown): BankRecord {
  if (typeof value !== 'object' || value === null) return EMPTY_BANK_RECORD
  const v = value as { charges?: unknown; rides?: unknown; paid?: unknown }
  const chargesOut: Record<string, number> = {}
  if (typeof v.charges === 'object' && v.charges !== null) {
    for (const [id, n] of Object.entries(v.charges)) {
      if (moveById(id) && typeof n === 'number' && Number.isFinite(n)) chargesOut[id] = Math.max(0, Math.min(MAX_CHARGES, Math.floor(n)))
    }
  }
  const rides: Record<string, readonly Banked[]> = {}
  if (typeof v.rides === 'object' && v.rides !== null) {
    for (const [id, list] of Object.entries(v.rides)) if (Array.isArray(list)) rides[id] = list.filter(isBanked)
  }
  const paid = Array.isArray(v.paid) ? v.paid.filter((x): x is string => typeof x === 'string').slice(-KEPT_PAID) : []
  return { charges: chargesOut, rides, ...(paid.length ? { paid } : {}) }
}

/**
 * Bank a saved ride into the kept record. A ride already banked changes
 * nothing (`banked` null); one that banked nothing is still noted, so it's
 * never read again.
 */
export function bankSavedRide(
  record: BankRecord,
  rideId: string,
  ride: readonly Sample[],
  ftp: number,
): { record: BankRecord; banked: readonly Banked[] | null } {
  if (rideId in record.rides) return { record, banked: null }
  const { bank, banked } = bankRide(record.charges, ride, ftp, BANKABLE)
  const ids = [...Object.keys(record.rides), rideId].slice(-KEPT_RIDES)
  const rides: Record<string, readonly Banked[]> = {}
  for (const id of ids) rides[id] = id === rideId ? banked : (record.rides[id] ?? [])
  return { record: { ...record, charges: bank, rides }, banked }
}

/**
 * Pay for a turn a bout has taken: one charge of its move, once for each turn (`key`, `<bout>:<round>`). The same
 * record when it's paid already. A charge gone meanwhile (spent on another device) leaves none to take, and the turn stands.
 */
export function payFor(record: BankRecord, moveId: string, key: string): BankRecord {
  if (moveById(moveId)?.free || record.paid?.includes(key)) return record
  return { ...record, charges: spend(record.charges, moveId) ?? record.charges, paid: [...(record.paid ?? []), key].slice(-KEPT_PAID) }
}

/**
 * Two devices' banks together, so a ride banked on one is never lost to a write from the other. Starts from `a` (this
 * device's charges, its spending included) and adds what each ride only `b` has banked, except, once `a` is full, rides
 * `b` lists before `a`'s oldest (ones `a` let go past KEPT_RIDES); turns paid on either stay paid.
 */
export function mergeBankRecords(a: BankRecord, b: BankRecord): BankRecord {
  const aIds = Object.keys(a.rides)
  const bIds = Object.keys(b.rides)
  const oldest = aIds.length >= KEPT_RIDES ? bIds.indexOf(aIds[0]!) : -1
  const fresh = bIds.filter((id, i) => !(id in a.rides) && i > oldest)
  if (!fresh.length && !b.paid?.length) return a
  const bank: Record<string, number> = { ...a.charges }
  for (const id of fresh) for (const x of b.rides[id] ?? []) bank[x.moveId] = Math.min(MAX_CHARGES, (bank[x.moveId] ?? 0) + 1)
  const ids = [...Object.keys(a.rides), ...fresh].slice(-KEPT_RIDES)
  const rides: Record<string, readonly Banked[]> = {}
  for (const id of ids) rides[id] = a.rides[id] ?? b.rides[id] ?? []
  const paid = [...new Set([...(a.paid ?? []), ...(b.paid ?? [])])].slice(-KEPT_PAID)
  return { charges: bank, rides, ...(paid.length ? { paid } : {}) }
}
