import { describe, expect, it } from 'vitest'
import { resolveLook } from '../wardrobe'
import { alpha, hex } from '../pixel-road/color'
import { BANNER_H, BANNER_HEAD_TOP, BANNER_W, bannerPhotos, bannerSpots, CLOCK_HALF, drawCrewBanner, drawRaceStrip, lineupSpots, LINEUP_FINISH, LINEUP_W, SKYLINE_H, SKYLINE_W, stripLayout, stripSpansFrom } from './scenes'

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

  it('hangs a pointed-at rider’s name just over their helmet', () => {
    // the rider drawn over the bare stage: the first row down their middle that changed is the helmet's top
    const look = resolveLook({}, '#3d7fc4')
    const bare = drawCrewBanner([], 0)
    const one = drawCrewBanner([look], 0)
    const x = bannerSpots(1)[0]!
    let top = -1
    for (let y = 0; y < BANNER_H && top < 0; y++) for (let dx = -8; dx <= 8; dx++) if (alpha(one.get(x + dx, y)) && one.get(x + dx, y) !== bare.get(x + dx, y) && top < 0) top = y
    expect(top).toBeGreaterThan(0)
    expect(BANNER_HEAD_TOP).toBeLessThanOrEqual(top)
    expect(top - BANNER_HEAD_TOP).toBeLessThanOrEqual(3)
  })

  it('says where a secret rider’s photo head goes, over where they stand, and nobody else’s', () => {
    const plain = resolveLook({}, '#3d7fc4')
    const clav = resolveLook({ jersey: 'jersey.clav' }, '#3d7fc4')
    const spots = bannerSpots(3)
    const photos = bannerPhotos([plain, clav, plain])
    expect(photos).toHaveLength(1)
    const p = photos[0]!
    expect(Math.abs(p.x + p.w / 2 - spots[1]!)).toBeLessThan(6)
    // the chin on the neck, under where a helmet's top goes; the hair may go up over the beam, under the name
    expect(p.y + p.h).toBeGreaterThan(BANNER_HEAD_TOP + 20)
    expect(p.y).toBeGreaterThan(0)
    expect(drawCrewBanner([clav], 0, [], false, true).px.join()).not.toBe(drawCrewBanner([clav], 0).px.join())
    expect(bannerPhotos([plain])).toEqual([])
  })
})

describe('a triathlon’s day along the poster', () => {
  // a 90 km bike with two climbs, ending where it started, and a flat-ish run lower down
  const pt = (distM: number, ele: number) => ({ distM, ele, gradePct: 0, lat: 0, lon: 0 })
  const bike = Array.from({ length: 900 }, (_, i) => pt(i * 100, 165 + 30 * Math.sin((i / 900) * Math.PI * 2) ** 2 + 20 * Math.sin(i / 40)))
  const run = Array.from({ length: 211 }, (_, i) => pt(i * 100, 150 + 2 * Math.sin(i / 10)))
  const spans = stripSpansFrom({ swim: 1900, bike: 90_000, run: 21_100 })

  it('lays the legs out as the bar does, a swim never thinner than a fifth', () => {
    expect(spans.swim[1]).toBeCloseTo(0.2 / 1.2, 2)
    expect(spans.run[0]).toBeCloseTo(1 - 0.2 / 1.2, 2)
  })

  it('runs from the lake to the finish on one line, with no wall between the legs', () => {
    const { t1, t2, ys } = stripLayout(bike, run, spans)
    expect(t1).toBeGreaterThan(SKYLINE_W * 0.1)
    expect(t2).toBeGreaterThan(SKYLINE_W * 0.75)
    for (let x = t1 - 6; x < SKYLINE_W - 1; x++) expect(Math.abs(ys[x + 1]! - ys[x]!)).toBeLessThanOrEqual(3)
  })

  it('draws the lake with its buoys on the left and the finish arch on the right', () => {
    const art = drawRaceStrip(bike, run, spans, 0, [30, 60])
    const { waterY } = stripLayout(bike, run, spans)
    const at = (x: number, y: number) => art.px[y * SKYLINE_W + x]!
    // water under the swim
    expect(at(20, Math.min(SKYLINE_H - 1, waterY + 6))).not.toBe(0)
    // a buoy on it
    expect(at(9, waterY - 2)).not.toBe(0)
    // the finish arch: a whole post and the beam over it, in its own red
    const red = hex('#e0383b') >>> 0
    const post = Array.from({ length: SKYLINE_H }, (_, y) => at(SKYLINE_W - 16, y)).filter((p) => p === red)
    expect(post.length).toBeGreaterThanOrEqual(22)
  })

  it('keeps every arch whole on high ground: a summit finish, a bike that starts at its top', () => {
    const summit = Array.from({ length: 211 }, (_, i) => pt(i * 100, 150 + i * 4))
    const downhill = Array.from({ length: 900 }, (_, i) => pt(i * 100, 900 - i * 0.8))
    const art = drawRaceStrip(downhill, summit, spans, 0)
    const { t1, t2 } = stripLayout(downhill, summit, spans)
    const count = (x: number, color: string) => Array.from({ length: SKYLINE_H }, (_, y) => art.px[y * SKYLINE_W + x]!).filter((p) => p === hex(color) >>> 0).length
    // each arch's left post runs from its beam to the ground: at least the arch's height, beam included
    expect(count(t1 - 6, '#2f6fd6')).toBeGreaterThanOrEqual(22)
    expect(count(t2 - 6, '#2f6fd6')).toBeGreaterThanOrEqual(22)
    expect(count(SKYLINE_W - 16, '#e0383b')).toBeGreaterThanOrEqual(22)
  })
})
