import * as THREE from 'three'
import type { KitContext } from '../kits'
import { NO_ROPE } from './ropes'

// The rope between the rider and the friends climbing with them: tied in at
// each harness, kept off the snow while there's a rope's length between them and lying on
// it when they're close.

const MOST = 6
const POINTS = 22
const SIDES = 5
const R = 0.008
/** Blue, as the ropes up and down the mountain are red and green. */
const BLUE = 0x2f7dff
/** More of it than there is between them, m. */
const SPARE_M = 0.06
/** How far out from the middle of a climber it's tied, toward whoever it goes to, and to their right, clear of the fixed rope. */
const TIE_OUT_M = 0.16
const TIE_RIGHT_M = 0.07
const HANG_MOST_M = 1.4
const ON_SNOW_M = 0.1

/** How far below a straight line the middle of a rope hangs, with `long` metres of it between two places `apart`. */
export const hangOf = (long: number, apart: number): number => Math.min(HANG_MOST_M, Math.sqrt((3 / 8) * apart * Math.max(0.04, long - apart)))

export class TeamRope {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material>
  private readonly position: THREE.BufferAttribute
  private readonly normal: THREE.BufferAttribute
  private readonly at = Array.from({ length: POINTS }, () => new THREE.Vector3())
  private readonly go = new THREE.Vector3()
  private readonly u = new THREE.Vector3()
  private readonly v = new THREE.Vector3()

  /** `material` is the fixed ropes' own, so nothing has to be made ready the first time a friend turns up. */
  constructor(
    private readonly c: KitContext,
    material: THREE.Material,
  ) {
    const n = MOST * POINTS * SIDES
    const g = new THREE.BufferGeometry()
    this.position = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)
    this.normal = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)
    const blue = new THREE.Color(BLUE)
    g.setAttribute('position', this.position)
    g.setAttribute('normal', this.normal)
    g.setAttribute('thick', new THREE.BufferAttribute(new Float32Array(n).fill(R), 1))
    g.setAttribute('along', new THREE.BufferAttribute(new Float32Array(n).fill(NO_ROPE), 1))
    g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => blue.toArray()[i % 3]!), 3))
    const idx: number[] = []
    for (let k = 0; k < MOST; k++)
      for (let i = 1; i < POINTS; i++)
        for (let s = 0; s < SIDES; s++) {
          const [e, f, t] = [(k * POINTS + i - 1) * SIDES, (k * POINTS + i) * SIDES, (s + 1) % SIDES]
          idx.push(e + s, e + t, f + s, e + t, f + t, f + s)
        }
    g.setIndex(idx)
    this.mesh = new THREE.Mesh(g, material)
    this.mesh.castShadow = this.mesh.receiveShadow = true
    this.mesh.frustumCulled = false
    this.mesh.visible = false
  }

  /** `ties` is each harness, the rider's first, and `apartM` how far apart they go there. */
  update(ties: readonly THREE.Vector3[], apartM: number): void {
    const many = Math.min(MOST, ties.length - 1)
    this.mesh.visible = many > 0
    if (many <= 0) return
    const from = ties[0]!
    this.mesh.position.copy(from)
    for (let k = 0; k < many; k++) {
      this.lay(ties[k]!, ties[k + 1]!, apartM + SPARE_M)
      this.at.forEach((p, i) => {
        this.go.copy(this.at[i + 1] ?? p).sub(this.at[i - 1] ?? p).normalize()
        this.u.set(-this.go.z, 0, this.go.x)
        // straight up or down there's no level way out to take
        if (this.u.lengthSq() < 1e-4) this.u.set(1, 0, 0)
        this.u.normalize()
        this.v.crossVectors(this.u, this.go)
        for (let s = 0; s < SIDES; s++) {
          const a = (s / SIDES) * Math.PI * 2
          const n = (k * POINTS + i) * SIDES + s
          this.position.setXYZ(n, p.x - from.x, p.y - from.y, p.z - from.z)
          this.normal.setXYZ(n, this.u.x * Math.cos(a) + this.v.x * Math.sin(a), this.u.y * Math.cos(a) + this.v.y * Math.sin(a), this.u.z * Math.cos(a) + this.v.z * Math.sin(a))
        }
      })
    }
    this.position.needsUpdate = this.normal.needsUpdate = true
    this.mesh.geometry.setDrawRange(0, many * (POINTS - 1) * SIDES * 6)
  }

  private lay(a: THREE.Vector3, b: THREE.Vector3, long: number): void {
    const [dx, dz] = [b.x - a.x, b.z - a.z]
    const flat = Math.hypot(dx, dz) || 1
    const [ex, ez] = [dx / flat, dz / flat]
    const out = Math.min(TIE_OUT_M, flat / 3)
    const apart = a.distanceTo(b)
    const hang = hangOf(long, apart)
    this.at.forEach((p, i) => {
      const t = i / (POINTS - 1)
      const near = out * (1 - 2 * t)
      p.lerpVectors(a, b, t)
      p.x += ex * near - ez * TIE_RIGHT_M
      p.z += ez * near + ex * TIE_RIGHT_M
      p.y -= hang * 4 * t * (1 - t)
      if (i === 0 || i === POINTS - 1) return
      const snow = this.c.groundAt(p.x, -p.z)
      if (snow !== null) p.y = Math.max(p.y, snow + ON_SNOW_M)
    })
  }

  dispose(): void {
    this.mesh.geometry.dispose()
  }
}
