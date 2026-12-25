// Rides done elsewhere count for the Hoggeymon too (Ray, 25 Dec 2026: "outdoor rides count too right"). A ride
// intervals.icu or Garmin Connect syncs here, outdoors or on another app's trainer, earns the team its XP as a CrankHog
// ride does and rests tired ones; one with power each second (Garmin's samples) banks charges as well. Every copy of a
// ride counts once: a CrankHog ride, and the copies of it Garmin and intervals.icu bring, are one ride (sameRide), on
// every device, as the pen keeps what earned (`spans`). Only rides from after the rider's Hoggeymon began, and from
// the last two weeks, so a first sync of years of rides never pours in as XP.
import { sameRide, type RideSpan } from '../sport/intervals-activity'
import { activityGroup, type SportGroup } from '../sport/group'
import { restAfterRide, type Pen } from './catching'
import { earnFromRide, type Gain } from './earn-xp'
import type { Sample } from './clean'

/** A synced activity as this reads it (the app's OtherActivity). */
export interface SyncedRow {
  readonly id: string
  readonly startedAt: number
  readonly movingS: number
  readonly sport: string
  readonly subSport?: string | null
  readonly group?: SportGroup
  readonly source?: string
  readonly indoor?: boolean
}

/** A ride that earned, as when it started (ms) and its moving seconds: what a copy of it from elsewhere is matched against. */
export interface Span {
  readonly at: number
  readonly s: number
}

/** What a synced ride gave the team, for the town to say the next time it's opened. */
export interface RideNews {
  readonly id: string
  /** When it was counted. */
  readonly at: number
  readonly startedAt: number
  readonly minutes: number
  readonly indoor: boolean
  readonly source: 'garmin' | 'intervals'
  readonly gains: readonly Gain[]
  /** Charges its power banked, once read (Garmin's samples). */
  readonly charges?: number
}

/** How far back a synced ride still counts. */
export const SYNCED_BACK_MS = 14 * 86_400_000
export const KEPT_SPANS = 200
export const KEPT_NEWS = 20
/** A ride shorter than this earns nothing anyway. */
const MIN_MOVING_S = 60

/** When the rider's Hoggeymon began: the first one caught, or null with none. */
export function hoggeymonBegan(pen: Pen): number | null {
  const at = pen.pets.map((p) => p.caughtAt).filter((x) => Number.isFinite(x) && x > 0)
  return at.length ? Math.min(...at) : null
}

/** Whether a synced row is a ride that can count: cycling (indoors too), from intervals.icu or Garmin Connect, never typed in. */
export function countsAsRide(r: SyncedRow): boolean {
  if (r.source !== 'intervals' && r.source !== 'garmin') return false
  return activityGroup({ group: r.group, sport: r.sport, subSport: r.subSport ?? null }) === 'ride'
}

const overlaps = (r: SyncedRow, spans: readonly RideSpan[]) => spans.some((s) => sameRide(r.startedAt, r.movingS, s))

/**
 * The synced rides to count now, Garmin's copies first: rides that can count, started after the Hoggeymon began and
 * within SYNCED_BACK_MS, over, not counted already, and not a copy of a CrankHog ride (`rides`, every ride in the
 * history) or of a ride that earned already, nor of another picked here.
 */
export function syncedToCount(rows: readonly SyncedRow[], rides: readonly RideSpan[], pen: Pen, now: number): SyncedRow[] {
  const began = hoggeymonBegan(pen)
  if (began === null) return []
  const done = new Set(pen.earned?.rides ?? [])
  const taken: RideSpan[] = [...rides, ...(pen.spans ?? []).map((s) => ({ startedAt: s.at, movingS: s.s }))]
  const out: SyncedRow[] = []
  const order = [...rows].sort((a, b) => (a.source === b.source ? a.startedAt - b.startedAt : a.source === 'garmin' ? -1 : 1))
  for (const r of order) {
    if (!countsAsRide(r) || done.has(r.id) || r.movingS < MIN_MOVING_S) continue
    if (r.startedAt < began || r.startedAt < now - SYNCED_BACK_MS || r.startedAt + r.movingS * 1000 > now) continue
    if (overlaps(r, taken)) continue
    out.push(r)
    taken.push({ startedAt: r.startedAt, movingS: r.movingS })
  }
  return out.sort((a, b) => a.startedAt - b.startedAt)
}

/** A synced ride counted: XP for the team, tired ones rested, its span kept and its news written. */
export function earnFromSynced(pen: Pen, uids: readonly string[], r: SyncedRow, now: number): { pen: Pen; gains: Gain[] } {
  const span = { at: r.startedAt, s: Math.round(r.movingS) }
  const earned = earnFromRide(pen, uids, r.id, r.movingS, span)
  // one that paid nobody keeps only its span (the two days wins pay in), with no news of it
  if (earned.pen === pen || !earned.gains.length) return earned
  const rested = restAfterRide(earned.pen, r.startedAt + r.movingS * 1000, r.movingS / 60)
  const news: RideNews = {
    id: r.id,
    at: now,
    startedAt: r.startedAt,
    minutes: Math.floor(r.movingS / 60),
    indoor: !!r.indoor,
    source: r.source === 'garmin' ? 'garmin' : 'intervals',
    gains: earned.gains,
  }
  return { pen: withNews(rested, news), gains: earned.gains }
}

