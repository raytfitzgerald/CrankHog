import { describe, expect, it } from 'vitest'
import {
  americanFromDecimal,
  americanFromProb,
  decimalFromAmerican,
  fastestOdds,
  formatOdds,
  h2hOdds,
  lineMenu,
  lineStepS,
  normCdf,
  OFFER_MIN_PROB,
  parlayOdds,
  probAhead,
  probFastest,
  probFromAmerican,
  probUnder,
  profit,
} from './odds'
import type { Line } from './types'

const line = (userId: string, centerS: number, sigmaS: number): Line => ({ userId, centerS, sigmaS })
// 3:02 predicted, give or take 10:36
const ray = line('ray', 3 * 3600 + 2 * 60, 10 * 60 + 36)

describe('the normal curve', () => {
  it('matches known values to well under 1e-7', () => {
    // from 0.5·erfc(−z/√2) in double precision
    const known: [number, number][] = [
      [0, 0.5],
      [1, 0.8413447460685429],
      [-1, 0.15865525393145705],
      [1.96, 0.9750021048517795],
      [-2, 0.022750131948179216],
      [3, 0.9986501019683699],
      [-5, 2.866515718791945e-7],
      [-8, 6.22096057427182e-16],
    ]
    for (const [z, p] of known) expect(Math.abs(normCdf(z) - p)).toBeLessThan(1e-9)
    expect(normCdf(-8) / 6.22096057427182e-16).toBeCloseTo(1, 6)
    expect([normCdf(-40), normCdf(40)]).toEqual([0, 1])
  })

  it('puts a line at the centre at evens, and a sigma under at about 16 %', () => {
    expect(probUnder(ray, ray.centerS)).toBe(0.5)
    expect(probUnder(ray, ray.centerS - ray.sigmaS)).toBeCloseTo(0.158655, 6)
  })

  it('makes a head-to-head the same seen from either side', () => {
    const a = line('a', 100, 3)
    const b = line('b', 104, 4)
    // the gap is 4 s with a spread of 5 s
    expect(probAhead(a, b)).toBeCloseTo(0.7881446014166034, 12)
    expect(probAhead(a, b) + probAhead(b, a)).toBeCloseTo(1, 12)
    expect(probAhead(a, line('twin', 100, 3))).toBe(0.5)
  })

  it('takes a line with no spread as certain', () => {
    const sure = line('sure', 600, 0)
    expect([probUnder(sure, 599), probUnder(sure, 600), probUnder(sure, 601)]).toEqual([0, 0.5, 1])
  })
})

describe('the fastest bike split', () => {
  const crew = [line('ray', 3 * 3600, 600), line('jack', 3 * 3600 + 300, 400), line('kim', 3 * 3600 - 120, 900)]

  it('gives chances that add up to 1, the quickest rider the likeliest', () => {
    const p = crew.map((l) => probFastest(crew, l.userId))
    expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12)
    expect(p[2]).toBeGreaterThan(p[0]!)
    expect(p[0]).toBeGreaterThan(p[1]!)
  })

  it('agrees with the head-to-head when there are two, and splits twins evenly', () => {
    const two = crew.slice(0, 2)
    expect(probFastest(two, 'ray')).toBeCloseTo(probAhead(two[0]!, two[1]!), 6)
    const twins = [line('a', 3600, 120), line('b', 3600, 120), line('c', 3600, 120)]
    for (const t of twins) expect(probFastest(twins, t.userId)).toBeCloseTo(1 / 3, 9)
  })

  it('is sure of a rider alone, and nothing for one not in it', () => {
    expect(probFastest([ray], 'ray')).toBe(1)
    expect(probFastest(crew, 'nobody')).toBe(0)
  })

  it('offers the favourite first and leaves out the long shots', () => {
    const odds = fastestOdds([...crew, line('slow', 4 * 3600, 300)])
    expect(odds.map((o) => o.userId)).toEqual(['kim', 'ray', 'jack'])
    expect(odds[0]!.odds).toBeLessThan(odds[1]!.odds)
    expect(fastestOdds([ray])).toEqual([])
  })
})

