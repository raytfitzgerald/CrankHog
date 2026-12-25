import { beforeEach, describe, expect, it, vi } from 'vitest'

// After each sync the team earns from rides synced from elsewhere. A pass with nothing new must write nothing: the pen
// syncs, and every write starts another sync (25 December 2026, a copy that synced every few seconds for ever).
const kv = new Map<string, unknown>()
const puts: string[] = []
let activities: unknown[] = []
vi.mock('../db/db', () => ({
  db: () => ({
    transaction: async (_mode: string, _table: unknown, f: () => Promise<unknown>) => f(),
    kv: {
      get: async (key: string) => (kv.has(key) ? { key, value: kv.get(key) } : undefined),
      put: async (row: { key: string; value: unknown }) => {
        puts.push(row.key)
        kv.set(row.key, row.value)
      },
    },
    activities: { where: () => ({ aboveOrEqual: () => ({ toArray: async () => activities }) }) },
    rides: { where: () => ({ aboveOrEqual: () => ({ toArray: async () => [] }) }) },
  }),
}))
// u1 is on the team; while it's tired only a ride that rests it (tiredToo) brings it along
let tired = false
vi.mock('./team', () => ({ readTeamUids: async (tiredToo?: boolean) => (tired && !tiredToo ? [] : ['u1']) }))
vi.mock('../db/athlete-repo', () => ({ athleteSnapshot: async () => ({ ftpW: 250, ftpDefault: false }) }))
vi.mock('../plan/garmin-detail', () => ({ hasGarminDetail: () => false, loadGarminDetail: async () => ({}) }))
vi.mock('../usage/track', () => ({ track: () => undefined }))
vi.mock('../platform/web-profiles', () => ({ profileKey: (k: string) => k }))

const { countSyncedRides } = await import('./synced-rides')
const { PEN_KEY } = await import('./pen')

const now = Date.now()
const pet = { uid: 'u1', kind: 'pet.pigeon', name: 'Pip', look: 'plain', xp: 0, caughtAt: now - 30 * 86_400_000 }

describe('counting synced rides after a sync', () => {
  beforeEach(() => {
    kv.clear()
    puts.length = 0
    kv.set(PEN_KEY, { pets: [pet], encounters: [] })
    tired = false
  })
  it('pays a tired team for the synced ride that rests it (players’ bug, 25 Dec 2026: it paid nothing)', async () => {
    tired = true
    kv.set(PEN_KEY, { pets: [pet], encounters: [], tired: { u1: now - 6 * 3_600_000 } })
    activities = [{ id: 'icu-2', source: 'intervals', group: 'ride', sport: 'Ride', startedAt: now - 3 * 3_600_000, movingS: 5_400, avgW: 180 }]
    await countSyncedRides()
    const after = kv.get(PEN_KEY) as { pets: { xp: number }[]; tired?: Record<string, number> }
    expect(after.pets[0]!.xp).toBeGreaterThan(0)
    expect(after.tired?.u1).toBeUndefined()
  })
  it('writes nothing when there is nothing new', async () => {
    activities = []
    await countSyncedRides()
    await countSyncedRides()
    expect(puts).toEqual([])
  })
  it('writes a new ride once, and nothing on the passes after', async () => {
    activities = [{ id: 'icu-1', source: 'intervals', group: 'ride', sport: 'Ride', startedAt: now - 3 * 3_600_000, movingS: 3_600, avgW: 180 }]
    await countSyncedRides()
    expect(puts).toEqual([PEN_KEY])
    await countSyncedRides()
    await countSyncedRides()
    expect(puts).toEqual([PEN_KEY])
  })
  it('a Garmin ride without samples settles its news once, then stays quiet', async () => {
    activities = [{ id: 'garmin-1', source: 'garmin', group: 'ride', sport: 'Ride', startedAt: now - 10 * 3_600_000, movingS: 3_600, avgW: 180 }]
    await countSyncedRides()
    const first = puts.length
    expect(first).toBeGreaterThan(0)
    await countSyncedRides()
    await countSyncedRides()
    expect(puts.length).toBe(first)
  })
})
