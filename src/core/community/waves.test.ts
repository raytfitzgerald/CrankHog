import { describe, expect, it } from 'vitest'
import { askFrom, oncePerFriend, startWaves, takeWaves, WAVE_LOOKBACK_MS, WAVE_SLACK_MS } from './waves'

const w = (id: string, from: string, at: number) => ({ id, from, at })
const NOW = 10_000_000

describe('waves', () => {
  it('first asks for all the cloud still has, and shows only the last couple of minutes of it', () => {
    const seen = startWaves()
    expect(askFrom(seen)).toBe(0)
    const a = takeWaves(seen, [w('old', 'ann', NOW - 20 * 60_000), w('new', 'bo', NOW - 30_000)], NOW)
    expect(a.show.map((x) => x.id)).toEqual(['new'])
    // the old one counts as seen all the same: it never shows later
    expect(takeWaves(a.seen, [w('old', 'ann', NOW - 20 * 60_000)], NOW).show).toEqual([])
  })

  it('never misses one for a device clock that runs fast: it asks by the cloud’s times', () => {
    // the device thinks it's ten minutes later than it is; nothing came yet
    let seen = takeWaves(startWaves(), [], NOW + 10 * 60_000).seen
    expect(askFrom(seen)).toBe(0)
    const a = takeWaves(seen, [w('1', 'ann', NOW)], NOW + 10 * 60_000)
    expect(a.show.map((x) => x.id)).toEqual(['1'])
    seen = a.seen
    expect(askFrom(seen)).toBe(NOW - WAVE_SLACK_MS)
  })

  it('shows each wave once, asking from a little before the newest, so one committed late still comes', () => {
    const a = takeWaves(takeWaves(startWaves(), [], NOW).seen, [w('1', 'ann', NOW), w('2', 'bo', NOW + 500)], NOW)
    expect(a.show.map((x) => x.id)).toEqual(['1', '2'])
    expect(askFrom(a.seen)).toBe(NOW + 500 - WAVE_SLACK_MS)
    // a wave dated a moment before the newest, committed after it was read
    const b = takeWaves(a.seen, [w('3', 'cal', NOW + 200), w('2', 'bo', NOW + 500)], NOW + 1000)
    expect(b.show.map((x) => x.id)).toEqual(['3'])
    expect(b.seen.since).toBe(NOW + 500)
  })

  it('keeps the last hundred ids', () => {
    let seen = startWaves()
    for (let i = 0; i < 150; i++) seen = takeWaves(seen, [w(String(i), 'ann', NOW + i)], NOW).seen
    expect(seen.ids).toHaveLength(100)
    expect(seen.ids.at(-1)).toBe('149')
  })

  it('first shows waves from up to a couple of minutes back', () => {
    expect(takeWaves(startWaves(), [w('1', 'ann', NOW - WAVE_LOOKBACK_MS + 1)], NOW).show).toHaveLength(1)
  })

  it('shows a friend who waved three times once, newest', () => {
    expect(oncePerFriend([w('1', 'ann', 1), w('2', 'bo', 2), w('3', 'ann', 3)]).map((x) => x.id)).toEqual(['2', '3'])
  })
})
