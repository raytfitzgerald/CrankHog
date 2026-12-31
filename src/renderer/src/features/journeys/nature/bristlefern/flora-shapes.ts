import { pick } from '@core/nature/noise'
import * as THREE from 'three'

// The shapes of what grows on the coast: cards bent as fronds bend, on trunks.
// One unit is a metre. A point of wood has a `uv` below nothing, so the leaf's
// picture isn't asked there.

const smooth = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b)
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
/** Each leaf a golden angle round from the last. */
const TURN = 2.39996

interface Frond {
  from: THREE.Vector3
  /** Which way it goes, and how steeply it starts, radians. */
  dir: number
  rise: number
  long: number
  wide: number
  droop: number
  /** How far its two halves fold down from the stem. */
  fold: number
  parts: number
  shade: (t: number) => number
  roll?: number
  /** The part of the picture it wears, across. */
  across?: readonly [number, number]
}

class Shape {
  private readonly p: number[] = []
  private readonly n: number[] = []
  private readonly c: number[] = []
  private readonly u: number[] = []
  private readonly i: number[] = []

  private point(p: THREE.Vector3, n: THREE.Vector3, c: readonly [number, number, number], u: number, v: number): void {
    this.p.push(p.x, p.y, p.z)
    this.n.push(n.x, n.y, n.z)
    this.c.push(...c)
    this.u.push(u, v)
  }

  frond({ from, dir, rise, long, wide, droop, fold, parts, shade, roll = 0, across = [0, 1] }: Frond): void {
    const d = v3(Math.cos(dir), 0, Math.sin(dir))
    const s = v3(-Math.sin(dir), 0, Math.cos(dir))
    const p = from.clone()
    let a = rise
    const k = this.p.length / 3
    for (let j = 0; j <= parts; j++) {
      const t = j / parts
      const along = d.clone().multiplyScalar(Math.cos(a)).setY(Math.sin(a))
      const up = d.clone().multiplyScalar(-Math.sin(a)).setY(Math.cos(a))
      const side = s.clone().multiplyScalar(Math.cos(roll * t)).addScaledVector(up, Math.sin(roll * t))
      const b = shade(t)
      for (const q of [-1, 0, 1]) {
        const at = p.clone().addScaledVector(side, q * wide * 0.5).addScaledVector(up, -Math.abs(q) * fold * wide)
        const n = up.clone().multiplyScalar(0.75).addScaledVector(side, q * 0.35).addScaledVector(d, 0.2).normalize()
        this.point(at, n, [b, b, b], across[0] + ((across[1] - across[0]) * (q + 1)) / 2, t)
      }
      p.addScaledVector(along, long / parts)
      a -= (droop / parts) * (0.5 + t)
    }
    for (let j = 0; j < parts; j++) for (let q = 0; q < 2; q++) {
      const e = k + j * 3 + q
      this.i.push(e, e + 1, e + 3, e + 1, e + 4, e + 3)
    }
  }

  /** A flat card at `c` that faces `n`, lit as if it faced `lit`. */
  card(c: THREE.Vector3, n: THREE.Vector3, up: THREE.Vector3, half: number, b: number, lit: THREE.Vector3): void {
    const x = up.clone().cross(n).normalize()
    const y = n.clone().cross(x)
    const k = this.p.length / 3
    for (const [a, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) this.point(c.clone().addScaledVector(x, a * half).addScaledVector(y, q * half), lit, [b, b, b], (a + 1) / 2, (q + 1) / 2)
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }

  trunk(points: THREE.Vector3[], r: (t: number) => number, colour: (t: number, a: number) => readonly [number, number, number], round: number, steps: number): void {
    const line = new THREE.CatmullRomCurve3(points)
    const k = this.p.length / 3
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const at = line.getPoint(t)
      const along = line.getTangent(t)
      const a0 = v3(1).addScaledVector(along, -along.x).normalize()
      const b0 = along.clone().cross(a0)
      for (let j = 0; j <= round; j++) {
        const a = (j / round) * Math.PI * 2
        const n = a0.clone().multiplyScalar(Math.cos(a)).addScaledVector(b0, Math.sin(a))
        this.point(at.clone().addScaledVector(n, r(t)), n, colour(t, a), -1, t)
      }
    }
    for (let i = 0; i < steps; i++) for (let j = 0; j < round; j++) {
      const e = k + i * (round + 1) + j
      this.i.push(e, e + round + 1, e + 1, e + 1, e + round + 1, e + round + 2)
    }
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2))
    g.setIndex(this.i)
    return g
  }
}

