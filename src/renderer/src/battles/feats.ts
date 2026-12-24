// The rider's feats (core/battles/feats.ts) kept in synced kv `battles.feats`: the feat pets unlocked, and when. The
// first look reads the whole history, so feats done before this build count; after that, each saved ride is read
// against the rides before it.
import { clockOf, featsOfCounts, featsOfHistory, featsOfRide, type FeatCounts, type FeatRide } from '@core/battles/feats'
import { duelsWon } from '@core/community/social'
import { community } from '../community/client'
import { communityStore } from '../community/runtime'
import { garminHealthDays } from '../health/garmin-health'
import { whoopHealthDays } from '../health/whoop-health'
import type { FeatStream } from '@core/battles/feat-streams'
import type { RideSummary } from '@core/ride/types'
import { db } from '../db/db'
import { readMarks, withMarks, type RideMarks } from '@core/battles/ride-marks'
import { CATALOG } from '@core/wardrobe/catalog'
import { hogbucksCloud } from '../hogbucks/client'
import { watchersEver } from '../hogbucks/watch-recap'
import { wardrobeStore } from '../wardrobe/store'

export const FEATS_KEY = 'battles.feats'
/** Cheers the rider has sent on the Watch page, counted here as they go (the database keeps cheers two days). */
export const CHEERS_KEY = 'battles.cheers'

export interface Feats {
  /** Feat pet id → when it was unlocked. */
  readonly unlocked: Readonly<Record<string, number>>
  /** What each ride doesn't keep itself, by ride id (core/battles/ride-marks.ts). */
  readonly marks: Readonly<Record<string, RideMarks>>
}

export function readFeats(v: unknown): Feats {
  const o = v as { unlocked?: unknown; marks?: unknown } | null
  const u = o?.unlocked
  const marks = readMarks(o?.marks)
  if (!u || typeof u !== 'object') return { unlocked: {}, marks }
  return { unlocked: Object.fromEntries(Object.entries(u).filter(([k, t]) => typeof k === 'string' && typeof t === 'number')), marks }
}

/** Counts a cheer sent; never throws. */
export async function countCheer(): Promise<void> {
  try {
    await db().transaction('rw', db().kv, async () => {
      const had = await db().kv.get(CHEERS_KEY)
      const n = typeof (had?.value as { n?: unknown } | undefined)?.n === 'number' ? (had!.value as { n: number }).n : 0
      await db().kv.put({ key: CHEERS_KEY, value: { n: n + 1 } })
    })
  } catch {
    // a cheer not counted only puts the feat off by one
  }
}

const FREE_BIKES = new Set(CATALOG.filter((i) => i.slot === 'bike' && i.unlock.kind === 'free').map((i) => i.id))

/** Bikes the rider has in the Locker, the free ones aside. */
const bikesOwned = (): number => CATALOG.filter((i) => i.slot === 'bike' && !FREE_BIKES.has(i.id) && wardrobeStore.getState().unlocks.unlocked.has(i.id)).length

export function featRide(r: RideSummary, stream?: FeatStream, marks?: RideMarks): FeatRide {
  return {
    id: r.id,
    startedAt: r.startedAt,
    movingS: r.movingS,
    elapsedS: r.elapsedS,
    distanceM: r.distanceM,
    elevationGainM: r.elevationGainM,
    avgPower: r.avgPower,
    maxPower: r.maxPower,
    np: r.np,
    intensityFactor: r.intensityFactor,
    tss: r.tss,
    avgCadence: r.avgCadence,
    avgSpeed: r.avgSpeed,
    maxSpeed: r.maxSpeed,
    powerZonesS: r.powerZonesS ?? [],
    mmp: r.mmp ?? [],
    weightKg: r.athlete?.weightKg ?? null,
    kind: r.kind,
    workout: !!r.workoutId,
    ftpRaised: !!r.ftpTest?.valid && !!r.ftpTest.applied,
    notes: r.notes ?? '',
    ftpW: r.athlete?.ftpW ?? 0,
    climbs: r.extras?.climbs ?? [],
    exported: r.uploads?.strava?.status === 'done' || r.uploads?.intervals?.status === 'done',
    ...(stream ? { stream } : {}),
    start: clockOf(r.startedAt),
    end: clockOf(r.endedAt),
    avgHr: r.avgHr ?? null,
    hrMax: r.athlete?.maxHr ?? null,
    journeyId: r.extras?.journey?.courseId ?? null,
    hog: r.extras?.hog ? { lead: r.extras.hog.lead, gapM: r.extras.hog.gapM } : null,
    ...(marks ? { marks } : {}),
  }
}

