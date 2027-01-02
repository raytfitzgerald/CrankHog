import type * as THREE from 'three'
import { vec } from './stuff'

/** The dressed body standing in its rest pose, to lay straps and a collar on: every corner of it, in the rig's space. */
export class Surface {
  private readonly at: Float32Array

  /**
   * `at` is where the body stood in its rest pose. What's strapped over armour lies on its `plates` too, and leaves
   * `room` behind for whatever is between them (a cape, a hood), m.
   */
  constructor(
    skinned: THREE.SkinnedMesh,
    at: THREE.Matrix4,
    plates: readonly THREE.SkinnedMesh[] = [],
    readonly room = 0,
  ) {
    const all = [skinned, ...plates].map((m) => m.geometry.getAttribute('position'))
    this.at = new Float32Array(all.reduce((n, pos) => n + pos.count * 3, 0))
    const p = vec()
    let n = 0
    for (const pos of all) for (let i = 0; i < pos.count; i++, n += 3) p.fromBufferAttribute(pos, i).applyMatrix4(at).toArray(this.at, n)
  }

  /** Every point of it, x, y and z after each other, m. */
  get points(): Float32Array {
    return this.at
  }

  /** The crown of the head, m up. */
  top(): number {
    let y = 0
    for (let i = 1; i < this.at.length; i += 3) y = Math.max(y, this.at[i]!)
    return y
  }

  /** The top of the body at `x`, `z`, as long as it's lower than `under`: 0 past its edge, m up. */
  over(x: number, z: number, under: number): number {
    let y = 0
    for (let i = 0; i < this.at.length; i += 3) if (Math.abs(this.at[i]! - x) < 0.018 && Math.abs(this.at[i + 2]! - z) < 0.018 && this.at[i + 1]! < under) y = Math.max(y, this.at[i + 1]!)
    return y
  }

  /** How far forward (`way` 1) or back (-1) it comes at `x`, `y`: a z, m. */
  reach(x: number, y: number, way: 1 | -1): number {
    let [far, r] = [-Infinity, 0.02]
    for (; far === -Infinity && r < 0.1; r *= 1.6)
      for (let i = 0; i < this.at.length; i += 3) if (Math.abs(this.at[i]! - x) < r && Math.abs(this.at[i + 1]! - y) < r) far = Math.max(far, this.at[i + 2]! * way)
    return far === -Infinity ? 0 : way < 0 ? -far - this.room : far
  }

  /** Half its width at `y`, the arms left out, m. */
  wide(y: number): number {
    let x = 0
    for (let i = 0; i < this.at.length; i += 3) if (Math.abs(this.at[i + 1]! - y) < 0.015 && this.at[i]! < 0.2) x = Math.max(x, this.at[i]!)
    return x
  }

  /** The top of the shoulder at `x`, m up. */
  shoulder(x: number, under: number): number {
    let y = 0
    for (let i = 0; i < this.at.length; i += 3) if (Math.abs(this.at[i]! - x) < 0.012 && Math.abs(this.at[i + 2]!) < 0.05 && this.at[i + 1]! < under) y = Math.max(y, this.at[i + 1]!)
    return y
  }

  /** The middle of the leg on that side (`sx`) at `y`. */
  leg(sx: number, y: number): THREE.Vector3 {
    const c = vec()
    let n = 0
    for (let i = 0; i < this.at.length; i += 3)
      if (Math.abs(this.at[i + 1]! - y) < 0.012 && this.at[i]! * sx > 0) {
        c.x += this.at[i]!
        c.z += this.at[i + 2]!
        n++
      }
    return c.divideScalar(n || 1)
  }
}
