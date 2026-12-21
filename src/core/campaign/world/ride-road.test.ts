import { describe, expect, it } from 'vitest'
import { biomeAt } from '../../pixel-road/biomes'
import { shapeSlope } from '../../pixel-road/road'
import { RIDES } from './rides'
import {
  cadenceFor, DIP_DOWN_M, DIP_DOWN_PCT, DIP_EVERY_M, elevationAt, gradeAt, HILL_GRADE, rideRoad, ROWS_M, ROWS_PCT, speedFor, valleyWorld,
} from './ride-road'

/** Metres climbed and dropped over a stretch, every metre. */
function upDown(grade: Parameters<typeof elevationAt>[0], toM: number): { up: number; down: number } {
  let up = 0, down = 0
  for (let m = 0; m < toM; m++) {
    const d = elevationAt(grade, m + 1) - elevationAt(grade, m)
    if (d > 0) up += d
    else down -= d
  }
  return { up, down }
}

describe('a story ride road', () => {
  it('is the valley farmland all the way', () => {
    const w = valleyWorld(42)
    for (const m of [0, 1234, 2_500_000, 9e6]) expect(biomeAt(w, m)).toEqual({ a: 'meadow', b: 'meadow', t: 0 })
  })

  it('climbs the long hill at its grade from its first metre', () => {
    for (const m of [0, 0.5, 1, 500, 3000]) expect(gradeAt('climb', m)).toBeCloseTo(HILL_GRADE, 5)
    expect(elevationAt('climb', 1000)).toBeCloseTo(60, 3)
  })

  it('reads as descents on the lane: short drops at their grade, level between, nothing to climb', () => {
    expect(gradeAt('descents', DIP_DOWN_M / 2)).toBeCloseTo(DIP_DOWN_PCT, 5)
    expect(gradeAt('descents', DIP_DOWN_M + (DIP_EVERY_M - DIP_DOWN_M) / 2)).toBeCloseTo(0, 5)
    const { up, down } = upDown('descents', 10_000)
    expect(up).toBe(0)
    expect(down).toBeGreaterThan(100)
    // never a grade above level, so the grade box never shows a climb
    for (let m = 0; m < DIP_EVERY_M * 3; m += 3) expect(gradeAt('descents', m)).toBeLessThanOrEqual(1e-9)
  })

  it('goes up the bean rows and back down, and rolls gently on the haul', () => {
    expect(gradeAt('rows', ROWS_M / 2)).toBeCloseTo(ROWS_PCT, 5)
    expect(gradeAt('rows', ROWS_M * 1.5)).toBeCloseTo(-ROWS_PCT, 5)
    expect(elevationAt('rows', ROWS_M * 2 * 5)).toBeCloseTo(0, 3)
    const haul = upDown('rolling', 20_000)
    expect(haul.up).toBeGreaterThan(50)
    expect(Math.abs(haul.up - haul.down)).toBeLessThan(15)
    for (let m = 0; m < 5000; m += 7) expect(Math.abs(gradeAt('rolling', m))).toBeLessThanOrEqual(3 + 1e-9)
    expect(gradeAt(undefined, 300)).toBe(0)
  })

  it('gives every ride whose lines speak of hills a grade, and the rest none', () => {
    expect(RIDES['c1.haul']?.grade).toBe('rolling')
    expect(RIDES['c1.beans']?.grade).toBe('rows')
    expect(RIDES['c2.lane']?.grade).toBe('descents')
    expect(RIDES['c3.hill']?.grade).toBe('climb')
    for (const id of ['c1.loop', 'c2.road', 'c3.coyle', 'c3.start', 'c3.attack', 'c4.road']) expect(RIDES[id]?.grade).toBeUndefined()
  })

  it('draws the road the way the grade goes, and a flat ride level (never made-up hills)', () => {
    const w = valleyWorld(7)
    const hill = rideRoad('climb', w, 1000)
    expect(shapeSlope(hill, 1000)).toBeGreaterThan(0.05)
    expect(hill.height(1015)).toBeGreaterThan(hill.height(1000))
    const lane = rideRoad('descents', w, DIP_EVERY_M * 4 + DIP_DOWN_M / 2)
    expect(shapeSlope(lane, DIP_EVERY_M * 4 + DIP_DOWN_M / 2)).toBeLessThan(-0.03)
    // the drawn slope always has the grade's sign, everywhere on screen
    for (const kind of ['climb', 'descents', 'rows', 'rolling'] as const) {
      for (let cam = 0; cam < 3000; cam += 137) {
        const road = rideRoad(kind, w, cam)
        for (let d = -14; d <= 18; d += 2) {
          const gr = gradeAt(kind, cam + d), sl = shapeSlope(road, cam + d)
          if (Math.abs(gr) > 0.5) expect(Math.sign(sl)).toBe(Math.sign(gr))
        }
      }
    }
    const flat = rideRoad(undefined, w, 0, [{ fromM: 400, toM: 420 }])
    for (const m of [0, 50, 410, 900]) {
      expect(flat.height(m)).toBe(0)
      expect(flat.poseGradePct(m)).toBe(0)
    }
  })

  it('goes faster the harder it is ridden, slower uphill, and spins only while pedalling', () => {
    expect(speedFor(0.9, 0)).toBeGreaterThan(speedFor(0.6, 0))
    expect(speedFor(0.9, HILL_GRADE)).toBeLessThan(speedFor(0.9, 0))
    expect(speedFor(0, 0)).toBe(0)
    expect(cadenceFor(1.3)).toBeGreaterThan(cadenceFor(0.6))
    expect(cadenceFor(0)).toBe(0)
  })
})
