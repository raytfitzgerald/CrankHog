// Puts this rider's profile and recent rides in front of their friends, after
// each cloud sync. A ride goes up as a summary with a little power chart; it
// comes down again when it's deleted here. Like sync, it finds changes by
// hash, kept in syncState under its own '#community' kind (never synced).
import { activityFromRide, powerTrace, shouldShare, type ActivityPush } from '@core/community/activity'
import { hashValue } from '@core/cloud/hash'
import type { ProfilePush } from '@cloud/community'
import type { CrankHogDb, SyncStateRow } from '../db/db'
import type { CommunityClient } from './client'

const KIND = '#community'
const stateId = (key: string) => `${KIND}|${key}`
const RIDE = 'ride:'

export interface PublishResult {
  published: number
  removed: number
}

export async function publishCommunity(deps: {
  db: CrankHogDb
  client: Pick<CommunityClient, 'saveProfile' | 'publish' | 'unpublish'>
  profile: () => Promise<ProfilePush>
  now?: () => number
}): Promise<PublishResult> {
  const { db, client } = deps
  const now = (deps.now ?? Date.now)()
  const state = new Map(((await db.syncState.where('kind').equals(KIND).toArray()) as SyncStateRow[]).map((s) => [s.key, s]))
  const next: SyncStateRow[] = []

  // the profile first: a ride needs its rider
  const profile = await deps.profile()
  const ph = hashValue(profile)
  if (state.get('profile')?.hash !== ph) {
    await client.saveProfile(profile)
    next.push({ id: stateId('profile'), kind: KIND, key: 'profile', hash: ph, rev: 0 })
  }

  const rides = await db.rides.toArray()
  const ups: ActivityPush[] = []
  for (const ride of rides) {
    if (!shouldShare(ride, now)) continue
    const summary = activityFromRide(ride, null)
    const h = hashValue(summary)
    const key = RIDE + ride.id
    if (state.get(key)?.hash === h) continue
    const streams = await db.rideStreams.get(ride.id)
    ups.push({ ...summary, powerTrace: streams ? powerTrace(streams.power) : null })
    next.push({ id: stateId(key), kind: KIND, key, hash: h, rev: 0 })
  }
  for (let i = 0; i < ups.length; i += 100) await client.publish(ups.slice(i, i + 100))

  // rides deleted here come off the feed
  const here = new Set(rides.map((r) => r.id))
  const gone = [...state.keys()].filter((k) => k.startsWith(RIDE) && !here.has(k.slice(RIDE.length))).map((k) => k.slice(RIDE.length))
  if (gone.length > 0) await client.unpublish(gone)

  await db.syncState.bulkPut(next)
  if (gone.length > 0) await db.syncState.bulkDelete(gone.map((id) => stateId(RIDE + id)))
  return { published: ups.length, removed: gone.length }
}
