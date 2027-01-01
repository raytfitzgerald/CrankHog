import * as THREE from 'three'
import { trueEye } from '../extras-3d/pets/surface'

// How the mountaineer's things are made: shapes lofted, strapped and tubed in code, built as an ordinary tree of small
// meshes, then sewn together (`fused`) so a whole pack is three or four draws. Plain parts share one material and carry
// their colour and finish on every corner; painted ones (a pack's fabric, a boot's upper) have GLSL of their own, which
// reads where on the part it is.

export type P3 = readonly [number, number, number]
export const vec = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z)
export const vec3 = (p: P3): THREE.Vector3 => vec(p[0], p[1], p[2])

/** What a part is made of. */
export interface Stuff {
  colour: string
  rough: number
  /** How metal it is, 0 to 1; below 0 for cloth strips, lit the same from both sides by the normals they're given. */
  metal: number
  /** Light of its own, 0 for none. */
  glow: number
  /** Its own paint: `q` is the place on the part, m; it may change `c` (colour), `h` (height, m) and `ro` (roughness). */
  paint?: string
  /** Moves the place its paint reads along x and z, m, so two parts of one shape don't come out alike. */
  shift?: number
  /** Makes the material of its paint, when that isn't the ordinary one here (lavawalker/crust.ts). */
  make?: () => THREE.Material
  /** Functions its paint calls. */
  pars?: string
}
export const plain = (colour: string, rough = 0.8, metal = 0, glow = 0): Stuff => ({ colour, rough, metal, glow })
export const painted = (colour: string, rough: number, paint: string, pars?: string): Stuff => ({ colour, rough, metal: 0, glow: 0, paint, pars })

const NOISE = /* glsl */ `
float hh(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float nn(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hh(i), hh(i + vec3(1, 0, 0)), f.x), mix(hh(i + vec3(0, 1, 0)), hh(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hh(i + vec3(0, 0, 1)), hh(i + vec3(1, 0, 1)), f.x), mix(hh(i + vec3(0, 1, 1)), hh(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// the normal leaned by a height, going by how the picture changes from pixel to pixel
vec3 leaned(vec3 n, vec3 view, float h) {
  vec3 sx = dFdx(view), sy = dFdy(view);
  float l = length(sx) + length(sy) + 1e-9;
  sx /= l; sy /= l;
  vec3 a = cross(sy, n), b = cross(n, sx);
  float d = dot(sx, a);
  vec3 r = abs(d) * n - sign(d) * (dFdx(h) / l * a + dFdy(h) / l * b);
  return dot(r, r) > 1e-9 ? normalize(r) : n;
}`

/** The one material of every plain part. */
function plainMaterial(): THREE.Material {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide })
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 finish;\nvarying vec3 vFinish;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFinish = finish;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFinish;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vFinish.x;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = max(0.0, vFinish.y);')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (vFinish.y < 0.0) normal *= faceDirection;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vFinish.z;')
    trueEye(s)
  }
  m.customProgramCacheKey = () => 'crankhog-mountaineer-plain'
  return m
}
function paintedMaterial(paint: string, pars = ''): THREE.Material {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide })
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 finish;\nattribute vec3 place;\nvarying vec3 vFinish;\nvarying vec3 vPlace;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFinish = finish;\nvPlace = place;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vFinish;\nvarying vec3 vPlace;\n${NOISE}${pars}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat partH = 0.0; float partRo = vFinish.x;\n{ vec3 q = vPlace; vec3 c = diffuseColor.rgb; float h = 0.0; float ro = partRo;\n${paint}\ndiffuseColor.rgb = c; partH = h; partRo = ro; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = partRo;')
      // bumps finer than a pixel only shimmer, so they fade out
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = leaned(normal, -vViewPosition, partH * (1.0 - smoothstep(0.004, 0.012, length(fwidth(vPlace)))));')
    trueEye(s)
  }
  m.customProgramCacheKey = () => `crankhog-mountaineer-${paint}`
  return m
}

