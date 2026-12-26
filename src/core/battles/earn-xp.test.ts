import { describe, expect, it } from 'vitest'
import { EMPTY_PEN, mergePens, readPen, type Pen } from './catching'
import { earnFromRide, earnFromWin, whyNoWinXp, WIN_XP, WINS_A_DAY, winXp } from './earn-xp'
import { xpForLevel } from './xp'

const pen: Pen = {
  ...EMPTY_PEN,
  pets: [
    { uid: 'a', kind: 'pet.pigeon', name: 'Pip', look: 'plain', xp: xpForLevel(10), caughtAt: 0 },
    { uid: 'b', kind: 'pet.crab', name: 'Nip', look: 'plain', xp: 0, caughtAt: 0 },
  ],
  // a ride the morning before, so wins pay
  spans: [{ at: Date.UTC(2026, 11, 24, 8), s: 3600 }],
}
const at = Date.UTC(2026, 11, 24, 12)

describe('earning XP', () => {
  it('says why a win pays nothing: paid already, no ride lately, or five today', () => {
    expect(whyNoWinXp(pen, 'bout:b1', at)).toBeNull()
    const paid = earnFromWin(pen, ['a'], 'bout:b1', 10, at).pen
    expect(whyNoWinXp(paid, 'bout:b1', at + 60_000)).toBe('paid')
    expect(whyNoWinXp({ ...pen, spans: [] }, 'trainer:x', at)).toBe('ride')
    let full = pen
    for (let i = 0; i < WINS_A_DAY; i++) full = earnFromWin(full, ['a'], `trainer:t${i}`, 10, at).pen
    expect(whyNoWinXp(full, 'trainer:y', at)).toBe('day')
  })
  it('pays wins only in the two days after a ride (a wild win’s ride is its own)', () => {
    const idle: Pen = { ...pen, spans: [] }
    expect(earnFromWin(idle, ['a'], 'trainer:x', 10, at).gains).toEqual([])
    expect(earnFromWin(idle, ['a'], 'trainer:x', 10, at).pen).toBe(idle)
    expect(earnFromWin(idle, ['a'], 'wild:r9', 10, at).gains).toHaveLength(1)
    // one found walking has no ride of its own, so it needs one in the two days before (Mac test of 89cd1ebd)
    expect(earnFromWin(idle, ['a'], 'wild:grass:hub.town:5', 10, at).gains).toEqual([])
    expect(earnFromWin(idle, ['a'], 'wild:water:hub.quay:5', 10, at).gains).toEqual([])
    expect(earnFromWin(pen, ['a'], 'wild:grass:hub.town:5', 10, at).gains).toHaveLength(1)
    expect(earnFromWin(pen, ['a'], 'trainer:x', 10, at + 44 * 3_600_000).gains).toHaveLength(1)
    expect(earnFromWin(pen, ['a'], 'trainer:x', 10, at + 46 * 3_600_000).gains).toEqual([])
  })
  it('writes nothing down as paid when nobody on the team can earn (a test team)', () => {
    const ride = earnFromRide(pen, ['dev:pet.dragon'], 'r1', 3600)
    expect(ride.pen).toBe(pen)
    // but a ride that pays nobody still starts the two days its wins pay in
    const idle: Pen = { ...pen, spans: [] }
    const nobody = earnFromRide(idle, ['dev:pet.dragon'], 'r2', 900, { at: at - 3_600_000, s: 900 })
    expect(nobody.gains).toEqual([])
    expect(nobody.pen.earned).toEqual(idle.earned)
    expect(earnFromWin(nobody.pen, ['a'], 'trainer:x', 10, at).gains).toHaveLength(1)
    expect(earnFromRide(nobody.pen, [], 'r2', 900, { at: at - 3_600_000, s: 900 }).pen).toBe(nobody.pen)
    expect(earnFromRide(ride.pen, ['a'], 'r1', 3600).gains).toHaveLength(1)
    const win = earnFromWin(pen, ['dev:pet.dragon'], 'trainer:x', 10, at)
    expect(win.pen).toBe(pen)
    expect(earnFromWin(win.pen, ['a'], 'trainer:x', 10, at).gains).toHaveLength(1)
  })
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
  it('pays a wild win by its level, once, within the same five a day as trainers', () => {
    expect(earnFromWin(pen, ['a'], 'wild:ride-1', 15, at).gains[0]?.gained).toBe(15)
    expect(earnFromWin(pen, ['a'], 'wild:ride-1', 5, at).gains[0]?.gained).toBe(5)
    let q = earnFromWin(pen, ['a'], 'wild:ride-1', 10, at).pen
    expect(earnFromWin(q, ['a'], 'wild:ride-1', 10, at).gains).toEqual([])
    for (let i = 0; i < WINS_A_DAY - 1; i++) q = earnFromWin(q, ['a'], `trainer:${i}`, 10, at).pen
    expect(earnFromWin(q, ['a'], 'wild:ride-2', 10, at).gains).toEqual([])
  })
  it('keeps what earned through a read and a merge', () => {
    const p = earnFromRide(pen, ['a'], 'r1', 600).pen
    expect(readPen(JSON.parse(JSON.stringify(p))).earned).toEqual(p.earned)
    const w = earnFromWin(pen, ['a'], 'gym:yard', 5, at).pen
    expect(mergePens(p, w).earned).toEqual({ rides: ['r1'], wins: ['2026-12-24|gym:yard'] })
  })
})
