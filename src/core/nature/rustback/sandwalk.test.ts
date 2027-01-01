import { describe, expect, it } from 'vitest'
import { Sandwalk, SANDWALK_FROM_M, SANDWALK_TO_M, type SandwalkState } from './sandwalk'

/** Rides from `from` to `to` at 9 m/s with this cadence each second: each state it went through, and when in the ride. */
function ride(cadence: (s: number) => number | null, o: { from?: number; to?: number; walk?: Sandwalk; mps?: number } = {}) {
  const walk = o.walk ?? new Sandwalk()
  const went: { state: SandwalkState; s: number }[] = []
  const near: number[] = []
  for (let m = o.from ?? SANDWALK_FROM_M - 300, s = 0; m < (o.to ?? SANDWALK_TO_M + 600); m += o.mps ?? 9, s++) {
    walk.update(m, 1000 + s, cadence(s))
    near.push(walk.near)
    if (went.at(-1)?.state !== walk.state) went.push({ state: walk.state, s })
  }
  return { went, near, walk, states: went.map((w) => w.state), at: (state: SandwalkState) => went.find((w) => w.state === state)?.s ?? NaN }
}
/** Legs as they are: a little wander round a steady 88. */
const steady = (s: number) => 88 + 2.5 * Math.sin(s * 1.7) + 1.5 * Math.sin(s * 0.37)
/** 74 to 92 and back every few seconds, never quite the same. */
const uneven = (s: number) => (Math.floor(s / (4 + (Math.floor(s / 23) % 3))) % 2 ? 92 : 74) + Math.sin(s * 1.3)
const DUNES = SANDWALK_FROM_M

describe('the sandwalk', () => {
  it('is a minute straight with no beat in the legs: it comes, carries them, sets them down, once a lap', () => {
    const r = ride(uneven, { from: DUNES })
    expect(r.states).toEqual(['away', 'crossing', 'riding', 'landing', 'ridden', 'away'])
    expect(r.at('riding') - r.at('crossing')).toBeGreaterThan(55)
    expect(r.at('riding') - r.at('crossing')).toBeLessThan(70)
    // and again the next lap round
    expect(ride(uneven, { walk: r.walk, from: 0 }).states).toContain('riding')
  })

  it('takes a minute from anywhere in the dunes, whatever came before it', () => {
    expect(ride(uneven, { from: DUNES + 1700 }).states).toContain('riding')
    const late = ride((s) => (s < 35 ? steady(s) : uneven(s)), { from: DUNES })
    expect(late.at('riding')).toBeGreaterThan(35 + 55)
    expect(late.at('riding')).toBeLessThan(35 + 66)
  })

  it('starts again when the beat comes back', () => {
    // forty seconds of it, half a minute steady, then a minute
    const r = ride((s) => (s < 40 || s >= 70 ? uneven(s) : steady(s)), { from: DUNES })
    expect(r.at('riding')).toBeGreaterThan(70 + 45)
    expect(ride((s) => (s % 70 < 36 ? uneven(s) : steady(s)), { from: DUNES }).states).not.toContain('riding')
  })

  it('draws it in as they walk', () => {
    const { near, at } = ride(uneven, { from: DUNES })
    expect(near[at('riding') - 40]).toBeLessThan(0.5)
    expect(near[at('riding') - 3]).toBeGreaterThan(0.9)
  })

  it('hunts steady legs instead, and is out again for another try while there are dunes left', () => {
    const r = ride(steady)
    expect(r.states.slice(0, 4)).toEqual(['away', 'crossing', 'caught', 'crossing'])
    expect(r.states).not.toContain('riding')
    expect(r.at('caught') - r.at('crossing')).toBeGreaterThan(45)
    const caught = r.at('caught')
    expect(ride((s) => (s < caught ? steady(s) : uneven(s))).states).toContain('riding')
  })

  it('takes stops as part of the walk, but not rolling across, nor a ride with no cadence', () => {
    expect(ride((s) => (s % 12 < 4 ? 0 : 80)).states).toContain('riding')
    for (const none of [() => 0, (s: number) => (s % 40 < 4 ? 70 : 0), () => null]) expect(ride(none).states).not.toContain('riding')
  })

  it('is over soon after the sand is, begun at the last of it', () => {
    const r = ride(uneven, { from: SANDWALK_TO_M - 9 * 66 })
    expect(r.at('landing') - r.at('riding')).toBeLessThan(30)
    expect(r.states).toContain('ridden')
  })

  it('stands still while the ride is paused, and lets go over a jump', () => {
    const { walk } = ride(uneven, { from: DUNES, to: DUNES + 270 })
    const { near } = walk
    for (let i = 0; i < 600; i++) walk.update(DUNES + 270, 1029, 0)
    expect(walk).toMatchObject({ near, state: 'crossing' })
    walk.update(2000, 1030, 80)
    expect(walk).toMatchObject({ near: 0, state: 'away' })
  })
})
