import type { RoadPath } from '@core/nature'
import { describe, expect, it } from 'vitest'
import { WormCarry } from './worm-carry'
import { BESIDE_M, slopes, WormMate } from './worm-mate'

const DT = 1 / 30
const MPS = 5.5
const GIRTH = [0.1, 0.17, 0.18, 0.18, 0.17, 0.15, 0.1, 0.03]
const ring = (): RoadPath => {
  const [count, r] = [600, 573]
  const at = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) at.set([Math.sin((i / count) * Math.PI * 2) * r, Math.cos((i / count) * Math.PI * 2) * r, 100], i * 3)
  return { at, count, stepM: 6, lapM: count * 6 }
}

describe('the coach on the giant worm', () => {
  it.each([0, 1, 25, 60, -25, -60])('hooks in beside the rider and goes back to riding, from %s m ahead', (gap) => {
    const mate = new WormMate()
    let [m, last, hookedAt] = [400, mate.step(gap, MPS, DT, null, 0, false), 0]
    expect(last).toBe(gap)
    const go = (carry: WormCarry | null, near: number) => {
      const at = mate.step(gap, MPS, DT, carry, near, false)
      const mps = (at - last) / DT
      // no jolt, and never far backwards along the road but while it's coming up
      expect(Math.abs(mps)).toBeLessThan(10.1)
      if (!carry) expect(mps + MPS).toBeGreaterThan(0)
      last = at
    }
    // the last of the walk
    for (let t = 0; t < 12; t += DT) go(null, 0.8 + t / 60)
    const c = new WormCarry(ring(), GIRTH)
    c.update(m, 0, false, false)
    for (let t = 0; t < 90 && !c.done; t += DT) {
      c.update((m += MPS * DT), DT, t > 35, false)
      go(c, 0)
      if (mate.stands > 0) expect(Math.abs(last - BESIDE_M)).toBeLessThan(0.5)
      if (!hookedAt && mate.stands === 1) hookedAt = t
    }
    expect(c.done).toBe(true)
    expect(hookedAt).toBeGreaterThan(0)
    expect(hookedAt).toBeLessThan(10)
    expect(mate.stands).toBe(0)
    for (let t = 0; t < 30; t += DT) go(null, 0)
    expect(last).toBe(gap)
    expect(mate.along).toBeNull()
  })

  it('is there at once, and still, under Reduce Motion', () => {
    const mate = new WormMate()
    const c = new WormCarry(ring(), GIRTH)
    c.update(400, DT, false, true)
    expect(mate.step(40, MPS, DT, c, 0, true)).toBe(BESIDE_M)
    expect(mate.stands).toBe(1)
    expect(mate.step(40, MPS, DT, null, 0, true)).toBe(40)
    expect(mate.stands).toBe(0)
  })

  it('stands on a back that falls away to the outside', () => {
    const c = new WormCarry(ring(), GIRTH)
    c.update(400, DT, false, true)
    expect(slopes(c, BESIDE_M, 0)).toBeCloseTo(0, 5)
    expect(slopes(c, BESIDE_M, -1.3)).toBeLessThan(-0.2)
    expect(slopes(c, BESIDE_M, -1.3)).toBeGreaterThan(-0.9)
  })
})
