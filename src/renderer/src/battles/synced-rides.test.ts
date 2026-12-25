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
vi.mock('./team', () => ({ readTeamUids: async () => ['u1'] }))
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
