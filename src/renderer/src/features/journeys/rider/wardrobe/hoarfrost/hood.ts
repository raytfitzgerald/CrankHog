import * as THREE from 'three'
import { add, fused, loft, steps, tubeAlong, vec } from '../mountaineer/stuff'
import { camoCloth } from './camo'
import { dice, places, rags } from './rags'

// The ghillie hood: deep and a little peaked, drawn in round the goggles, its back loose on the neck, hung all over with
// rags. Built round the middle of the head, facing +Z.

const TAU = Math.PI * 2
/** A point of the hood: `k` from the rim (0) over to the back (1), `a` round from the top. */
function at(k: number, a: number): THREE.Vector3 {
  const [up, across] = [Math.cos(a), Math.sin(a)]
  // from a tall opening round the face to a point low at the back of the head
  const t = 0.8 + (Math.PI - 0.8) * k
  // drawn in at the rim, full behind it
  const r = Math.sin(t) * (1 + 0.1 * Math.sin(Math.min(1, k * 4) * Math.PI))
  const low = Math.max(0, -up)
  const x = across * r * (0.136 + 0.006 * Math.sin(k * 9 + a * 3))
  // a soft point over the brow, and lower at the chin than it's wide
  const y = up * r * (up > 0 ? 0.138 + 0.018 * up ** 6 : 0.172) - 0.012 - 0.03 * k
  const z = Math.cos(t) * 0.152 + 0.004 + 0.03 * Math.max(0, up) ** 2 * (1 - k) ** 3 - 0.03 * low * (1 - k) - 0.018 * Math.abs(across) ** 3 * (1 - k) ** 4
  // folds running back from the rim
  const fold = 1 + 0.02 * Math.sin(a * 7 + k * 5) * Math.sin(k * Math.PI)
  return vec(x * fold, y * fold, z)
}
export function buildHood(): THREE.Group {
  const g = new THREE.Group()
  const N = 44
  const rows = steps(0, 0.985, 20).map((k) => Array.from({ length: N }, (_, j) => at(k, (j / N) * TAU)))
  const shell = loft(rows, false)
  const roll = dice(4242)
  const cloth = camoCloth(3)
  const thick = [0, 0.4, 1].map((k) => rows[0]!.map((p, j) => p.clone().lerp(at(0.07, (j / N) * TAU), k).multiplyScalar(1 - 0.07 * Math.sin(k * 1.6))))
  const tied = places(shell, 300, roll, (p) => p.z < 0.085 || p.y > 0.02)
  // a thick rolled rim, and a fringe of rags hanging off its brow
  add(g, tubeAlong(rows[0]!.map((p) => p.clone()), 0.0068, 90, 7, true), cloth)
  add(g, loft(thick, false), cloth)
  add(g, shell, cloth)
  for (const t of tied) if (t.out.dot(t.at) < 0) t.out.negate()
  g.add(rags(tied, { long: [0.045, 0.12], wide: [0.007, 0.017], fall: vec(0, -0.75, -0.65), wild: 0.45, lift: 0.006 }, roll))
  const brow = Array.from({ length: 46 }, () => {
    const a = (roll() - 0.5) * 4.6
    const p = at(0.01, a)
    return { at: p, out: vec(p.x * 0.6, 0.06 + p.y * 0.3, 0.16) }
  })
  g.add(rags(brow, { long: [0.018, 0.042], wide: [0.006, 0.012], fall: vec(0, -0.3, 0.1), wild: 0.9, lift: 0.006 }, roll))
  return fused(g)
}
