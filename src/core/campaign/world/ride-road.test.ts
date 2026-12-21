import { describe, expect, it } from 'vitest'
import { biomeAt } from '../../pixel-road/biomes'
import { cadenceFor, DIP_DOWN_M, DIP_DOWN_PCT, DIP_EVERY_M, elevationAt, gradeAt, HILL_GRADE, rideRoad, speedFor, valleyWorld } from './ride-road'

describe('a story ride road', () => {
  it('is the valley farmland all the way', () => {
    const w = valleyWorld(42)
    for (const m of [0, 1234, 2_500_000, 9e6]) expect(biomeAt(w, m)).toEqual({ a: 'meadow', b: 'meadow', t: 0 })
  })

  it('climbs the long hill at its grade and dips on the lane, never ending lower than it began', () => {
    expect(gradeAt('climb', 500)).toBeCloseTo(HILL_GRADE, 5)
    expect(gradeAt('descents', DIP_DOWN_M / 2)).toBeCloseTo(DIP_DOWN_PCT, 5)
    expect(gradeAt('descents', DIP_DOWN_M + 50)).toBeGreaterThan(0)
    expect(elevationAt('descents', DIP_EVERY_M * 3)).toBeCloseTo(0, 5)
    expect(gradeAt(undefined, 300)).toBe(0)
  })

  it('draws the real grade where there is one, and the seed’s hills laid level over a bridge', () => {
    const w = valleyWorld(7)
    const hill = rideRoad('climb', w, 1000)
    expect(hill.height(1050)).toBeGreaterThan(hill.height(1000))
    const flat = rideRoad(undefined, w, 0, [{ fromM: 400, toM: 420 }])
    expect(Math.abs(flat.height(410))).toBe(0)
    expect(Math.abs(flat.poseGradePct(410))).toBe(0)
  })

  it('goes faster the harder it is ridden, slower uphill, and spins quicker', () => {
    expect(speedFor(0.9, 0)).toBeGreaterThan(speedFor(0.6, 0))
    expect(speedFor(0.9, HILL_GRADE)).toBeLessThan(speedFor(0.9, 0))
    expect(speedFor(0, 0)).toBe(0)
    expect(cadenceFor(1.3)).toBeGreaterThan(cadenceFor(0.6))
  })
})