/** Reads the feats a just-saved ride unlocked into kv, and gives back every feat pet unlocked. Never throws. */
export async function featsAfterRide(rideId: string, rideMarks?: RideMarks): Promise<string[]> {
  try {
    const rides = (await db().rides.toArray()).filter((r) => !r.simulated).sort((a, b) => a.startedAt - b.startedAt)
    const had = await db().kv.get(FEATS_KEY)
    const feats = readFeats(had?.value)
    const now = Date.now()
    // the ride just saved is read with its own seconds too; the history only from its summaries
    const i = rides.findIndex((r) => r.id === rideId)
    const stream = i < 0 ? undefined : await db().rideStreams.get(rideId)
    const marks = rideMarks && i >= 0 ? withMarks(feats.marks, rideId, rideMarks, (id) => rides.find((r) => r.id === id)?.startedAt ?? 0) : feats.marks
    const plain = rides.map((r) => featRide(r, undefined, marks[r.id]))
    const fresh = new Set(had ? [] : featsOfHistory(plain))
    // what the cloud and the rider's watch already know: kudos and duels from the last Community refresh, and sleep
    // from Garmin or WHOOP where they're connected (each reads only this rider's own, with nothing new asked)
    const social = communityStore.getState()
    const counts: FeatCounts = {
      ...(social.counted && social.profile
        ? { kudosGiven: social.kudos?.given ?? 0, duelsWon: duelsWon(social.duels, social.scores, social.profile.userId, now) }
        : {}),
      watchedBy: watchersEver().size,
      cheersSent: await db()
        .kv.get(CHEERS_KEY)
        .then((r) => Number((r?.value as { n?: unknown } | undefined)?.n) || 0),
      bikesOwned: bikesOwned(),
      ...(social.profile ? { boarsEscaped: (await hogbucksCloud.boarCounts(social.profile.userId).catch(() => null))?.escaped ?? 0 } : {}),
      nights: await Promise.all([whoopHealthDays(now).catch(() => []), garminHealthDays(now).catch(() => [])]),
      ...(social.counted && social.profile
        ? await crewCounts(
            social.profile.userId,
            social.crews.map((c) => c.id),
          )
        : {}),
    }
    featsOfCounts(counts, new Set([...Object.keys(feats.unlocked), ...fresh])).forEach((id) => fresh.add(id))
    if (i >= 0) featsOfRide(featRide(rides[i]!, stream, marks[rideId]), plain.slice(0, i), new Set([...Object.keys(feats.unlocked), ...fresh])).forEach((id) => fresh.add(id))
    const unlocked = { ...feats.unlocked, ...Object.fromEntries([...fresh].map((id) => [id, now])) }
    if (!had || fresh.size || marks !== feats.marks) await db().kv.put({ key: FEATS_KEY, value: { unlocked, marks } })
    return Object.keys(unlocked)
  } catch {
    return []
  }
}

/** Pages of each crew's smack board read for the rider's own posts. */
const POST_PAGES = 5

/** The rider's posts on their crews' smack boards (the latest pages), and their crews' races as they stand. */
async function crewCounts(me: string, crews: readonly string[]): Promise<Pick<FeatCounts, 'postsByMe' | 'races'>> {
  let postsByMe = 0
  const races: { myBook: boolean; results: { me: boolean; status: string; seconds: number | null }[] }[] = []
  for (const crew of crews) {
    try {
      let before: number | null = null
      for (let page = 0; page < POST_PAGES; page++) {
        const posts = await community.crewPosts(crew, before, 40)
        postsByMe += posts.filter((p) => p.author === me && p.kind === 'post').length
        if (posts.length < 40) break
        before = Math.min(...posts.map((p) => p.at))
      }
      const race = await community.crewRace(crew)
      if (race) {
        const entries = await community.raceEntries(race.id)
        races.push({
          myBook: race.bookie === me && race.bookieStatus === 'accepted',
          results: entries.flatMap((e) => (e.result ? [{ me: e.userId === me, status: e.result.status, seconds: e.result.seconds }] : [])),
        })
      }
    } catch {
      // a crew that can't be read now is read again after the next ride
    }
  }
  return { postsByMe, races }
}
