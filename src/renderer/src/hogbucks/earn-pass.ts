// Hogbucks: the earn pass, after each cloud sync while signed in. It reads the
// piggy bank, pins the zones pay uses, works out each unpaid workout's seconds
// in each zone (core/hogbucks/earn.ts) and asks the database to pay it, which
// it does once ever, against the workout's synced record. Imports that paid
// (a run from intervals.icu, a FIT file) get a toast; a ride recorded here
// already showed what it earned on its saved card. FTP tests that raised the
// FTP ask for the jackpot.
import { earnedOfRide, earnedOfSummary, lthrForWorkout, readIcuZones, type Earned } from '@core/hogbucks/earn'
import { FINAL_REASONS, workoutRef, workoutsToPay, type PayCandidate, type WorkoutKind } from '@core/hogbucks/plan'
import { hogbucks } from '@core/hogbucks/ranks'
import { ZONE_SHORT } from '@core/hogbucks/rates'
import type { PayZones } from '@core/hogbucks/zones'
import { activityGroup } from '@core/sport/group'
import { dbKind, recordId } from '@core/cloud/records'
import type { RideSummary } from '@core/ride/types'
import { db, type OtherActivity } from '../db/db'
import { pushToast } from '../stores/ride'
import { hogbucksCloud } from './client'
import { hogbucksStore } from './store'
import { payZonesNow, rememberSeen } from './zone-inputs'

/** FTP tests already put to the jackpot (their cloud keys), on this device. */
const FTP_ASKED_KEY = 'hogbucks.ftpAsked'
/** Workouts the database said it won't pay (before the start, a twin), so they aren't asked again here. */
const REFUSED_KEY = 'hogbucks.refused'

const kvGet = async <T>(key: string): Promise<T | undefined> => (await db().kv.get(key))?.value as T | undefined

/** What a workout earns, worked out on this device. Null when there's nothing to go on (no streams). */
export async function earnedFor(kind: WorkoutKind, key: string, zones: PayZones): Promise<{ earned: Earned; ride?: RideSummary; activity?: OtherActivity } | null> {
  if (kind === 'db:rides') {
    const ride = await db().rides.get(key)
    if (!ride) return null
    const streams = await db().rideStreams.get(key)
    if (!streams || streams.length === 0) {
      // a ride whose streams haven't come down yet pays from its summary
      return { earned: earnedOfSummary({ movingS: ride.movingS, group: 'ride', avgHr: ride.avgHr, watts: ride.np ?? ride.avgPower }, { lthr: zones.lthr, ftpW: ride.athlete?.ftpW ?? null }), ride }
    }
    return { earned: earnedOfRide(streams, { lthr: zones.lthr, ftpW: ride.athlete?.ftpW ?? null }), ride }
  }
  const a = await db().activities.get(key)
  if (!a) return null
  const group = activityGroup(a)
  const lthr = lthrForWorkout({ group, icuLthr: a.icuLthr ?? null }, zones.lthr, zones.source)
  return { earned: earnedOfSummary({ movingS: a.movingS, group, avgHr: a.avgHr, watts: a.npW ?? a.avgW ?? null, icuZones: readIcuZones(a.icuZones) }, { lthr, ftpW: null }), activity: a }
}

/** How long a workout was, for the toast: "52-min". */
const minutes = (s: number) => `${Math.max(1, Math.round(s / 60))}-min`

function toastFor(paid: number, found: NonNullable<Awaited<ReturnType<typeof earnedFor>>>): void {
  const what = found.activity ? (found.activity.label ?? found.activity.name ?? 'workout') : (found.ride?.name ?? 'ride')
  const from = found.activity?.source === 'intervals' ? ' from intervals.icu' : found.ride?.imported ? ' from its FIT file' : ''
  const secs = found.activity?.movingS ?? found.ride?.movingS ?? 0
  const top = found.earned.zoneS
    .map((s, i) => ({ s, i }))
    .filter((z) => z.s >= 60)
    .map((z) => `${ZONE_SHORT[z.i]} ${Math.round(z.s / 60)} min`)
    .join(' · ')
  pushToast({ tone: 'hogbucks', title: `Your ${minutes(secs)} ${what.toLowerCase()}${from} paid ${hogbucks(paid)} Hogbucks`, ...(top ? { body: top } : {}) })
}

let running: Promise<void> | null = null

