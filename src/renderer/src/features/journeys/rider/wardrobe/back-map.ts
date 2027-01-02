import * as THREE from 'three'

// What's on a rider's back, layer by layer, so nothing worn there goes through anything else: how far back the whole
// outfit comes (the body, a breastplate's plates, a hood, a costume's hump), and where the thing carried on it starts.
// A cape lies between the two. All of it in the spine's frame: rest axes, origin at spine_03, the back towards -Z.

/** The map's squares, and how far it goes across and up, m. */
const CELL = 0.015
const [LEFT, LOW] = [-0.3, -0.62]
const [NX, NY] = [41, 66]
/** Nothing there. */
const NONE = 1
/** A cape stands this far off what's under it, and off what lies on it, m. */
const OFF = 0.006
/** A carried thing holds the cape down this far round itself (its cloth's squares are 5 cm), then less and less, m a m. */
const ROUND = 0.05
const SLOPE = 1.1
/** Cloth further behind than this has flown clear of what's carried, m. */
const CLEAR = 0.35
/** What bends with the chest: a cape is held off this much only, as the hips move on their own. */
const CHEST_DOWN = -0.24
/** The bones whose shape is the back's. */
const TRUNK = /^(pelvis|spine_0[1-3]|neck_01|clavicle_[lr])$/

const cellOf = (x: number, y: number): number => {
  const i = Math.round((x - LEFT) / CELL)
  const j = Math.round((y - LOW) / CELL)
  return i < 0 || j < 0 || i >= NX || j >= NY ? -1 : j * NX + i
}

