import { describe, expect, it } from 'vitest'
import { journeyDays, journeyRideTotals, type JourneyRideSummary } from './totals'

const H = 3_600_000
const utcDay = (ms: number) => Math.floor(ms / 86_400_000) * 86_400_000

function ride(id: string, startedAt: number, over: Partial<JourneyRideSummary> = {}): JourneyRideSummary {
  return {
    id,
    name: id,
    startedAt,
    movingS: 3600,
    elapsedS: 3700,
    distanceM: 30_000,
    elevationGainM: 300,
    kj: 700,
    avgPower: 200,
    maxPower: 600,
    np: 210,
    tss: 60,
    avgHr: 140,
    maxHr: 170,
    avgCadence: 88,
    ...over,
  }
}

describe('journeyRideTotals', () => {
  const t0 = Date.UTC(2026, 11, 1, 8)
  const journey = {
    rides: [
      { rideId: 'b', at: t0 + 26 * H, fromM: 30_000, toM: 50_000 },
      { rideId: 'a', at: t0 + H, fromM: 0, toM: 30_000 },
      { rideId: 'gone', at: t0 + 72 * H, fromM: 50_000, toM: 60_000 },
    ],
  }

  it('puts the rides in order and marks the ones no longer kept', () => {
    const days = journeyDays(journey, [ride('a', t0), ride('b', t0 + 25 * H)])
    expect(days.map((d) => [d.day, d.rideId, d.ride?.id ?? null])).toEqual([
      [1, 'a', 'a'],
      [2, 'b', 'b'],
      [3, 'gone', null],
    ])
  })

  it('adds up what the rides kept, weighting averages by moving time', () => {
    const days = journeyDays(journey, [ride('a', t0), ride('b', t0 + 25 * H, { movingS: 7200, avgPower: 170, np: 180, avgHr: 130, maxPower: 800, elevationGainM: null, tss: null })])
    const t = journeyRideTotals(days, utcDay)
    expect(t.rides).toBe(3)
    expect(t.missing).toBe(1)
    expect(t.spanDays).toBe(4)
    expect(t.journeyM).toBe(60_000)
    expect(t.movingS).toBe(10_800)
    expect(t.kj).toBe(1400)
    expect(t.climbM).toBe(300)
    expect(t.tss).toBe(60)
    expect(t.avgPower).toBeCloseTo(180)
    expect(t.avgHr).toBeCloseTo(400 / 3)
    expect(t.maxPower).toBe(800)
    expect(t.np!).toBeGreaterThan(t.avgPower!)
    expect(t.avgSpeed).toBeCloseTo(60_000 / 10_800)
  })

  it('reads missing as missing, never zero', () => {
    const t = journeyRideTotals(journeyDays({ rides: [] }, []), utcDay)
    expect(t).toMatchObject({ rides: 0, spanDays: 0, avgPower: null, np: null, climbM: null, tss: null, avgSpeed: null })
  })
})
