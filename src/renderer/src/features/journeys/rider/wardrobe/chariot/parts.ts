import * as THREE from 'three'
import type { LeanBody } from '../lean'
import type { MetalLook } from '../spartan/materials'
import { joined, plate, Sewing, type Plate } from '../spartan/sewing'
import { clamp, mix, vec } from '../spartan/shape'

// What the Spartan chariot is built from: bent beams, turned naves, blades and spoked wheels, in the armour's own
// metals and in oiled wood. All made in code.

export type V3 = THREE.Vector3
export const v = vec
export const TAU = Math.PI * 2

export const IRON: MetalLook = { colour: '#85898f', dark: '#17140f', bright: '#eef2f6', age: 0.35, rough: 0.26, hammer: 0.5 }
export const DULL: MetalLook = { colour: '#4c4a48', dark: '#14110e', bright: '#a5a39c', age: 0.7, rough: 0.42, hammer: 1.2 }

export interface Mats {
  wood: THREE.Material
  pale: THREE.Material
  bronze: THREE.Material
  trim: THREE.Material
  iron: THREE.Material
  dull: THREE.Material
  leather: THREE.Material
}

const NOISE = `
float wh(vec3 p){ p = fract(p*0.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float wn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(mix(wh(i),wh(i+vec3(1,0,0)),f.x),mix(wh(i+vec3(0,1,0)),wh(i+vec3(1,1,0)),f.x),f.y),mix(mix(wh(i+vec3(0,0,1)),wh(i+vec3(1,0,1)),f.x),mix(wh(i+vec3(0,1,1)),wh(i+vec3(1,1,1)),f.x),f.y),f.z); }`
/** Oiled wood: its grain runs along uv.x (metres), uv.y goes round it. */
export function wood(colour: string): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.5, side: THREE.DoubleSide })
  m.defines = { ...m.defines, USE_UV: '' }
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
float ang = vUv.y * 6.2831; vec3 gp = vec3(vUv.x * 5.0, cos(ang) * 5.0, sin(ang) * 5.0);
float w0 = wn(gp); float gr = wn(vec3(vUv.x * 7.0, cos(ang) * 22.0 + w0 * 4.0, sin(ang) * 22.0));
float fine = wn(vec3(vUv.x * 24.0, cos(ang) * 70.0, sin(ang) * 70.0));
diffuseColor.rgb *= 0.5 + 0.75 * gr + 0.25 * fine; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03,0.017,0.01), smoothstep(0.62, 0.9, w0) * 0.45);`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = 0.42 + 0.3 * gr;')
  }
  m.customProgramCacheKey = () => 'chariot-wood'
  return m
}

/** Gives any shape what the metal's shader reads: how worn each corner is (`cav`), and no engraving. */
export function dress(g: THREE.BufferGeometry, cav: (i: number) => number = () => 0): THREE.BufferGeometry {
  const n = g.getAttribute('position').count
  g.setAttribute('cav', new THREE.BufferAttribute(Float32Array.from({ length: n }, (_, i) => cav(i)), 1))
  g.setAttribute('guv', new THREE.BufferAttribute(new Float32Array(n * 2).fill(-9), 2))
  return g
}

interface SweepLook {
  seg?: number
  radial?: number
  /** How wide and how deep it is, as shares of its radius. */
  sx?: number
  sy?: number
  /** 2 is round; more squares its section off. */
  power?: number
}
/** A capped beam along `pts`, `r(u)` its half-width `u` of the way along. */
export function sweep(pts: V3[], r: (u: number) => number, o: SweepLook = {}): THREE.BufferGeometry {
  const c = new THREE.CatmullRomCurve3(pts)
  const N = o.seg ?? Math.max(6, pts.length * 5)
  const R = o.radial ?? 10
  const pw = o.power ?? 2
  const len = c.getLength()
  const [at, uv, cav, idx]: [number[], number[], number[], number[]] = [[], [], [], []]
  let side = Math.abs(c.getTangentAt(0).x) > 0.8 ? v(0, 1, 0) : v(1, 0, 0)
  const ring = (u: number, rad: number) => {
    const p = c.getPointAt(u)
    const t = c.getTangentAt(u)
    side = side.clone().addScaledVector(t, -side.dot(t)).normalize()
    const n = t.cross(side)
    for (let j = 0; j <= R; j++) {
      const a = (j / R) * TAU
      const [ca, sa] = [Math.cos(a), Math.sin(a)]
      const k = pw === 2 ? 1 : Math.pow(Math.pow(Math.abs(ca), pw) + Math.pow(Math.abs(sa), pw), -1 / pw)
      const q = p
        .clone()
        .addScaledVector(side, ca * k * rad * (o.sx ?? 1))
        .addScaledVector(n, sa * k * rad * (o.sy ?? 1))
      at.push(q.x, q.y, q.z)
      uv.push(u * len, j / R)
      cav.push(-clamp((k - 1) * 4) * 0.7)
    }
  }
  ring(0, 1e-4)
  for (let i = 0; i <= N; i++) ring(i / N, r(i / N))
  ring(1, 1e-4)
  for (let i = 0; i < N + 2; i++)
    for (let j = 0; j < R; j++) {
      const a = i * (R + 1) + j
      const b = a + R + 1
      idx.push(a, a + 1, b, b, a + 1, b + 1)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return dress(g, (i) => cav[i]!)
}
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => new THREE.Mesh(g, m)
export const beam = (pts: V3[], r: number | ((u: number) => number), m: THREE.Material, o: SweepLook = {}) => mesh(sweep(pts, typeof r === 'number' ? () => r : r, o), m)

/** Turned on a lathe about X: [x, radius] pairs, every corner crisp and rubbed bright. */
export function turned(profile: readonly (readonly [number, number])[], m: THREE.Material, seg = 24): THREE.Mesh {
  const pts: THREE.Vector2[] = []
  const worn: number[] = []
  const put = (x: number, r: number, c: number) => {
    pts.push(new THREE.Vector2(r, x))
    worn.push(c)
  }
  profile.forEach(([x, r], i) => {
    const [p, q] = [profile[i - 1], profile[i + 1]]
    if (!p || !q) return put(x, r, 0)
    // each corner twice, a hair apart, so it stays crisp
    for (const o of [p, q]) {
      const k = Math.min(0.4, 0.0016 / (Math.hypot(o[0] - x, o[1] - r) || 1))
      put(mix(x, o[0], k), mix(r, o[1], k), -0.5)
    }
  })
  const g = new THREE.LatheGeometry(pts, seg)
  dress(g, (i) => worn[i % pts.length]!)
  const u = g.getAttribute('uv')
  for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2, u.getY(i) * 0.3)
  g.rotateZ(-Math.PI / 2)
  return mesh(g, m)
}

/** A blade along `pts`, `w(u)` wide the way `flat` points and `t` thick: a ridge down each face, two keen edges. */
export function blade(pts: V3[], w: (u: number) => number, t: number, flat: V3, m: THREE.Material, seg = 18): THREE.Mesh {
  const c = new THREE.CatmullRomCurve3(pts)
  const s = new Sewing()
  const section = [
    [-1, 0, -1],
    [-0.55, 0.62, 0],
    [0, 1, -0.3],
    [0.55, 0.62, 0],
    [1, 0, -1],
    [0.55, -0.62, 0],
    [0, -1, -0.3],
    [-0.55, -0.62, 0],
  ] as const
  s.weave(
    Array.from({ length: seg + 1 }, (_, i) => {
      const u = i / seg
      const p = c.getPointAt(u)
      const d = c.getTangentAt(u)
      const a = flat.clone().addScaledVector(d, -flat.dot(d)).normalize()
      const b = d.clone().cross(a)
      const W = w(u)
      const T = t * Math.min(1, W / w(0.3))
      return section.map(([x, y, cav]) =>
        s.corner(
          p
            .clone()
            .addScaledVector(a, x * W)
            .addScaledVector(b, y * T),
          cav,
        ),
      )
    }),
    true,
  )
  return mesh(s.done(), m)
}

/** A band round a beam from `a` to `b`, its ends rolled. */
export const collar = (a: V3, b: V3, r: number, m: THREE.Material) =>
  beam([a, a.clone().lerp(b, 0.5), b], (u) => r * (1 + 0.16 * (Math.exp(-(((u - 0.1) / 0.07) ** 2)) + Math.exp(-(((u - 0.9) / 0.07) ** 2)))), m, { seg: 12, radial: 12 })

/** A chariot's wheel: a bentwood rim under an iron tyre, turned spokes in bronze sockets, a long banded nave. */
export function warWheel({ r, w, spokes, nave, naveR, mats }: { r: number; w: number; spokes: number; nave: number; naveR: number; mats: Mats }): THREE.Group {
  const g = new THREE.Group()
  const h = w / 2
  const deep = r * 0.13
  const ROUND = 48
  const a = r - 0.011
  const b = a - deep
  g.add(
    turned(
      [
        [-h * 1.06, r - 0.012],
        [-h * 1.06, r - 0.002],
        [-h * 0.8, r],
        [h * 0.8, r],
        [h * 1.06, r - 0.002],
        [h * 1.06, r - 0.012],
      ],
      mats.dull,
      ROUND,
    ),
    turned(
      [
        [-h, a],
        [-h, b + 0.006],
        [-h * 0.7, b],
        [h * 0.7, b],
        [h, b + 0.006],
        [h, a],
      ],
      mats.wood,
      ROUND,
    ),
  )
  // a bronze band let into each side of the rim
  for (const s of [-1, 1])
    g.add(
      turned(
        [
          [s * h * 0.98, a - deep * 0.3],
          [s * (h + 0.003), a - deep * 0.3],
          [s * (h + 0.003), a - deep * 0.58],
          [s * h * 0.98, a - deep * 0.58],
        ],
        mats.trim,
        ROUND,
      ),
    )
  const studs = new Sewing()
  const from = naveR * 0.8
  const long = b + 0.01 - from
  const thick = r * 0.045
  for (let i = 0; i < spokes; i++) {
    const d = v(0, Math.cos((i / spokes) * TAU), Math.sin((i / spokes) * TAU))
    const p = (x: number) => d.clone().multiplyScalar(x)
    g.add(
      beam([p(from), p(from + long / 2), p(b + 0.01)], (u) => thick * (0.62 + 0.9 * Math.abs(u - 0.5) ** 1.4 + 0.28 * Math.exp(-(((u - 0.5) / 0.05) ** 2))), mats.wood, { seg: 14, radial: 8 }),
      // sockets at both ends
      beam([p(from), p(from + long * 0.15)], (u) => thick * (1.32 - 0.1 * u), mats.trim, { seg: 1, radial: 9 }),
      beam([p(b - long * 0.1), p(b + 0.006)], (u) => thick * (1.05 + 0.4 * u), mats.trim, { seg: 1, radial: 9 }),
    )
    // clamps over the rim's joints, and studs
    const q = ((i + 0.5) / spokes) * TAU
    const c = mesh(dress(new THREE.BoxGeometry(w + 0.012, deep * 1.02, r * 0.1)), mats.bronze)
    c.position.set(0, Math.cos(q), Math.sin(q)).multiplyScalar((a + b) / 2)
    c.rotation.x = q
    g.add(c)
    for (const s of [-1, 1]) studs.stud(c.position.clone().setX(s * (h + 0.007)), v(s, 0.001, 0), r * 0.018)
  }
  g.add(mesh(studs.done(), mats.trim))
  const n = nave / 2
  g.add(
    turned(
      [
        [-n, naveR * 0.62],
        [-n * 0.55, naveR * 0.72],
        [-n * 0.4, naveR],
        [n * 0.4, naveR],
        [n * 0.55, naveR * 0.72],
        [n, naveR * 0.62],
      ],
      mats.wood,
    ),
  )
  for (const s of [-1, 1])
    g.add(
      turned(
        [
          [s * n * 0.28, naveR * 1.02],
          [s * n * 0.3, naveR * 1.1],
          [s * n * 0.42, naveR * 1.1],
          [s * n * 0.44, naveR * 0.96],
        ],
        mats.trim,
      ),
      turned(
        [
          [s * n * 0.8, naveR * 0.6],
          [s * n * 0.8, naveR * 0.8],
          [s * n * 1.02, naveR * 0.78],
          [s * n * 1.06, naveR * 0.55],
          [s * n * 1.06, 0.001],
        ],
        mats.bronze,
      ),
    )
  return g
}

const KEPT = ['position', 'normal', 'uv', 'cav', 'guv'] as const
/** Everything in `g` in as few meshes as it can be drawn in: one for each material, where it all stands now. */
export function gathered(g: THREE.Group): THREE.Group {
  g.updateMatrixWorld(true)
  const by = new Map<THREE.Material, THREE.BufferGeometry[]>()
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return
    const from = o.geometry as THREE.BufferGeometry
    const piece = new THREE.BufferGeometry()
    for (const k of KEPT) {
      const a = from.getAttribute(k)
      if (a) piece.setAttribute(k, a.clone())
      else piece.setAttribute(k, new THREE.BufferAttribute(new Float32Array(from.getAttribute('position').count * (k === 'cav' ? 1 : 2)).fill(k === 'guv' ? -9 : 0), k === 'cav' ? 1 : 2))
    }
    piece.setIndex(from.getIndex() ? [...from.getIndex()!.array] : Array.from({ length: from.getAttribute('position').count }, (_, i) => i))
    piece.applyMatrix4(o.matrixWorld)
    const m = o.material as THREE.Material
    by.set(m, [...(by.get(m) ?? []), piece])
  })
  const out = new THREE.Group()
  for (const [m, pieces] of by) out.add(mesh(joined(pieces), m))
  return out
}

/** A plate cut out of a skin. */
export const shell = (b: LeanBody, q: Omit<Plate, 'from'>) => plate(b, { from: 'skin', ...q })
