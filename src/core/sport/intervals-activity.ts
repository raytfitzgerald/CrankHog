// Completed activities from intervals.icu onto CrankHog's calendar: which to
// add, which to update, which an earlier sync added and intervals.icu no
// longer has, and which to leave out. Pure, so the rules are tested here; the
// renderer applies the result (src/renderer/src/plan/intervals-activities.ts).
//
// Left out:
// - CrankHog's own uploads (external id "freegaz-…"): the ride is already
//   in the history, with its streams.
// - anything starting within 90 s of a ride in the history (a ride imported
//   from its FIT file, or recorded here and uploaded by hand);
// - activities the rider removed here.
// An activity already on the calendar from its FIT file is matched rather
// than added twice: it keeps its own heart-rate load and learns its
// intervals.icu id and load.
import { findTriathlons, isIndoorRide } from '../crew-race/calibrate'
import { groupOfFitSport, groupOfIntervalsType, type SportGroup } from './group'

/** One completed activity as main passes it on (src/main/integrations/intervals.ts). */
export interface IcuActivity {
  id: string
  start_date_local: string
  start_date: string | null
  type: string | null
  name: string
  moving_time: number
  distance: number | null
  average_heartrate: number | null
  max_heartrate: number | null
  icu_training_load: number | null
  source: string | null
  external_id: string | null
  /** Metres climbed (a past race's climbing, for the crew race line: core/crew-race/calibrate.ts). */
  total_elevation_gain?: number | null
  /** Seconds start to finish, stops and all. */
  elapsed_time?: number | null
}

/** What the sync needs to know about an activity already stored. One it synced before carries its fields, so an unchanged one isn't written again. */
export interface StoredActivityRef extends Partial<Omit<SyncedActivity, 'id' | 'startedAt' | 'externalId'>> {
  id: string
  startedAt: number
  source?: 'fit' | 'intervals' | 'manual'
  externalId?: string
  /** A FIT import's sub-sport, for its group when it has none stored. */
  subSport?: string | null
}

/** A synced activity's fields, as the renderer stores them. */
export interface SyncedActivity {
  id: string
  startedAt: number
  sport: string
  name: string
  movingS: number
  distanceM: number | null
  avgHr: number | null
  maxHr: number | null
  icuLoad: number | null
  group: SportGroup
  externalId: string
  /** Metres climbed, when intervals.icu has it. */
  climbM: number | null
  /** Seconds start to finish, when intervals.icu has it. */
  elapsedS: number | null
}

export interface SyncInput {
  fetched: readonly IcuActivity[]
  existing: readonly StoredActivityRef[]
  rides: readonly { startedAt: number }[]
  /** intervals.icu ids the rider removed here. */
  hidden: ReadonlySet<string>
  /** The range asked for, as epoch ms [from, to): rows an earlier sync put here and gone from intervals.icu are removed. */
  window: readonly [number, number]
}

export interface SyncPlan {
  /** New activities, and ones from an earlier sync with fresh numbers. */
  put: SyncedActivity[]
  /** FIT imports matched to their intervals.icu activity. */
  attach: { id: string; externalId: string; icuLoad: number | null }[]
  /** Rows imported from their FIT file (matched now or before) that take intervals.icu's climbing and time start to finish. */
  fill: ClimbFill[]
  /** Activities an earlier sync added that intervals.icu no longer has. */
  remove: string[]
  counts: { added: number; updated: number; unchanged: number; removed: number; ownUploads: number; rides: number; hidden: number }
}

const SYNCED_FIELDS = ['startedAt', 'sport', 'name', 'movingS', 'distanceM', 'avgHr', 'maxHr', 'icuLoad', 'group', 'climbM', 'elapsedS'] as const

/** Whether a stored row already says what intervals.icu says. */
const unchanged = (stored: StoredActivityRef, next: SyncedActivity) => SYNCED_FIELDS.every((k) => (stored[k] ?? null) === (next[k] ?? null))

/** Climbing and time start to finish from intervals.icu, for a row that hasn't them (crew race tuning finds past races by them). */
export interface ClimbFill {
  id: string
  climbM: number | null
  elapsedS: number | null
}

