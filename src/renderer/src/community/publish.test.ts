import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { recordsToStreams } from '@core/ride/streams'
import type { RideRecord } from '@core/ride/recorder'
import type { ActivityPush } from '@core/community/activity'
import type { ProfilePush } from '@cloud/community'
import { db } from '../db/db'
import { publishCommunity } from './publish'

const now = new Date(2026, 11, 10, 12).getTime()
const ride = (id: string, extra: Record<string, unknown> = {}) => ({
  id, name: `Ride ${id}`, kind: 'free', simulated: false, startedAt: now - 86_400_000, endedAt: now, movingS: 3600, elapsedS: 3600, distanceM: 30_000, elevationGainM: 120, kj: 700, tss: 60, avgPower: 200, np: 210, avgHr: 140, athlete: { ftpW: 250, weightKg: 80 }, createdAt: 1, updatedAt: 1, ...extra,
})
const records = (n: number): RideRecord[] => Array.from({ length: n }, (_, t) => ({ t, ts: t * 1000, power: 100 + (t % 2) * 100, cadence: 90, hr: 140, speed: 9, distance: t * 9, altitude: null, grade: null, targetW: null, lrBalance: null, coreTemp: null, skinTemp: null, smo2: null, lap: 0, rr: [] }))

const profile: ProfilePush = { displayName: 'Ray', photo: null, ftpW: 250, weightKg: 80, shareRides: true }

function fakeClient() {
  const published = new Map<string, ActivityPush>()
  return {
    published,
    saveProfile: vi.fn(async (p: ProfilePush) => ({ ...p, userId: 'me', friendCode: 'ABCDEFGH' })),
    publish: vi.fn(async (acts: ActivityPush[]) => void acts.forEach((a) => published.set(a.rideId, a))),
    unpublish: vi.fn(async (ids: string[]) => void ids.forEach((id) => published.delete(id))),
  }
}

beforeEach(async () => {
  await db().delete()
  await db().open()
})

describe('publishing to the feed', () => {
  it('sends the profile, and real recent rides with a power chart', async () => {
    await db().rides.bulkPut([ride('a'), ride('sim', { simulated: true }), ride('old', { startedAt: now - 60 * 86_400_000 })] as never)
    await db().rideStreams.put(recordsToStreams('a', records(600)))
    const client = fakeClient()
    const r = await publishCommunity({ db: db(), client, profile: async () => profile, now: () => now })
    expect(r).toEqual({ published: 1, removed: 0 })
    expect(client.saveProfile).toHaveBeenCalledWith(profile)
    const a = client.published.get('a')!
    expect(a).toEqual(expect.objectContaining({ name: 'Ride a', avgPower: 200, climbM: 120 }))
    expect(a.powerTrace).toHaveLength(60)
    expect(a.powerTrace!.every((w) => w === 150)).toBe(true)
  })

  it('sends nothing the second time, then only what changed, and takes deleted rides off', async () => {
    await db().rides.bulkPut([ride('a'), ride('b')] as never)
    const client = fakeClient()
    await publishCommunity({ db: db(), client, profile: async () => profile, now: () => now })
    client.publish.mockClear()
    client.saveProfile.mockClear()
    expect(await publishCommunity({ db: db(), client, profile: async () => profile, now: () => now })).toEqual({ published: 0, removed: 0 })
    expect(client.saveProfile).not.toHaveBeenCalled()

    await db().rides.update('a', { name: 'Renamed' })
    await db().rides.delete('b')
    expect(await publishCommunity({ db: db(), client, profile: async () => ({ ...profile, shareRides: false }), now: () => now })).toEqual({ published: 1, removed: 1 })
    expect(client.published.get('a')?.name).toBe('Renamed')
    expect(client.published.has('b')).toBe(false)
    expect(client.saveProfile).toHaveBeenCalledWith(expect.objectContaining({ shareRides: false }))
  })
})
