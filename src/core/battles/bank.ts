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
 * One change to the bank, kept so two devices' changes merge as a list rather than as two counts (a count written on one
 * device brought spent charges back on the other, and lost charges banked there). A ride's charges in, one charge each
 * of `add`, or one charge of `take` spent. Its id makes it count once however many devices hold it: `ride:<rideId>`,
 * `paid:<bout>:<round>` for a friend's bout, `spend:<random>` for a fight against the app.
 */
export interface BankEvent {
  readonly id: string
  /** When it happened (ms): the bank plays them back in this order, so the cap of three falls where it fell. */
  readonly at: number
  readonly add?: readonly string[]
  readonly take?: string
}

/**
 * The bank as it's kept (the app's kv `battles.bank`, synced to the rider's account). The charges are worked out: the
 * `base` counts at `baseAt`, then every change after it in `log`, in time order, each move held to 0 to MAX_CHARGES as
 * it goes. Changes older than LOG_DAYS (or past LOG_MOST) are folded into the base. Also what each of the last rides
 * banked, so a ride is banked once however many devices see it and its card can say what it gave; and the friend's-bout
 * turns paid. Nothing here leans on the order of an object's keys, which the cloud's jsonb doesn't keep.
 */
export interface BankRecord {
  /** Worked out from the base and the log (written too, for a build from before the log). */
  readonly charges: Bank
  readonly base: Bank
  /** When the base was counted: 0 for a bank carried over from before the log. */
  readonly baseAt: number
  readonly log: readonly BankEvent[]
  /** By ride id, the last KEPT_RIDES rides banked. */
  readonly rides: Readonly<Record<string, readonly Banked[]>>
  /** When each of those was banked (ms; 0 for one from before), which decides which are the last. */
  readonly ridesAt: Readonly<Record<string, number>>
  /** Turns against friends already paid for (`<bout>:<round>`), the last KEPT_PAID, so a turn costs one charge however often it's looked at. */
  readonly paid?: readonly string[]
}

export const KEPT_RIDES = 60
export const KEPT_PAID = 200
/** Changes are kept this long before they're folded into the base. */
export const LOG_DAYS = 14
/** And no more than this many. */
export const LOG_MOST = 1500
const DAY_MS = 86_400_000

export const EMPTY_BANK_RECORD: BankRecord = { charges: {}, base: {}, baseAt: 0, log: [], rides: {}, ridesAt: {} }

const isBanked = (b: unknown): b is Banked =>
  typeof b === 'object' && b !== null && typeof (b as Banked).moveId === 'string' && Number.isFinite((b as Banked).atS) && Number.isFinite((b as Banked).clean)

const byTime = (x: BankEvent, y: BankEvent) => x.at - y.at || (x.id < y.id ? -1 : x.id > y.id ? 1 : 0)

/** The base with the changes played over it, in time order. */
export function playBack(base: Bank, log: readonly BankEvent[]): Bank {
  const out: Record<string, number> = {}
  for (const id of Object.keys(base)) out[id] = charges(base, id)
  for (const e of [...log].sort(byTime)) {
    for (const id of e.add ?? []) if (!moveById(id)?.free) out[id] = Math.min(MAX_CHARGES, charges(out, id) + 1)
    if (e.take && !moveById(e.take)?.free) out[e.take] = Math.max(0, charges(out, e.take) - 1)
  }
  return out
}

const readCounts = (v: unknown): Record<string, number> => {
  const out: Record<string, number> = {}
  if (typeof v === 'object' && v !== null) {
    for (const [id, n] of Object.entries(v)) {
      if (moveById(id) && typeof n === 'number' && Number.isFinite(n)) out[id] = Math.max(0, Math.min(MAX_CHARGES, Math.floor(n)))
    }
  }
  return out
}

