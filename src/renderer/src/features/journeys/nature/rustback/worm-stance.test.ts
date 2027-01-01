import type { RoadPath } from '@core/nature'
import * as THREE from 'three'
import { expect, it } from 'vitest'
import { worm } from '../../rider/wardrobe/extras-3d/pets/sandworm'
import { HEAD_Z, SIZE, WormCarry } from './worm-carry'
import { BESIDE_M } from './worm-mate'
import { BIKE, FEET, UNDER } from './worm-stance'

const ring = (): RoadPath => {
  const at = new Float32Array(1800)
  for (let i = 0; i < 600; i++) at.set([Math.sin((i / 600) * Math.PI * 2) * 573, Math.cos((i / 600) * Math.PI * 2) * 573, 100], i * 3)
  return { at, count: 600, stepM: 6, lapM: 3600 }
}

// COACH_LINE_M and RIDER_LINE_M in TileMap.tsx
it.each([
  ['rider', 0, 0, 1],
  ['coach', BESIDE_M, -1.3, -1],
] as const)('stands the %s on its hide, and lays the bike on it', (who, alongM, sideM, lead) => {
  const skin = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
  const w = worm({ body: skin, throat: skin, petals: skin, teeth: skin })
  w.shape(0, { rear: 0, open: 0, sink: 0 })
  const c = new WormCarry(ring(), w.line.map((p) => p.w))
  const ray = new THREE.Raycaster()
  const under = UNDER[who]
  // ahead of them, to their left, how far under `over` it should be, and how far out that may be on average and ever
  const spots = [
    [FEET.front[1], lead * FEET.front[0], under.front, 0.06, 0.12],
    [FEET.back[1], -lead * FEET.back[0], under.back, 0.06, 0.16],
    [-BIKE.back + 0.35, 0, under.bike, 0.12, 0.45],
    [-BIKE.back - 0.35, 0, under.bike, 0.12, 0.25],
  ] as const
  const off: number[][] = spots.map(() => [])
  let m = 400
  c.update(m, 0, false, false)
  for (let i = 0; i < 34 * 30; i++) {
    c.update((m += 5.5 / 30), 1 / 30, false, false)
    if (i < 12 * 30 || i % 55) continue
    w.shape((i / 30) * 0.62, { rear: 0, open: c.open, sink: 0 })
    c.lay(w.line)
    w.lay(w.line)
    w.rig.root.updateMatrixWorld(true)
    w.rig.root.traverse((o) => {
      if (!(o instanceof THREE.SkinnedMesh)) return
      o.skeleton.update()
      o.computeBoundingSphere()
    })
    spots.forEach(([ahead, left, down], n) => {
      const s = (alongM + ahead) / SIZE
      const side = sideM - left
      ray.set(new THREE.Vector3((c.wound(s) - 1 - side) / SIZE, 5, HEAD_Z - c.head + s), new THREE.Vector3(0, -1, 0))
      const hit = ray.intersectObject(w.rig.root, true)[0]
      expect(hit).toBeDefined()
      off[n]!.push(c.over(s, side) - hit!.point.y * SIZE - down)
    })
  }
  spots.forEach(([, , , mean, most], n) => {
    const of = off[n]!
    expect(Math.abs(of.reduce((a, b) => a + b) / of.length), `spot ${n}`).toBeLessThan(mean)
    expect(Math.max(...of.map(Math.abs)), `spot ${n}`).toBeLessThan(most)
  })
}, 60_000)
