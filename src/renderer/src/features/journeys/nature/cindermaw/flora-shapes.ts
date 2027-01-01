import { pick } from '@core/nature/noise'
import * as THREE from 'three'

// The shapes of what grows on the island: cards bent as fronds bend, on trunks.
// One unit is a metre. A point of wood has a `uv` below nothing, so the leaf's
// picture isn't asked there.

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

  frond({ from, dir, rise, long, wide, droop, fold, parts, shade, roll = 0 }: Frond): void {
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
        this.point(at, n, [b, b, b], (q + 1) / 2, t)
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

const smooth = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b)

export function palm(seed: number, high = 11): THREE.BufferGeometry {
  const s = new Shape()
  const a = pick(seed, 1) * 6.28
  const lean = 1.2 + 2.6 * pick(seed, 2)
  const top = v3(Math.cos(a) * lean, high, Math.sin(a) * lean)
  s.trunk(
    [v3(0, -0.6), v3(top.x * 0.12, high * 0.3, top.z * 0.12), v3(top.x * 0.45, high * 0.68, top.z * 0.45), top],
    (t) => 0.2 - 0.09 * t + 0.13 * Math.exp(-t * 14),
    (t) => {
      const b = 0.8 + 0.25 * Math.sin(t * 60)
      return [0.27 * b, 0.235 * b, 0.19 * b]
    },
    7,
    14,
  )
  const fronds = 26
  for (let i = 0; i < fronds; i++) {
    const q = i / fronds
    s.frond({
      from: top, dir: i * TURN + seed, rise: 1 - 1.5 * q + 0.25 * (pick(seed, i + 20) - 0.5), long: 4.9 + 1.1 * pick(seed, i + 50), wide: 1.7,
      droop: 1.9 + 0.8 * pick(i, seed), fold: 0.12 + 0.1 * pick(i, seed + 4), parts: 6, shade: (t) => (0.55 + 0.55 * t) * (1.15 - 0.55 * q), roll: (pick(i, seed + 9) - 0.5) * 1.1,
    })
  }
  return s.geometry()
}

export function treeFern(seed: number, high = 3.6): THREE.BufferGeometry {
  const s = new Shape()
  const top = v3((pick(seed, 3) - 0.5) * 0.8, high, (pick(seed, 4) - 0.5) * 0.8)
  s.trunk(
    [v3(0, -0.4), v3(top.x * 0.4, high * 0.5, top.z * 0.4), top],
    (t) => 0.16 + 0.05 * (1 - t),
    (t, a) => {
      const b = 0.6 + 0.5 * Math.sin(t * 60 + Math.sin(a * 3) * 2)
      return [0.1 * b + 0.03, 0.075 * b + 0.025, 0.05 * b + 0.02]
    },
    6,
    8,
  )
  for (let i = 0; i < 18; i++) {
    const q = i / 18
    s.frond({
      from: top, dir: i * TURN + seed, rise: 0.95 - q, long: 2.5 + 0.5 * pick(seed, i), wide: 1.05,
      droop: 1.5 + 0.4 * pick(i, seed), fold: 0.08, parts: 6, shade: (t) => (0.5 + 0.6 * t) * (1.15 - 0.4 * q), roll: (pick(i, seed + 9) - 0.5) * 0.5,
    })
  }
  return s.geometry()
}

export function fernClump(seed: number): THREE.BufferGeometry {
  const s = new Shape()
  for (let i = 0; i < 10; i++)
    s.frond({ from: v3(), dir: i * TURN + seed, rise: 1.25 - 0.7 * pick(seed, i), long: 1 + 0.4 * pick(i, seed), wide: 0.4, droop: 1.5, fold: 0.06, parts: 4, shade: (t) => 0.35 + 0.8 * t })
  return s.geometry()
}

export function bananaClump(seed: number, high = 2.6): THREE.BufferGeometry {
  const s = new Shape()
  for (let i = 0; i < 8; i++) {
    const long = high * (0.65 + 0.5 * pick(i, seed))
    s.frond({
      from: v3(0, 0.1), dir: i * TURN + seed, rise: 1.5 - 0.55 * pick(seed, i), long, wide: long * 0.3,
      droop: 1.5 + 0.5 * pick(i, seed + 2), fold: 0.1, parts: 5, shade: (t) => 0.4 + 0.75 * t, roll: (pick(i, seed + 5) - 0.5) * 0.6,
    })
  }
  return s.geometry()
}

/** A broad-leaved forest tree: crowns of leafy sprays on a few limbs. */
export function forestTree(seed: number, high = 16): THREE.BufferGeometry {
  const s = new Shape()
  const crowns = 5 + Math.floor(pick(seed, 1) * 2.5)
  const fork = v3((pick(seed, 2) - 0.5) * 1.5, high * 0.5, (pick(seed, 3) - 0.5) * 1.5)
  const bark = (t: number, a: number): readonly [number, number, number] => {
    const b = 0.75 + 0.35 * pick(Math.floor(a * 2), Math.floor(t * 22))
    return [0.2 * b, 0.17 * b, 0.135 * b]
  }
  s.trunk([v3(0, -1), v3(fork.x * 0.3, high * 0.22, fork.z * 0.3), fork], (t) => 0.34 * (1 - 0.45 * t) + 0.35 * Math.exp(-t * 9), bark, 7, 9)
  const sprays = 46
  for (let k = 0; k < crowns; k++) {
    const a = (k / crowns) * Math.PI * 2 + pick(seed, k) * 0.7
    const out = k === 0 ? 0 : high * (0.16 + 0.12 * pick(k, seed))
    const c = v3(fork.x + Math.cos(a) * out, high * (0.72 + 0.18 * pick(k, seed + 5)) + (k === 0 ? high * 0.1 : 0), fork.z + Math.sin(a) * out)
    const r = high * (0.17 + 0.05 * pick(k, seed + 8))
    s.trunk([fork.clone().setY(fork.y - 0.5), fork.clone().lerp(c, 0.5).setY((fork.y + c.y) / 2 - high * 0.03), c], (t) => 0.17 * (1 - 0.6 * t), bark, 4, 4)
    for (let i = 0; i < sprays; i++) {
      const y = 1 - (2 * (i + 0.5)) / sprays
      if (y < -0.55) continue
      const q = Math.sqrt(1 - y * y)
      const b = i * TURN
      const d = v3(Math.cos(b) * q, y * 0.72, Math.sin(b) * q)
      const at = c.clone().addScaledVector(d, r * (0.72 + 0.34 * pick(i, k + seed)))
      const n = d.clone().add(v3(pick(i, 1) - 0.5, pick(i, 2) * 0.9, pick(i, 3) - 0.5)).normalize()
      const lit = d.clone().multiplyScalar(0.8).add(at.clone().sub(v3(fork.x, high * 0.6, fork.z)).normalize().multiplyScalar(0.6)).add(v3(0, 0.25)).normalize()
      s.card(at, n, v3(pick(i, 7) - 0.5, 1, pick(i, 8) - 0.5).normalize(), r * 0.42, 0.42 + 0.75 * smooth(-0.6, 0.9, y) * (0.75 + 0.4 * pick(i, k)), lit)
    }
  }
  return s.geometry()
}
