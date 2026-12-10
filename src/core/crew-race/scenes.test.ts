import { describe, expect, it } from 'vitest'
import { syntheticRoute } from '../routes/synthetic'
import { BANNER_W, bannerSpots, cameraWindow, CLOCK_HALF, courseHeights, distanceAt, lineupScale, lineupSpots, LINEUP_FINISH, LINEUP_W, roadWindow, timeAt } from './scenes'

const timeline = [
  { distM: 0, s: 0 },
  { distM: 10_000, s: 1000 },
  { distM: 15_000, s: 2000 },
  { distM: 25_000, s: 3000 },
]

describe('running the race', () => {
  it('stretches the course’s rhythm to each rider’s time, and back', () => {
    expect(distanceAt(timeline, 3000, 1000)).toBe(10_000)
    // twice as slow: halfway through the climb at the model's 2000 s mark... at 3000 s
    expect(distanceAt(timeline, 6000, 3000)).toBeCloseTo(12_500)
    expect(distanceAt(timeline, 3000, 9999)).toBe(25_000)
    expect(timeAt(timeline, 6000, 12_500)).toBeCloseTo(3000)
  })

  it('keeps the camera on the leaders, never before the start or long past the finish', () => {
    const early = cameraWindow(90_000, 0)
    expect(early.from).toBeLessThan(0)
    expect(early.to - early.from).toBeCloseTo(18_000)
    const mid = cameraWindow(90_000, 45_000)
    expect(mid.from).toBeLessThan(45_000)
    expect(mid.to).toBeGreaterThan(45_000)
    expect(cameraWindow(90_000, 90_000).to).toBeLessThan(90_000 + 18_000 * 0.2)
  })

  it('samples the course’s heights and draws a window of it on the whole course’s scale', () => {
    const route = syntheticRoute({ segments: [{ kind: 'flat', lengthM: 5000 }, { kind: 'climb', lengthM: 5000, gradePct: 4 }], spacingM: 25 })
    const h = courseHeights(route.profile)
    expect(h.span).toBeGreaterThanOrEqual(120)
    const w = roadWindow(h, 4000, 10_000)
    expect(w.xAt(4000)).toBe(0)
    // up the climb is up the screen
    expect(w.roadY(9500)).toBeLessThan(w.roadY(4500))
  })
})

describe('the line-up', () => {
  it('stands the fastest under the arch and the slowest on the left', () => {
    const spots = lineupSpots([9000, 9600, 12_000])
    expect(spots[0]!.x).toBeCloseTo(LINEUP_FINISH / LINEUP_W)
    expect(spots[2]!.x).toBeCloseTo(0.07)
    expect(spots.every((s) => s.row === 0)).toBe(true)
  })

  it('steps riders too close to share a spot back a row, the faster keeping the front', () => {
    const spots = lineupSpots([9000, 9010, 9020, 12_000])
    expect(spots[0]!.row).toBe(0)
    expect(spots[1]!.row).toBe(1)
    expect(spots[2]!.row).toBe(2)
  })

  it('fits last Monday’s places on the same scale', () => {
    const xOf = lineupScale([9000, 12_000, 13_000])
    expect(xOf(13_000)).toBeCloseTo(0.07)
    expect(lineupSpots([9000, 12_000], [13_000])[1]!.x).toBeCloseTo(xOf(12_000))
  })
})

describe('the banner', () => {
  it('spreads the crew across it, and leaves the clock’s room free', () => {
    expect(bannerSpots(1)).toEqual([BANNER_W / 2])
    const spots = bannerSpots(5, true)
    expect(spots).toHaveLength(5)
    expect(spots.every((x) => Math.abs(x - BANNER_W / 2) > CLOCK_HALF)).toBe(true)
    expect(bannerSpots(30)).toHaveLength(12)
  })
})
