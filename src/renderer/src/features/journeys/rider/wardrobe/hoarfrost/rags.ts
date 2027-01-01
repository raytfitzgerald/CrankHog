import * as THREE from 'three'
import { plain, vec, type Stuff } from '../mountaineer/stuff'
import { ragColour } from './camo'

// The rags: hundreds of short torn strips, each tied on at a place on the cloth and hanging from it. They're ribbons of
// a few corners each, sewn into one mesh for each bone they move with.

/** The same numbers every time, from a seed. */
export function dice(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}
export interface Tied {
  at: THREE.Vector3
  out: THREE.Vector3
  /** A corner of the cloth nearby, to know which bone moves it. */
  corner?: number
}
export interface Cut {
  /** Shortest and longest, m. */
  long: readonly [number, number]
  wide: readonly [number, number]
  /** Which way they hang, before they splay. */
  fall?: THREE.Vector3
  /** How far they stand off where they're tied. */
  lift?: number
  /** How much they splay, 0 to 1. */
  wild?: number
}
// lit like the cloth they lie on: a strip seen from behind would otherwise go black in the sun
const RAG: Stuff = plain('#ffffff', 0.95, -1)
const SEGMENTS = 4

/** One mesh of rags, a strip at each place in `tied` (to be sewn in, `fused`). */
export function rags(tied: readonly Tied[], cut: Cut, roll: () => number): THREE.Mesh {
  const pos: number[] = []
  const col: number[] = []
  const nor: number[] = []
  const index: number[] = []
  const fall = (cut.fall ?? vec(0, -1, 0)).clone().normalize()
  const { lift = 0.006, wild = 0.5 } = cut
  const [p, d, side, out] = [vec(), vec(), vec(), vec()]
  for (const t of tied) {
    const long = cut.long[0] + (cut.long[1] - cut.long[0]) * roll() ** 1.4
    const wide = cut.wide[0] + (cut.wide[1] - cut.wide[0]) * roll()
    const c = ragColour(roll()).clone().multiplyScalar(0.86 + 0.2 * roll())
    out.copy(t.out).normalize()
    // along the cloth, the way it hangs, a little astray
    d.copy(fall).add(vec(roll() - 0.5, (roll() - 0.5) * 0.6, roll() - 0.5).multiplyScalar(2 * wild))
    d.addScaledVector(out, -d.dot(out) * 0.92)
    if (d.lengthSq() < 1e-4) d.set(roll() - 0.5, -0.2, roll() - 0.5)
    d.normalize()
    side.crossVectors(d, out).normalize()
    const twist = (roll() - 0.5) * 1.4
    const curl = (0.1 + 0.5 * roll()) * (roll() < 0.35 ? 1.6 : 1)
    const base = pos.length / 3
    p.copy(t.at).addScaledVector(out, lift * (0.3 + roll()))
    for (let i = 0; i <= SEGMENTS; i++) {
      const k = i / SEGMENTS
      const a = twist * k
      const w = (wide / 2) * (i === SEGMENTS ? 0.35 + 0.5 * roll() : 0.85 + 0.3 * roll())
      const sx = vec().copy(side).multiplyScalar(Math.cos(a)).addScaledVector(out, Math.sin(a))
      // up off the cloth where it's tied, then over and down to it
      const q = p.clone().addScaledVector(d, long * k).addScaledVector(out, long * curl * (k - k * k) * 1.1)
      for (const s of [-1, 1]) {
        const torn = i === SEGMENTS ? s * (roll() - 0.5) * 0.012 : 0
        pos.push(q.x + sx.x * s * w + d.x * torn, q.y + sx.y * s * w + d.y * torn, q.z + sx.z * s * w + d.z * torn)
        // mostly the way the cloth faces, a little of the strip's own turn
        const n = vec().copy(out).multiplyScalar(0.8).addScaledVector(side, 0.45 * Math.sin(a) - 0.12 * s).addScaledVector(d, 0.3 * (k - 0.4)).normalize()
        nor.push(n.x, n.y, n.z)
        const shade = 0.72 + 0.28 * Math.min(1, k * 2.2)
        col.push(c.r * shade, c.g * shade, c.b * shade)
      }
      if (i < SEGMENTS) {
        const b = base + i * 2
        index.push(b, b + 1, b + 2, b + 1, b + 3, b + 2)
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(index)
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  const m = new THREE.Mesh(g)
  m.userData.stuff = RAG
  return m
}

/** `n` places on a shape, spread by area, where `keep` says; each with the way out there. */
export function places(g: THREE.BufferGeometry, n: number, roll: () => number, keep: (p: THREE.Vector3, out: THREE.Vector3) => boolean = () => true): Tied[] {
  const at = g.getAttribute('position')
  const index = g.index!
  const sums: number[] = []
  const tris: number[] = []
  let sum = 0
  const [a, b, c, m, o] = [vec(), vec(), vec(), vec(), vec()]
  for (let i = 0; i < index.count; i += 3) {
    a.fromBufferAttribute(at, index.getX(i))
    b.fromBufferAttribute(at, index.getX(i + 1))
    c.fromBufferAttribute(at, index.getX(i + 2))
    m.copy(a).add(b).add(c).divideScalar(3)
    o.crossVectors(b.sub(a), c.sub(a))
    const area = o.length()
    if (area < 1e-12 || !keep(m, o.divideScalar(area))) continue
    sums.push((sum += area))
    tris.push(i)
  }
  if (!tris.length) return []
  return Array.from({ length: n }, () => {
    const want = roll() * sum
    let [lo, hi] = [0, sums.length - 1]
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (sums[mid]! < want) lo = mid + 1
      else hi = mid
    }
    const i = tris[lo]!
    let [u, v] = [roll(), roll()]
    if (u + v > 1) [u, v] = [1 - u, 1 - v]
    a.fromBufferAttribute(at, index.getX(i))
    b.fromBufferAttribute(at, index.getX(i + 1)).sub(a)
    c.fromBufferAttribute(at, index.getX(i + 2)).sub(a)
    return { at: vec().copy(a).addScaledVector(b, u).addScaledVector(c, v), out: vec().crossVectors(b, c).normalize(), corner: index.getX(i) }
  })
}
