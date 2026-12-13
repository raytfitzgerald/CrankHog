// Hogbucks in the cloud (supabase/migrations/*_hogbucks.sql): the rider's own
// piggy bank and lifetime meter, workouts paid once ever, and friends' meters.
// Everything goes through the database's functions; balances live only there,
// so nobody can edit their own.
import type { SupabaseClient } from '@supabase/supabase-js'
import { readRates } from '@core/hogbucks/rates'

export interface HogbucksMe {
  /** When the rider began earning (the later of Hogbucks' start and their account's), ms. */
  startedAt: number
  /** The piggy bank: what they can spend. */
  balance: number
  /** The lifetime meter: Hogbucks earned from minutes, which spending never touches. */
  earned: number
  /** Earned this calendar year (UTC). */
  earnedYear: number
  /** The UTC day of the last paid workout (or the start), YYYY-MM-DD. */
  lastWorkout: string | null
  /** The hungry hog: the day it woke (YYYY-MM-DD) and what the piggy bank held then, or null asleep. */
  hungryFrom: string | null
  hungryBase: number | null
  /** Thousandths of a Hogbuck carried to the next workout. */
  carryMilli: number
  /** Hogbucks a minute in each of the seven zones. */
  rates: readonly number[]
  ftpPerWatt: number
}

export type LedgerKind = 'earn' | 'clawback' | 'floor' | 'ftp' | 'hungry' | 'fed' | 'adjust'

export interface LedgerRow {
  id: number
  at: number
  kind: LedgerKind
  amount: number
  /** Counts in the lifetime meter. */
  earned: boolean
  /** The workout's day (earn, clawback), ms. */
  dated: number | null
  ref: string
  detail: Record<string, unknown> | null
}

/** What paying a workout did: paid, or why not. */
export type EarnResult = { paid: number; ref: string; reason?: 'paid' | 'before' | 'twin' | 'gone' | 'simulated' }

/** A friend's (or the rider's own) meter, for their profile. */
export interface HogbucksCard {
  startedAt: number
  earned: number
  earnedYear: number
}

const ms = (v: unknown): number | null => {
  if (typeof v !== 'string') return null
  const t = Date.parse(v)
  return Number.isFinite(t) ? t : null
}
const int = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)) ? Math.round(Number(v)) : 0)
const day = (v: unknown): string | null => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null)

/** Reads hogbucks_me's answer. */
export function readMe(v: unknown): HogbucksMe | null {
  if (!v || typeof v !== 'object') return null
  const o = v as Record<string, unknown>
  const startedAt = ms(o.started_at)
  if (startedAt === null) return null
  return {
    startedAt,
    balance: int(o.balance),
    earned: int(o.earned),
    earnedYear: int(o.earned_year),
    lastWorkout: day(o.last_workout),
    hungryFrom: day(o.hungry_from),
    hungryBase: o.hungry_base == null ? null : int(o.hungry_base),
    carryMilli: Math.max(0, Math.min(999, int(o.carry_milli))),
    rates: readRates(o.rates),
    ftpPerWatt: int(o.ftp_per_watt),
  }
}

const KINDS: readonly LedgerKind[] = ['earn', 'clawback', 'floor', 'ftp', 'hungry', 'fed', 'adjust']

export class HogbucksApi {
  constructor(
    private readonly client: SupabaseClient,
    private readonly check: <T>(p: PromiseLike<{ data: T; error: unknown }>) => Promise<T>,
  ) {}

  private rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
    return this.check(this.client.rpc(fn, args)) as Promise<T>
  }

  /** The rider's piggy bank and meter (the hungry hog has its meal first). */
  async me(): Promise<HogbucksMe | null> {
    return readMe(await this.rpc<unknown>('hogbucks_me'))
  }

  /** The piggy bank's list, newest first; `before` a row id for the next page. */
  async ledger(before?: number, limit = 50): Promise<LedgerRow[]> {
    const rows = await this.rpc<unknown[]>('hogbucks_ledger_page', { p_before: before ?? null, p_limit: limit })
    return (rows ?? []).flatMap((r) => {
      const o = r as Record<string, unknown>
      const at = ms(o.at)
      if (at === null || !KINDS.includes(o.kind as LedgerKind) || typeof o.ref !== 'string') return []
      return [
        {
          id: int(o.id),
          at,
          kind: o.kind as LedgerKind,
          amount: int(o.amount),
          earned: o.earned === true,
          dated: ms(o.dated),
          ref: o.ref,
          detail: o.detail && typeof o.detail === 'object' ? (o.detail as Record<string, unknown>) : null,
        },
      ]
    })
  }

  /** Refs of the workouts already paid that started on or after `since` (ms). */
  async paidRefs(since: number): Promise<string[]> {
    const rows = await this.rpc<{ ref: string }[]>('hogbucks_paid_refs', { p_since: new Date(since).toISOString() })
    return (rows ?? []).map((r) => r.ref).filter((r): r is string => typeof r === 'string')
  }

  /** Pays a workout (its cloud record's kind and key) for its seconds in each zone. */
  async earn(kind: 'db:rides' | 'db:activities', key: string, zoneS: readonly number[], basis: string): Promise<EarnResult> {
    const r = (await this.rpc<Record<string, unknown>>('hogbucks_earn', { p_kind: kind, p_key: key, p_zone_s: zoneS.map((s) => Math.max(0, Math.round(s))), p_basis: basis })) ?? {}
    return { paid: int(r.paid), ref: typeof r.ref === 'string' ? r.ref : `workout:${kind}:${key}`, ...(typeof r.reason === 'string' ? { reason: r.reason as EarnResult['reason'] } : {}) }
  }

  /** The FTP jackpot for a test (its ftpHistory record's key). */
  async ftp(key: string): Promise<{ paid: number; from?: number; to?: number }> {
    const r = (await this.rpc<Record<string, unknown>>('hogbucks_ftp', { p_key: key })) ?? {}
    return { paid: int(r.paid), ...(r.from != null ? { from: int(r.from) } : {}), ...(r.to != null ? { to: int(r.to) } : {}) }
  }

  /** A friend's meter (or the rider's own), or null when they aren't a friend or have none. */
  async card(userId: string): Promise<HogbucksCard | null> {
    const r = await this.rpc<Record<string, unknown> | null>('hogbucks_card', { p_user: userId })
    if (!r) return null
    const startedAt = ms(r.started_at)
    return startedAt === null ? null : { startedAt, earned: int(r.earned), earnedYear: int(r.earned_year) }
  }
}
