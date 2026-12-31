import * as THREE from 'three'
import { add, fused, loft, oval, steps, strap, vec, type P3 } from '../mountaineer/stuff'
import { block, crust, HOT, plain, QUILT, rock } from './crust'

/** The boot along the foot: how far ahead of the ankle, half as wide, the top's height, the sole's, m. */
const LAST: readonly (readonly [number, number, number, number])[] = [
  [-0.092, 0.024, 0.08, 0.02],
  [-0.088, 0.035, 0.112, 0.02],
  [-0.07, 0.044, 0.142, 0.02],
  [-0.035, 0.048, 0.16, 0.02],
  [0, 0.049, 0.157, 0.02],
  [0.035, 0.05, 0.136, 0.02],
  [0.07, 0.053, 0.116, 0.02],
  [0.11, 0.057, 0.1, 0.02],
  [0.145, 0.057, 0.09, 0.021],
  [0.17, 0.05, 0.08, 0.023],
  [0.187, 0.038, 0.07, 0.026],
  [0.195, 0.02, 0.056, 0.03],
]
const TOP = 0.345

/** One boot in two, the foot and the shaft up the shin, its ankle over 0, 0; `sx` is its side and `lean` where the calf is from there. */
export function buildCrustBoot(sx: number, lean: THREE.Vector3): { foot: THREE.Group; shaft: THREE.Group } {
  const inward = (z: number) => -sx * 0.01 * Math.max(0, z / 0.19) ** 2
  const f = new THREE.Group()
  const along = new THREE.CatmullRomCurve3(LAST.map((q) => vec(q[0], q[1], q[2])))
  const rings = steps(0, 1, 40).map((t) => {
    const q = along.getPoint(t)
    const low = 0.026 + 0.01 * Math.max(0, (q.x - 0.13) / 0.065) ** 2
    const tall = (q.z - low) / 2
    return Array.from({ length: 32 }, (_, j) => {
      const a = (j / 32) * Math.PI * 2
      const [c, s] = [Math.cos(a), Math.sin(a)]
      const e = 2 / (s > 0 ? 2 : 3.4)
      return vec(inward(q.x) + Math.sign(c) * Math.abs(c) ** e * q.y * (s > 0 ? 1 - 0.16 * s : 1), low + tall + Math.sign(s) * Math.abs(s) ** e * tall, q.x)
    })
  })
  add(f, loft(rings), crust(sx * 1.7))
  // a molten sole between black rubber, on lugs
  const outline = (over: number): THREE.Shape =>
    new THREE.Shape([
      ...LAST.map((q) => new THREE.Vector2(q[1] + over + inward(q[0]), q[0])),
      ...[...LAST].reverse().map((q) => new THREE.Vector2(-(q[1] + over) + inward(q[0]), q[0])),
    ])
  const layer = (over: number, y: number, thick: number) => new THREE.ExtrudeGeometry(outline(over), { depth: thick, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.0015, bevelSegments: 1 }).rotateX(Math.PI / 2).translate(0, y + thick, 0)
  add(f, layer(0.001, 0.012, 0.012), HOT)
  add(f, layer(0.0055, 0.025, 0.004), plain('#17181a', 0.8))
  for (let i = 0; i < 11; i++) {
    const z = -0.078 + i * 0.0258
    const k = Math.max(0, LAST.findIndex((q, n) => n < LAST.length - 1 && LAST[n + 1]![0] >= z))
    const [a, b] = [LAST[k]!, LAST[k + 1]!]
    const wide = a[1] + ((b[1] - a[1]) * (z - a[0])) / (b[0] - a[0])
    for (const s of [-1, 1]) add(f, new THREE.BoxGeometry(0.036, 0.018, 0.017), plain('#17171a', 0.9), [s * (wide - 0.009) + inward(z), 0.0105, z], [0, s * 0.2, 0])
  }
  add(f, rock(0.046, 0.02, 0.038, 70 + sx, 12), block(70 + sx), [-sx * 0.006, 0.086, 0.135], [0.28, 0, 0])

  const shaft = new THREE.Group()
  const gaiter = steps(0, 1, 26).map((k) => {
    const s = k * k * (3 - 2 * k)
    const r = 0.053 + 0.018 * s
    return oval(0.088 + (TOP - 0.088) * k, r, r * (1.1 - 0.06 * s) + 0.01 * (1 - s), { x: lean.x * s, z: lean.z * s + 0.006 * (1 - s), square: 2.1, n: 36 })
  })
  add(shaft, loft(gaiter, false), crust(sx * 2.4))
  add(shaft, strap(oval(TOP - 0.004, 0.0725, 0.0745, { x: lean.x, z: lean.z, square: 2.1, n: 24 }), (q) => vec(q.x - lean.x, 0, q.z - lean.z).normalize(), 0.02, 0.005, true, 48), QUILT)
  for (let i = 0; i < 4; i++) {
    const k = i / 3
    const at: P3 = [lean.x * k * 0.8, 0.135 + 0.058 * i, lean.z * k * 0.8 + 0.064 + 0.01 * k]
    add(shaft, rock(0.046 + 0.004 * i, 0.044, 0.016, 60 + i + sx, 15), block(60 + i + sx), at, [-0.16, 0, 0])
  }
  return { foot: fused(f), shaft: fused(shaft) }
}
