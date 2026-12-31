import { beforeAll, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import { narrow } from '@core/nature/bristlefern'
import { LENGTH_M, LENGTHS, streetAt, townsfolk, walkers } from '@core/nature/bristlefern-city'
import { CITY } from '@core/nature/bristlefern-shape'
import type { Kx } from '../../rider/wardrobe/extras-3d/frame'
import { PET_ITEMS } from '../../rider/wardrobe/extras-3d/pets'
import { Mason } from './masonry'
import { fronts, middleOf, streetLife } from './street'

// A 2D context that takes any drawing (happy-dom has none), for the orca's hide.
beforeAll(() => {
  const anything: ProxyHandler<object> = {
    get: (_t, key) => (key === 'canvas' ? document.createElement('canvas') : typeof key === 'string' && /^create/.test(key) ? () => ({ addColorStop: () => undefined }) : () => ({ data: new Uint8ClampedArray(4 * 256 * 256), width: 0 })),
    set: () => true,
  }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => new Proxy({}, anything) as unknown as CanvasRenderingContext2D)
})

/** Where a rider rides, right of the road's middle, m (TileMap's RIDER_LINE_M). */
const RIDER_M = 1

/** All the room the orca takes up beside its rider, swimming and leaping: right of the road's middle, and over it. */
function room(inside: number): { left: number; right: number; low: number; high: number } {
  const ride = { speedMps: 8, effort: 0.7, gradePct: 0, moving: true, still: false, narrow: inside }
  const orca = PET_ITEMS['pet.orca']!.build({ scene: new THREE.Group(), ride, onRoad: (p: THREE.Vector3) => p } as unknown as Kx)
  const box = new THREE.Box3()
  for (let t = 0; t < 30; t += 0.4) {
    orca.update!(t, 0.4)
    for (const o of orca.objs) {
      o.updateMatrixWorld(true)
      o.traverse((m) => {
        if (!(m as THREE.SkinnedMesh).isSkinnedMesh) return
        const mesh = m as THREE.SkinnedMesh
        mesh.skeleton.update()
        mesh.computeBoundingBox()
        box.union(mesh.boundingBox!.clone().applyMatrix4(mesh.matrixWorld))
      })
    }
  }
  // the rider faces +z, so their right is -x
  return { left: RIDER_M - box.max.x, right: RIDER_M - box.min.x, low: box.min.y, high: box.max.y }
}

/** Everything built on a length of the street and over it that reaches into the orca's room, as metres right of the middle and up. */
function inTheWay(length: number, orca: ReturnType<typeof room>): string[] {
  const o = middleOf(length)
  const line = Array.from({ length: Math.ceil(LENGTH_M / 2) + 11 }, (_, k) => streetAt(CITY.from + length * LENGTH_M - 10 + k * 2))
  const hit = new Set<string>()
  for (const built of [fronts(new Mason(), length, 1), streetLife(new Mason(), length)].flatMap((m) => m.pieces())) {
    const at = built.getAttribute('position')
    const corners = [0, 1, 2].map(() => new THREE.Vector2())
    for (let t = 0; t < at.count; t += 3) {
      let far = false
      corners.forEach((c, k) => {
        const [x, y, z] = [at.getX(t + k) + o.x, o.y - at.getZ(t + k), at.getY(t + k) + o.z]
        const near = line.reduce((a, b) => ((b.x - x) ** 2 + (b.y - y) ** 2 < (a.x - x) ** 2 + (a.y - y) ** 2 ? b : a))
        const on = (x - near.x) * Math.sin(near.heading) + (y - near.y) * Math.cos(near.heading)
        // past its ends is the next length's
        far ||= Math.abs(on) > 1.5
        const next = line[line.indexOf(near) + Math.sign(on)] ?? near
        c.set((x - near.x) * Math.cos(near.heading) - (y - near.y) * Math.sin(near.heading), z - near.z - ((next.z - near.z) * Math.abs(on)) / 2)
      })
      const [a, b, c] = corners as [THREE.Vector2, THREE.Vector2, THREE.Vector2]
      if (far || Math.max(a.x, b.x, c.x) < orca.left || Math.min(a.x, b.x, c.x) > orca.right || Math.max(a.y, b.y, c.y) < orca.low || Math.min(a.y, b.y, c.y) > orca.high) continue
      const cuts = Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / 0.1)
      for (let i = 0; i <= cuts; i++) {
        for (let j = 0; i + j <= cuts; j++) {
          const [u, v] = [i / cuts, j / cuts]
          const right = a.x + (b.x - a.x) * u + (c.x - a.x) * v
          const up = a.y + (b.y - a.y) * u + (c.y - a.y) * v
          if (right > orca.left && right < orca.right && up > orca.low && up < orca.high) hit.add(`${length}: ${right.toFixed(1)} right, ${up.toFixed(1)} up`)
        }
      }
    }
  }
  return [...hit]
}
const street = (orca: ReturnType<typeof room>) => Array.from({ length: LENGTHS }, (_, i) => inTheWay(i, orca)).flat()

it('is too narrow for an orca out at the rider’s side, and clear for one over their shoulder', { timeout: 60_000 }, () => {
  expect(street(room(0)).length).toBeGreaterThan(0)
  expect(street(room(1))).toEqual([])
})

it('has nobody standing or walking as high as the orca swims', () => {
  const tallest = Math.max(...townsfolk().map((p) => p.size), ...walkers().map((w) => w.size)) * 1.85
  expect(room(1).low).toBeGreaterThan(tallest)
})

it('brings a pet in before the first gate and lets it out past the last', () => {
  const at = (m: number) => {
    const s = streetAt(m)
    return narrow(s.x, s.y)
  }
  expect(at(CITY.from - 45)).toBe(0)
  for (let m = CITY.from; m <= CITY.to; m += 5) expect(at(m), `at ${m}`).toBeGreaterThan(0.98)
  expect(at(CITY.to + 46)).toBeLessThan(0.02)
})
