import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { MOUNTAINEER, type PantsLook } from '@core/wardrobe'
import { add, fused, loft, oval, painted, plain, steps, strap, tube, vec, type P3 } from './stuff'

// A high double mountain boot with its own gaiter: yellow over black rubber, two dials, a slanting zip and a deep lugged
// sole. The foot stands flat on the ground, toes toward +Z, its ankle over the origin; the shaft goes on the shin.

const UPPER = /* glsl */ `
float hi = 0.050 + 0.030 * smoothstep(0.105, 0.175, q.z) + 0.012 * smoothstep(-0.05, -0.09, q.z);
float d = q.y - hi;
float px = fwidth(d) + 1e-5;
float r = 1.0 - smoothstep(-px, px, d);
vec3 blk = vec3(0.013, 0.014, 0.017);
h = 0.0016 * nn(q * 70.0) + 0.0012 * nn(q * 160.0);
float th = q.y - (0.108 - 0.52 * (q.z - 0.03));
c = mix(c, blk, smoothstep(-px, px, 0.021 - abs(th + 0.004)) * step(0.0, q.z) * step(q.z, 0.115));
c = mix(c, vec3(0.55, 0.02, 0.012), smoothstep(-px, px, 0.0035 - abs(d - 0.008)) * step(q.z, 0.06));
c = mix(c, blk, r);
ro = mix(ro, 0.55, r);
h = mix(h, 0.0008 * step(0.5, fract((q.x + q.z) * 70.0)), r) + 0.0035 * r;`
/** The gaiter: a black cuff at the top, a slanting zip on the outside, black down the back. */
const gaiter = (sx: number) => /* glsl */ `
float a = atan(q.x * ${sx.toFixed(1)}, q.z);
float px = fwidth(q.y) + 1e-5;
vec3 blk = vec3(0.013, 0.014, 0.017);
h = 0.0042 * pow(1.0 - abs(nn(vec3(a * 1.3, q.y * 46.0 + 1.5 * nn(q * 20.0), 1.0)) * 2.0 - 1.0), 2.0) * smoothstep(0.31, 0.24, q.y) + 0.0010 * nn(q * 150.0);
c = mix(c, blk, smoothstep(-px, px, q.y - 0.288));
float z0 = a - (0.45 + 2.6 * (q.y - 0.12));
float pz = min(fwidth(z0), 0.3) + 1e-5;
c = mix(c, blk, smoothstep(pz, -pz, abs(z0) - 0.15) * step(0.12, q.y));
float zip = smoothstep(pz, -pz, abs(z0) - 0.035);
c = mix(c, vec3(0.55, 0.02, 0.012), zip);
h += 0.0012 * zip * step(0.5, fract(q.y * 260.0));
c = mix(c, blk, smoothstep(pz, -pz, 2.25 - abs(a)));`

/** The foot from heel to toe: how far along, half its width, how high its top is. */
const FOOT: readonly (readonly [number, number, number])[] = [
  [-0.092, 0.02, 0.08],
  [-0.088, 0.031, 0.11],
  [-0.07, 0.04, 0.14],
  [-0.035, 0.044, 0.158],
  [0, 0.045, 0.155],
  [0.035, 0.046, 0.134],
  [0.07, 0.049, 0.112],
  [0.11, 0.053, 0.094],
  [0.145, 0.052, 0.083],
  [0.17, 0.046, 0.074],
  [0.187, 0.034, 0.064],
  [0.195, 0.018, 0.052],
]
const SHAFT_TOP = 0.318

/** Half the sole's width at `z`. */
function widthAt(z: number): number {
  let k = 0
  while (k < FOOT.length - 2 && FOOT[k + 1]![0] < z) k++
  const [a, b] = [FOOT[k]!, FOOT[k + 1]!]
  return a[1] + (b[1] - a[1]) * ((z - a[0]) / (b[0] - a[0]))
}

