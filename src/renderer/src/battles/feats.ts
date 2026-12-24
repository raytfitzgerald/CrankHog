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

export const FEATS_KEY = 'battles.feats'

export interface Feats {
  /** Feat pet id → when it was unlocked. */
  readonly unlocked: Readonly<Record<string, number>>
}

export function readFeats(v: unknown): Feats {
  const u = (v as { unlocked?: unknown } | null)?.unlocked
  if (!u || typeof u !== 'object') return { unlocked: {} }
  return { unlocked: Object.fromEntries(Object.entries(u).filter(([k, t]) => typeof k === 'string' && typeof t === 'number')) }
}

export function featRide(r: RideSummary, stream?: FeatStream): FeatRide {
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
  }
}

/** Reads the feats a just-saved ride unlocked into kv, and gives back every feat pet unlocked. Never throws. */
export async function featsAfterRide(rideId: string): Promise<string[]> {
  try {
    const rides = (await db().rides.toArray()).filter((r) => !r.simulated).sort((a, b) => a.startedAt - b.startedAt)
    const had = await db().kv.get(FEATS_KEY)
    const feats = readFeats(had?.value)
    const now = Date.now()
    // the ride just saved is read with its own seconds too; the history only from its summaries
    const i = rides.findIndex((r) => r.id === rideId)
    const stream = i < 0 ? undefined : await db().rideStreams.get(rideId)
    const plain = rides.map((r) => featRide(r))
    const fresh = new Set(had ? [] : featsOfHistory(plain))
    // what the cloud and the rider's watch already know: kudos and duels from the last Community refresh, and sleep
    // from Garmin or WHOOP where they're connected (each reads only this rider's own, with nothing new asked)
    const social = communityStore.getState()
    const counts: FeatCounts = {
      ...(social.counted && social.profile
        ? { kudosGiven: social.kudos?.given ?? 0, duelsWon: duelsWon(social.duels, social.scores, social.profile.userId, now) }
        : {}),
      nights: await Promise.all([whoopHealthDays(now).catch(() => []), garminHealthDays(now).catch(() => [])]),
      ...(social.counted && social.profile
        ? await crewCounts(
            social.profile.userId,
            social.crews.map((c) => c.id),
          )
        : {}),
    }
    featsOfCounts(counts, new Set([...Object.keys(feats.unlocked), ...fresh])).forEach((id) => fresh.add(id))
    if (i >= 0) featsOfRide(featRide(rides[i]!, stream), plain.slice(0, i), new Set([...Object.keys(feats.unlocked), ...fresh])).forEach((id) => fresh.add(id))
    const unlocked = { ...feats.unlocked, ...Object.fromEntries([...fresh].map((id) => [id, now])) }
    if (!had || fresh.size) await db().kv.put({ key: FEATS_KEY, value: { unlocked } })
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
