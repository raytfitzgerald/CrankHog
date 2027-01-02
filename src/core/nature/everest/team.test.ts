import { describe, expect, it } from 'vitest'
import type { RoadPath } from '../road-path'
import { Parties } from './parties'
import { teamApartM, teamPlaces } from './team'

// only its length is read
const path = { lapM: 25_400 } as RoadPath
const TOP = 12_700

describe('a rope team', () => {
  it('goes ahead of the rider, further apart on the glacier than on the steep', () => {
    expect(teamPlaces(path, 1000, 2).map((p) => p.atM)).toEqual([1009, 1018])
    expect(teamPlaces(path, 9000, 2).map((p) => p.atM)).toEqual([9005.5, 9011])
    expect(teamApartM(path, 25_400 - 1000)).toBe(9)
    for (const p of teamPlaces(path, 9000, 2)) expect(p).toMatchObject({ sideM: expect.closeTo(0), pace: expect.closeTo(1) })
  })

  it('never jumps, turns back at the rider or stands in the same place as anyone else, from the start to the end', () => {
    let was = teamPlaces(path, 0, 6)
    for (let m = 0.1; m <= path.lapM; m += 0.1) {
      const now = teamPlaces(path, m, 6)
      // right of the way up, whichever way they're going
      const over = (p: (typeof now)[number]) => (p.atM > TOP ? -p.sideM : p.sideM)
      now.forEach((p, k) => {
        if (p.atM < m - 1e-6 || p.atM > path.lapM) expect.fail(`${k} at ${p.atM} with the rider at ${m}`)
        if (m <= TOP && p.atM > TOP) expect.fail(`${k} is over the top before the rider`)
        if (Math.abs(p.atM - was[k]!.atM) > 0.2 || Math.abs(over(p) - over(was[k]!)) > 0.2) expect.fail(`${k} jumps at ${m}`)
        const behind = k > 0 ? now[k - 1]! : { atM: m, sideM: 0 }
        if (Math.hypot(p.atM - behind.atM, p.sideM - behind.sideM) < 0.9) expect.fail(`${k} is on top of whoever's behind at ${m}`)
      })
      was = now
    }
  })

  it('waits at the top for the rider', () => {
    const at = teamPlaces(path, TOP, 2)
    expect(at.map((p) => p.atM)).toEqual([TOP, TOP])
    expect(teamPlaces(path, TOP - 2, 1)[0]!.pace).toBe(0)
    expect(teamPlaces(path, TOP + 2, 1)[0]!.pace).toBeGreaterThan(1)
  })

  it('is let by whole by the others on the ropes', () => {
    const p = new Parties()
    p.all.push({ m: 5018, way: -1, many: 1, walked: 0, going: 0, seed: 2 })
    expect(Math.abs(p.climbers(5000, 1)[0]!.off)).toBeLessThan(0.3)
    expect(Math.abs(p.climbers(5000, 1, 18)[0]!.off)).toBeGreaterThan(1)
  })
})