const readEvent = (v: unknown): BankEvent | null => {
  if (typeof v !== 'object' || v === null) return null
  const e = v as { id?: unknown; at?: unknown; add?: unknown; take?: unknown }
  if (typeof e.id !== 'string' || !e.id || e.id.length > 120 || typeof e.at !== 'number' || !Number.isFinite(e.at)) return null
  // a ride that banked nothing is still kept (add: []), so it's never banked again
  const add = Array.isArray(e.add) ? e.add.filter((m): m is string => typeof m === 'string' && !!moveById(m)) : undefined
  const take = typeof e.take === 'string' && moveById(e.take) ? e.take : undefined
  if (!add && !take) return null
  return { id: e.id, at: e.at, ...(add ? { add } : {}), ...(take ? { take } : {}) }
}

/** The newest KEPT_RIDES rides (by when they were banked, then id, so every device keeps the same ones). */
function keepRides(rides: Record<string, readonly Banked[]>, at: Record<string, number>): Pick<BankRecord, 'rides' | 'ridesAt'> {
  const ids = Object.keys(rides)
    .sort((x, y) => (at[y] ?? 0) - (at[x] ?? 0) || (x < y ? 1 : x > y ? -1 : 0))
    .slice(0, KEPT_RIDES)
  return { rides: Object.fromEntries(ids.map((id) => [id, rides[id]!])), ridesAt: Object.fromEntries(ids.map((id) => [id, at[id] ?? 0])) }
}

/** A record put together: the log trimmed to after the base, and the charges worked out. */
function record(base: Bank, baseAt: number, log: readonly BankEvent[], rides: Record<string, readonly Banked[]>, ridesAt: Record<string, number>, paid: readonly string[]): BankRecord {
  const after = log.filter((e) => e.at > baseAt).sort(byTime)
  return { charges: playBack(base, after), base, baseAt, log: after, ...keepRides(rides, ridesAt), ...(paid.length ? { paid: paid.slice(-KEPT_PAID) } : {}) }
}

/**
 * The record as kept, cleaned. One from before the log (charges and rides only) is carried over as it was: its charges
 * become the base, from time 0, so every change after counts on top of them and nothing is gained or lost.
 */
export function readBankRecord(value: unknown): BankRecord {
  if (typeof value !== 'object' || value === null) return EMPTY_BANK_RECORD
  const v = value as { charges?: unknown; base?: unknown; baseAt?: unknown; log?: unknown; rides?: unknown; ridesAt?: unknown; paid?: unknown }
  const logged = typeof v.baseAt === 'number' && Number.isFinite(v.baseAt) && Array.isArray(v.log)
  const base = readCounts(logged ? v.base : v.charges)
  const baseAt = logged ? Math.max(0, v.baseAt as number) : 0
  const seen = new Set<string>()
  const log = logged
    ? (v.log as unknown[]).flatMap((x) => {
        const e = readEvent(x)
        if (!e || seen.has(e.id)) return []
        seen.add(e.id)
        return [e]
      })
    : []
  const rides: Record<string, readonly Banked[]> = {}
  if (typeof v.rides === 'object' && v.rides !== null) {
    for (const [id, list] of Object.entries(v.rides)) if (Array.isArray(list)) rides[id] = list.filter(isBanked)
  }
  const ridesAt: Record<string, number> = {}
  if (typeof v.ridesAt === 'object' && v.ridesAt !== null) {
    for (const [id, at] of Object.entries(v.ridesAt)) if (id in rides && typeof at === 'number' && Number.isFinite(at)) ridesAt[id] = at
  }
  const paid = Array.isArray(v.paid) ? v.paid.filter((x): x is string => typeof x === 'string') : []
  return record(base, baseAt, log, rides, ridesAt, paid)
}

/** Folds changes older than LOG_DAYS before `now`, or past LOG_MOST, into the base. */
export function foldBank(r: BankRecord, now: number): BankRecord {
  const cut = now - LOG_DAYS * DAY_MS
  const sorted = [...r.log].sort(byTime)
  const over = Math.max(0, sorted.length - LOG_MOST)
  const folded = sorted.filter((e, i) => e.at <= cut || i < over)
  if (!folded.length) return r
  const baseAt = Math.max(r.baseAt, ...folded.map((e) => e.at))
  return record(playBack(r.base, folded), baseAt, sorted.slice(folded.length), { ...r.rides }, { ...r.ridesAt }, r.paid ?? [])
}

