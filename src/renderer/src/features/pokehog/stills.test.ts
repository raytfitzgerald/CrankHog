import { describe, expect, it } from 'vitest'
import { SCRIPTS } from '@core/campaign'
import { STILL_IDS } from './art/stills'

// The night's pictures are looked up by id from chapter 4's script: the ids are kept as they are, in this order.
const IDS = [
  'c4.barn', 'c4.stool', 'c4.tusker', 'c4.hook', 'c4.gloves', 'c4.marjoram', 'c4.tub', 'c4.hester', 'c4.lamp', 'c4.plough',
  'c4.river', 'c4.river.after', 'c4.iron', 'c4.handkerchief', 'c4.sunrise', 'c4.crate',
]

describe('the stills', () => {
  it('keeps every id', () => {
    expect([...STILL_IDS]).toEqual(IDS)
  })

  it('has a picture for every still the story puts up', () => {
    const used = new Set<string>()
    const walk = (x: unknown): void => {
      if (Array.isArray(x)) x.forEach(walk)
      else if (x && typeof x === 'object') {
        const still = (x as { still?: unknown }).still
        if (typeof still === 'string') used.add(still)
        Object.values(x).forEach(walk)
      }
    }
    walk(SCRIPTS)
    // the night is acted out on the stage now (art/night-stage.ts): Hester's picture is the one still left, since
    // she's a child and never on the stage
    expect([...used]).toEqual(['c4.hester'])
    for (const id of used) expect(STILL_IDS).toContain(id)
  })
})
