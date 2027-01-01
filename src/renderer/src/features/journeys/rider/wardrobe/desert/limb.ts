import type * as THREE from 'three'
import { add, strap, vec, type Stuff } from '../mountaineer/stuff'

// How far a limb (or the head) comes out from a line through its middle, all the way round and along: what the desert
// outfit's wraps, hood lining and visor are laid on, so they lie on either body and never in it.

const TURN = Math.PI * 2

export interface Limb {
  /** The point `t` along it (0 to 1), `angle` round it, `off` m out from the skin. */
  on(t: number, angle: number, off: number): THREE.Vector3
}

/** The part of the body (its `points`) within `max` m of the line from `a` to `b`. Angles start at the front (up, for a line that runs forward). */
export function limb(points: Float32Array, a: THREE.Vector3, b: THREE.Vector3, max: number, along = 14, round = 20): Limb {
  const axis = b.clone().sub(a)
  const length = axis.length()
  axis.normalize()
  const u = Math.abs(axis.z) > 0.7 ? vec(0, 1, 0) : vec(0, 0, 1)
  u.addScaledVector(axis, -u.dot(axis)).normalize()
  const w = vec().crossVectors(axis, u)
  const reach = Array.from({ length: along }, () => new Float32Array(round))
  const p = vec()
  for (let i = 0; i < points.length; i += 3) {
    p.set(points[i]!, points[i + 1]!, points[i + 2]!).sub(a)
    const t = p.dot(axis) / length
    if (t < -0.05 || t > 1.05) continue
    const [x, y] = [p.dot(u), p.dot(w)]
    const r = Math.hypot(x, y)
    if (r > max) continue
    const row = reach[Math.min(along - 1, Math.max(0, Math.round(t * (along - 1))))]!
    const j = (Math.round((Math.atan2(y, x) / TURN) * round) + round) % round
    row[j] = Math.max(row[j]!, r)
  }
  // where no point of the body fell, what's beside it
  for (let k = 0; k < 8; k++)
    for (let i = 0; i < along; i++)
      for (let j = 0; j < round; j++) {
        if (reach[i]![j]) continue
        const near = [reach[i]![(j + 1) % round]!, reach[i]![(j + round - 1) % round]!, reach[Math.max(0, i - 1)]![j]!, reach[Math.min(along - 1, i + 1)]![j]!].filter((r) => r > 0)
        if (near.length) reach[i]![j] = near.reduce((s, r) => s + r) / near.length
      }
  for (let k = 0; k < 2; k++)
    for (const row of reach) {
      const was = row.slice()
      for (let j = 0; j < round; j++) row[j] = Math.max(was[j]! * 0.7, (was[j]! * 2 + was[(j + 1) % round]! + was[(j + round - 1) % round]!) / 4)
    }
  const at = (t: number, angle: number): number => {
    const f = Math.max(0, Math.min(along - 1.001, t * (along - 1)))
    const i = Math.floor(f)
    const q = (((angle / TURN) * round) % round + round) % round
    const j = Math.floor(q)
    const row = (k: number) => reach[k]![j % round]! * (1 - q + j) + reach[k]![(j + 1) % round]! * (q - j)
    return row(i) * (1 - f + i) + row(i + 1) * (f - i)
  }
  return {
    on(t, angle, off) {
      const r = at(t, angle) + off
      return a.clone().addScaledVector(axis, t * length).addScaledVector(u, Math.cos(angle) * r).addScaledVector(w, Math.sin(angle) * r)
    },
  }
}

export interface Winding {
  from: number
  to: number
  turns: number
  wide: number
  /** Out from the skin, m, and which way round it goes. */
  off: number
  way: 1 | -1
}

/** A strip of cloth, or a cord, wound round a limb. */
export function wind(to: THREE.Object3D, round: Limb, stuff: Stuff, { from, to: end, turns, wide, off, way }: Winding): void {
  const n = Math.round(turns * 14)
  const points = Array.from({ length: n + 1 }, (_, i) => round.on(from + ((end - from) * i) / n, way * (i / n) * turns * TURN, off + 0.0015 * Math.sin(i * 2.1)))
  const middle = (t: number) => round.on(t, 0, 0).add(round.on(t, Math.PI, 0)).multiplyScalar(0.5)
  add(to, strap(points, (p, t) => p.clone().sub(middle(from + (end - from) * t)), wide, 0.0042, false, Math.round(n * 1.6)), stuff)
}
