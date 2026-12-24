import { describe, expect, it } from 'vitest'
import { EMPTY_PEN, mergePens, readPen, type Pen } from './catching'
import { earnFromRide, earnFromWin, WIN_XP, WINS_A_DAY, winXp } from './earn-xp'
import { xpForLevel } from './xp'

const pen: Pen = {
  ...EMPTY_PEN,
  pets: [
    { uid: 'a', kind: 'pet.pigeon', name: 'Pip', look: 'plain', xp: xpForLevel(10), caughtAt: 0 },
    { uid: 'b', kind: 'pet.crab', name: 'Nip', look: 'plain', xp: 0, caughtAt: 0 },
  ],
}
const at = Date.UTC(2026, 11, 24, 12)

describe('earning XP', () => {
  it('pays a point a minute of a ride, once a ride, to the team only', () => {
    const one = earnFromRide(pen, ['a'], 'r1', 30 * 60 + 40)
    expect(one.gains).toEqual([{ uid: 'a', name: 'Pip', gained: 30, from: 10, to: 10 }])
    expect(one.pen.pets[1]!.xp).toBe(0)
    expect(earnFromRide(one.pen, ['a'], 'r1', 3600).gains).toEqual([])
  })
  it('pays a little for a win, more against stronger pets, and keeps to the day', () => {
    expect(winXp(10, 10)).toBe(WIN_XP)
    expect(winXp(10, 50)).toBe(WIN_XP * 1.5)
    expect(winXp(50, 5)).toBe(WIN_XP * 0.5)
    const p = earnFromWin(pen, ['a', 'b'], 'trainer:kit', 10, at)
    expect(p.gains.length).toBe(2)
    expect(earnFromWin(p.pen, ['a'], 'trainer:kit', 10, at + 1000).gains).toEqual([])
    p.pen = earnFromWin(p.pen, ['a'], 'trainer:kit', 10, at + 86_400_000).pen
    let q = p.pen
    for (let i = 0; i < WINS_A_DAY + 2; i++) q = earnFromWin(q, ['a'], `bout:${i}`, 10, at).pen
    expect(earnFromWin(q, ['a'], 'bout:new', 10, at).gains).toEqual([])
    const b = earnFromWin(pen, ['a'], 'bout:x', 10, at).pen
    expect(earnFromWin(b, ['a'], 'bout:x', 10, at + 3 * 86_400_000).gains).toEqual([])
  })
  it('keeps what earned through a read and a merge', () => {
    const p = earnFromRide(pen, ['a'], 'r1', 600).pen
    expect(readPen(JSON.parse(JSON.stringify(p))).earned).toEqual(p.earned)
    const w = earnFromWin(pen, ['a'], 'gym:yard', 5, at).pen
    expect(mergePens(p, w).earned).toEqual({ rides: ['r1'], wins: ['2026-12-24|gym:yard'] })
  })
})
