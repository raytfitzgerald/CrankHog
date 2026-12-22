// Round 20 of the pokeHog playtest: the story rides' road ahead stops at the ride's end, the words under it never put
// a sign on nothing, the haul's hills say something over the next mile, riders on Loin's wheel go up the road when he
// rides too easy, and Coyle's goodbye comes down soon after he's gone.
import { describe, expect, it } from 'vitest'
import { elevationAt, HILL_GRADE, riseWords, roadAheadOf, ROLLING, wheelDrift } from './world/ride-road'
import { RIDES } from './world/rides'

const MILE = 1609.344

describe('round 20: the story rides', () => {
  it('stops the road ahead at the end of the ride: level past the top of the hill', () => {
    const pts = roadAheadOf('climb', 500, 2 * MILE, MILE / 20, 500 + 1000)
    const last = pts[pts.length - 1]!
    expect(last.ele).toBeCloseTo((HILL_GRADE / 100) * 1000, 3)
    for (const p of pts) if (p.d > 1000 + MILE / 20) expect(p.g).toBe(0)
    // and with the ride going on past the span, the whole climb is there (to the hill's own top, round 21)
    const open = roadAheadOf('climb', 0, 1500, 100)
    expect(open[open.length - 1]!.ele).toBeCloseTo(90, 3)
  })

  it('words the rise without a sign on nothing, and to the top when the ride ends first', () => {
    expect(riseWords(-0.02, true, null)).toBe('Level for 2 mi')
    expect(riseWords(0.1, false, null)).toBe('Level for 2 km')
    expect(riseWords(-12, false, null)).toBe('\u221212 m in 2 km')
    expect(riseWords(108.9, true, 'top')).toBe('+357 ft to the top')
    expect(riseWords(0, true, 'finish')).toBe('Level to the finish')
    for (const w of [riseWords(-0.4, true, null), riseWords(-0.4, false, 'top')]) expect(w).not.toMatch(/[\u2212-]0\b/)
  })

  it('rolls the haul over a length no mile or kilometre divides, so the next mile says something', () => {
    const period = ROLLING.reduce((t, l) => t + l.m, 0)
    for (const span of [1000, 2000, MILE, 2 * MILE]) expect(Math.abs(span / period - Math.round(span / period))).toBeGreaterThan(0.15)
    let most = 0
    for (let m = 0; m < period; m += 25) most = Math.max(most, Math.abs(elevationAt('rolling', m + MILE) - elevationAt('rolling', m)))
    // a whole mile ahead somewhere climbs or drops a good few metres, never 0.0 % all ride
    expect((most / MILE) * 100).toBeGreaterThan(0.3)
  })

  it('takes the riders on his wheel up the road when the hill is ridden too easy, and keeps them there in the band', () => {
    const hill = RIDES['c3.hill']!
    expect(wheelDrift(0.9, hill.low, hill.high)).toEqual({ ahead: 0, back: 0 })
    const easy = wheelDrift(0.4, hill.low, hill.high)
    expect(easy.ahead).toBe(1)
    const hard = wheelDrift(1.2, hill.low, hill.high)
    expect(hard.ahead).toBe(0)
    expect(hard.back).toBeGreaterThan(0)
    // a little under: since round 21 a pass is all or nothing (passTarget keeps it from hovering), never halfway
    expect([0, 1]).toContain(wheelDrift(0.8, hill.low, hill.high).ahead)
  })

  it('takes Coyle\u2019s goodbye down within about 20 s of the hour\u2019s ride', () => {
    const road = RIDES['c4.road']!
    const bye = road.lines.find((l) => l.text.includes('Bye, Coyle'))!
    expect(bye.until).toBeDefined()
    expect((bye.until! - bye.at) * road.minutes * 60).toBeLessThanOrEqual(20)
  })

  it('writes no em dash in any ride', () => {
    for (const r of Object.values(RIDES)) {
      for (const t of [r.title, r.brief, r.goodLine.text, ...r.lines.map((l) => l.text)]) expect(t).not.toContain('\u2014')
    }
  })
})
