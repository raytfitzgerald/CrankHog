// Chapter 5, after the sixteenth round of playtests: Gristle was never to be seen wearing the door guard's dropped hat.
// Since round 18 that needs no rule of his own: the hat is in the way (nobody stands on it) and drawn tucked up against
// the wall above its tile, out of reach of any head on the tile below, so the tile below is as good as any other.
import { describe, expect, it } from 'vitest'
import { holds, MAPS, tileAt } from './world'
import { DOORGUARD_SEATS } from './world/chapter5'

const town = MAPS['bramblecross.town']!
const shown = (flags: readonly string[]) => (town.decor ?? []).filter((d) => holds(new Set(flags), d.when))
const hatAt = (decor: ReturnType<typeof shown>, x: number, y: number) => decor.some((d) => d.who === 'hat.dropped' && d.block && d.x === x && d.y === y)

describe('Gristle and the dropped hat', () => {
  it('the hat’s own tile is in the way at every seat, and only that one', () => {
    for (const x of DOORGUARD_SEATS) {
      const decor = shown(['c5', 'c5.doorguard.left', `c5.doorguard.seat.${x}`])
      expect(hatAt(decor, x, 6)).toBe(true)
      for (const [nx, ny] of [[x, 7], [x - 1, 6], [x + 1, 6]] as const) expect(hatAt(decor, nx, ny)).toBe(false)
    }
  })
  it('an old save’s hat at 11,6 is in the way the same way', () => {
    expect(hatAt(shown(['c5', 'c5.doorguard.left']), 11, 6)).toBe(true)
  })
  it('nothing is in the way with no hat shown: before the fight and in the morning', () => {
    for (const x of DOORGUARD_SEATS) {
      expect(hatAt(shown(['c5']), x, 6)).toBe(false)
      expect(hatAt(shown(['c5', 'c5.doorguard.left', `c5.doorguard.seat.${x}`, 'c5.done']), x, 6)).toBe(false)
    }
  })
  it('the tile under it is ground anyone can stand on', () => {
    for (const x of DOORGUARD_SEATS) expect(tileAt(town, x, 7)?.walk).toBe(true)
  })
})