const climbOf = (a: IcuActivity) => (a.total_elevation_gain != null && a.total_elevation_gain >= 0 ? Math.round(a.total_elevation_gain) : null)
const elapsedOf = (a: IcuActivity) => (a.elapsed_time != null && a.elapsed_time > 0 ? Math.round(a.elapsed_time) : null)

/** The climbing and elapsed time a stored row should take from its intervals.icu activity, or null when it has them already (or there are none). */
function fillFor(row: StoredActivityRef, a: IcuActivity): ClimbFill | null {
  const climbM = climbOf(a)
  const elapsedS = elapsedOf(a)
  if (climbM === null && elapsedS === null) return null
  if ((row.climbM ?? null) === climbM && (row.elapsedS ?? null) === elapsedS) return null
  return { id: row.id, climbM, elapsedS }
}

/** Two activities starting this close together are the same activity. */
export const SAME_ACTIVITY_MS = 90_000

/** The id an intervals.icu activity is stored under. */
export const syncedId = (icuId: string) => `icu-${icuId}`

/** When an activity started: the UTC instant when given, else its local start read as local time. */
export function icuStart(a: Pick<IcuActivity, 'start_date' | 'start_date_local'>): number | null {
  if (a.start_date) {
    const t = Date.parse(a.start_date.endsWith('Z') || /[+-]\d\d:\d\d$/.test(a.start_date) ? a.start_date : `${a.start_date}Z`)
    if (Number.isFinite(t)) return t
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(a.start_date_local)
  if (!m) return null
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6] ?? 0)).getTime()
}

/** "TrailRun" → "Trail run", for an activity without a name. */
const typeName = (t: string | null) => (t ? t.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase()).replace(/ (\w)/g, (_, c: string) => ` ${c.toLowerCase()}`) : 'Activity')

/** The row an intervals.icu activity starting at `startedAt` is stored as. */
export function syncedRow(a: IcuActivity, startedAt: number): SyncedActivity {
  return {
    id: syncedId(a.id),
    startedAt,
    sport: a.type ?? 'Workout',
    name: a.name || typeName(a.type),
    movingS: a.moving_time,
    distanceM: a.distance && a.distance > 0 ? a.distance : null,
    avgHr: a.average_heartrate !== null ? Math.round(a.average_heartrate) : null,
    maxHr: a.max_heartrate !== null ? Math.round(a.max_heartrate) : null,
    icuLoad: a.icu_training_load,
    group: groupOfIntervalsType(a.type),
    externalId: a.id,
    climbM: climbOf(a),
    elapsedS: elapsedOf(a),
  }
}

export function planIntervalsSync(input: SyncInput): SyncPlan {
  const counts = { added: 0, updated: 0, unchanged: 0, removed: 0, ownUploads: 0, rides: 0, hidden: 0 }
  const remove: string[] = []
  const put: SyncedActivity[] = []
  const attach: SyncPlan['attach'] = []
  const fill: ClimbFill[] = []
  const near = (t: number, list: readonly { startedAt: number }[]) => list.some((x) => Math.abs(x.startedAt - t) < SAME_ACTIVITY_MS)
  const byExternal = new Map(input.existing.filter((e) => e.externalId).map((e) => [e.externalId!, e]))
  const unmatched = input.existing.filter((e) => e.source !== 'intervals' && !e.externalId)
  const seen = new Set<string>()

  for (const a of input.fetched) {
    seen.add(a.id)
    if (a.external_id?.startsWith('freegaz-')) {
      counts.ownUploads++
      continue
    }
    if (input.hidden.has(a.id)) {
      counts.hidden++
      continue
    }
    const startedAt = icuStart(a)
    if (startedAt === null) continue
    const known = byExternal.get(a.id)
    if (known && known.source !== 'intervals') {
      // a FIT import matched before: its own numbers stand, but it takes the climbing it never had
      const f = fillFor(known, a)
      if (f) fill.push(f)
      continue
    }
    if (near(startedAt, input.rides)) {
      counts.rides++
      // its ride reached the history after it was synced (its FIT file, say): the ride counts, so this goes
      if (known) remove.push(known.id)
      continue
    }
    if (!known) {
      const twin = unmatched.find((e) => Math.abs(e.startedAt - startedAt) < SAME_ACTIVITY_MS)
      if (twin) {
        attach.push({ id: twin.id, externalId: a.id, icuLoad: a.icu_training_load })
        const f = fillFor(twin, a)
        if (f) fill.push(f)
        unmatched.splice(unmatched.indexOf(twin), 1)
        continue
      }
    }
    const row = syncedRow(a, startedAt)
    if (known && unchanged(known, row)) {
      counts.unchanged++
      continue
    }
    put.push(row)
    if (known) counts.updated++
    else counts.added++
  }

  const [from, to] = input.window
  remove.push(...input.existing.filter((e) => e.source === 'intervals' && e.externalId && !seen.has(e.externalId) && e.startedAt >= from && e.startedAt < to).map((e) => e.id))
  counts.removed = remove.length
  return { put, attach, fill, remove, counts }
}

