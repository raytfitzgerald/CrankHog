import { clamp, noise, pick, smooth } from '@core/nature'
import * as THREE from 'three'

// The shapes a country's plants and stones are cut from, one unit high, all
// made here: a spruce, a shrub, a tuft of grass and a few boulders.

function shape(position: number[], colour: number[], normal: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
  return g
}

/** A spruce: drooping tiers of boughs, dark at the trunk and light at the tips. */
export function spruce(tiers = 34, arms = 15): THREE.BufferGeometry {
  const p: number[] = []
  const c: number[] = []
  const n: number[] = []
  const bough = (root: number[], a: number[], b: number[], facing: number[]) => {
    p.push(...root, ...a, ...b)
    const tone = 0.8 + 0.4 * pick(p.length, 3)
    for (const k of [0.35 * tone, 1.45 * tone, 1.45 * tone]) c.push(0.085 * k, 0.125 * k, 0.062 * k)
    for (let i = 0; i < 3; i++) n.push(...facing)
  }
  for (let l = 0; l < tiers; l++) {
    const t = l / tiers
    const y = 0.07 + 0.9 * t
    const reach = 0.21 * (1 - t) ** 0.82 + 0.012
    const droop = 0.05 + 0.05 * (1 - t)
    for (let a = 0; a < arms; a++) {
      const turn = (a / arms) * Math.PI * 2 + l * 1.7 + pick(l, a) * 0.5
      const r = reach * (0.72 + 0.5 * pick(a, l + 9))
      const half = 1.9 / arms
      const edge = (s: number) => [Math.cos(turn + s * half) * r * 0.62, y - droop * 0.35, Math.sin(turn + s * half) * r * 0.62]
      const tip = [Math.cos(turn) * r, y - droop * (0.7 + 0.6 * pick(l + 4, a)), Math.sin(turn) * r]
      const root = [0, y + 0.05, 0]
      const facing = [Math.cos(turn) * 0.62, 0.62, Math.sin(turn) * 0.62]
      bough(root, edge(-1), tip, facing)
      bough(root, tip, edge(1), facing)
    }
  }
  for (let a = 0; a < 4; a++) {
    const from = (a / 4) * Math.PI * 2
    const to = ((a + 1) / 4) * Math.PI * 2
    p.push(Math.cos(from) * 0.014, 0, Math.sin(from) * 0.014, Math.cos(to) * 0.014, 0, Math.sin(to) * 0.014, 0, 0.5, 0)
    c.push(0.12, 0.09, 0.07, 0.12, 0.09, 0.07, 0.1, 0.08, 0.06)
    for (let i = 0; i < 3; i++) n.push(Math.cos(from), 0, Math.sin(from))
  }
  return shape(p, c, n)
}

/** A low shrub: a dome of leaves, darker inside. */
export function shrub(leaves = 84): THREE.BufferGeometry {
  const p: number[] = []
  const c: number[] = []
  const n: number[] = []
  for (let i = 0; i < leaves; i++) {
    const a = pick(i, 1) * Math.PI * 2
    const h = pick(i, 2) ** 0.7
    const r = Math.sqrt(1 - h * h * 0.8) * (0.45 + 0.55 * pick(i, 3))
    const x = Math.cos(a) * r
    const y = h * 0.85
    const z = Math.sin(a) * r
    const s = 0.085 + 0.07 * pick(i, 4)
    const b = pick(i, 5) * Math.PI * 2
    const t = pick(i, 6) * 1.2 - 0.3
    const u = [Math.cos(b) * s, Math.sin(t) * s, Math.sin(b) * s] as const
    p.push(x - u[0], y - u[1], z - u[2], x + u[0], y + u[1], z + u[2], x - Math.sin(b) * s * 0.6, y + s * 0.7, z + Math.cos(b) * s * 0.6)
    const k = (0.35 + 0.9 * h) * (0.7 + 0.6 * pick(i, 7))
    for (let q = 0; q < 3; q++) {
      c.push(k, k, k)
      n.push(x * 0.7, 0.75, z * 0.7)
    }
  }
  return shape(p, c, n)
}

/** A tuft of dry grass, pale at the tips. */
export function tuft(blades = 7): THREE.BufferGeometry {
  const p: number[] = []
  const c: number[] = []
  const n: number[] = []
  for (let i = 0; i < blades; i++) {
    const a = pick(i, 21) * Math.PI * 2
    const lean = 0.35 + 0.6 * pick(i, 22)
    const x = (pick(i, 23) - 0.5) * 0.7
    const z = (pick(i, 24) - 0.5) * 0.7
    const w = 0.055
    p.push(x - Math.sin(a) * w, 0, z + Math.cos(a) * w, x + Math.sin(a) * w, 0, z - Math.cos(a) * w, x + Math.cos(a) * lean * 0.6, 0.65 + 0.5 * pick(i, 25), z + Math.sin(a) * lean * 0.6)
    c.push(0.7, 0.7, 0.62, 0.7, 0.7, 0.62, 1.75, 1.7, 1.45)
    for (let q = 0; q < 3; q++) n.push(0, 1, 0)
  }
  return shape(p, c, n)
}

/** A boulder: a ball with its sides split off flat, and lichen on top. */
export function boulder(seed: number, detail: number): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, detail)
  const at = g.getAttribute('position') as THREE.BufferAttribute
  const c: number[] = []
  const v = new THREE.Vector3()
  const cuts = Array.from({ length: 9 }, (_, k) => ({
    way: new THREE.Vector3(pick(seed, k) - 0.5, pick(seed + 5, k) - 0.5, pick(seed + 9, k) - 0.5).normalize(),
    off: 0.52 + 0.28 * pick(seed + 3, k),
  }))
  for (let i = 0; i < at.count; i++) {
    v.fromBufferAttribute(at, i)
    const d = v.clone()
    for (const cut of cuts) {
      const over = d.dot(cut.way) - cut.off
      if (over > 0) v.addScaledVector(cut.way, -over * 0.95)
    }
    v.multiplyScalar(1 + (noise(d.x * 3 + seed * 9, d.y * 3 + d.z * 2) - 0.5) * 0.16 + (noise(d.x * 9 + seed, d.z * 9 + d.y * 7) - 0.5) * 0.05)
    at.setXYZ(i, v.x, v.y, v.z)
    const lichen = smooth(0.55, 0.75, noise(d.x * 4 + seed * 3, d.z * 4 + d.y * 3)) * smooth(-0.1, 0.5, d.y)
    const b = 0.8 + 0.5 * noise(d.x * 14, d.z * 14 + d.y * 9)
    c.push((0.29 + 0.02 * lichen) * b, (0.285 + 0.05 * lichen) * b, clamp(0.28 - 0.09 * lichen, 0, 1) * b)
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3))
  g.deleteAttribute('uv')
  // smooth over the edges: the ball's triangles keep points of their own
  g.computeVertexNormals()
  const normal = g.getAttribute('normal') as THREE.BufferAttribute
  const key = (i: number) => `${at.getX(i).toFixed(3)},${at.getY(i).toFixed(3)},${at.getZ(i).toFixed(3)}`
  const sum = new Map<string, THREE.Vector3>()
  for (let i = 0; i < at.count; i++) sum.set(key(i), (sum.get(key(i)) ?? new THREE.Vector3()).add(v.fromBufferAttribute(normal, i)))
  for (let i = 0; i < at.count; i++) {
    v.copy(sum.get(key(i))!).normalize()
    normal.setXYZ(i, v.x, v.y, v.z)
  }
  return g
}