/** One boot for the left (`sx` 1) or right (-1) foot; `lean` is where the calf's middle is over the ankle, 0.3 m up. */
export function buildBoot(look: PantsLook, sx: number, lean: THREE.Vector3): { foot: THREE.Group; shaft: THREE.Group } {
  const foot = new THREE.Group()
  const shaft = new THREE.Group()
  const rubber = plain(look.shoes ?? MOUNTAINEER.rubber, 0.7)
  const lug = plain('#0c0d0f', 0.9)
  const red = plain(MOUNTAINEER.rand, 0.5)
  /** The toes turn in a little. */
  const bend = (z: number) => -sx * 0.01 * Math.max(0, z / 0.19) ** 2

  const line = new THREE.CatmullRomCurve3(FOOT.map(([z, w, top]) => vec(z, w, top)))
  const rings = steps(0, 1, 34).map((t) => {
    const at = line.getPoint(t)
    const floor = 0.02 + 0.01 * Math.max(0, (at.x - 0.13) / 0.065) ** 2
    const half = (at.z - floor) / 2
    return Array.from({ length: 28 }, (_, j) => {
      const a = (j / 28) * Math.PI * 2
      const [c, s] = [Math.cos(a), Math.sin(a)]
      const square = 2 / (s > 0 ? 2 : 3.4)
      return vec(bend(at.x) + Math.sign(c) * Math.abs(c) ** square * at.y * (s > 0 ? 1 - 0.16 * s : 1), floor + half + Math.sign(s) * Math.abs(s) ** square * half, at.x)
    })
  })
  add(foot, loft(rings), painted(look.socks, 0.62, UPPER))

  // the sole: a rigid slab and a red midsole over it, lugs all round, and welts for crampons
  const slab = (grow: number, y: number, thick: number, stuff: typeof rubber) => {
    const right = FOOT.map(([z, w]) => new THREE.Vector2(w + grow + bend(z), z))
    const left = FOOT.map(([z, w]) => new THREE.Vector2(-(w + grow) + bend(z), z)).reverse()
    const g = new THREE.ExtrudeGeometry(new THREE.Shape([...right, ...left]), { depth: thick, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.0015, bevelSegments: 1 })
    add(foot, g.rotateX(Math.PI / 2), stuff, [0, y + thick, 0])
  }
  slab(0.0045, 0.0125, 0.013, rubber)
  slab(0.0062, 0.0225, 0.0035, red)
  for (let i = 0; i < 12; i++) {
    const z = -0.08 + i * 0.0235
    if (Math.abs(z - 0.008) < 0.014) continue
    for (const s of [-1, 1]) add(foot, new THREE.BoxGeometry(0.026, 0.014, 0.0145), lug, [s * (widthAt(z) - 0.008) + bend(z), 0.0065, z])
  }
  add(foot, new RoundedBoxGeometry(0.055, 0.008, 0.012, 2, 0.003), rubber, [-sx * 0.01, 0.036, 0.196])
  add(foot, new RoundedBoxGeometry(0.05, 0.01, 0.012, 2, 0.003), rubber, [0, 0.044, -0.093])

  // the gaiter up the shin
  const up = steps(0, 1, 26).map((k) => {
    const y = 0.088 + (SHAFT_TOP - 0.088) * k
    const s = k * k * (3 - 2 * k)
    const r = 0.05 + 0.017 * s + 0.004 * Math.sin(k * 9) * (1 - k)
    return oval(y, r, r * (1.1 - 0.06 * s) + 0.01 * (1 - s), { x: lean.x * s, z: lean.z * s + 0.006 * (1 - s), square: 2.1, n: 32 })
  })
  for (const [y, r] of [[SHAFT_TOP + 0.002, 0.064], [SHAFT_TOP - 0.012, 0.0615]] as const) up.push(oval(y, r, r * 1.03, { x: lean.x, z: lean.z, square: 2.1, n: 32 }))
  add(shaft, loft(up, false), painted(look.pattern === 'down' ? look.trim : look.socks, 0.66, gaiter(sx)))
  const cx = lean.x * 0.93
  const cz = lean.z * 0.93
  add(shaft, strap(oval(0.276, 0.0675, 0.07, { x: cx, z: cz, square: 2.1, n: 20 }), (q) => vec(q.x - cx, 0, q.z - cz).normalize(), 0.015, 0.0028, true, 40), rubber)

  // two dials and their cables
  const dial = (on: THREE.Group, at: THREE.Vector3, out: THREE.Vector3) => {
    const g = new THREE.Group()
    g.position.copy(at)
    g.quaternion.setFromUnitVectors(vec(0, 1, 0), out.normalize())
    on.add(g)
    add(g, new THREE.CylinderGeometry(0.0165, 0.0185, 0.005, 20), rubber, [0, 0.001, 0])
    add(g, new THREE.CylinderGeometry(0.0135, 0.0145, 0.009, 18), plain('#1b1d21', 0.45), [0, 0.007, 0])
    add(g, new THREE.CylinderGeometry(0.0085, 0.0085, 0.003, 18), red, [0, 0.0118, 0])
  }
  dial(shaft, vec(cx + sx * 0.058, 0.262, cz + 0.04), vec(sx * 0.82, 0, 0.57))
  dial(foot, vec(sx * 0.03, 0.11, 0.072), vec(sx * 0.62, 0.72, 0.3))
  for (let i = 0; i < 3; i++) {
    const z = 0.088 - 0.024 * i
    const cable: P3[] = [[-0.04, 0.078 + 0.013 * i, z], [-0.018, 0.108 + 0.015 * i, z + 0.006], [0.018, 0.11 + 0.015 * i, z + 0.006], [0.04, 0.078 + 0.013 * i, z]]
    add(foot, tube(cable, 0.0013, 14, 4), plain('#d5dade', 0.3, 0.45))
  }
  return { foot: fused(foot), shaft: fused(shaft) }
}
