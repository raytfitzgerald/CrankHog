import { describe, expect, it } from 'vitest'
import { Parties } from './parties'
import { CREVASSES } from './sites'

/** Up the whole way and back down, a second at a time. */
function ride(see: (p: Parties, m: number, dir: 1 | -1) => void): void {
  const p = new Parties()
  for (const dir of [1, -1] as const) {
    for (let m = dir > 0 ? 0 : 12_700; m >= 0 && m <= 12_700; m += dir * (dir > 0 ? 1.18 : 3.2)) {
      p.update(m, dir, 1)
      see(p, m, dir)
    }
  }
}

describe('the other climbers', () => {
  it('meets a few dozen parties each way, never more than a few at once', () => {
    const met = { 1: new Set<number>(), [-1]: new Set<number>() }
    let most = 0
    ride((p, m, dir) => {
      most = Math.max(most, p.all.length)
      for (const a of p.all) if (Math.abs(a.m - m) < 60) met[dir].add(a.seed)
    })
    expect(met[1].size).toBeGreaterThan(20)
    expect(met[-1].size).toBeGreaterThan(20)
    expect(most).toBeLessThan(6)
  })

  it('keeps them out of the rider’s way', () => {
    let ladders = 0
    ride((p, m, dir) => {
      for (const c of p.climbers(m, dir)) {
        if (Math.abs(c.m - m) > 2) continue
        if (c.ladder) ladders++
        else expect(c.off * dir).toBeGreaterThan(1.2)
      }
    })
    expect(ladders).toBe(0)
  })

  it('stands nobody over a crevasse but on its ladder', () => {
    ride((p, m, dir) => {
      for (const c of p.climbers(m, dir)) if (CREVASSES.some((g) => Math.abs(g.m - c.m) < g.wide / 2)) expect(c.ladder && Math.abs(c.off) < 0.3).toBe(true)
    })
  })

  it('holds everyone still under Reduce Motion', () => {
    const p = new Parties()
    p.update(3_000, 1, 0)
    p.update(3_050, 1, 0)
    const [a] = p.all
    const at = a!.m
    p.update(3_060, 1, 0)
    expect(a!.m).toBe(at)
  })
})
