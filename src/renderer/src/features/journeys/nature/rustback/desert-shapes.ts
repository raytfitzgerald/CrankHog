import { clamp, pick, smooth } from '@core/nature'
import * as THREE from 'three'

// What grows in Rustback Canyon, one unit high, all made here: cottonwoods and
// junipers, brush, yucca, prickly pear and dry grass.

type Rgb = readonly [number, number, number]
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const times = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k]
const between = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

/** Numbers one after the other, the same each time for a seed. */
function dice(seed: number): () => number {
  let k = seed * 100
  return () => pick(k++, seed + 3)
}

class Shape {
  private readonly p: number[] = []
  private readonly c: number[] = []
  private readonly n: number[] = []

  tri(a: THREE.Vector3, b: THREE.Vector3, d: THREE.Vector3, facing: THREE.Vector3, ca: Rgb, cb: Rgb = ca, cd: Rgb = ca): void {
    this.p.push(a.x, a.y, a.z, b.x, b.y, b.z, d.x, d.y, d.z)
    this.c.push(...ca, ...cb, ...cd)
    for (let i = 0; i < 3; i++) this.n.push(facing.x, facing.y, facing.z)
  }

  limb(a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number, colour: Rgb, sides: number): void {
    const d = b.clone().sub(a).normalize()
    const u = V(1, 0.3, 0.2).cross(d).normalize()
    const w = d.clone().cross(u)
    const round = (o: THREE.Vector3, r: number, i: number) => {
      const t = (i / sides) * Math.PI * 2
      return o.clone().addScaledVector(u, Math.cos(t) * r).addScaledVector(w, Math.sin(t) * r)
    }
    for (let i = 0; i < sides; i++) {
      const t = ((i + 0.5) / sides) * Math.PI * 2
      const facing = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t))
      const c = times(colour, 0.8 + 0.4 * pick(i, this.p.length))
      this.tri(round(a, ra, i), round(a, ra, i + 1), round(b, rb, i + 1), facing, c)
      this.tri(round(a, ra, i), round(b, rb, i + 1), round(b, rb, i), facing, c)
    }
  }

  done(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3))
    return g
  }
}

interface Leafy {
  leaf: Rgb
  leaf2: Rgb
  bark: Rgb
  leaves: number
  sizeM: number
  spread: number
  /** How straight up its limbs go. */
  up: number
  trunk: number
  /** How far down its leaves come: 0 only at the ends of its limbs, 1 to the ground. */
  skirt?: number
}
/** `fine` is more and smaller leaves, for the picture that stands in for it further off. */
export const COTTONWOOD = (fine: boolean): Leafy => ({ leaf: [0.24, 0.27, 0.035], leaf2: [0.52, 0.39, 0.035], bark: [0.3, 0.25, 0.2], leaves: fine ? 14000 : 6500, sizeM: fine ? 0.0125 : 0.0185, spread: 0.62, up: 0.75, trunk: 0.032 })
export const JUNIPER = (fine: boolean): Leafy => ({ leaf: [0.13, 0.18, 0.075], leaf2: [0.21, 0.255, 0.1], bark: [0.22, 0.15, 0.11], leaves: fine ? 10500 : 3600, sizeM: fine ? 0.0175 : 0.029, spread: 0.8, up: 0.42, trunk: 0.05, skirt: 0.75 })