describe('American odds', () => {
  it('turns chances into fair odds, rounded to 5s', () => {
    expect(americanFromProb(0.5)).toBe(100)
    expect(americanFromProb(0.4255)).toBe(135)
    expect(americanFromProb(0.5745)).toBe(-135)
    // +143.9 and −138.1 round to the nearest 5
    expect(americanFromProb(0.41)).toBe(145)
    expect(americanFromProb(0.58)).toBe(-140)
    // just over evens is even money, never −100
    expect(americanFromProb(0.501)).toBe(100)
  })

  it('caps the odds at 5000 either way', () => {
    expect([americanFromProb(0.001), americanFromProb(0.999), americanFromProb(0), americanFromProb(1)]).toEqual([5000, -5000, 5000, -5000])
  })

  it('goes to decimal odds and back', () => {
    expect(decimalFromAmerican(135)).toBe(2.35)
    expect(decimalFromAmerican(-200)).toBe(1.5)
    expect([americanFromDecimal(2.5), americanFromDecimal(1.5), americanFromDecimal(2)]).toEqual([150, -200, 100])
    for (const o of [100, 135, 250, 5000, -140, -500, -5000, 303, -117]) expect(americanFromDecimal(decimalFromAmerican(o))).toBe(o)
  })

  it('reads the chance back out of the odds', () => {
    expect([probFromAmerican(100), probFromAmerican(-300), probFromAmerican(300)]).toEqual([0.5, 0.75, 0.25])
    expect(probFromAmerican(americanFromProb(0.4255))).toBeCloseTo(0.4255, 3)
  })

  it('pays a winning stake to the cent', () => {
    expect(profit(10, 135)).toBe(13.5)
    expect(profit(10, -140)).toBe(7.14)
    expect(profit(25, 100)).toBe(25)
  })

  it('multiplies a parlay', () => {
    expect(parlayOdds([100, 100])).toBe(300)
    // 2.35 × 1.714… = 4.0286
    expect(parlayOdds([135, -140])).toBe(303)
    expect(parlayOdds([-200, -200])).toBe(125)
  })

  it('writes odds with a real minus sign', () => {
    expect([formatOdds(135), formatOdds(-140), formatOdds(100), formatOdds(-100)]).toEqual(['+135', '−140', '+100', '+100'])
  })
})

describe('the over/under lines', () => {
  it('spaces lines by how long the race is', () => {
    expect([lineStepS(52 * 60), lineStepS(3599), lineStepS(3600), lineStepS(7199), lineStepS(7200), lineStepS(5 * 3600)]).toEqual([60, 60, 120, 120, 300, 300])
  })

  it('rounds a 3:02 prediction to a 3:00 main line, the under a little underdog', () => {
    const menu = lineMenu(ray)
    expect(menu.main).toEqual({ lineS: 3 * 3600, under: 135, over: -135 })
    expect(menu.more.length).toBeGreaterThan(0)
    const marks = menu.more.map((o) => o.lineS)
    expect(marks).toEqual([...marks].sort((a, b) => a - b))
    expect(marks).not.toContain(3 * 3600)
    for (const o of menu.more) {
      expect(o.lineS % 300).toBe(0)
      expect(Math.abs(o.lineS - ray.centerS)).toBeLessThanOrEqual(3 * ray.sigmaS)
      const p = probUnder(ray, o.lineS)
      expect(p).toBeGreaterThanOrEqual(OFFER_MIN_PROB)
      expect(p).toBeLessThanOrEqual(1 - OFFER_MIN_PROB)
    }
    // lines further down make the under longer odds
    expect(menu.more[0]!.under).toBeGreaterThan(menu.more.at(-1)!.under)
  })

  it('offers no main line when a very sure prediction sits off a step mark', () => {
    expect(lineMenu(line('sure', 3 * 3600 + 120, 30))).toEqual({ main: null, more: [] })
  })

  it('puts short races on minute marks', () => {
    const menu = lineMenu(line('sprint', 52 * 60, 120))
    expect(menu.main).toEqual({ lineS: 52 * 60, under: 100, over: 100 })
    expect(menu.more.every((o) => o.lineS % 60 === 0)).toBe(true)
    expect(menu.more.map((o) => o.lineS)).toContain(50 * 60)
  })
})

describe('head-to-heads', () => {
  it('is even between twins, and favours the faster rider', () => {
    expect(h2hOdds(line('a', 3600, 120), line('b', 3600, 120))).toEqual({ a: 100, b: 100 })
    const odds = h2hOdds(line('a', 3600, 120), line('b', 3660, 120))!
    expect(odds.a).toBeLessThan(-100)
    expect(odds.b).toBeGreaterThan(100)
  })

  it('offers nothing when one rider is all but sure to win', () => {
    expect(h2hOdds(line('a', 3600, 60), line('b', 4200, 60))).toBeNull()
  })
})
