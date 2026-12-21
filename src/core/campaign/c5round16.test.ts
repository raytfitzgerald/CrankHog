// Chapter 5, after the sixteenth round of playtests: Gristle never settles, rests or is put down on the door guard's
// dropped hat or on the tile straight under it, where his head would come up into it and he'd look to be wearing it.
// He may still walk across both.
import { describe, expect, it } from 'vitest'
import { holds, MAPS, tileAt, underHat } from './world'
import { DOORGUARD_SEATS } from './world/chapter5'

const town = MAPS['bramblecross.town']!
const shown = (flags: readonly string[]) => (town.decor ?? []).filter((d) => holds(new Set(flags), d.when))

describe('Gristle and the dropped hat', () => {
  it('the hat’s tile and the one under it are kept, for every seat', () => {
    for (const x of DOORGUARD_SEATS) {
      const decor = shown(['c5', 'c5.doorguard.left', `c5.doorguard.seat.${x}`])
      expect(underHat(decor, x, 6)).toBe(true)
      expect(underHat(decor, x, 7)).toBe(true)
      // (not above it, not two below, not beside)
      for (const [nx, ny] of [[x, 5], [x, 8], [x - 1, 6], [x + 1, 6], [x - 1, 7], [x + 1, 7]] as const) expect(underHat(decor, nx, ny)).toBe(false)
    }
  })
  it('an old save’s hat at 11,6 is kept the same way', () => {
    const decor = shown(['c5', 'c5.doorguard.left'])
    expect(underHat(decor, 11, 6)).toBe(true)
    expect(underHat(decor, 11, 7)).toBe(true)
  })
  it('nothing is kept with no hat shown: before the fight and in the morning', () => {
    for (const x of DOORGUARD_SEATS) {
      expect(underHat(shown(['c5']), x, 7)).toBe(false)
      expect(underHat(shown(['c5', 'c5.doorguard.left', `c5.doorguard.seat.${x}`, 'c5.done']), x, 7)).toBe(false)
    }
  })
  it('he can still walk across: both tiles are ground, and the hat never blocks', () => {
    for (const x of DOORGUARD_SEATS) {
      expect(tileAt(town, x, 6)?.walk).toBe(true)
      expect(tileAt(town, x, 7)?.walk).toBe(true)
    }
    expect((town.decor ?? []).filter((d) => d.who === 'hat.dropped').every((d) => !d.block)).toBe(true)
  })
  it('there is always somewhere near to rest instead', () => {
    for (const x of DOORGUARD_SEATS) {
      const decor = shown(['c5', 'c5.doorguard.left', `c5.doorguard.seat.${x}`])
      const near = [[x - 1, 7], [x + 1, 7], [x, 8]].filter(([nx, ny]) => tileAt(town, nx!, ny!)?.walk && !underHat(decor, nx!, ny!))
      expect(near.length).toBeGreaterThan(0)
    }
  })
})
