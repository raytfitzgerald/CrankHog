import { describe, expect, it } from 'vitest'
import { Sandwalk, SANDWALK_FROM_M, SANDWALK_TO_M } from './sandwalk'

/** Rides from `from` to `to` at 9 m/s with this cadence each second; how it ended, and the nearest it came. */
function ride(cadence: (s: number) => number | null, o: { from?: number; to?: number; walk?: Sandwalk; s0?: number } = {}) {
  const walk = o.walk ?? new Sandwalk()
  let made = 0
  let nearest = 0
  const states = new Set<string>()
  for (let m = o.from ?? SANDWALK_FROM_M - 300, s = o.s0 ?? 1000; m < (o.to ?? SANDWALK_TO_M + 300); m += 9, s++) {
    if (walk.update(m, s, cadence(s))) made++
    nearest = Math.max(nearest, walk.near)
    states.add(walk.state)
  }
  return { made, nearest, states, walk }
}
/** Legs as they are: a little wander round a steady 88. */
const steady = (s: number) => 88 + 2.5 * Math.sin(s * 1.7) + 1.5 * Math.sin(s * 0.37)
/** 74 to 92 and back every few seconds, never quite the same. */
const uneven = (s: number) => (Math.floor(s / (4 + (Math.floor(s / 23) % 3))) % 2 ? 92 : 74) + Math.sin(s * 1.3)

describe('the sandwalk', () => {
  it('is made by crossing the dunes with no beat in the legs, once a crossing', () => {
    const r = ride(uneven)
    expect(r.made).toBe(1)
    expect(r.nearest).toBeLessThan(0.3)
    // and again the next lap round
    expect(ride(uneven, { walk: r.walk, from: 0, s0: 5000 }).made).toBe(1)
  })

  it('isn’t made with steady legs: it comes in under a minute, and the next lap is a new try', () => {
    const r = ride(steady)
    expect(r.made).toBe(0)
    expect(r.states.has('caught')).toBe(true)
    expect(ride(uneven, { walk: r.walk, from: 0, s0: 5000 }).made).toBe(1)
  })

  it('forgives half a minute of steady riding, not most of the way across', () => {
    expect(ride((s) => (s > 1150 && s < 1180 ? steady(s) : uneven(s))).made).toBe(1)
    expect(ride((s) => (s > 1150 ? steady(s) : uneven(s))).made).toBe(0)
  })

  it('takes stops as part of the walk, but not rolling across, nor a ride with no cadence', () => {
    expect(ride((s) => (s % 12 < 4 ? 0 : 80)).made).toBe(1)
    expect(ride(() => 0).made).toBe(0)
    expect(ride((s) => (s % 40 < 4 ? 70 : 0)).made).toBe(0)
    expect(ride(() => null).made).toBe(0)
  })

  it('takes the whole crossing: not a ride that begins in the dunes, or a jump over them', () => {
    expect(ride(uneven, { from: SANDWALK_FROM_M + 400 }).made).toBe(0)
    expect(ride(uneven, { to: SANDWALK_TO_M - 200 }).made).toBe(0)
    const walk = new Sandwalk()
    walk.update(SANDWALK_FROM_M - 5, 1, 80)
    expect(walk.update(SANDWALK_TO_M + 5, 2, 80)).toBe(false)
  })

  it('stands still while the ride is paused', () => {
    const { walk } = ride(uneven, { to: SANDWALK_FROM_M + 900 })
    const near = walk.near
    for (let i = 0; i < 600; i++) walk.update(SANDWALK_FROM_M + 900, 1134, 0)
    expect(walk.near).toBe(near)
    expect(walk.state).toBe('crossing')
  })
})
