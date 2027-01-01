import { pick } from '@core/nature/noise'
import * as THREE from 'three'

// A block broken off something bigger: a box with its corners and edges cut
// away by flat planes, so every side is a real flat side and every edge a sharp
// one. A metre across, to be stretched and turned where it lies.

interface Plane {
  n: THREE.Vector3
  d: number
}

const CUTS = 11

function planesOf(shape: number): Plane[] {
  const r = (k: number) => pick(shape * 37 + k, 911 + shape * 5)
  const out: Plane[] = []
  const add = (x: number, y: number, z: number, d: number) => out.push({ n: new THREE.Vector3(x, y, z).normalize(), d })
  const lean = (k: number) => (r(k) - 0.5) * 0.34
  add(1, lean(1), lean(2), 0.42 + 0.08 * r(3))
  add(-1, lean(4), lean(5), 0.42 + 0.08 * r(6))
  add(lean(7), lean(8), 1, 0.38 + 0.1 * r(9))
  add(lean(10), lean(11), -1, 0.38 + 0.1 * r(12))
  add(lean(13) * 1.5, 1, lean(14) * 1.5, 0.45 + 0.05 * r(15))
  add(0, -1, 0, 0.5)
  for (let c = 0; c < CUTS; c++) {
    const turn = r(20 + c) * Math.PI * 2
    // most take an upright edge off, some a corner off the top
    const up = r(40 + c) < 0.62 ? (r(60 + c) - 0.45) * 0.6 : 0.5 + 0.6 * r(60 + c)
    add(Math.cos(turn) * Math.cos(up), Math.sin(up), Math.sin(turn) * Math.cos(up), 0.4 + 0.17 * r(80 + c))
  }
  return out
}

/** The flat sides of what's inside all the planes, each as its corners in order. */
function sides(planes: readonly Plane[]): { n: THREE.Vector3; at: THREE.Vector3[] }[] {
  return planes.flatMap((p, i) => {
    const u = new THREE.Vector3(Math.abs(p.n.y) > 0.9 ? 1 : 0, Math.abs(p.n.y) > 0.9 ? 0 : 1, 0).cross(p.n).normalize()
    const v = p.n.clone().cross(u)
    const mid = p.n.clone().multiplyScalar(p.d)
    let at = ([[-2, -2], [2, -2], [2, 2], [-2, 2]] as const).map(([a, b]) => mid.clone().addScaledVector(u, a).addScaledVector(v, b))
    for (const [j, q] of planes.entries()) {
      if (j === i) continue
      const kept: THREE.Vector3[] = []
      at.forEach((a, k) => {
        const b = at[(k + 1) % at.length]!
        const [da, db] = [q.n.dot(a) - q.d, q.n.dot(b) - q.d]
        if (da <= 0) kept.push(a)
        if (da < 0 !== db < 0 && da !== db) kept.push(a.clone().lerp(b, da / (da - db)))
      })
      at = kept
    }
    return at.length > 2 ? [{ n: p.n, at }] : []
  })
}

/** `finer` splits each side up and knocks it about a little, for the ones close by. */
export function blockShape(shape: number, finer: boolean): THREE.BufferGeometry {
  const position: number[] = []
  const a = new THREE.Vector3()
  const knock = (p: THREE.Vector3) => {
    const r = (k: number) => pick(Math.round(p.x * 997) + k * 31, Math.round(p.y * 997) * 3 + Math.round(p.z * 997) * 7 + k) - 0.5
    return a.set(p.x + r(1) * 0.05, p.y + r(2) * 0.05, p.z + r(3) * 0.05)
  }
  const tri = (p: THREE.Vector3, q: THREE.Vector3, s: THREE.Vector3, deep: number) => {
    if (deep === 0) {
      for (const k of [p, q, s]) {
        const o = finer ? knock(k) : k
        position.push(o.x, o.y, o.z)
      }
      return
    }
    const [pq, qs, sp] = [p.clone().lerp(q, 0.5), q.clone().lerp(s, 0.5), s.clone().lerp(p, 0.5)]
    tri(p, pq, sp, deep - 1)
    tri(pq, q, qs, deep - 1)
    tri(sp, qs, s, deep - 1)
    tri(pq, qs, sp, deep - 1)
  }
  for (const { at } of sides(planesOf(shape))) for (let k = 1; k < at.length - 1; k++) tri(at[0]!, at[k]!, at[k + 1]!, finer ? 1 : 0)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  g.computeVertexNormals()
  return g
}