const [_a, _b, _c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
/** Every bit of a mesh's surface, a square of the map or less apart, as `m` moves it. */
function sweep(mesh: THREE.Mesh, m: THREE.Matrix4, see: (x: number, y: number, z: number) => void, keep: (corner: number) => boolean = () => true): void {
  const pos = mesh.geometry.getAttribute('position')
  if (!pos) return
  const index = mesh.geometry.index
  const count = index?.count ?? pos.count
  for (let t = 0; t + 2 < count; t += 3) {
    const [i, j, k] = index ? [index.getX(t), index.getX(t + 1), index.getX(t + 2)] : [t, t + 1, t + 2]
    if (!keep(i)) continue
    _a.fromBufferAttribute(pos, i).applyMatrix4(m)
    _b.fromBufferAttribute(pos, j).applyMatrix4(m)
    _c.fromBufferAttribute(pos, k).applyMatrix4(m)
    const long = Math.max(_a.distanceTo(_b), _b.distanceTo(_c), _c.distanceTo(_a))
    const n = Math.min(60, Math.max(1, Math.ceil(long / CELL)))
    for (let p = 0; p <= n; p++)
      for (let q = 0; q <= n - p; q++) {
        const [u, v] = [p / n, q / n]
        const w = 1 - u - v
        see(_a.x * w + _b.x * u + _c.x * v, _a.y * w + _b.y * u + _c.y * v, _a.z * w + _b.z * u + _c.z * v)
      }
  }
}

/** Solid enough to hold cloth down: not a flame, a glow or glass. */
const solid = (mesh: THREE.Mesh): boolean => {
  const m = mesh.material
  return !(Array.isArray(m) ? m : [m]).some((x) => x.transparent)
}

/** Keeps the cloth of a cape (spartan/cape.ts) between the outfit and what's carried over it. */
export interface Press {
  frame: THREE.Object3D
  /** Moves a point of the cloth, in the frame, to where it may be: false when it's there already. */
  press: (p: THREE.Vector3) => boolean
}

export class BackMap implements Press {
  /** How far back the outfit comes, and how far back what's carried holds a cape, each square. */
  private readonly out = new Float32Array(NX * NY).fill(NONE)
  /** The same, of the body and what's cut to it alone. */
  private readonly skin = new Float32Array(NX * NY).fill(NONE)
  /** How far out the shoulder joints are, m. */
  readonly shoulders: number = 0
  private carried: Float32Array | null = null

  /** `frame` has the rest axes and stands at the chest bone; `root` is the rider, standing in the rest pose. */
  constructor(
    readonly frame: THREE.Object3D,
    root: THREE.Object3D,
  ) {
    root.updateMatrixWorld(true)
    const into = frame.matrixWorld.clone().invert()
    const arm = root.getObjectByName('upperarm_l')
    if (arm) this.shoulders = Math.abs(new THREE.Vector3().setFromMatrixPosition(arm.matrixWorld).applyMatrix4(into).x)
    root.traverse((o) => {
      const mesh = o as THREE.SkinnedMesh
      if (!mesh.isMesh) return
      if (mesh.isSkinnedMesh) {
        const [si, sw] = [mesh.geometry.getAttribute('skinIndex'), mesh.geometry.getAttribute('skinWeight')]
        const trunk = mesh.skeleton.bones.map((b) => TRUNK.test(b.name))
        const keep = (i: number) => {
          let b = 0
          for (let j = 1; j < 4; j++) if (sw!.getComponent(i, j) > sw!.getComponent(i, b)) b = j
          return trunk[si!.getComponent(i, b)]!
        }
        this.lay(mesh, into, [this.out, this.skin], keep)
      } else {
        let p = o.parent
        while (p && !(p as THREE.Bone).isBone) p = p.parent
        if (p && TRUNK.test(p.name)) this.lay(mesh, into, [this.out])
      }
    })
  }

  private lay(mesh: THREE.Mesh, into: THREE.Matrix4, maps: Float32Array[], keep?: (i: number) => boolean): void {
    sweep(mesh, new THREE.Matrix4().multiplyMatrices(into, mesh.matrixWorld), (x, y, z) => {
      const c = cellOf(x, y)
      if (c >= 0) for (const m of maps) m[c] = Math.min(m[c]!, z)
    }, keep)
  }

  /** Counts `objs` as part of the rider's shape (a costume's hump). */
  add(objs: readonly THREE.Object3D[]): void {
    this.frame.updateWorldMatrix(true, true)
    const into = this.frame.matrixWorld.clone().invert()
    for (const o of objs) o.traverse((m) => (m as THREE.Mesh).isMesh && this.lay(m as THREE.Mesh, into, [this.out]))
  }

  /** How much the outfit stands off the body under a thing carried between the shoulder blades, m: most of it, not its one highest thread. */
  bulk(): number {
    const over: number[] = []
    for (let x = -0.13; x <= 0.13; x += CELL)
      for (let y = -0.24; y <= 0.12; y += CELL) {
        const c = cellOf(x, y)
        if (this.skin[c]! < NONE) over.push(this.skin[c]! - this.out[c]!)
      }
    over.sort((a, b) => a - b)
    return over.length ? over[Math.floor(over.length * 0.85)]! : 0
  }

  /** What's carried over a cape now (none: null). Its straps round the front hold nothing down. */
  carry(objs: readonly THREE.Object3D[] | null, backZ: number): void {
    this.carried = null
    if (!objs) return
    this.frame.updateWorldMatrix(true, true)
    const into = this.frame.matrixWorld.clone().invert()
    const near = new Map<number, number>()
    for (const o of objs)
      o.traverse((m) => {
        const mesh = m as THREE.Mesh
        if (!mesh.isMesh || !solid(mesh)) return
        sweep(mesh, new THREE.Matrix4().multiplyMatrices(into, mesh.matrixWorld), (x, y, z) => {
          const c = z < backZ + 0.05 ? cellOf(x, y) : -1
          if (c >= 0) near.set(c, Math.max(near.get(c) ?? -NONE, z))
        })
      })
    const held = new Float32Array(NX * NY).fill(-NONE)
    const far = Math.ceil((ROUND + 0.1) / CELL)
    for (const [c, z] of near) {
      const [ci, cj] = [c % NX, Math.floor(c / NX)]
      for (let j = Math.max(0, cj - far); j <= Math.min(NY - 1, cj + far); j++)
        for (let i = Math.max(0, ci - far); i <= Math.min(NX - 1, ci + far); i++) {
          const d = Math.hypot(i - ci, j - cj) * CELL
          const at = j * NX + i
          held[at] = Math.max(held[at]!, z + OFF - SLOPE * Math.max(0, d - ROUND))
        }
    }
    this.carried = held
  }

  private read(map: Float32Array, x: number, y: number): number {
    const fx = Math.min(Math.max((x - LEFT) / CELL, 0), NX - 1.001)
    const fy = Math.min(Math.max((y - LOW) / CELL, 0), NY - 1.001)
    const [i, j] = [Math.floor(fx), Math.floor(fy)]
    const [u, v] = [fx - i, fy - j]
    const at = j * NX + i
    return (map[at]! * (1 - u) + map[at + 1]! * u) * (1 - v) + (map[at + NX]! * (1 - u) + map[at + NX + 1]! * u) * v
  }

  /** How far back something thin has to lie at `x`, `y` to be clear of the outfit: a z, m (well in front where there's nothing). */
  behind(x: number, y: number): number {
    return this.read(this.out, x, y) - OFF
  }

  /** The same for a coarse sheet, whose corners are further apart than a rag or a strap is wide: clear of everything within `round` m. */
  behindAll(x: number, y: number, round: number): number {
    let z = NONE
    for (let dy = -round; dy <= round + 1e-6; dy += CELL)
      for (let dx = -round; dx <= round + 1e-6; dx += CELL) z = Math.min(z, this.behind(x + dx, y + dy))
    return z
  }

  press(p: THREE.Vector3): boolean {
    const back = p.y > CHEST_DOWN ? this.behind(p.x, p.y) : NONE
    let z = p.z
    // never further in than the outfit, whatever's carried
    if (this.carried) {
      const held = Math.min(this.read(this.carried, p.x, p.y), back)
      if (z < held && z > held - CLEAR) z = held
    }
    // in front of the chest it's over the shoulder, not through the back
    if (z > back && z < back + 0.12) z = back
    if (z === p.z) return false
    p.z = z
    return true
  }
}
