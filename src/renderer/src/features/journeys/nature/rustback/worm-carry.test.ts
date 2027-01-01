import type { RoadPath } from '@core/nature'
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { worm } from '../../rider/wardrobe/extras-3d/pets/sandworm'
import { GiantMoves } from './giant-moves'
import { LONG, SIZE, WormCarry } from './worm-carry'

const DT = 1 / 30
const made = () => {
  const skin = new THREE.MeshBasicMaterial()
  const w = worm({ body: skin, throat: skin, petals: skin, teeth: skin })
  w.shape(0, { rear: 0, open: 0, sink: 0 })
  return w
}
/** A flat ring of a road, as wide a bend as the dunes have. */
const ring = (): RoadPath => {
  const [count, r] = [600, 573]
  const at = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) at.set([Math.sin((i / count) * Math.PI * 2) * r, Math.cos((i / count) * Math.PI * 2) * r, 100], i * 3)
  return { at, count, stepM: 6, lapM: count * 6 }
}

describe('the giant worm carrying the rider', () => {
  const w = made()
  const girth = w.line.map((p) => p.w)

  it('is as long as the one that is drawn', () => {
    let long = 0
    w.line.forEach((p, i) => i && (long += Math.hypot(p.x - w.line[i - 1]!.x, p.y - w.line[i - 1]!.y, p.z - w.line[i - 1]!.z)))
    expect(Math.abs(long - LONG)).toBeLessThan(0.05)
  })

  it.each([0, 4, 9, 16])('takes them up, carries them and sets them down with no jolt at %s m/s', (mps) => {
    const c = new WormCarry(ring(), girth)
    let [m, up, last, most, t, down] = [400, 0, c.spot().over, 0, 0, 0]
    c.update(m, 0, false, false)
    for (; t < 90 && !c.done; t += DT) {
      m += mps * DT
      c.update(m, DT, t > 35, false)
      const { over } = c.spot()
      // never far into the sand it heaps up
      expect(over).toBeGreaterThan(c.over(0) - 0.6)
      most = Math.max(most, Math.abs(over - last) / DT)
      last = over
      if (!up && over > 4.5) up = t
      // on their feet only with its back under them
      if (c.stands > 0) expect(over, `${t} s`).toBeGreaterThan(4)
      if (t > 35 && !down && over < 0.05) down = t - 35
      c.lay(w.line)
      let long = 0
      w.line.forEach((p, i) => i && (long += Math.hypot(p.x - w.line[i - 1]!.x, p.y - w.line[i - 1]!.y, p.z - w.line[i - 1]!.z)))
      expect(Math.abs(long - LONG)).toBeLessThan(0.12)
    }
    expect(c.done).toBe(true)
    expect(up).toBeLessThan(8)
    expect(down).toBeGreaterThan(1.5)
    expect(down).toBeLessThan(9)
    expect(last).toBeLessThan(0.05)
    expect(most).toBeLessThan(11)
  })

  it('goes back down unseen if it has to let them go before it is up', () => {
    const c = new WormCarry(ring(), girth)
    c.update(400, 0, false, false)
    c.update(400, DT, true, false)
    expect(c.done).toBe(true)
  })

  it('is there at once, and still, under Reduce Motion', () => {
    const c = new WormCarry(ring(), girth)
    c.update(400, DT, false, true)
    const over = c.over(0)
    expect(c.stands).toBe(1)
    c.update(409, DT, false, true)
    expect(c.over(0)).toBeCloseTo(over, 1)
    c.update(410, DT, true, true)
    expect(c.done).toBe(true)
  })

  it('goes under from where it lay when it left them', () => {
    const path = ring()
    const c = new WormCarry(path, girth)
    c.update(400, 0, false, false)
    const g = new GiantMoves(path)
    g.follow(c.m, c.behind, 0.5)
    expect(g.size).toBe(SIZE)
    for (const d of [0, 7.5, 30, 58]) {
      const [a, b] = [g.behind(d), c.behind(d)]
      expect(Math.hypot(a[0] - b[0], a[1] - b[1]), `${d} m`).toBeLessThan(0.3)
      expect(a[2] * b[2] + a[3] * b[3]).toBeGreaterThan(0.99)
    }
    expect(g.shown).toBe(true)
    expect(g.dive).not.toBeNull()
  })
})
