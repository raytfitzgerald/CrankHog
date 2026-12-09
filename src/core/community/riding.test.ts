import { describe, expect, it } from 'vitest'
import { RIDING_BEAT_MS, RIDING_IDLE_MS, RIDING_STALE_MS, ridingBeat, ridingNow } from './riding'

const MIN = 60_000
const pedalling = { recording: true, pedalling: true, idleSince: null }
const paused = (since: number) => ({ recording: true, pedalling: false, idleSince: since })
const ended = { recording: false, pedalling: false, idleSince: 0 }

describe('ridingNow', () => {
  it('trusts a stamp only while it is fresh', () => {
    expect(ridingNow(null, 0)).toBe(false)
    expect(ridingNow(0, RIDING_STALE_MS - 1)).toBe(true)
    expect(ridingNow(0, RIDING_STALE_MS)).toBe(false)
  })

  it('a stamp left behind hours ago is not riding', () => {
    expect(ridingNow(0, 3 * 3600_000)).toBe(false)
  })

  it('a stamp from a clock far ahead is not riding', () => {
    expect(ridingNow(5 * MIN, 0)).toBe(true)
    expect(ridingNow(24 * 3600_000, 0)).toBe(false)
  })
})

describe('ridingBeat', () => {
  it('says nothing until the first pedal stroke', () => {
    expect(ridingBeat(null, { recording: true, pedalling: false, idleSince: 0 }, 10 * MIN)).toBeNull()
  })

  it('stamps on the first stroke, then once a beat', () => {
    expect(ridingBeat(null, pedalling, 0)).toBe(true)
    expect(ridingBeat({ on: true, at: 0 }, pedalling, RIDING_BEAT_MS - 1)).toBeNull()
    expect(ridingBeat({ on: true, at: 0 }, pedalling, RIDING_BEAT_MS)).toBe(true)
  })

  it('stamps again on pedalling after a pause cleared it', () => {
    expect(ridingBeat({ on: false, at: 10 * MIN }, pedalling, 10 * MIN + 1)).toBe(true)
  })

  it('clears when the ride ends, once', () => {
    expect(ridingBeat({ on: true, at: 0 }, ended, MIN)).toBe(false)
    expect(ridingBeat({ on: false, at: MIN }, ended, 2 * MIN)).toBeNull()
  })

  it('clears a ride left paused, not a short stop', () => {
    const told = { on: true, at: 0 }
    expect(ridingBeat(told, paused(MIN), MIN + RIDING_IDLE_MS - 1)).toBeNull()
    expect(ridingBeat(told, paused(MIN), MIN + RIDING_IDLE_MS)).toBe(false)
  })

  it('never stamps a paused ride, however long since the last beat', () => {
    expect(ridingBeat({ on: true, at: 0 }, paused(30 * MIN), 31 * MIN)).toBeNull()
  })
})