/** Adds a part: a mesh that only waits to be sewn in (`fused`). */
export function add(to: THREE.Object3D, g: THREE.BufferGeometry, stuff: Stuff, at: P3 = [0, 0, 0], turned: P3 = [0, 0, 0]): THREE.Mesh {
  const o = new THREE.Mesh(g)
  o.userData.stuff = stuff
  o.position.set(at[0], at[1], at[2])
  o.rotation.set(turned[0], turned[1], turned[2])
  to.add(o)
  return o
}

/** One geometry of the parts, each where it stood; with what the shaders read. */
function sewn(parts: readonly { mesh: THREE.Mesh; at: THREE.Matrix4 }[]): THREE.BufferGeometry {
  let [corners, turns] = [0, 0]
  for (const { mesh } of parts) {
    const n = mesh.geometry.getAttribute('position').count
    corners += n
    turns += mesh.geometry.index?.count ?? n
  }
  const pos = new Float32Array(corners * 3)
  const nor = new Float32Array(corners * 3)
  const col = new Float32Array(corners * 3)
  const fin = new Float32Array(corners * 3)
  const place = new Float32Array(corners * 3)
  const index = new Uint32Array(turns)
  let [c, t] = [0, 0]
  const [p, n, k] = [vec(), vec(), new THREE.Color()]
  for (const { mesh, at } of parts) {
    const g = mesh.geometry
    const [P, N, C] = [g.getAttribute('position'), g.getAttribute('normal'), g.getAttribute('color')]
    const stuff = mesh.userData.stuff as Stuff
    const turn = new THREE.Matrix3().getNormalMatrix(at)
    k.set(stuff.colour)
    for (let i = 0; i < P.count; i++) {
      const o = (c + i) * 3
      p.fromBufferAttribute(P, i)
      p.toArray(place, o)
      place[o]! += stuff.shift ?? 0
      place[o + 2]! += stuff.shift ?? 0
      p.applyMatrix4(at).toArray(pos, o)
      n.fromBufferAttribute(N, i).applyMatrix3(turn).normalize().toArray(nor, o)
      if (C) col.set([C.getX(i), C.getY(i), C.getZ(i)], o)
      else k.toArray(col, o)
      fin.set([stuff.rough, stuff.metal, stuff.glow], o)
    }
    // a mirrored part has its corners the other way round
    const flipped = at.determinant() < 0
    const count = g.index?.count ?? P.count
    for (let i = 0; i < count; i += 3) {
      const of = (j: number) => c + (g.index ? g.index.getX(i + j) : i + j)
      index.set(flipped ? [of(0), of(2), of(1)] : [of(0), of(1), of(2)], t + i)
    }
    c += P.count
    t += count
    g.dispose()
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.setAttribute('finish', new THREE.BufferAttribute(fin, 3))
  if ((parts[0]!.mesh.userData.stuff as Stuff).paint) g.setAttribute('place', new THREE.BufferAttribute(place, 3))
  g.setIndex(new THREE.BufferAttribute(index, 1))
  return g
}

/** The parts of `made` sewn into as few meshes as they have materials, in a group standing where it stood. */
export function fused(made: THREE.Group): THREE.Group {
  const out = new THREE.Group()
  out.position.copy(made.position)
  out.quaternion.copy(made.quaternion)
  out.scale.copy(made.scale)
  made.position.set(0, 0, 0)
  made.quaternion.identity()
  made.scale.set(1, 1, 1)
  made.updateMatrixWorld(true)
  const by = new Map<string, { mesh: THREE.Mesh; at: THREE.Matrix4 }[]>()
  const whole: THREE.Mesh[] = []
  made.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh) return
    const stuff = mesh.userData.stuff as Stuff | undefined
    // a part with a material of its own (the goggles' lens) stays itself
    if (!stuff) return void whole.push(mesh)
    const key = stuff.paint ?? ''
    by.set(key, [...(by.get(key) ?? []), { mesh, at: mesh.matrixWorld.clone() }])
  })
  for (const [paint, parts] of by) {
    const { make, pars } = parts[0]!.mesh.userData.stuff as Stuff
    out.add(new THREE.Mesh(sewn(parts), make?.() ?? (paint ? paintedMaterial(paint, pars) : plainMaterial())))
  }
  for (const m of whole) {
    const at = m.matrixWorld.clone()
    out.add(m)
    at.decompose(m.position, m.quaternion, m.scale)
  }
  return out
}

