import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { add, fused, loft, oval, steps, strap, tubeAlong, vec, type Stuff } from '../mountaineer/stuff'
import type { Surface } from '../mountaineer/surface'
import { BONE, BRASS, DARK, HIDE, HOSE, LINEN, POUCH, SAND, SHEATH } from './stuffs'

// What the water suit wears over its cloth (cloth.ts): the neck wrap and the cowl round the shoulders, the unit on the
// chest with its hoses, and the belt with its pouches and knife. Heights are the male body's, moved by `k` to the other's.

const TURN = Math.PI * 2

/** Linen round the neck. */
export function neck(body: Surface, up: number): THREE.Group {
  const g = new THREE.Group()
  const mid = (body.reach(0, 1.53 + up, 1) + body.reach(0, 1.53 + up, -1)) / 2
  const rows = [1.455, 1.49, 1.52, 1.55, 1.59, 1.622].map((y, i) => oval(y + up, 0.082 - i * 0.0035, 0.09 - i * 0.002, { z: mid + 0.006 + i * 0.005, n: 44 }).map((p) => vec(p.x, p.y + 0.12 * (p.z - mid), p.z)))
  add(g, loft(rows, false), LINEN)
  return fused(g)
}

/** The cowl lying round the shoulders, pinned at the front: draped from the neck and laid on the body, never in it. */
export function cowl(body: Surface, up: number): THREE.Group {
  const g = new THREE.Group()
  const mid = (body.reach(0, 1.5 + up, 1) + body.reach(0, 1.5 + up, -1)) / 2
  const N = 72
  const rows = steps(0, 1, 22).map((k) =>
    Array.from({ length: N }, (_, i) => {
      const a = (i / N) * TURN
      const front = Math.max(0, Math.cos(a))
      const side = Math.abs(Math.sin(a))
      const r = 0.086 + (0.09 + 0.012 * side + 0.02 * front) * k
      const y = 1.535 - 0.075 * k ** 1.5 - 0.1 * front * front * k * k - 0.045 * (1 - side) * k + 0.012 * Math.sin(k * 21 + a * 2) * (1 - k * 0.6) + 0.006 * Math.sin(a * 7 + k * 9)
      return vec(Math.sin(a) * r * (1 + 0.1 * side), y + up, mid + Math.cos(a) * r * (0.98 - 0.12 * k))
    }),
  )
  for (let round = 0; round < 3; round++) {
    for (const p of rows.flat()) {
      const under = body.over(p.x, p.z, 1.56 + up)
      if (under > 1.3 + up) p.y = Math.max(p.y, under + 0.027)
    }
    for (let j = 1; j < rows.length; j++) {
      const was = rows[j]!.map((p) => p.clone())
      const next = rows[j + 1] ?? was
      rows[j]!.forEach((p, i) => p.multiplyScalar(2).add(was[(i + 1) % N]!).add(was[(i + N - 1) % N]!).add(rows[j - 1]![i]!).add(next[i]!).multiplyScalar(1 / 6))
    }
  }
  for (const p of rows.slice(3).flat()) {
    if (p.z < mid - 0.03) p.z = Math.min(p.z, body.reach(p.x, p.y, -1) - 0.016)
    else if (p.z > mid + 0.03) p.z = Math.max(p.z, body.reach(p.x, p.y, 1) + 0.018)
  }
  rows.forEach((r, j) =>
    r.forEach((p, i) => {
      const a = (i / N) * TURN
      p.y += 0.007 * Math.sin(j * 1.05 + a * 3) + 0.004 * Math.sin(j * 0.6 - a * 7)
    }),
  )
  add(g, loft(rows, false), SAND)
  add(g, tubeAlong(rows.at(-1)!.filter((_, i) => i % 3 === 0), 0.0046, 140, 7, true), SAND)
  const y = 1.432 + up
  const z = Math.max(body.reach(0, y, 1), ...rows.flat().filter((p) => Math.abs(p.x) < 0.02 && p.z > mid && Math.abs(p.y - y) < 0.02).map((p) => p.z)) - 0.018
  add(g, new THREE.CylinderGeometry(0.021, 0.021, 0.009, 28), BRASS, [0, y, z + 0.026], [1.45, 0, 0])
  add(g, new THREE.TorusGeometry(0.014, 0.0025, 8, 24), DARK, [0, y, z + 0.031], [-0.12, 0, 0])
  return fused(g)
}