/** A tree that branches and branches again, its leaves in clumps at the ends. */
export function broadTree(seed: number, o: Leafy): THREE.BufferGeometry {
  const g = new Shape()
  const r = dice(seed)
  const tips: THREE.Vector3[] = []
  const grow = (a: THREE.Vector3, d: THREE.Vector3, l: number, thick: number, n: number) => {
    const b = a.clone().addScaledVector(d, l * 0.55).add(V((r() - 0.5) * l * 0.2, 0, (r() - 0.5) * l * 0.2))
    const e = b.clone().addScaledVector(d.clone().add(V((r() - 0.5) * 0.5, 0.1, (r() - 0.5) * 0.5)).normalize(), l * 0.5)
    const sides = n > 2 ? 6 : 3
    g.limb(a, b, thick, thick * 0.8, o.bark, sides)
    g.limb(b, e, thick * 0.8, thick * 0.6, o.bark, sides)
    if (n <= 1) tips.push(b, e)
    else if (n === 2) tips.push(e)
    if (n <= 0) return
    const arms = n >= 3 ? 4 : 3
    for (let i = 0; i < arms; i++) {
      const t = ((i + r() * 0.7) / arms) * Math.PI * 2
      const q = d.clone().multiplyScalar(o.up).add(V(Math.cos(t) * o.spread, 0.25 + r() * 0.3, Math.sin(t) * o.spread)).normalize()
      grow(i % 2 ? e : b.clone().lerp(e, 0.6), q, l * (0.62 + 0.2 * r()), thick * 0.58, n - 1)
    }
  }
  grow(V(0, -0.02, 0), V((r() - 0.5) * 0.25, 1, (r() - 0.5) * 0.25).normalize(), 0.3, o.trunk, 3)
  const heart = V(0, 0.62, 0)
  if (o.skirt) for (const t of [...tips]) if (r() < o.skirt) tips.push(V(t.x * (0.6 + 0.35 * r()), t.y * (0.12 + 0.6 * r()), t.z * (0.6 + 0.35 * r())))
  const each = Math.max(3, Math.round(o.leaves / tips.length))
  const about = () => V(r() - 0.5, r() - 0.5, r() - 0.5)
  for (const t of tips) {
    const shade = 0.7 + 0.6 * r()
    for (let i = 0; i < each; i++) {
      const q = about().multiplyScalar(0.15 * (1 + r()))
      const p = t.clone().add(q)
      const facing = p.clone().sub(heart).normalize().add(q.clone().normalize().multiplyScalar(0.6)).add(V(0, 0.35, 0)).normalize()
      const u = about().normalize().multiplyScalar(o.sizeM * (0.7 + 0.6 * r()))
      const w = about().cross(u).normalize().multiplyScalar(o.sizeM * 0.5)
      const c = times(between(o.leaf, o.leaf2, r()), (0.6 + 0.6 * smooth(0.2, 1, p.y) + 0.2 * facing.y) * shade * (0.8 + 0.4 * r()))
      g.tri(p.clone().sub(u), p.clone().add(w), p.clone().add(u), facing, c)
      g.tri(p.clone().sub(u), p.clone().add(u), p.clone().sub(w), facing, c)
    }
  }
  return g.done()
}

/** Brush: a dome of thin stems, small leaves up them. Fewer stems are wider ones, so it keeps its size. */
export function brush(seed: number, stems: number, leavesEach: number): THREE.BufferGeometry {
  const g = new Shape()
  const r = dice(seed + 9)
  const wide = Math.sqrt(90 / stems)
  for (let i = 0; i < stems; i++) {
    const a = r() * Math.PI * 2
    const e = r() ** 0.6 * 1.35
    const l = 0.55 + 0.5 * r()
    const tip = V(Math.cos(a) * Math.sin(e) * l, Math.cos(e) * l * 0.85 + 0.05, Math.sin(a) * Math.sin(e) * l)
    const low = tip.clone().multiplyScalar(0.42)
    low.y *= 0.7
    const s = V(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(0.034 * wide * (1 + r()))
    const facing = tip.clone().normalize().add(V(0, 0.5, 0)).normalize()
    const c = times(between([0.17, 0.19, 0.125], [0.31, 0.32, 0.215], r()), 0.7 + 0.5 * r())
    const dark = times(c, 0.34)
    g.tri(low.clone().sub(s), low.clone().add(s), tip, facing, dark, dark, c)
    for (let q = 0; q < leavesEach; q++) {
      const p = low.clone().lerp(tip, 0.4 + 0.6 * r()).add(V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.14))
      const u = V(r() - 0.5, r() * 0.8, r() - 0.5).normalize().multiplyScalar((0.075 + 0.04 * r()) * wide)
      const w = V(r() - 0.5, 0, r() - 0.5).normalize().multiplyScalar(0.034 * wide)
      g.tri(p.clone().sub(w), p.clone().add(w), p.clone().add(u), facing, times(c, 0.8), times(c, 0.8), times(c, 1.15))
    }
  }
  return g.done()
}

