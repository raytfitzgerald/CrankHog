import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db, type OtherActivity } from '../db/db'
import { fetchRacePace, paceFrom, paceKey, savedPaces } from './race-pace'

const h = vi.hoisted(() => ({ asked: [] as string[] }))

/** A made-up bike leg: 20 km flat at 10 m/s, then 2 km at 6 % at 5 m/s. */
function legRecords() {
  const t0 = Date.UTC(2026, 11, 6, 16)
  const out: { timestamp: Date; distance: number; altitude: number; speed: number }[] = []
  let d = 0
  let a = 20
  for (let i = 0; i < 2400; i++) {
    const v = i < 2000 ? 10 : 5
    d += v
    if (i >= 2000) a += v * 0.06
    out.push({ timestamp: new Date(t0 + i * 1000), distance: d, altitude: a, speed: v })
  }
  return out
}

vi.mock('../platform/bridge', () => ({
  bridge: () => ({
    invoke: async (channel: string, req: { id: string }) => {
      h.asked.push(`${channel}:${req.id}`)
      return { bytes: new Uint8Array([1, 2, 3]) }
    },
  }),
}))
vi.mock('fit-file-parser', () => ({
  default: class {
    async parseAsync() {
      return { records: legRecords(), sessions: [{ sport: 'cycling', sub_sport: 'road', start_time: new Date(Date.UTC(2026, 11, 6, 16)) }] }
    }
  },
}))

const activity = (id: string, externalId: string | null, source = 'intervals'): OtherActivity =>
  ({ id, startedAt: Date.UTC(2026, 11, 6, 16), sport: 'Ride', subSport: null, name: 'La Quinta Road Cycling', movingS: 10_073, distanceM: 90_134, avgHr: 150, maxHr: 164, hrLoad: null, trainingEffect: null, garminLoad: null, device: null, source, group: 'ride', icuLoad: 150, externalId, climbM: 158 }) as OtherActivity

beforeEach(async () => {
  h.asked = []
  await db().delete()
  await db().open()
})

describe('a past race’s pace by grade on this device', () => {
  it('knows where a race’s ride comes from: intervals.icu, a FIT file in the history, or nowhere', async () => {
    await db().activities.put(activity('icu-i9', 'i9'))
    expect(await paceFrom({ id: 'icu-i9', from: 'found' })).toEqual({ kind: 'intervals', activityId: 'i9' })
    await db().rideStreams.put({ rideId: 'fit-abc', distance: new Float32Array([0, 10]), altitude: new Float32Array([5, 5]) } as never)
    expect(await paceFrom({ id: 'fit-abc', from: 'found' })).toEqual({ kind: 'fit', rideId: 'fit-abc' })
    expect(await paceFrom({ id: 'added-1', from: 'added' })).toEqual({ kind: 'none' })
    expect(await paceFrom({ id: 'gone', from: 'found' })).toEqual({ kind: 'none' })
  })

  it('reads a race’s ride from intervals.icu’s FIT file and keeps only its summary by grade', async () => {
    await db().activities.put(activity('icu-i9', 'i9'))
    const p = await fetchRacePace({ id: 'icu-i9', from: 'found' }, 123)
    expect(h.asked).toEqual(['intervals.activityFit:i9'])
    expect(p.source).toBe('intervals')
    expect(p.at).toBe(123)
    expect(p.distanceM).toBeGreaterThan(20_000)
    const kept = await savedPaces(['icu-i9', 'other'])
    expect(kept.get('icu-i9')).toEqual(p)
    expect(kept.has('other')).toBe(false)
    expect((await db().kv.get(paceKey('icu-i9')))!.value).toEqual(p)
  })

  it('reads one imported as a FIT file from its streams in the history', async () => {
    const recs = legRecords()
    await db().rideStreams.put({ rideId: 'fit-abc', distance: Float32Array.from(recs, (r) => r.distance), altitude: Float32Array.from(recs, (r) => r.altitude) } as never)
    const p = await fetchRacePace({ id: 'fit-abc', from: 'found' })
    expect(p.source).toBe('fit')
    expect(h.asked).toEqual([])
    expect(p.bins.some(([k]) => k * 0.25 > 5)).toBe(true)
  })

  it('says why when there’s no ride to read', async () => {
    await expect(fetchRacePace({ id: 'added-1', from: 'added' })).rejects.toThrow(/added by hand/)
  })
})
