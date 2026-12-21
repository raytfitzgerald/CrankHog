// Chapter 5, after the seventeenth round of playtests: Continue never puts Gristle down on a door. (Round 17's rules
// for walking round the dropped hat, roundHat and offHatFirst, went in round 18, when the hat came to be in the way.)
import { describe, expect, it } from 'vitest'
import { MAPS, tileAt } from './world'

const town = MAPS['bramblecross.town']!

describe('Gristle on Continue', () => {
  it('the doors in the town wall are warps: never somewhere to put him down on Continue', () => {
    for (const [x, y] of [[13, 5], [29, 5]] as const) {
      expect(town.warps.some((w) => w.x === x && w.y === y)).toBe(true)
      // (the tile between Loin, two below facing away, and the door is ground: he's put down there or to a side)
      expect(tileAt(town, x, y + 1)?.walk).toBe(true)
    }
  })
})