/** A stored row's sport group: as stored, else from its FIT sport, else unknown. */
const groupOfRow = (e: StoredActivityRef): SportGroup | null => e.group ?? (e.sport ? groupOfFitSport(e.sport, e.subSport) : null)

/** What the one-time back-fill does with a page of intervals.icu's activities. */
export interface ClimbBackfill {
  /** Climbing and elapsed time for rows already stored. */
  fill: ClimbFill[]
  /** The legs of past triathlons never stored (older than the first sync's 90 days), so the race can be found. */
  add: SyncedActivity[]
}

/**
 * What to do with a page of intervals.icu's activities, over any range (the one-time back-fill, three years back):
 * - fill in the climbing and elapsed time of rows already stored: one matched by its intervals.icu id, or a FIT import
 *   no sync has matched, of the same sport and starting within 90 s (the nearest, each row once); nothing else about a
 *   row changes;
 * - add the swim, bike and run of any triathlon in the page (calibrate.ts `findTriathlons`) that was never stored, as
 *   a sync would have, so crew race tuning can find it: never CrankHog's own uploads, an activity the rider removed
 *   here, or one on top of a ride in the history or a row already stored.
 */
export function planClimbBackfill(fetched: readonly IcuActivity[], existing: readonly StoredActivityRef[], opts: { rides?: readonly { startedAt: number }[]; hidden?: ReadonlySet<string> } = {}): ClimbBackfill {
  const byExternal = new Map(existing.filter((e) => e.externalId).map((e) => [e.externalId!, e]))
  const loose = existing.filter((e) => !e.externalId && e.source !== 'intervals')
  const fill: ClimbFill[] = []
  const stored = new Set<string>()
  const starts = new Map<string, number>()
  for (const a of fetched) {
    if (a.external_id?.startsWith('freegaz-')) continue
    const start = icuStart(a)
    if (start !== null) starts.set(a.id, start)
    let row = byExternal.get(a.id)
    if (!row && start !== null) {
      const group = groupOfIntervalsType(a.type)
      row = loose
        .filter((e) => Math.abs(e.startedAt - start) < SAME_ACTIVITY_MS && (groupOfRow(e) ?? group) === group)
        .sort((x, y) => Math.abs(x.startedAt - start) - Math.abs(y.startedAt - start))[0]
      if (row) loose.splice(loose.indexOf(row), 1)
    }
    if (!row) continue
    stored.add(a.id)
    const f = fillFor(row, a)
    if (f) fill.push(f)
  }
  const near = (t: number, list: readonly { startedAt: number }[]) => list.some((x) => Math.abs(x.startedAt - t) < SAME_ACTIVITY_MS)
  const candidates = fetched
    .filter((a) => starts.has(a.id) && !opts.hidden?.has(a.id))
    .map((a) => ({
      icu: a,
      id: a.id,
      startedAt: starts.get(a.id)!,
      group: groupOfIntervalsType(a.type),
      indoor: isIndoorRide(a.type ?? ''),
      name: a.name,
      movingS: a.moving_time,
      elapsedS: elapsedOf(a),
      distanceM: a.distance,
      climbM: climbOf(a),
    }))
  const add: SyncedActivity[] = []
  for (const tri of findTriathlons(candidates)) {
    for (const leg of [tri.swim, tri.ride, tri.run]) {
      if (stored.has(leg.id) || add.some((x) => x.externalId === leg.id)) continue
      if (near(leg.startedAt, opts.rides ?? []) || near(leg.startedAt, existing)) continue
      add.push(syncedRow(leg.icu, leg.startedAt))
    }
  }
  return { fill, add }
}
