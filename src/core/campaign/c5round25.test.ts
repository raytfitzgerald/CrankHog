// Round 25: the iron is two acts, the walk in under the line that tells it and the press after it; and the morning
// agrees with the night: the tub the riders kicked over and dragged out lies on its side by the barn wall, left of the
// door, and the dead rider's bike lies by the hedge on the left, where it went down on the stage.
import { describe, expect, it } from 'vitest'
import { MAPS, SCRIPTS } from '.'

const yard = MAPS['lowfield.yard']

describe('round 25: the iron in two acts', () => {
  it('plays iron.walk before the grey-light line and iron after it', () => {
    const steps = SCRIPTS['c4.night.iron'] ?? []
    const at = (pred: (s: object) => boolean): number => steps.findIndex((s) => pred(s as object))
    const walk = at((s) => (s as { act?: string }).act === 'iron.walk')
    const grey = at((s) => /^In the grey light/.test((s as { narrate?: string }).narrate ?? ''))
    const press = at((s) => (s as { act?: string }).act === 'iron')
    const mark = at((s) => /^The Hogfather\u2019s mark/.test((s as { narrate?: string }).narrate ?? ''))
    expect(walk).toBeGreaterThan(0)
    expect(grey).toBe(walk + 1)
    expect(press).toBe(grey + 1)
    // (round 26: the press's own line and the aftermath come between)
    expect(mark).toBeGreaterThan(press + 1)
  })
})

describe('round 25: the morning matches the night', () => {
  it('lays the tipped tub at 3,7, left of the barn door, and the dead rider\u2019s bike at 7,13 on the left', () => {
    const tub = yard?.decor?.find((d) => d.who === 'tubtipped')
    expect(tub).toMatchObject({ x: 3, y: 7 })
    const bike = yard?.decor?.find((d) => d.who === 'bike.rider.down')
    expect(bike).toMatchObject({ x: 7, y: 13 })
    expect(bike?.x ?? 99).toBeLessThan(10)
    // nothing left at the old spot on the right
    expect(yard?.things?.some((t) => t.x === 21 && t.y === 13)).toBe(false)
    expect(yard?.things?.some((t) => t.x === 7 && t.y === 13)).toBe(true)
    expect(yard?.things?.some((t) => t.x === 3 && t.y === 7)).toBe(true)
  })

  it('says the tub was dragged out and left by the wall, and names nobody for it', () => {
    const line = JSON.stringify(SCRIPTS['c4.tub'])
    expect(line).toMatch(/dragged it out/)
    expect(line).not.toMatch(/Coyle/)
  })

  it('keeps em dashes out of every changed line', () => {
    for (const id of ['c4.night.iron', 'c4.tub', 'c4.riderbike']) expect(JSON.stringify(SCRIPTS[id])).not.toMatch(/\u2014/)
  })
})
