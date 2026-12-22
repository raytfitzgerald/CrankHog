// Round 21: riders on Loin's wheel never park in his outline at any steady power (a pass is a move, out in the far
// lane, never a place), the long hill has a top of its own so a slow ride ends short of it and says so, and the
// haul's late easy line and the hill's are honest.
import { describe, expect, it } from 'vitest'
import {
  elevationAt, gradeAt, HILL_GRADE, HILL_TOP_M, PASS_S, passPlace, passTarget, RIDE_X, RIDER_BOX_W, riseWords, speedFor, stepPass,
} from './world/ride-road'
import { RIDES } from './world/rides'

/** Whether a rider at grid x overlaps Loin's box. */
const onLoin = (x: number) => x < RIDE_X.loin + RIDER_BOX_W && x + RIDER_BOX_W > RIDE_X.loin

/** Rides `secs` real seconds at a steady half-minute mean, from on the wheel (or up the road), as the game steps it. */
function settle(mean: number, low: number, from: 0 | 1 = 0, secs = 60): number {
  let to: 0 | 1 = from, p: number = from
  for (let t = 0; t < secs; t += 1 / 60) {
    to = passTarget(to, mean, low)
    p = stepPass(p, to, 1 / 60)
  }
  return p
}

describe('round 21: the wheel riders and the hill', () => {
  it('never leaves a wheel rider in Loin\u2019s outline at any steady power, on the hill or the haul', () => {
    for (const id of ['c3.hill', 'c1.haul']) {
      const ride = RIDES[id]!
      for (let share = 0.2; share <= 1.5; share += 0.005) {
        for (const from of [0, 1] as const) {
          const p = settle(share, ride.low, from)
          expect([0, 1]).toContain(p)
          for (const [a, b] of [[RIDE_X.wheel, RIDE_X.up], [RIDE_X.alsoWheel, RIDE_X.alsoUp]] as const) {
            const at = passPlace(p, a, b)
            expect(onLoin(at.x)).toBe(false)
          }
        }
      }
    }
  })

  it('passes only out in the far lane, and quickly', () => {
    for (let p = 0; p <= 1; p += 0.001) {
      for (const [a, b] of [[RIDE_X.wheel, RIDE_X.up], [RIDE_X.alsoWheel, RIDE_X.alsoUp]] as const) {
        const at = passPlace(p, a, b)
        // anywhere near Loin, fully in the far lane
        if (onLoin(at.x)) expect(at.lane).toBe(0.5)
        // out of the far lane, only at either end
        if (at.lane !== 0.5) expect([a, b]).toContain(at.x)
      }
    }
    expect(PASS_S).toBeLessThanOrEqual(4)
  })

  it('holds a power at the band\u2019s edge where it was, rather than halfway', () => {
    const hill = RIDES['c3.hill']!
    // 83 %: just under the 85 % band, inside the pass's give: stays on the wheel, or up the road if already there
    expect(settle(0.835, hill.low, 0)).toBe(0)
    expect(settle(0.835, hill.low, 1)).toBe(1)
    expect(settle(0.8, hill.low, 0)).toBe(1)
    expect(settle(0.86, hill.low, 1)).toBe(0)
  })

  it('gives the long hill a top that the band reaches in its eight minutes, and a slow ride doesn\u2019t', () => {
    const hill = RIDES['c3.hill']!
    expect(speedFor(hill.low, HILL_GRADE) * hill.minutes * 60).toBeGreaterThanOrEqual(HILL_TOP_M - 1)
    expect(speedFor(0.4, HILL_GRADE) * hill.minutes * 60).toBeLessThan(HILL_TOP_M * 0.6)
    expect(gradeAt('climb', HILL_TOP_M - 30)).toBeCloseTo(HILL_GRADE, 5)
    expect(gradeAt('climb', HILL_TOP_M + 30)).toBe(0)
    expect(elevationAt('climb', HILL_TOP_M + 500)).toBeCloseTo((HILL_GRADE / 100) * HILL_TOP_M, 5)
    // and the card never says "Level" at the top of a hill
    expect(riseWords(0.1, true, 'top')).toBe('The top')
    expect(riseWords(0.1, true, 'top')).not.toContain('Level')
  })

  it('has Barnaby say he\u2019s waiting at the top when the hill is ridden too easy', () => {
    const line = RIDES['c3.hill']!.lines.find((l) => l.when === 'easy' && l.who === 'barnaby')
    expect(line?.text).toContain('top')
    for (const r of Object.values(RIDES)) for (const l of r.lines) expect(l.text).not.toContain('\u2014')
  })
})