type Rgb = readonly [number, number, number]
const bark =
  (seed: number, c: Rgb) =>
  (t: number, a: number): Rgb => {
    const b = 0.8 + 0.3 * pick(Math.floor(a * 2) + seed, Math.floor(t * 22))
    return [c[0] * b, c[1] * b, c[2] * b]
  }
/** The bough's part of the tree's picture, and the hanging moss's. */
const BOUGH = [0.005, 0.74] as const
const MOSS = [0.77, 0.995] as const

/** A giant of the forest, 40 m high: a bare trunk, then boughs in tiers that bow down, hung with moss. */
export function giantTree(seed: number, high = 40): THREE.BufferGeometry {
  const s = new Shape()
  const lean = v3((pick(seed, 2) - 0.5) * 1.6, high, (pick(seed, 3) - 0.5) * 1.6)
  const r = (t: number) => high * (0.0225 * (1 - t) ** 0.9 + 0.002 + 0.016 * Math.exp(-t * 26))
  s.trunk([v3(0, -1.2), v3(lean.x * 0.2, high * 0.35, lean.z * 0.2), v3(lean.x * 0.6, high * 0.7, lean.z * 0.6), lean], r, bark(seed, [0.17, 0.115, 0.078]), 9, 9)
  const boughs = 104
  const low = 0.2 + 0.06 * pick(seed, 5)
  for (let i = 0; i < boughs; i++) {
    const t = ((i + 0.5) / boughs) ** 0.86
    const y = low + (1 - low) * t * 0.985
    const reach = high * 0.185 * ((1 - t) ** 0.7 * 0.9 + 0.07) * (0.65 + 0.55 * pick(i, seed + 3)) * (t < 0.12 ? 0.6 + 3 * t : 1)
    const on = v3(lean.x * y * 0.8, y * high, lean.z * y * 0.8)
    const bright = 0.5 + 0.35 * t
    s.frond({
      from: on, dir: i * TURN + pick(i, seed) * 0.6, rise: 0.28 - 0.25 * pick(i, 9), long: reach, wide: reach * 0.74, droop: 0.95 + 0.7 * pick(i, 5), fold: 0.16, parts: 3,
      shade: (k) => bright * (0.55 + 0.6 * k), roll: (pick(i, 6) - 0.5) * 0.8, across: BOUGH,
    })
  }
  for (let i = 0; i < 26; i++) {
    const t = low * 0.7 + 0.42 * pick(i, seed + 40)
    const a = pick(i, seed + 41) * 6.283
    const out = high * (0.014 + 0.07 * pick(i, seed + 42) * smooth(low * 0.8, low + 0.12, t))
    const long = high * (0.03 + 0.05 * pick(i, seed + 43))
    s.frond({
      from: v3(Math.cos(a) * out, t * high, Math.sin(a) * out), dir: a + 1.57, rise: -1.45, long, wide: long * 0.42, droop: 0.1, fold: 0, parts: 1, shade: (k) => 0.95 - 0.25 * k, across: MOSS,
    })
  }
  return s.geometry()
}

