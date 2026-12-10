import { describe, expect, it } from 'vitest'
import { BANNER_W, bannerSpots, CLOCK_HALF, lineupSpots, LINEUP_FINISH, LINEUP_W } from './scenes'

describe('the line-up', () => {
  it('pins the fastest under the arch and the slowest on the left, and spaces the rest by their times', () => {
    const spots = lineupSpots([9000, 9300, 12_000])
    expect(spots[0]).toBeCloseTo(LINEUP_FINISH / LINEUP_W)
    expect(spots[2]).toBeCloseTo(0.08)
    // 300 s of the 3000 between them is a tenth of the way
    expect(spots[1]).toBeCloseTo(spots[0]! - (spots[0]! - spots[2]!) * 0.1)
    expect(lineupSpots([9000])).toEqual([LINEUP_FINISH / LINEUP_W])
    expect(lineupSpots([])).toEqual([])
  })

  it('spreads a dead heat evenly', () => {
    const spots = lineupSpots([9000, 9000, 9000])
    expect(spots[0]! - spots[1]!).toBeCloseTo(spots[1]! - spots[2]!)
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