/** Rings lofted into a skin; every ring has as many points. `closed` joins each ring's end to its start. */
export function loft(rings: readonly (readonly THREE.Vector3[])[], caps = true, closed = true): THREE.BufferGeometry {
  const n = rings[0]!.length
  const pos: number[] = []
  const index: number[] = []
  for (const r of rings) for (const p of r) pos.push(p.x, p.y, p.z)
  const across = closed ? n : n - 1
  for (let i = 0; i + 1 < rings.length; i++)
    for (let j = 0; j < across; j++) {
      const [a, b] = [i * n + j, i * n + ((j + 1) % n)]
      index.push(a, b, a + n, b, b + n, a + n)
    }
  if (caps)
    for (const e of [0, rings.length - 1]) {
      const c = vec()
      for (const p of rings[e]!) c.add(p)
      c.divideScalar(n)
      const k = pos.length / 3
      pos.push(c.x, c.y, c.z)
      for (let j = 0; j < n; j++) {
        const [a, b] = [e * n + j, e * n + ((j + 1) % n)]
        if (e) index.push(a, b, k)
        else index.push(b, a, k)
      }
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

/** A strap's section, across and up: flat on top, its edges rounded over. */
const WEB: readonly (readonly [number, number])[] = [
  [-0.5, 0],
  [-0.5, 0.7],
  [-0.38, 1],
  [0.38, 1],
  [0.5, 0.7],
  [0.5, 0],
]
/** A flat strap along `points`, lying on a surface facing `out` there. */
export function strap(points: THREE.Vector3[], out: (p: THREE.Vector3, t: number) => THREE.Vector3, wide: number, thick: number, closed = false, steps = 24): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points, closed)
  const rings: THREE.Vector3[][] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const [p, d] = [curve.getPoint(t), curve.getTangent(t)]
    const n = out(p, t).clone()
    n.addScaledVector(d, -n.dot(d)).normalize()
    const s = vec().crossVectors(d, n)
    rings.push(WEB.map(([a, b]) => p.clone().addScaledVector(s, a * wide).addScaledVector(n, b * thick)))
  }
  return loft(rings, !closed)
}
export const tube = (points: readonly P3[], r: number, steps = 32, round = 6, closed = false): THREE.TubeGeometry => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(vec3), closed), steps, r, round, closed)
export const tubeAlong = (points: THREE.Vector3[], r: number, steps: number, round = 6, closed = false): THREE.TubeGeometry => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, closed), steps, r, round, closed)

/** A rounded-off rectangle in x and z at height `y`: `square` 2 is an ellipse, more is squarer. */
export function oval(y: number, a: number, b: number, o: { x?: number; z?: number; square?: number; n?: number; tilt?: number } = {}): THREE.Vector3[] {
  const { x: cx = 0, z: cz = 0, square = 2, n = 32, tilt = 0 } = o
  const pow = (k: number) => Math.sign(k) * Math.abs(k) ** (2 / square)
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2
    const z = b * pow(Math.sin(t))
    return vec(cx + a * pow(Math.cos(t)), y + tilt * z, cz + z)
  })
}
/** `n` + 1 numbers from a to b. */
export const steps = (a: number, b: number, n: number): number[] => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)
