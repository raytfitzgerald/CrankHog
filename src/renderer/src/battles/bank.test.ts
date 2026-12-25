import { describe, expect, it, vi } from 'vitest'
import type { RideRecord } from '@core/ride/recorder'

// The charge bank at runtime: a real ride banks once into kv, a simulated one or a stand-in FTP never does.
const kv = new Map<string, unknown>()
vi.mock('../db/db', () => ({
  db: () => ({
    transaction: async (_mode: string, _table: unknown, f: () => Promise<unknown>) => f(),
    kv: {
      get: async (key: string) => (kv.has(key) ? { key, value: kv.get(key) } : undefined),
      put: async (row: { key: string; value: unknown }) => void kv.set(row.key, row.value),
    },
  }),
}))

const { BANK_KEY, bankFinishedRide, payForTurn, readBank } = await import('./bank')

const rec = (power: number): RideRecord => ({ t: 0, ts: 0, power, cadence: 95, hr: null, speed: null, distance: 0, altitude: null, grade: null, targetW: null, lrBalance: null }) as RideRecord
const ride = [...Array(60).fill(150), ...Array(8).fill(400), ...Array(60).fill(150)].map(rec)
const athlete = { ftpW: 250, weightKg: 75 }

describe('the charge bank at runtime', () => {
  it('banks a real ride once, and never a simulated one or a stand-in FTP', async () => {
    expect(await bankFinishedRide({ rideId: 'sim', startedAt: Date.now(), simulated: true, athlete, records: ride })).toEqual([])
    expect(await bankFinishedRide({ rideId: 'guess', startedAt: Date.now(), simulated: false, athlete: { ...athlete, ftpDefault: true }, records: ride })).toEqual([])
    expect(kv.has(BANK_KEY)).toBe(false)
    const banked = await bankFinishedRide({ rideId: 'r1', startedAt: Date.now(), simulated: false, athlete, records: ride })
    expect(banked.some((b) => b.moveId === 'snap')).toBe(true)
    expect(await bankFinishedRide({ rideId: 'r1', startedAt: Date.now(), simulated: false, athlete, records: ride })).toEqual([])
    expect((await readBank()).charges['snap']).toBe(1)
  })
  it('pays for a turn once, however often it’s asked, and never for a free move', async () => {
    kv.set(BANK_KEY, { charges: { snap: 2 }, rides: {} })
    await payForTurn('snap', 'bout:1')
    await payForTurn('snap', 'bout:1')
    expect((await readBank()).charges['snap']).toBe(1)
    await payForTurn('snap', 'bout:2')
    await payForTurn('snap', 'bout:3')
    expect((await readBank()).charges['snap'] ?? 0).toBe(0)
    await payForTurn('push-on', 'bout:4')
    // a ride banking later keeps what's been paid
    await bankFinishedRide({ rideId: 'r2', startedAt: Date.now(), simulated: false, athlete, records: ride })
    await payForTurn('snap', 'bout:2')
    expect((await readBank()).charges['snap']).toBe(1)
  })
})
