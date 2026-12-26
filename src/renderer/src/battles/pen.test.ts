import { describe, expect, it, vi } from 'vitest'

// A brand new player: nothing saved at all. The pen read for them must not look like the pen still loading.
const kv = new Map<string, unknown>()
vi.mock('../db/db', () => ({
  db: () => ({
    kv: { get: async (key: string) => (kv.has(key) ? { key, value: kv.get(key) } : undefined) },
  }),
}))

const { fenGreets, mayStillSync, PEN_LOADING, readPenNow } = await import('./pen')

describe('a player with nothing saved', () => {
  it('is greeted by Fen once the pen is read, never while it loads', async () => {
    expect(fenGreets(PEN_LOADING)).toBe(false)
    const pen = await readPenNow()
    expect(pen).not.toBe(PEN_LOADING)
    expect(fenGreets(pen)).toBe(true)
  })
  it('waits for a signed-in device’s first sync, and never for a rider offline or signed out', async () => {
    const pen = await readPenNow()
    const cloud = { available: true, signedIn: true, lastSyncAt: null, lastError: null }
    expect(mayStillSync(cloud)).toBe(true)
    expect(fenGreets(pen, mayStillSync(cloud))).toBe(false)
    expect(mayStillSync({ ...cloud, lastSyncAt: 1 })).toBe(false)
    expect(mayStillSync({ ...cloud, lastError: 'offline' })).toBe(false)
    expect(mayStillSync({ ...cloud, signedIn: false })).toBe(false)
    expect(mayStillSync({ ...cloud, available: false })).toBe(false)
    expect(fenGreets(pen, mayStillSync({ ...cloud, lastError: 'offline' }))).toBe(true)
  })
})