/** A change added (once: one already held is left), folded as due. */
function withEvent(r: BankRecord, e: BankEvent): BankRecord {
  if (r.log.some((x) => x.id === e.id) || e.at <= r.baseAt) return r
  return foldBank(record(r.base, r.baseAt, [...r.log, e], { ...r.rides }, { ...r.ridesAt }, r.paid ?? []), e.at)
}

/**
 * Bank a ride just saved: what it banked, or null when it was banked already (here, or on another device whose bank
 * this one has). `at` is when, which places its charges among the spending.
 */
export function bankSavedRide(
  rec: BankRecord,
  rideId: string,
  ride: readonly Sample[],
  ftp: number,
  at: number = Date.now(),
): { record: BankRecord; banked: readonly Banked[] | null } {
  const id = `ride:${rideId}`
  if (rideId in rec.rides || rec.log.some((e) => e.id === id)) return { record: rec, banked: null }
  // the log keeps every effort the ride rode (up to three a move), so a charge spent on another device before it is
  // filled again when the two meet; what it banked here, for its card, is what there was room for
  const { banked: rode } = bankRide({}, ride, ftp, BANKABLE)
  const room: Record<string, number> = {}
  const banked = rode.filter((b) => {
    const left = room[b.moveId] ?? MAX_CHARGES - charges(rec.charges, b.moveId)
    room[b.moveId] = left - 1
    return left > 0
  })
  const next = withEvent(rec, { id, at: Math.max(at, rec.baseAt + 1), add: rode.map((b) => b.moveId) })
  return { record: { ...next, ...keepRides({ ...next.rides, [rideId]: banked }, { ...next.ridesAt, [rideId]: at }) }, banked }
}

/** Spend one charge of a move in a fight against the app: the bank with it spent, or null when there's none. `id` makes it count once. */
export function spendFrom(rec: BankRecord, moveId: string, id: string, at: number): BankRecord | null {
  if (moveById(moveId)?.free) return rec
  if (charges(rec.charges, moveId) <= 0) return null
  return withEvent(rec, { id: `spend:${id}`, at: Math.max(at, rec.baseAt + 1), take: moveId })
}

/**
 * Pay for a turn a bout has taken: one charge of its move, once for each turn (`key`, `<bout>:<round>`). The same
 * record when it's paid already. A charge gone meanwhile (spent on another device) leaves none to take, and the turn stands.
 */
export function payFor(rec: BankRecord, moveId: string, key: string, at: number = Date.now()): BankRecord {
  if (moveById(moveId)?.free || rec.paid?.includes(key)) return rec
  const next = withEvent(rec, { id: `paid:${key}`, at: Math.max(at, rec.baseAt + 1), take: moveId })
  return { ...next, paid: [...(rec.paid ?? []), key].slice(-KEPT_PAID) }
}

/**
 * Two devices' banks together: the later base, every change either holds after it (each once), and every ride and paid
 * turn either knows. So a ride banked on one device and a charge spent on the other both stand, and the charges come
 * out the same on both. Two banks carried over from before the log with different counts (two devices that disagreed
 * before the log began) take the higher count of each move, once: neither device's charges are lost.
 */
export function mergeBankRecords(a: BankRecord, b: BankRecord): BankRecord {
  let base: Bank
  let baseAt: number
  if (a.baseAt !== b.baseAt) ({ base, baseAt } = a.baseAt > b.baseAt ? a : b)
  else {
    const most: Record<string, number> = { ...a.base }
    for (const [id, n] of Object.entries(b.base)) most[id] = Math.max(n, most[id] ?? 0)
    base = most
    baseAt = a.baseAt
  }
  const log = new Map<string, BankEvent>()
  for (const e of [...a.log, ...b.log]) if (!log.has(e.id)) log.set(e.id, e)
  const rides = { ...b.rides, ...a.rides }
  const ridesAt: Record<string, number> = { ...b.ridesAt }
  for (const [id, at] of Object.entries(a.ridesAt)) ridesAt[id] = Math.max(at, ridesAt[id] ?? 0)
  const paid = [...new Set([...(a.paid ?? []), ...(b.paid ?? [])])]
  return record(base, baseAt, [...log.values()], rides, ridesAt, paid)
}
