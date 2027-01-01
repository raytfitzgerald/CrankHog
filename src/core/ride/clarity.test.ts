import { describe, expect, it } from 'vitest'
import { clarityFor, clarityKind, claritySky, LONG_S, QUICK_S, type ClarityRide } from './clarity'

const HOUR = 3_600_000
/** A clock with no zone in it: the hour is the hours since 0. */
const hourOf = (ms: number) => Math.floor(ms / HOUR) % 24
const ride = (o: Partial<ClarityRide> = {}): ClarityRide => ({ startedAt: 18 * HOUR, endedAt: 19 * HOUR, movingS: 3600, ftpTest: false, friends: 0, before: 0, firstTodayAt: null, ...o })

describe('post crank clarity', () => {
  it('tells the kinds of ride apart, friends and a test before how long it was', () => {
    expect(clarityKind(ride())).toBe('usual')
    expect(clarityKind(ride({ movingS: QUICK_S - 1 }))).toBe('quick')
    expect(clarityKind(ride({ movingS: LONG_S }))).toBe('long')
    expect(clarityKind(ride({ firstTodayAt: 8 * HOUR }))).toBe('again')
    expect(clarityKind(ride({ ftpTest: true, movingS: 60 }))).toBe('ftp')
    expect(clarityKind(ride({ friends: 1, ftpTest: true }))).toBe('friends')
  })

  it('never says the same line twice running, and gets through them all before one comes back', () => {
    const lines = Array.from({ length: 10 }, (_, before) => clarityFor(ride({ before }), hourOf).line)
    expect(new Set(lines).size).toBe(10)
    expect(clarityFor(ride({ before: 10 }), hourOf).line).toBe(lines[0])
  })

  it('only says this morning when it was', () => {
    expect(clarityFor(ride({ firstTodayAt: 8 * HOUR }), hourOf)).toMatchObject({ line: 'This morning you said that was the last time.', wearsOff: 'Wears off by breakfast' })
    expect(clarityFor(ride({ firstTodayAt: 13 * HOUR }), hourOf).line).toBe('Earlier you said that was the last time.')
    expect(clarityFor(ride({ startedAt: 9 * HOUR, endedAt: 10 * HOUR, firstTodayAt: 6 * HOUR }), hourOf)).toMatchObject({ line: 'Earlier you said that was the last time.', wearsOff: 'Wears off by lunch' })
  })

  it('has the sky of the hour', () => {
    expect([6, 12, 18, 23, 3].map(claritySky)).toEqual(['dusk', 'day', 'dusk', 'night', 'night'])
  })
})
