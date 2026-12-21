// Chapter 5, after the seventeenth round of playtests: the dropped hat is only ever a preference for Gristle. Following
// Loin, he steps round it where a step as near Loin is open (roundHat), and rests off it only where a place is as near
// (offHatFirst); he's never left behind for it, and where it's the only way on he still crosses it.
import { describe, expect, it } from 'vitest'
import { holds, MAPS, offHatFirst, roundHat, tileAt, underHat } from './world'
import { DOORGUARD_SEATS } from './world/chapter5'

const town = MAPS['bramblecross.town']!
const shown = (flags: readonly string[]) => (town.decor ?? []).filter((d) => holds(new Set(flags), d.when))
const gap = (a: { x: number; y: number }, t: readonly [number, number]) => Math.abs(a.x - t[0]) + Math.abs(a.y - t[1])

describe('Gristle round the dropped hat', () => {
  it('Loin stepping off the hat sideways: Gristle goes round on his side, never up into the brim', () => {
    for (const x of DOORGUARD_SEATS) {
      const decor = shown(['c5', 'c5.doorguard.left', `c5.doorguard.seat.${x}`])
      const hat = (hx: number, hy: number) => underHat(decor, hx, hy)
      for (const dx of [-1, 1]) {
        const me = { x: x + dx, y: 6 }
        const ok = (nx: number, ny: number) => !!tileAt(town, nx, ny)?.walk && !(nx === x && ny === 6)
        if (!ok(me.x, me.y)) continue
        // (he was trailing at x,8; Loin's trail goes up through x,7)
        const to = roundHat({ x, y: 8 }, me, [x, 7], ok, hat)
        if (ok(x + dx, 8)) {
          expect(to).toEqual([x + dx, 8])
          expect(gap(me, to)).toBe(2)
        } else {
          // (nothing open on Loin's side as near: he crosses as he always could, never falling behind)
          expect(gap(me, to)).toBeLessThanOrEqual(2)
        }
      }
    }
  })
  it('a step off the trail is never further from Loin, never onto Loin, never up against him', () => {
    const hat = (x: number, y: number) => x === 12 && (y === 6 || y === 7)
    const ok = () => true
    // (on a row Loin is walking along: the only tiles as near are the trail, so he keeps to it and crosses)
    expect(roundHat({ x: 10, y: 6 }, { x: 13, y: 6 }, [11, 6], ok, hat)).toEqual([11, 6])
    expect(roundHat({ x: 11, y: 6 }, { x: 14, y: 6 }, [12, 6], ok, hat)).toEqual([12, 6])
    // (a step off the hat is taken only as near)
    const to = roundHat({ x: 12, y: 8 }, { x: 11, y: 6 }, [12, 7], ok, hat)
    expect(to).toEqual([11, 8])
    expect(roundHat({ x: 12, y: 8 }, { x: 11, y: 6 }, [12, 7], (x) => x !== 11, hat)).toEqual([12, 7])
    // (Loin's own tile never)
    expect(roundHat({ x: 12, y: 8 }, { x: 11, y: 8 }, [12, 7], (x, y) => !(x === 13 && y === 8) && !(x === 12 && y === 9), hat)).toEqual([12, 7])
    // (a step that isn't on the hat is left alone)
    expect(roundHat({ x: 9, y: 8 }, { x: 9, y: 6 }, [9, 7], ok, hat)).toEqual([9, 7])
  })
  it('resting off the hat only where it costs him nothing', () => {
    const me = { x: 9, y: 6 }
    // (as near: off the hat)
    expect(offHatFirst([[11, 7], [10, 7]], [[11, 6]], me)).toEqual([[11, 7], [10, 7]])
    // (further off for it: never, he rests where he'd rest anyway)
    expect(offHatFirst([[13, 7]], [[11, 6]], me)).toEqual([[11, 6]])
    // (nothing off the hat, or nothing else: whichever there is)
    expect(offHatFirst(null, [[11, 6]], me)).toEqual([[11, 6]])
    expect(offHatFirst([[11, 7]], null, me)).toEqual([[11, 7]])
    expect(offHatFirst(null, null, me)).toBeNull()
  })
  it('both hat tiles stay ground he can cross, at every seat', () => {
    for (const x of DOORGUARD_SEATS) {
      expect(tileAt(town, x, 6)?.walk).toBe(true)
      expect(tileAt(town, x, 7)?.walk).toBe(true)
    }
  })
  it('the doors in the town wall are warps: never somewhere to put him down on Continue', () => {
    for (const [x, y] of [[13, 5], [29, 5]] as const) {
      expect(town.warps.some((w) => w.x === x && w.y === y)).toBe(true)
      // (the tile between Loin, two below facing away, and the door is ground: he's put down there or to a side)
      expect(tileAt(town, x, y + 1)?.walk).toBe(true)
    }
  })
})
