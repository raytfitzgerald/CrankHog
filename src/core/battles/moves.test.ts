import { describe, expect, it } from 'vitest'
import { partInBand } from './clean'
import { askLine, bandWatts, bandWords, moveById, MOVES, rpmWords } from './moves'

describe('the ride a move needs, in words', () => {
  it('gives watts from the battle FTP, or % of FTP without one', () => {
    expect(bandWords({ lo: 105, hi: 115 }, 250)).toBe('263–287 W')
    expect(bandWords({ lo: 150, hi: null }, 250)).toBe('375 W or more')
    expect(bandWords({ lo: 150, hi: null }, null)).toBe('150 % of FTP or more')
  })
  it('says the cadence rule only where there is one', () => {
    expect(rpmWords({ rpmMax: 75 })).toBe('75 rpm or less')
    expect(rpmWords({ rpmMin: 90, rpmMax: 110 })).toBe('90–110 rpm')
    expect(rpmWords({})).toBeNull()
  })
  it('puts time, watts and cadence together, with the easy spin between parts', () => {
    expect(askLine(moveById('root')!.ask, 250)).toBe('40 s at 263–287 W, 75 rpm or less')
    expect(askLine(moveById('grind-down')!.ask, 200)).toBe('1:00 at 200–216 W, 70 rpm or less')
    expect(askLine(moveById('double-kick')!.ask, 200)).toBe('2 × 8 s at 300 W or more, 20 s easy between')
    expect(askLine(moveById('switchback')!.ask, 200)).toBe('3 × (10 s at 240 W or more, then 10 s at 170–190 W)')
    expect(askLine([60, 65, 70].map((lo) => ({ s: 60, lo, hi: lo + 10 })), 200)).toBe('3 × 1:00, stepping up from 120–140 W to 140–160 W')
    expect(askLine([{ s: 30, lo: 90, hi: 100, restS: 10 }, { s: 10, lo: 150, hi: null }], 200)).toBe('30 s at 180–200 W, then 10 s easy, then 10 s at 300 W or more')
  })
  it('shows a bottom that always counts when ridden, every move at every FTP, ladders and steps too', () => {
    // at an FTP of 137, 130 % is 178.1 W: shown as 178 it banked nothing for a rider holding 178 (the Mac's check)
    expect(bandWords({ lo: 130, hi: null }, 137)).toBe('179 W or more')
    expect(bandWatts(110, 200, 'lo')).toBe(220)
    const wrong: string[] = []
    for (const m of MOVES)
      for (let ftp = 80; ftp <= 450; ftp++)
        for (const p of m.ask) {
          const lo = bandWatts(p.lo, ftp, 'lo')
          const rpm = p.rpmMin ?? p.rpmMax ?? null
          if (!partInBand(p, { watts: lo, rpm }, ftp) || partInBand(p, { watts: lo - 1, rpm }, ftp)) wrong.push(`${m.id} at ${ftp}`)
          if (p.hi !== null && bandWatts(p.hi, ftp, 'hi') > (p.hi * ftp) / 100) wrong.push(`${m.id} top at ${ftp}`)
        }
    expect(wrong.slice(0, 5)).toEqual([])
    const ladder = [60, 65, 70].map((lo) => ({ s: 60, lo, hi: lo + 10 }))
    expect(askLine(ladder, 137)).toBe(`3 × 1:00, stepping up from ${bandWatts(60, 137, 'lo')}–${bandWatts(70, 137, 'hi')} W to ${bandWatts(70, 137, 'lo')}–${bandWatts(80, 137, 'hi')} W`)
    expect(askLine(ladder, 137)).toBe('3 × 1:00, stepping up from 83–95 W to 96–109 W')
  })
})