/** The unit on the chest: two brass valves, hoses round the ribs to the back and down the belly. */
export function valves(body: Surface, k: number): THREE.Group {
  const g = new THREE.Group()
  const h = (y: number) => y * k
  const on = (x: number, y: number, out = 0) => vec(x, h(y), body.reach(Math.abs(x), h(y), 1) + 0.012 + out)
  const y = 1.325
  const z = body.reach(0, h(y), 1)
  add(g, new RoundedBoxGeometry(0.07, 0.044, 0.022, 4, 0.008), HIDE, [0, h(y), z + 0.016])
  for (const s of [-1, 1]) {
    add(g, new THREE.CylinderGeometry(0.0085, 0.0085, 0.01, 18), BRASS, [s * 0.019, h(y), z + 0.029], [Math.PI / 2, 0, 0])
    const round = [
      on(s * 0.034, y + 0.004, 0.006),
      on(s * 0.075, 1.335, 0.002),
      on(s * 0.118, 1.3),
      on(s * 0.128, 1.235),
      vec(s * (body.wide(h(1.17)) + 0.01), h(1.165), 0.035),
      vec(s * (body.wide(h(1.12)) + 0.006), h(1.12), -0.03),
      vec(s * 0.075, h(1.11), body.reach(0.075, h(1.11), -1) - 0.012),
    ]
    add(g, tubeAlong(round, 0.0068, 90, 8), HOSE)
    for (const i of [2, 4]) add(g, new THREE.TorusGeometry(0.0078, 0.002, 8, 18), BRASS, round[i]!.toArray(), [i > 3 ? Math.PI / 2 : 0, s * 0.5, 0])
    add(g, tubeAlong([on(s * 0.02, y - 0.02, 0.004), on(s * 0.03, 1.27), on(s * 0.046, 1.2), on(s * 0.05, 1.12), on(s * 0.04, 1.06)], 0.0046, 60, 8), HOSE)
  }
  return fused(g)
}

/** The belt with a square brass buckle, three pouches, and a curved knife with a bone handle on the right hip. */
export function belt(body: Surface, k: number): THREE.Group {
  const g = new THREE.Group()
  const y = 1.025 * k
  const hip = body.wide(y) + 0.013
  const [front, behind] = [body.reach(0, y, 1) + 0.012, body.reach(0, y, -1) - 0.012]
  const soft = (q: number) => Math.sign(q) * Math.abs(q) ** 0.86
  const ring = (up: number, out: number) =>
    Array.from({ length: 22 }, (_, i) => {
      const a = (i / 22) * TURN
      const z = Math.cos(a)
      return vec(soft(Math.sin(a)) * (hip + out), y + up + 0.004 * (1 - z), z > 0 ? soft(z) * (front + out) : -soft(z) * (behind - out))
    })
  const facing = (p: THREE.Vector3) => vec(p.x / hip, 0, p.z / 0.13).normalize()
  add(g, strap(ring(0, 0), facing, 0.046, 0.007, true, 90), HIDE)
  for (const s of [-1, 1]) add(g, strap(ring(s * 0.026, 0.004), facing, 0.007, 0.005, true, 90), BRASS)
  add(g, new RoundedBoxGeometry(0.052, 0.052, 0.014, 4, 0.008), BRASS, [0, y, front + 0.01])
  add(g, new THREE.CylinderGeometry(0.015, 0.015, 0.006, 28), DARK, [0, y, front + 0.018], [Math.PI / 2, 0, 0])
  for (const [s, z] of [[1, 0.055], [-1, -0.055], [1, -0.055]] as const) {
    const x = s * (hip + 0.012)
    add(g, new RoundedBoxGeometry(0.034, 0.07, 0.062, 4, 0.012), HIDE, [x, y - 0.038, z])
    add(g, new RoundedBoxGeometry(0.038, 0.026, 0.066, 4, 0.01), POUCH, [x, y - 0.014, z])
    add(g, new THREE.SphereGeometry(0.005, 12, 8), BRASS, [x + s * 0.02, y - 0.022, z])
  }
  const knife = new THREE.Group()
  knife.position.set(-(hip + 0.022), y - 0.02, 0.052)
  knife.rotation.set(-0.35, 0, 0.1)
  g.add(knife)
  const length = (from: number, to: number, w0: number, w1: number, thick: number, stuff: Stuff) => {
    const rings = steps(0, 1, 22).map((t) => {
      const at = from + (to - from) * t
      const w = w0 + (w1 - w0) * t * t
      const bend = -0.45 * at * Math.abs(at)
      return Array.from({ length: 14 }, (_, j) => {
        const a = (j / 14) * TURN
        return vec(Math.cos(a) * thick * (0.4 + (0.6 * w) / w0), at, bend + Math.sin(a) * w)
      })
    })
    add(knife, loft(rings), stuff)
  }
  length(0, -0.225, 0.021, 0.006, 0.01, SHEATH)
  length(0.112, 0.01, 0.0125, 0.0135, 0.0105, BONE)
  add(knife, new RoundedBoxGeometry(0.016, 0.008, 0.05, 3, 0.003), BRASS, [0, 0.004, 0])
  add(knife, new THREE.SphereGeometry(0.0125, 14, 10), BRASS, [0, 0.118, -0.002])
  return fused(g)
}
