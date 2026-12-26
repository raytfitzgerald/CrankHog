// Rides synced from Garmin Connect and intervals.icu earn the team XP after each sync (core/battles/synced-rides.ts),
// and a Garmin ride's samples bank charges once read. What each gave goes in the pen's news, which the town says the
// next time it's opened (`unseenNews`), since nobody watches these rides being saved.
import { TIRED_RIDE_MIN } from '@core/battles/catching'
import { BANKABLE, bankSavedRide, readBankRecord } from '@core/battles/bank'
import { battleFtp } from '@core/battles/clean'
import { earnFromSynced, samplesFromStreams, SYNCED_BACK_MS, syncedToCount, withNews, type RideNews } from '@core/battles/synced-rides'
import { db, type OtherActivity } from '../db/db'
import { athleteSnapshot } from '../db/athlete-repo'
import { hasGarminDetail, loadGarminDetail } from '../plan/garmin-detail'
import { track } from '../usage/track'
import { profileKey } from '../platform/web-profiles'
import { BANK_KEY } from './bank'
import { changePen, readPenNow } from './pen'
import { readTeamUids } from './team'

/** Garmin's samples can come a while after its row: a ride's charges wait this long for them. */
const SAMPLES_WAIT_MS = 6 * 3_600_000
/** Garmin rides read for charges in one pass, as each is a download. */
const READS_A_PASS = 3
/** Samples that can't be read for this long never will be: the ride gives XP alone. */
const GIVE_UP_MS = 3 * 86_400_000

let running: Promise<void> | null = null

/** Counts what has synced since the last pass. One at a time; never throws. */
export function countSyncedRides(): Promise<void> {
  running ??= pass()
    .catch(() => undefined)
    .finally(() => (running = null))
  return running
}

async function pass(): Promise<void> {
  const now = Date.now()
  const from = now - SYNCED_BACK_MS - 86_400_000
  const [uids, all, activities, rides] = await Promise.all([
    readTeamUids(),
    readTeamUids(true),
    db().activities.where('startedAt').aboveOrEqual(from).toArray(),
    db().rides.where('startedAt').aboveOrEqual(from).toArray(),
  ])
  // with nobody on the team a ride still counts as ridden (the two days wins pay in), so the pass goes on
  const spans = rides.map((r) => ({ startedAt: r.startedAt, movingS: r.movingS }))
  const counted = await changePen((pen) => {
    let out = pen
    const picked = syncedToCount(activities, spans, pen, now)
    const paid: typeof picked = []
    // one long enough to rest a tired team pays them too, as a CrankHog ride does (pen.ts xpFromRide)
    for (const r of picked) {
      const e = earnFromSynced(out, r.movingS >= TIRED_RIDE_MIN * 60 ? all : uids, r, now)
      out = e.pen
      if (e.gains.length) paid.push(r)
    }
    return { pen: out, out: paid }
  })
  for (const r of counted) track('battles.synced', { source: r.source ?? 'intervals', indoor: !!r.indoor, minutes: Math.floor(r.movingS / 60) })
  await bankGarminRides(activities, now)
}

/** Charges from the Garmin rides counted that have power each second; the rest only ever give XP. */
async function bankGarminRides(activities: readonly OtherActivity[], now: number): Promise<void> {
  const pen = await readPenNow()
  const waiting = (pen.news ?? []).filter((n) => n.source === 'garmin' && n.charges === undefined)
  if (!waiting.length) return
  const athlete = await athleteSnapshot()
  // the app's stand-in FTP banks nothing, as on a CrankHog ride
  const ftp = athlete.ftpDefault ? null : battleFtp(athlete.ftpW)
  let reads = 0
  for (const n of waiting) {
    const row = activities.find((a) => a.id === n.id)
    const since = now - (n.startedAt + n.minutes * 60_000)
    let charges: number | null = 0
    if (row && ftp && since < GIVE_UP_MS) {
      if (!hasGarminDetail(row)) charges = since < SAMPLES_WAIT_MS ? null : 0
      else if (reads >= READS_A_PASS) charges = null
      else {
        reads++
        const detail = await loadGarminDetail(row)
        if (detail.problem) charges = null
        else if (detail.streams?.power) charges = await bank(n.id, n.startedAt, samplesFromStreams(detail.streams), ftp)
      }
    }
    if (charges === null) continue
    const got = charges
    await changePen((p) => {
      const had = p.news?.find((x) => x.id === n.id)
      return { pen: had ? withNews(p, { ...had, charges: got }) : p, out: null }
    })
  }
}

async function bank(rideId: string, startedAt: number, samples: ReturnType<typeof samplesFromStreams>, ftp: number): Promise<number> {
  if (!samples.length) return 0
  return db().transaction('rw', db().kv, async () => {
    const { record, banked } = bankSavedRide(readBankRecord((await db().kv.get(BANK_KEY))?.value), rideId, samples, ftp, startedAt)
    if (banked === null) return 0
    await db().kv.put({ key: BANK_KEY, value: record })
    return banked.filter((b) => BANKABLE.includes(b.moveId)).length
  })
}

const SEEN_KEY = 'battles.syncedNewsSeen'

/** What synced rides gave since the town last said so on this device. */
export function unseenNews(news: readonly RideNews[] | undefined): RideNews[] {
  const seen = Number(localStorage.getItem(profileKey(SEEN_KEY)) ?? 0)
  return (news ?? []).filter((n) => n.at > seen)
}

/** The town has said it: none of it is new on this device any more. */
export function sawNews(news: readonly RideNews[]): void {
  const last = Math.max(0, ...news.map((n) => n.at))
  if (last > 0) localStorage.setItem(profileKey(SEEN_KEY), String(last))
}