/** A yucca: a ball of stiff blades, some with last summer's stalk. */
export function yucca(seed: number, blades: number, stalk: boolean): THREE.BufferGeometry {
  const g = new Shape()
  const wide = 0.028 * Math.sqrt(90 / blades)
  for (let i = 0; i < blades; i++) {
    const a = i * 2.4
    const e = 0.12 + 1.35 * (i / blades) ** 0.8
    const d = V(Math.cos(a) * Math.sin(e), Math.cos(e), Math.sin(a) * Math.sin(e))
    const s = V(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(wide)
    const l = 0.75 + 0.35 * pick(i, seed + 31)
    const m = d.clone().multiplyScalar(l * 0.5)
    const c = times([0.17, 0.23, 0.085], 0.8 + 0.5 * pick(i + 99, seed))
    const facing = d.clone().add(V(0, 0.5, 0)).normalize()
    const dark = times(c, 0.4)
    g.tri(s.clone().negate(), s, m.clone().add(s), facing, dark, dark, c)
    g.tri(s.clone().negate(), m.clone().add(s), m.clone().sub(s), facing, dark, c, c)
    g.tri(m.clone().sub(s), m.clone().add(s), d.clone().multiplyScalar(l), facing, c, c, [0.45, 0.36, 0.16])
  }
  if (stalk) {
    g.limb(V(0, 0, 0), V(0.05, 2.1, 0), 0.025, 0.015, [0.3, 0.24, 0.1], 4)
    for (let i = 0; i < 44; i++) {
      const t = i / 44
      const p = V(0.03 + 0.02 * t, 1.1 + t, 0).add(V(Math.cos(i * 2.4), -0.3, Math.sin(i * 2.4)).multiplyScalar(0.13 * (1 - t * 0.7)))
      const q = V(pick(i, seed) - 0.5, -0.7, pick(i + 7, seed) - 0.5).multiplyScalar(0.12)
      g.tri(p, p.clone().add(q), p.clone().add(q.clone().applyAxisAngle(V(0, 1, 0), 1)), V(Math.cos(i * 2.4), 0.4, Math.sin(i * 2.4)), [0.75, 0.66, 0.45])
    }
  }
  return g.done()
}

/** Prickly pear: flat pads growing from the edges of pads, with red fruit. */
export function pricklyPear(seed: number, round: number): THREE.BufferGeometry {
  const g = new Shape()
  const r = dice(seed + 61)
  const pad = (c: THREE.Vector3, up: THREE.Vector3, s: number, n: number) => {
    const t = r() * Math.PI
    const flat = V(Math.cos(t), 0, Math.sin(t))
    const w = up.clone().cross(flat).normalize()
    flat.crossVectors(w, up)
    const m = c.clone().addScaledVector(up, s * 0.55)
    const colour = times([0.13, 0.21, 0.085], 0.8 + 0.5 * r())
    const edge = (i: number) => {
      const a = (i / round) * Math.PI * 2
      return m.clone().addScaledVector(w, Math.sin(a) * s * 0.42).addScaledVector(up, -Math.cos(a) * s * 0.55)
    }
    for (let i = 0; i < round; i++) {
      for (const side of [-1, 1]) {
        const facing = flat.clone().multiplyScalar(side).add(edge(i).sub(m).normalize().multiplyScalar(0.5)).normalize()
        g.tri(m.clone().addScaledVector(flat, side * s * 0.09), edge(i), edge(i + 1), facing, colour, times(colour, 1.15), times(colour, 1.15))
      }
    }
    if (n > 0) {
      const more = r() > 0.5 ? 3 : 2
      for (let i = 0; i < more; i++) {
        const a = (i - 1 + r() * 0.5) * 0.75
        const way = up.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)).add(V(r() - 0.5, 0.25, r() - 0.5).multiplyScalar(0.5)).normalize()
        pad(m.clone().addScaledVector(up, Math.cos(a) * s * 0.5).addScaledVector(w, Math.sin(a) * s * 0.4), way, s * (0.75 + 0.2 * r()), n - 1)
      }
    } else if (r() > 0.4) {
      for (let i = 0; i < 3; i++) {
        const p = m.clone().addScaledVector(up, s * 0.52).addScaledVector(w, (i - 1) * s * 0.2)
        const top = p.clone().addScaledVector(up, 0.03)
        g.limb(p, top, 0.009, 0.017, [0.27, 0.05, 0.045], 5)
        g.limb(top, p.clone().addScaledVector(up, 0.045), 0.017, 0.006, [0.3, 0.07, 0.05], 5)
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57
    pad(V(Math.cos(a) * 0.22, -0.03, Math.sin(a) * 0.22), V(Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4).normalize(), 0.36, 1)
  }
  return g.done()
}

/** A tuft of dry grass, pale at the tips. Its colour comes from where it grows. */
export function dryTuft(blades: number): THREE.BufferGeometry {
  const g = new Shape()
  const wide = 0.03 * Math.sqrt(16 / blades)
  for (let i = 0; i < blades; i++) {
    const a = i * 2.4
    const out = 0.12 + 0.5 * pick(i, 5)
    const s = V(-Math.sin(a) * wide, 0, Math.cos(a) * wide)
    const b = V(Math.cos(a) * 0.08, 0, Math.sin(a) * 0.08)
    const k = 0.8 + 0.4 * clamp(pick(i, 8))
    g.tri(b.clone().sub(s), b.clone().add(s), V(Math.cos(a) * (0.08 + out), 0.6 + 0.4 * pick(i, 3), Math.sin(a) * (0.08 + out)), V(Math.cos(a) * 0.3, 0.95, Math.sin(a) * 0.3), [0.27, 0.28, 0.27], [0.27, 0.28, 0.27], [1.05 * k, 1.05 * k, 1 * k])
  }
  return g.done()
}