/** One pass; a second asked for meanwhile joins it. */
export function runEarnPass(): Promise<void> {
  running ??= pass().finally(() => {
    running = null
  })
  return running
}

async function pass(): Promise<void> {
  const me = await hogbucksCloud.me()
  if (!me) return
  const { best, pay } = await payZonesNow()
  hogbucksStore.setState({ me, payZones: pay, bestZones: best, loaded: true, error: null })

  const [paidRefs, refused, rides, activities, synced] = await Promise.all([
    hogbucksCloud.paidRefs(me.startedAt),
    kvGet<string[]>(REFUSED_KEY),
    db().rides.where('startedAt').aboveOrEqual(me.startedAt).toArray(),
    db().activities.where('startedAt').aboveOrEqual(me.startedAt).toArray(),
    db().syncState.where('kind').anyOf(dbKind('rides'), dbKind('activities'), dbKind('ftpHistory')).toArray(),
  ])
  const inCloud = new Set(synced.filter((e) => !e.deleted && e.rev > 0).map((e) => e.id))
  const done = new Set([...paidRefs, ...(refused ?? [])])
  const toPay: PayCandidate[] = workoutsToPay({
    rides,
    activities,
    startedAt: me.startedAt,
    done,
    synced: (kind, key) => inCloud.has(recordId(kind, key)),
  })

  let paidAny = false
  const newlyRefused: string[] = []
  for (const c of toPay) {
    const found = await earnedFor(c.kind, c.key, pay)
    if (!found) continue
    const r = await hogbucksCloud.earn(c.kind, c.key, found.earned.zoneS, found.earned.basis).catch(() => null)
    if (!r) continue
    if (r.reason && FINAL_REASONS.has(r.reason) && r.reason !== 'paid') newlyRefused.push(workoutRef(c.kind, c.key))
    if (r.reason) continue
    paidAny = true
    if (found.ride) {
      const streams = await db().rideStreams.get(c.key)
      if (streams) await rememberSeen(c.key, found.ride.startedAt, streams.hr)
    }
    if (r.paid > 0 && (found.activity || found.ride?.imported)) toastFor(r.paid, found)
  }
  if (newlyRefused.length > 0) await db().kv.put({ key: REFUSED_KEY, value: [...(refused ?? []), ...newlyRefused].slice(-2000) })

  // the FTP jackpot: tests on or after the start, once each
  const asked = new Set((await kvGet<string[]>(FTP_ASKED_KEY)) ?? [])
  const tests = await db().ftpHistory.where('date').aboveOrEqual(me.startedAt).filter((f) => f.source.startsWith('test-')).toArray()
  const byLocal = new Map(synced.filter((e) => e.kind === dbKind('ftpHistory') && e.localId !== undefined && !e.deleted && e.rev > 0).map((e) => [e.localId, e.key]))
  for (const t of tests) {
    const key = t.id === undefined ? undefined : byLocal.get(t.id)
    if (!key || asked.has(key)) continue
    const r = await hogbucksCloud.ftp(key).catch(() => null)
    if (!r) continue
    asked.add(key)
    if (r.paid > 0) {
      paidAny = true
      pushToast({ tone: 'hogbucks', title: `Your FTP went up: ${hogbucks(r.paid)} Hogbucks`, ...(r.from && r.to ? { body: `${r.from} W to ${r.to} W, ${hogbucks(me.ftpPerWatt)} for every watt` } : {}) })
    }
  }
  await db().kv.put({ key: FTP_ASKED_KEY, value: [...asked].slice(-500) })

  if (paidAny) {
    const after = await hogbucksCloud.me()
    if (after) hogbucksStore.setState({ me: after })
  }
  await refreshLedger()
}

/** The newest page of the piggy bank's list. */
export async function refreshLedger(): Promise<void> {
  const rows = await hogbucksCloud.ledger(undefined, 50).catch(() => null)
  if (rows) hogbucksStore.setState({ ledger: rows, more: rows.length === 50 })
}

/** The next page of the piggy bank's list. */
export async function moreLedger(): Promise<void> {
  const s = hogbucksStore.getState()
  const last = s.ledger[s.ledger.length - 1]
  if (!last) return
  const rows = await hogbucksCloud.ledger(last.id, 50)
  hogbucksStore.setState({ ledger: [...s.ledger, ...rows], more: rows.length === 50 })
}
