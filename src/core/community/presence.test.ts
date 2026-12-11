import { describe, expect, it } from 'vitest'
import { activeAgo, inUse, ON_NOW_MS, presenceOf, presenceWords, SEEN_BEAT_MS, seenBeat } from './presence'

const MIN = 60_000
const T = 1_800_000_000_000

describe('inUse', () => {
  it('counts a ride, or the app on screen and touched in the last ten minutes', () => {
    expect(inUse({ recording: true, onScreen: false, lastInput: 0 }, T)).toBe(true)
    expect(inUse({ recording: false, onScreen: true, lastInput: T - 9 * MIN }, T)).toBe(true)
    expect(inUse({ recording: false, onScreen: true, lastInput: T - 10 * MIN }, T)).toBe(false)
    expect(inUse({ recording: false, onScreen: false, lastInput: T }, T)).toBe(false)
  })
})

describe('seenBeat', () => {
  it('stamps at once, then once a beat, and says nothing while not in use', () => {
    expect(seenBeat(null, true, true, T)).toBe(true)
    expect(seenBeat({ on: true, at: T }, true, true, T + SEEN_BEAT_MS - 1)).toBeNull()
    expect(seenBeat({ on: true, at: T }, true, true, T + SEEN_BEAT_MS)).toBe(true)
    expect(seenBeat({ on: true, at: T }, true, false, T + 60 * MIN)).toBeNull()
    expect(seenBeat(null, true, false, T)).toBeNull()
  })

  it('clears once when turned off, even at launch, and stamps again at once when turned back on', () => {
    expect(seenBeat(null, false, true, T)).toBe(false)
    expect(seenBeat({ on: true, at: T }, false, true, T + 1)).toBe(false)
    expect(seenBeat({ on: false, at: T + 1 }, false, true, T + 2)).toBeNull()
    expect(seenBeat({ on: false, at: T + 1 }, true, true, T + 2)).toBe(true)
  })
})

describe('presenceOf', () => {
  it('puts riding first, then on CrankHog, then how long ago, up to a week', () => {
    expect(presenceOf(T - MIN, T - MIN, T)).toEqual({ kind: 'riding' })
    expect(presenceOf(null, T - 4 * MIN, T)).toEqual({ kind: 'on' })
    expect(presenceOf(null, T - ON_NOW_MS, T)).toEqual({ kind: 'seen', words: 'Active 5 min ago' })
    expect(presenceOf(T - 3 * 60 * MIN, T - 3 * 60 * MIN, T)).toEqual({ kind: 'seen', words: 'Active 3 h ago' })
    expect(presenceOf(null, T - 7 * 24 * 60 * MIN, T)).toBeNull()
    expect(presenceOf(null, null, T)).toBeNull()
  })

  it('reads a stamp from a clock a little ahead as now, and one far ahead as nothing', () => {
    expect(presenceOf(null, T + 2 * MIN, T)).toEqual({ kind: 'on' })
    expect(presenceOf(null, T + 2 * 60 * MIN, T)).toBeNull()
  })
})

describe('activeAgo', () => {
  it('says minutes, hours, yesterday, then days', () => {
    expect(activeAgo(12 * MIN)).toBe('Active 12 min ago')
    expect(activeAgo(59 * MIN)).toBe('Active 59 min ago')
    expect(activeAgo(60 * MIN)).toBe('Active 1 h ago')
    expect(activeAgo(23 * 60 * MIN)).toBe('Active 23 h ago')
    expect(activeAgo(30 * 60 * MIN)).toBe('Active yesterday')
    expect(activeAgo(3 * 24 * 60 * MIN)).toBe('Active 3 days ago')
  })

  it('words each kind', () => {
    expect(presenceWords({ kind: 'riding' })).toBe('Riding now')
    expect(presenceWords({ kind: 'on' })).toBe('On CrankHog')
  })
})
