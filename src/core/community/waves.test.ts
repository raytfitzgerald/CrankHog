import { describe, expect, it } from 'vitest'
import { oncePerFriend, startWaves, takeWaves, WAVE_LOOKBACK_MS } from './waves'

const w = (id: string, from: string, at: number) => ({ id, from, at })

describe('waves', () => {
  it('first asks from a little before now', () => {
    expect(startWaves(1_000_000).since).toBe(1_000_000 - WAVE_LOOKBACK_MS)
  })

  it('shows each wave once and asks from the newest next time', () => {
    const a = takeWaves(startWaves(1_000_000), [w('1', 'ann', 999_000), w('2', 'bo', 1_000_500)])
    expect(a.show.map((x) => x.id)).toEqual(['1', '2'])
    expect(a.seen.since).toBe(1_000_500)
    const b = takeWaves(a.seen, [w('2', 'bo', 1_000_500), w('3', 'ann', 1_001_000)])
    expect(b.show.map((x) => x.id)).toEqual(['3'])
    expect(b.seen.since).toBe(1_001_000)
  })

  it('never goes back in time, whatever the cloud sends', () => {
    const a = takeWaves({ since: 5_000, ids: [] }, [w('1', 'ann', 4_000)])
    expect(a.seen.since).toBe(5_000)
    expect(takeWaves(a.seen, []).seen.since).toBe(5_000)
  })

  it('keeps the last hundred ids', () => {
    let seen = startWaves(0)
    for (let i = 0; i < 150; i++) seen = takeWaves(seen, [w(String(i), 'ann', i)]).seen
    expect(seen.ids).toHaveLength(100)
    expect(seen.ids.at(-1)).toBe('149')
  })

  it('shows a friend who waved three times once, newest', () => {
    expect(oncePerFriend([w('1', 'ann', 1), w('2', 'bo', 2), w('3', 'ann', 3)]).map((x) => x.id)).toEqual(['2', '3'])
  })
})
