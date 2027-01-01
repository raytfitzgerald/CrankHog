import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { HOARFROST_KIT as K } from '@core/wardrobe'
import { add, fused, loft, oval, painted, plain, steps, strap, tube, vec, type P3 } from '../mountaineer/stuff'
import { camoCloth, WEBBED } from './camo'

// A cold-weather boot: a fat round toe, a thick shell over felt, a dark lugged sole, laces under two straps, and a
// camo gaiter up the shin, drawn in under the knee. The foot stands flat, toes toward +Z, its ankle over the origin.

const FOOT: readonly (readonly [number, number, number])[] = [
  [-0.098, 0.022, 0.085],
  [-0.092, 0.035, 0.12],
  [-0.072, 0.045, 0.15],
  [-0.035, 0.05, 0.166],
  [0, 0.051, 0.164],
  [0.035, 0.052, 0.146],
  [0.07, 0.055, 0.128],
  [0.105, 0.059, 0.116],
  [0.14, 0.06, 0.108],
  [0.172, 0.055, 0.098],
  [0.194, 0.042, 0.083],
  [0.205, 0.022, 0.062],
]
const UPPER = /* glsl */ `
float px = fwidth(q.y) + 1e-5;
float rand = 1.0 - smoothstep(-px, px, q.y - (0.046 + 0.022 * smoothstep(0.12, 0.19, q.z)));
h = 0.0012 * nn(q * 60.0) + 0.0008 * nn(q * 190.0);
c *= 0.9 + 0.12 * nn(q * 34.0);
// quilted seams across the instep, and a scuffed rubber rand
float toe = q.z - (0.098 + 0.35 * abs(q.x));
float pz = fwidth(toe) + 1e-5;
c *= 1.0 - 0.45 * (1.0 - smoothstep(0.0012, 0.0012 + pz, abs(toe)));
h -= 0.002 * (1.0 - smoothstep(0.0, 0.006, abs(toe)));
c = mix(c, vec3(0.42, 0.47, 0.51) * (0.75 + 0.35 * nn(q * 50.0)), rand);
ro = mix(ro, 0.6, rand);
h += 0.003 * rand;`
const TOP = 0.352

