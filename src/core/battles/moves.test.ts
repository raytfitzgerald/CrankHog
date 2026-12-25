import { describe, expect, it } from 'vitest'
import { askLine, bandWords, moveById, rpmWords } from './moves'

describe('the ride a move needs, in words', () => {
  it('gives watts from the battle FTP, or % of FTP without one', () => {
    expect(bandWords({ lo: 105, hi: 115 }, 250)).toBe('263–288 W')
    expect(bandWords({ lo: 150, hi: null }, 250)).toBe('375 W or more')
    expect(bandWords({ lo: 150, hi: null }, null)).toBe('150 % of FTP or more')
  })
  it('says the cadence rule only where there is one', () => {
    expect(rpmWords({ rpmMax: 75 })).toBe('75 rpm or less')
    expect(rpmWords({ rpmMin: 90, rpmMax: 110 })).toBe('90–110 rpm')
    expect(rpmWords({})).toBeNull()
  })
  it('puts time, watts and cadence together, with the easy spin between parts', () => {
    expect(askLine(moveById('root')!.ask, 250)).toBe('40 s at 263–288 W, 75 rpm or less')
    expect(askLine(moveById('grind-down')!.ask, 200)).toBe('1:00 at 200–216 W, 70 rpm or less')
    expect(askLine(moveById('double-kick')!.ask, 200)).toBe('2 × 8 s at 300 W or more, 20 s easy between')
    expect(askLine(moveById('switchback')!.ask, 200)).toBe('3 × (10 s at 240 W or more, then 10 s at 170–190 W)')
    expect(askLine([60, 65, 70].map((lo) => ({ s: 60, lo, hi: lo + 10 })), 200)).toBe('3 × 1:00, stepping up from 120–140 W to 140–160 W')
    expect(askLine([{ s: 30, lo: 90, hi: 100, restS: 10 }, { s: 10, lo: 150, hi: null }], 200)).toBe('30 s at 180–200 W, then 10 s easy, then 10 s at 300 W or more')
  })
})
