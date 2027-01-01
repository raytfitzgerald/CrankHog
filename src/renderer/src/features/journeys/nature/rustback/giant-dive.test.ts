import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { worm } from '../../rider/wardrobe/extras-3d/pets/sandworm'
import { Dive, Rise, type At } from './giant-dive'

const made = () => {
  const skin = new THREE.MeshBasicMaterial()
  return worm({ body: skin, throat: skin, petals: skin, teeth: skin })
}
const away = (p: At, q: At): number => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z)
const copy = (line: readonly At[]): At[] => line.map(({ x, y, z }) => ({ x, y, z }))

describe('the giant worm going through the sand', () => {
  it.each([
    ['reared', 1, 0],
    ['swimming', 0.12, 0],
    ['swimming deep', 0.12, 0.35],
  ])('goes down head first and tail last from %s', (_, rear, sink) => {
    const w = made()
    w.shape(2, { rear, open: 0.5, sink })
    const line = copy(w.line)
    const dive = new Dive(line)
    const now = copy(line)
    dive.lay(now, 0, 0)
    now.forEach((p, i) => expect(away(p, line[i]!)).toBeLessThan(1e-6))
    let [top, headIn, tailIn, up] = [-9, 0, 0, false]
    for (let gone = 0; gone <= 8.6; gone += 0.05) {
      const was = copy(now)
      dive.lay(now, gone, 0)
      // it slides along itself: nothing moves further than that
      now.forEach((p, i) => expect(away(p, was[i]!)).toBeLessThan(0.0501))
      top = Math.max(top, now[0]!.y)
      up ||= now.at(-1)!.y > 0
      if (now[0]!.y > 0) headIn = gone
      if (now.at(-1)!.y > 0) tailIn = gone
    }
    expect(up).toBe(true)
    expect(top).toBeGreaterThan(0.4)
    expect(tailIn - headIn).toBeGreaterThan(2.5)
    expect(Math.max(...now.map((p) => p.y))).toBeLessThan(-1.2)
    // the sand over its hole is there while it goes in, and slumps slowly after it
    expect(dive.mound(headIn - 0.2, 0).high).toBe(0)
    expect(dive.mound(tailIn, 0).high).toBeGreaterThan(0.15)
    expect(dive.mound(tailIn + 1.3, 0).high).toBeGreaterThan(0.05)
    expect(dive.mound(8.6, 0).high).toBeLessThan(0.02)
  })

  it('comes up to rear out of one hole, head first', () => {
    const w = made()
    w.shape(2, { rear: 1, open: 0.5 })
    const pose = copy(w.line)
    const rise = new Rise()
    const now = copy(pose)
    rise.lay(now, 1.65)
    expect(Math.max(...now.map((p) => p.y))).toBeLessThan(-0.25)
    const [x, z] = [rise.hole.x, rise.hole.z]
    for (let back = 1.6; back > -0.001; back -= 0.05) {
      const was = copy(now)
      pose.forEach((p, i) => Object.assign(now[i]!, p))
      rise.lay(now, Math.max(0, back))
      now.forEach((p, i) => {
        expect(away(p, was[i]!)).toBeLessThan(0.0501)
        // whatever's just under or over the sand is at the hole, or up in the air
        if (i && now[i - 1]!.y > 0 !== p.y > 0) expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(0.15)
      })
    }
    expect(away(now[0]!, pose[0]!)).toBeLessThan(1e-6)
    expect(now[0]!.y).toBeGreaterThan(0.5)
    expect(now.at(-1)!.y).toBeLessThan(-1)
    // the sand's heaped before it's out, stays while it's there, and slumps after its tail
    expect(rise.mound(0, 0, 0).high).toBe(0)
    expect(rise.mound(1, 1, 0).high).toBeGreaterThan(0.15)
    expect(rise.mound(1, 8.6, 0).high).toBeLessThan(0.02)
  })
})
