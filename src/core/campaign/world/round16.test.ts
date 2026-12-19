// The sixteenth playtest's fixes, held: at the prize-giving Bracken lies clear of the cheese Barnaby holds and of Mags
// beside him, and at the Chapter 2 night note Pip stands on Hester's arm, held out whenever Pip is on it.
import { describe, expect, it } from 'vitest'
import { MAPS } from './index'

describe('the prize-giving', () => {
  it('has Bracken on a tile of her own, away from the cheese and from Mags', () => {
    const green = MAPS['lowfield.green']!
    const bracken = green.npcs.find((n) => n.id === 'bracken.prize')!
    const held = (green.decor ?? []).find((d) => d.who === 'cheese' && d.held)!
    const mags = green.npcs.find((n) => n.id === 'mags')!
    expect([bracken.x, bracken.y]).not.toEqual([held.x, held.y])
    // she's longer than a tile: nobody and no stall on either side of her
    for (const x of [bracken.x - 1, bracken.x, bracken.x + 1]) {
      expect(green.npcs.some((n) => n.id !== bracken.id && n.x === x && n.y === bracken.y && (n.when ?? []).includes('c3.prize'))).toBe(false)
      expect(green.rows[bracken.y]![x]).not.toBe('A')
      expect(green.rows[bracken.y]![x]).not.toBe('C')
    }
    expect(Math.abs(bracken.x - mags.x) + Math.abs(bracken.y - mags.y)).toBeGreaterThan(1)
  })
})

describe('Pip on Hester at the night note', () => {
  it('stands on an arm Hester holds out, shown exactly while Pip is', () => {
    const yard = MAPS['lowfield.yard']!
    const pips = (yard.decor ?? []).filter((d) => d.who === 'pip' && d.held)
    const arms = (yard.decor ?? []).filter((d) => d.who === 'arm.hester')
    expect(pips.length).toBe(2)
    expect(arms.map((a) => (a.when ?? []).join())).toEqual(pips.map((p) => (p.when ?? []).join()))
    for (const a of arms) expect(a.held).toBe(true)
  })
})
