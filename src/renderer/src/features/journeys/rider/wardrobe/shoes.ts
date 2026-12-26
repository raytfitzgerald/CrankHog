import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

// A pair of road shoes: a smooth upper round the foot with a collar at the ankle, two dials and a stiff sole. Built
// flat on the ground, toes toward +Z, its ankle over the origin; the rig puts each on its foot bone.

/** The upper's sections from heel to toe: how far along, m, half its width, how high over the middle and how far under. */
const SECTIONS: readonly (readonly [number, number, number, number])[] = [
  [-0.068, 0.002, 0.004, 0.004],
  [-0.064, 0.024, 0.036, 0.012],
  [-0.045, 0.034, 0.064, 0.016],
  [-0.015, 0.036, 0.076, 0.017],
  [0.015, 0.036, 0.07, 0.017],
  [0.045, 0.037, 0.057, 0.016],
  [0.08, 0.042, 0.046, 0.015],
  [0.115, 0.046, 0.038, 0.015],
  [0.15, 0.045, 0.031, 0.014],
  [0.175, 0.037, 0.025, 0.013],
  [0.192, 0.022, 0.017, 0.01],
  [0.199, 0.002, 0.004, 0.004],
]
/** Heel to toe, m: what a foot's own length is measured against. */
export const SHOE_M = 0.267
const ROUND = 20

/** A skin over rings of points, each ring the same number round. */
function skinOver(rings: THREE.Vector3[][]): THREE.BufferGeometry {
  const pos: number[] = []
  const idx: number[] = []
  const n = rings[0]!.length
  for (const r of rings) for (const p of r) pos.push(p.x, p.y, p.z)
  for (let i = 0; i < rings.length - 1; i++)
    for (let k = 0; k < n; k++) {
      const [a, b] = [i * n + k, i * n + ((k + 1) % n)]
      idx.push(a, b, a + n, b, b + n, a + n)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

const around = (f: (a: number) => THREE.Vector3) => Array.from({ length: ROUND }, (_, k) => f((k / ROUND) * Math.PI * 2))
/** A squarer circle: `e` over 1 pulls its sides out toward a box. */
const squared = (c: number, e: number) => Math.sign(c) * Math.abs(c) ** (1 / e)

function painted(g: THREE.BufferGeometry, colour: THREE.ColorRepresentation): THREE.BufferGeometry {
  const c = new THREE.Color(colour)
  const out = g.index ? g.toNonIndexed() : g
  out.deleteAttribute('uv')
  const m = out.getAttribute('position').count
  out.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: m }, () => [c.r, c.g, c.b]).flat(), 3))
  return out
}

/** On the upper `z` along it, `a` round from its side over the top, stood `lift` off it. */
function onUpper(z: number, a: number, lift: number): THREE.Vector3 {
  const i = Math.max(1, SECTIONS.findIndex((s) => s[0] >= z))
  const [p, q] = [SECTIONS[i - 1]!, SECTIONS[i]!]
  const t = (z - p[0]) / (q[0] - p[0])
  const [rx, up] = [p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]
  return new THREE.Vector3(squared(Math.cos(a), 1.15) * (rx + lift), 0.03 + squared(Math.sin(a), 1.15) * (up + lift), z)
}

/** An open strip through rows of points. */
function ribbon(rows: THREE.Vector3[][]): THREE.BufferGeometry {
  const n = rows[0]!.length
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(rows.flat().flatMap((p) => [p.x, p.y, p.z]), 3))
  const idx: number[] = []
  for (let r = 0; r < rows.length - 1; r++) for (let k = 0; k < n - 1; k++) idx.push(r * n + k, r * n + k + 1, (r + 1) * n + k, r * n + k + 1, (r + 1) * n + k + 1, (r + 1) * n + k)
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** One shoe: `sx` 1 the rider's left, -1 their right (its dials to the outside). */
export function buildShoe(colour: string, sx: number): THREE.Mesh {
  const upper = skinOver(
    SECTIONS.map(([z, rx, up, down]) =>
      around((a) => {
        const [c, s] = [squared(Math.cos(a), 1.15), squared(Math.sin(a), 1.15)]
        return new THREE.Vector3(c * rx, 0.03 + s * (s > 0 ? up : down), z)
      }),
    ),
  )
  const sole = skinOver(
    SECTIONS.map(([z, rx]) =>
      around((a) => {
        const [c, s] = [squared(Math.cos(a), 1.5), squared(Math.sin(a), 1.5)]
        return new THREE.Vector3(c * rx * 1.06, 0.013 + s * 0.006, z * 1.012)
      }),
    ),
  )
  // the collar round the ankle, turned in at the top
  const collar = skinOver(
    (
      [
        [0.05, 0.036, 0.054],
        [0.072, 0.042, 0.058],
        [0.092, 0.0405, 0.056],
        [0.101, 0.0375, 0.052],
        [0.097, 0.034, 0.048],
      ] as const
    ).map(([y, rx, rz]) => around((a) => new THREE.Vector3(Math.cos(a) * rx, y, -0.012 - Math.sin(a) * rz * 0.85))),
  )
  const dials = (
    [
      [0.047, 0.088, 0.42],
      [0.094, 0.0735, 0.24],
    ] as const
  ).map(([z, y, tip]) => {
    const d = new THREE.CylinderGeometry(0.0082, 0.0095, 0.007, 14)
    d.rotateX(tip)
    d.translate(sx * 0.011, y, z)
    return painted(d, '#c9ccd2')
  })
  const tone = new THREE.Color(colour)
  // the strap under each dial, a shade off the upper so a plain shoe still reads as one
  const light = tone.r + tone.g + tone.b < 1 ? tone.clone().lerp(new THREE.Color('#ffffff'), 0.22) : tone.clone().multiplyScalar(0.8)
  const straps = [0.047, 0.094].map((z) => {
    const over = (at: number, lift: number) => Array.from({ length: 13 }, (_, k) => onUpper(at, Math.PI * (0.06 + 0.88 * (k / 12)), lift))
    return painted(ribbon([over(z - 0.0085, 0), over(z - 0.0075, 0.0025), over(z + 0.0075, 0.0025), over(z + 0.0085, 0)]), light)
  })
  const flat = mergeVertices(mergeGeometries([painted(upper, tone), painted(collar, tone), painted(sole, '#191a1e'), ...dials, ...straps])!)
  return new THREE.Mesh(flat, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.05, side: THREE.DoubleSide }))
}