/** A dead giant, broken off, silver. */
export function snag(seed: number, high = 40): THREE.BufferGeometry {
  const s = new Shape()
  const top = high * (0.42 + 0.2 * pick(seed, 1))
  const grey = bark(seed, [0.3, 0.28, 0.25])
  s.trunk([v3(0, -1), v3(0.5, top * 0.5, 0.2), v3(0.8, top, -0.3)], (t) => high * (0.017 * (1 - 0.72 * t) + 0.012 * Math.exp(-t * 14)), grey, 8, 7)
  for (let i = 0; i < 9; i++) {
    const y = top * (0.35 + 0.6 * pick(i, seed))
    const a = i * TURN
    const long = high * (0.02 + 0.06 * pick(i, seed + 2))
    s.trunk([v3(0.5, y, 0), v3(Math.cos(a) * long * 0.6, y + long * 0.05, Math.sin(a) * long * 0.6), v3(Math.cos(a) * long, y - long * 0.12, Math.sin(a) * long)], (t) => 0.16 * (1 - 0.8 * t), grey, 4, 3)
  }
  return s.geometry()
}

/** A giant that fell long ago: a mossy trunk on its side with ferns along its back. */
export function fallenGiant(seed: number): THREE.BufferGeometry {
  const s = new Shape()
  const mossy = (t: number, a: number): Rgb => {
    const b = 0.7 + 0.5 * pick(Math.floor(a * 3) + seed, Math.floor(t * 20))
    return [0.095 * b, 0.115 * b, 0.032 * b]
  }
  s.trunk([v3(-7, 0.35), v3(-2, 0.5, 0.25), v3(3, 0.42, 0.1), v3(7.5, 0.3, -0.3)], (t) => 0.78 - 0.3 * t + 0.35 * Math.exp(-t * 16), mossy, 10, 10)
  for (let i = 0; i < 26; i++) {
    const x = -6 + 12.5 * pick(i, seed)
    const base = v3(x, 1.02 - 0.03 * (x + 7), (pick(i, 2) - 0.5) * 0.7)
    s.frond({ from: base, dir: pick(i, 3) * 6.283, rise: 1 - 0.4 * pick(i, 4), long: 0.5 + 0.5 * pick(i, 5), wide: 0.24, droop: 1.5, fold: 0.12, parts: 3, shade: (k) => 0.7 + 0.4 * k })
  }
  return s.geometry()
}

/** A clump of ferns, fronds arching out all round, one unit across to a side. */
export function fernClump(seed: number, long: number): THREE.BufferGeometry {
  const s = new Shape()
  const fronds = 11
  for (let i = 0; i < fronds; i++) {
    const l = long * (0.72 + 0.4 * pick(i, seed))
    s.frond({ from: v3(0, 0, 0), dir: i * TURN + 0.5 * pick(i, seed + 1), rise: 1.25 - 0.55 * pick(i, seed + 2), long: l, wide: l * 0.3, droop: 1.5 + 0.7 * pick(i, seed + 3), fold: 0.16, parts: 4, shade: (t) => 0.45 + 0.65 * t })
  }
  return s.geometry()
}

/** Gorse and heather: a low cushion of upright sprigs in flower. */
export function heathBush(seed: number): THREE.BufferGeometry {
  const s = new Shape()
  for (let i = 0; i < 15; i++) {
    const a = i * TURN
    const out = 0.52 * Math.sqrt((i + 0.5) / 15)
    const d = v3(Math.cos(a), 0, Math.sin(a))
    const c = d.clone().multiplyScalar(out).setY(0.32 + 0.12 * (1 - out) + 0.08 * pick(i, seed))
    s.card(c, d.clone().add(v3(pick(i, 3) - 0.5, 0.35, pick(i, 4) - 0.5)).normalize(), v3(d.x * 0.35, 1, d.z * 0.35).normalize(), 0.36, 0.55 + 0.5 * pick(i, seed + 6), d.clone().multiplyScalar(0.5).setY(0.9).normalize())
  }
  return s.geometry()
}