/** The pen with a ride's news put in (or, by id, put in its place). */
export function withNews(pen: Pen, n: RideNews): Pen {
  const news = [...(pen.news ?? []).filter((x) => x.id !== n.id), n].sort((a, b) => a.at - b.at).slice(-KEPT_NEWS)
  return { ...pen, news }
}

/** A span kept, once. */
export function addSpan(spans: readonly Span[] | undefined, s: Span): Span[] {
  const list = spans ?? []
  return list.some((x) => x.at === s.at && x.s === s.s) ? [...list] : [...list, s].slice(-KEPT_SPANS)
}

export function mergeSpans(a: readonly Span[] | undefined, b: readonly Span[] | undefined): Span[] | null {
  if (!a && !b) return null
  let out: Span[] = [...(a ?? [])]
  for (const s of b ?? []) out = addSpan(out, s)
  return out.sort((x, y) => x.at - y.at).slice(-KEPT_SPANS)
}

export function mergeNews(a: readonly RideNews[] | undefined, b: readonly RideNews[] | undefined): RideNews[] | null {
  if (!a && !b) return null
  const by = new Map<string, RideNews>()
  for (const n of [...(a ?? []), ...(b ?? [])]) {
    const had = by.get(n.id)
    if (!had) by.set(n.id, n)
    // the one that knows its charges, at the first time it was counted
    else if (had.charges === undefined && n.charges !== undefined) by.set(n.id, { ...n, at: Math.min(had.at, n.at) })
  }
  return [...by.values()].sort((x, y) => x.at - y.at).slice(-KEPT_NEWS)
}

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

export function readSpans(v: unknown): Span[] | null {
  if (!Array.isArray(v)) return null
  return v
    .flatMap((x: unknown) => {
      const o = x as Partial<Span> | null
      return o && typeof o === 'object' && num(o.at) && num(o.s) ? [{ at: o.at, s: o.s }] : []
    })
    .slice(-KEPT_SPANS)
}

const isGain = (g: unknown): g is Gain => {
  const o = g as Partial<Gain> | null
  return !!o && typeof o === 'object' && typeof o.uid === 'string' && typeof o.name === 'string' && num(o.gained) && num(o.from) && num(o.to)
}

export function readNews(v: unknown): RideNews[] | null {
  if (!Array.isArray(v)) return null
  return v
    .flatMap((x: unknown): RideNews[] => {
      if (!x || typeof x !== 'object') return []
      const n = x as Record<string, unknown>
      if (typeof n.id !== 'string' || !num(n.at) || !num(n.startedAt) || !num(n.minutes) || !Array.isArray(n.gains)) return []
      return [
        {
          id: n.id,
          at: n.at,
          startedAt: n.startedAt,
          minutes: n.minutes,
          indoor: n.indoor === true,
          source: n.source === 'garmin' ? 'garmin' : 'intervals',
          gains: n.gains.filter(isGain),
          ...(num(n.charges) ? { charges: n.charges } : {}),
        },
      ]
    })
    .slice(-KEPT_NEWS)
}

/**
 * Garmin's samples as the bank reads a ride: a reading for each moving second. Each sample stands until the next (a
 * device recording smartly holds a value until it changes), for as many seconds as the device counted moving between
 * them, so a stop adds none; a gap of over 5 s moving with no sample reads as missing past its first 5.
 */
export function samplesFromStreams(s: {
  readonly t: ArrayLike<number>
  readonly length: number
  readonly power: ArrayLike<number> | null
  readonly bikeCadence: ArrayLike<number> | null
  readonly moving: ArrayLike<number> | null
}): Sample[] {
  if (!s.power || s.length === 0) return []
  const out: Sample[] = []
  for (let i = 0; i < s.length && out.length < 200_000; i++) {
    const last = i === s.length - 1
    const dt = last ? 1 : s.t[i + 1]! - s.t[i]!
    const dm = !last && s.moving && Number.isFinite(s.moving[i]!) && Number.isFinite(s.moving[i + 1]!) ? s.moving[i + 1]! - s.moving[i]! : dt
    const n = Math.max(0, Math.round(Math.min(dt, dm)))
    const w = s.power[i]!
    const c = s.bikeCadence ? s.bikeCadence[i]! : Number.NaN
    for (let k = 0; k < n; k++) {
      const fresh = k < 5
      out.push({ watts: fresh && Number.isFinite(w) ? w : null, rpm: fresh && Number.isFinite(c) ? c : null, erg: false })
    }
  }
  return out
}