export function buildSnowBoot(sx: number, lean: THREE.Vector3): { foot: THREE.Group; shaft: THREE.Group } {
  const [foot, shaft] = [new THREE.Group(), new THREE.Group()]
  const rubber = plain(K.rubber, 0.85)
  const bend = (z: number) => -sx * 0.009 * Math.max(0, z / 0.19) ** 2
  const line = new THREE.CatmullRomCurve3(FOOT.map(([z, w, y]) => vec(z, w, y)))
  const rings = steps(0, 1, 36).map((t) => {
    const at = line.getPoint(t)
    const floor = 0.024 + 0.01 * Math.max(0, (at.x - 0.14) / 0.065) ** 2
    const half = (at.z - floor) / 2
    return Array.from({ length: 30 }, (_, j) => {
      const a = (j / 30) * Math.PI * 2
      const [c, s] = [Math.cos(a), Math.sin(a)]
      const sq = 2 / (s > 0 ? 2.3 : 3.4)
      return vec(bend(at.x) + Math.sign(c) * Math.abs(c) ** sq * at.y * (s > 0 ? 1 - 0.1 * s : 1), floor + half + Math.sign(s) * Math.abs(s) ** sq * half, at.x)
    })
  })
  add(foot, loft(rings), painted(K.snow, 0.68, UPPER))

  const wideAt = (z: number) => {
    let k = 0
    while (k < FOOT.length - 2 && FOOT[k + 1]![0] < z) k++
    const [a, b] = [FOOT[k]!, FOOT[k + 1]!]
    return a[1] + (b[1] - a[1]) * ((z - a[0]) / (b[0] - a[0]))
  }
  const sole = (grow: number, y: number, thick: number, stuff: typeof rubber) => {
    const edge = (s: number) => FOOT.map(([z, w]) => new THREE.Vector2(s * (w + grow) + bend(z), z))
    const g = new THREE.ExtrudeGeometry(new THREE.Shape([...edge(1), ...edge(-1).reverse()]), { depth: thick, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.002, bevelSegments: 2 })
    add(foot, g.rotateX(Math.PI / 2), stuff, [0, y + thick, 0])
  }
  sole(0.004, 0.012, 0.018, rubber)
  for (let i = 0; i < 12; i++) {
    const z = -0.084 + i * 0.0245
    if (Math.abs(z - 0.008) < 0.014) continue
    for (const s of [-1, 1]) add(foot, new THREE.BoxGeometry(0.03, 0.014, 0.015), rubber, [s * (wideAt(z) - 0.008) + bend(z), 0.0068, z])
  }
  // two straps over the instep, buckled on the outside
  for (const [z, y] of [[0.078, 0.127], [0.034, 0.149]] as const) {
    const w = wideAt(z)
    const over: THREE.Vector3[] = [vec(-w - 0.002, 0.05, z - 0.012), vec(-w * 0.9, y * 0.82, z - 0.004), vec(0, y + 0.002, z), vec(w * 0.9, y * 0.82, z - 0.004), vec(w + 0.002, 0.05, z - 0.012)]
    add(foot, strap(over, (p) => vec(p.x * 1.2, p.y - 0.06, 0.01).normalize(), 0.019, 0.0038, false, 22), plain(K.slate, 0.85))
    add(foot, new RoundedBoxGeometry(0.007, 0.024, 0.026, 2, 0.002), plain('#1f2429', 0.45), [sx * (w * 0.97 + 0.003), y * 0.72, z - 0.006], [0, 0, sx * 0.35])
  }

  // the gaiter: bunched at the ankle, straight up the shin
  const up = steps(0, 1, 30).map((k) => {
    const y = 0.092 + (TOP - 0.092) * k
    const s = k * k * (3 - 2 * k)
    const r = 0.06 + 0.009 * s + 0.0055 * Math.sin(k * 26) * (1 - k) ** 1.2
    return oval(y, r, r * (1.12 - 0.08 * s) + 0.008 * (1 - s), { x: lean.x * s, z: lean.z * s + 0.008 * (1 - s), square: 2.15, n: 34, tilt: 0.1 * (1 - s) })
  })
  up.push(oval(TOP + 0.001, 0.063, 0.065, { x: lean.x, z: lean.z, n: 34 }), oval(TOP - 0.006, 0.052, 0.054, { x: lean.x, z: lean.z, n: 34 }))
  add(shaft, loft(up, false), camoCloth(5 + sx, 0.005))
  const band = (y: number, r: number, wide: number, stuff: typeof rubber) => {
    const [cx, cz] = [lean.x * 0.95, lean.z * 0.95]
    add(shaft, strap(oval(y, r, r * 1.03, { x: cx, z: cz, n: 20 }), (q) => vec(q.x - cx, 0, q.z - cz).normalize(), wide, 0.0035, true, 40), stuff)
  }
  band(TOP - 0.022, 0.0712, 0.018, WEBBED)
  add(shaft, new RoundedBoxGeometry(0.01, 0.024, 0.026, 2, 0.003), plain('#1f2429', 0.45), [lean.x + sx * 0.075, TOP - 0.022, lean.z + 0.012])
  const cord: P3[] = [[lean.x + sx * 0.075, TOP - 0.03, lean.z + 0.03], [lean.x + sx * 0.084, TOP - 0.07, lean.z + 0.032], [lean.x + sx * 0.08, TOP - 0.1, lean.z + 0.03]]
  add(shaft, tube(cord, 0.0018, 12, 5), plain(K.slate, 0.8))
  return { foot: fused(foot), shaft: fused(shaft) }
}
