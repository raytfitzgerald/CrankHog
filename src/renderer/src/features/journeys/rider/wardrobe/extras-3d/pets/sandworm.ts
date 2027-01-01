// The sandworm: plated in a canyon's own stripes, stone petals round a mouth full of crystal, swimming in and out of the
// sand it carries along with it. The giant one in Rustback Canyon's dunes is the same shape (nature/rustback/giant.ts).
import * as THREE from 'three'
import { Particles } from '../kit'
import { RGB, TAU, clamp, h3, lerp, mix3, noise, ss, type P3 } from './math'
import { lite, shape } from './mould'
import { Part } from './part'
import type { Pet } from './pet'
import { crownAt, Rig, type Bind } from './rig'
import { EYE, hide, phys } from './surface'

/** How long it is, m, how thick (its radius), its rings, its slabs round, its bones and its petals. */
const LONG = 3.1
export const THICK = 0.15
const RINGS = 22
const SLABS = 14
export const BONES = 26
const PETALS = 7

const thick = (s: number): number => THICK * (0.9 + 0.13 * ss(0, 0.5, s)) * Math.sqrt(clamp(1 - Math.pow(clamp((s - 0.9) / (LONG - 0.9)), 2.1))) + 0.004
const petalAt = (i: number): number => (i / PETALS) * TAU + 0.45

const rust = RGB('#8e3b1f')
const red = RGB('#a8522c')
const cream = RGB('#d9a877')
const dark = RGB('#4d2013')
const plum = RGB('#5f2a20')
const sand = RGB('#d8925a')

/** Where the points of a slab lie, along and across it: close by its edges, where it's cut. */
const spread = (at: readonly number[], x: number): number => {
  const k = Math.floor(x + 1e-9)
  const f = (x - k) * at.length
  const i = Math.min(at.length - 1, Math.floor(f + 1e-6))
  return k + lerp(at[i]!, at[i + 1] ?? 1, clamp(f - i))
}

/** Its hide in stone slabs: rings of them, each its own length and colour, each lying over the one behind. */
function slabs(bind: (p: P3) => Bind): Part {
  const across = lite() ? [0, 0.1, 0.5, 0.9] : [0, 0.08, 0.3, 0.55, 0.78, 0.93]
  const along = lite() ? [0, 0.25, 0.75, 0.97] : [0, 0.07, 0.25, 0.5, 0.78, 0.92, 0.99]
  const at = (u: number, v: number) => {
    const k = spread(across, (u % 1) * SLABS)
    const slab = Math.min(SLABS - 1, Math.floor(k + 1e-6))
    const S = Math.min(RINGS - 1e-4, spread(along, v * RINGS))
    const ring = Math.floor(S + 1e-6)
    const t = clamp(S - ring)
    const across01 = clamp(k - slab)
    const a = (k / SLABS) * TAU
    const rough = 0.16 * (h3(slab, ring, 3) - 0.5) + 0.05 * (noise((k / SLABS) * 40, (ring / RINGS) * LONG * 20, 1) - 0.5)
    return { ring, slab, t, a, u: k / SLABS, edge: Math.min(across01, 1 - across01), k: h3(ring, slab, 9), s: clamp((S - rough) / RINGS) * LONG }
  }
  return new Part().sheet(
    SLABS * across.length,
    RINGS * along.length,
    (u, v) => {
      const q = at(u, v)
      const r0 = thick(q.s)
      const [c, s] = [Math.cos(q.a), Math.sin(q.a)]
      const belly = ss(-0.35, -0.8, s)
      let r = r0 * (0.9 + 0.17 * Math.pow(q.t, 1.3) * ss(1, 0.96, q.t) + 0.05 * (q.k - 0.4))
      r -= r0 * 0.05 * ss(0.09, 0, q.edge) * (1 - belly)
      // a row of low knobs down the back
      r += r0 * 0.17 * ss(0.94, 1, s) * ss(0.25, 0.75, q.t) * ss(1, 0.9, q.t)
      r += r0 * 0.035 * (noise(c * 7, s * 7, q.s * 26) - 0.5)
      return [c * r, s * r, -q.s]
    },
    (u, v, p) => {
      const q = at(u, v)
      const top = Math.sin(q.a)
      const band = h3(q.ring, 4, 1)
      const layer = noise(1, 2, q.s * 60 + noise(q.u * 9, q.s * 3, 4) * 1.6)
      let c = band < 0.38 ? mix3(rust, red, layer) : band < 0.62 ? mix3(red, cream, 0.35 + 0.5 * layer) : band < 0.8 ? mix3(plum, rust, layer) : mix3(red, sand, layer)
      c = mix3(c, cream, 0.45 * ss(0.62, 0.72, noise(3, 7, q.s * 34 + q.u * 0.7)))
      c = mix3(c, dark, 0.7 * ss(0.14, 0, q.t) + 0.35 * ss(0.05, 0, q.edge))
      c = mix3(c, RGB('#e7c096'), 0.55 * ss(0.75, 0.92, q.t) * ss(1, 0.97, q.t))
      c = mix3(c, RGB('#cf9a6c'), 0.6 * ss(-0.35, -0.85, top))
      // sand lying in the steps along the top
      c = mix3(c, sand, 0.65 * ss(0.35, 0.95, top) * ss(0.35, 0.05, q.t) * ss(0.35, 0.6, noise(p[0] * 50, 3, q.s * 30)))
      return mix3(c, dark, 0.16 * q.k)
    },
    bind,
    {
      flip: true,
      ao: (u, v) => {
        const q = at(u, v)
        return lerp(0.45, 1, ss(0, 0.22, q.t)) * lerp(0.75, 1, ss(0, 0.06, q.edge))
      },
    },
  )
}

/** The lip, and the throat down to where it's dark. */
function throat(): Part {
  const line = new THREE.CatmullRomCurve3(
    (
      [
        [0, 0.86],
        [0.03, 0.97],
        [0.05, 0.9],
        [0.045, 0.76],
        [0, 0.7],
        [-0.08, 0.6],
        [-0.2, 0.42],
        [-0.34, 0.2],
        [-0.4, 0],
      ] as const
    ).map(([z, r]) => new THREE.Vector3(r * THICK, 0, z)),
  )
  return new Part().sheet(
    lite() ? 28 : 48,
    lite() ? 14 : 26,
    (u, v) => {
      const q = line.getPoint(v)
      const a = u * TAU
      const fold = v > 0.42 ? 1 + 0.05 * Math.sin(v * 95) : 1 + 0.02 * Math.sin(a * 21)
      return [Math.cos(a) * q.x * fold, Math.sin(a) * q.x * fold, q.z]
    },
    (u, v) => (v < 0.36 ? mix3(rust, cream, 0.3 * noise(u * 40, v * 20, 1)) : mix3(RGB('#7a2415'), RGB('#2a0803'), ss(0.45, 0.85, v))),
    'b0',
    { ao: (_u, v) => lerp(1, 0.25, ss(0.4, 0.8, v)) },
  )
}

const petalLong = (i: number): number => 0.15 + 0.045 * h3(i, 2, 5)

/** The stone petals, each hinged on the lip. */
function petals(): Part {
  const all = new Part()
  const wide = (TAU * THICK * 0.98) / PETALS / 2
  const [nu, nv] = lite() ? [5, 7] : [9, 13]
  for (let i = 0; i < PETALS; i++) {
    const [c, s] = [Math.cos(petalAt(i)), Math.sin(petalAt(i))]
    const face =
      (outer: boolean) =>
      (u: number, v: number): P3 => {
        const x = (u - 0.5) * 2
        const w = wide * (v < 0.3 ? 1 : lerp(1, 0.1, Math.pow((v - 0.3) / 0.7, 1.35))) * (v > 0.985 ? 0.05 : 1) * (1 + 0.32 * (noise(v * 11, i * 3.7, Math.sign(x) * 2) - 0.5))
        const deep = (0.04 * (1 - v * 0.7) + 0.016 * (noise(x * 3 + i, v * 7, i) - 0.3)) * (1 - x * x * x * x * 0.85)
        const side = x * w
        const out = THICK * 0.9 - ((side * side) / (2 * THICK)) * 1.1 - v * v * 0.035 + (outer ? deep : -deep * 0.4)
        return [c * out - s * side, s * out + c * side, 0.02 + v * petalLong(i)]
      }
    const outside = (u: number, v: number): P3 => mix3(mix3(rust, cream, 0.75 * ss(0.5, 0.62, noise(1, i, v * 16 + u))), dark, 0.5 * ss(0.2, 0, v) + 0.3 * ss(0.1, 0, Math.min(u, 1 - u)))
    all.sheet(nu, nv, face(true), outside, `p${i}`)
    all.sheet(nu, nv, face(false), (_u, v) => mix3(RGB('#8a2c1a'), RGB('#d7864f'), v), `p${i}`, { flip: true })
  }
  return all
}

/** One crystal: five flat sides from `at` to a point `long` away along `to`. */
function crystal(part: Part, at: THREE.Vector3, to: THREE.Vector3, wide: number, long: number, bone: string): void {
  const x = new THREE.Vector3(0, 1, 0).cross(to)
  if (x.lengthSq() < 1e-4) x.set(1, 0, 0)
  x.normalize()
  const y = to.clone().cross(x)
  const rim = (j: number) => at.clone().addScaledVector(x, Math.cos((j / 5) * TAU) * wide).addScaledVector(y, Math.sin((j / 5) * TAU) * wide)
  const tip = at.clone().addScaledVector(to, long)
  for (let j = 0; j < 5; j++) {
    const [a, b] = [rim(j), rim(j + 1)]
    const n = b.clone().sub(a).cross(tip.clone().sub(a)).normalize().toArray() as P3
    const k = part.n
    for (const p of [a, b, tip]) part.vert(p.toArray() as P3, n, [1, 1, 1], [[bone, 1]])
    part.idx.push(k, k + 1, k + 2)
  }
}

/** Rings of crystal down the throat, and a few up each petal. */
function teeth(): Part {
  const all = new Part()
  for (const [z, r, n, h] of [
    [0.025, 0.74, 30, 1],
    [-0.035, 0.65, 26, 0.95],
    [-0.1, 0.55, 22, 0.8],
  ] as const)
    for (let j = 0; j < n; j++) {
      const a = ((j + 0.5 * (n % 4)) / n) * TAU
      const [c, s] = [Math.cos(a), Math.sin(a)]
      crystal(all, new THREE.Vector3(c * r * THICK, s * r * THICK, z), new THREE.Vector3(-c, -s, -0.55).normalize(), 0.0085, 0.05 * h * (0.8 + 0.4 * h3(j, n, 2)), 'b0')
    }
  for (let i = 0; i < PETALS; i++) {
    const [c, s] = [Math.cos(petalAt(i)), Math.sin(petalAt(i))]
    for (let j = 0; j < 3; j++) {
      const v = 0.24 + j * 0.2
      const r = THICK * 0.86 - v * v * 0.035
      crystal(all, new THREE.Vector3(c * r, s * r, 0.02 + v * petalLong(i)), new THREE.Vector3(-c, -s, -0.45).normalize(), 0.006, 0.026 - j * 0.005, `p${i}`)
    }
  }
  return all
}

/** What it's covered in. */
export interface WormSkins {
  body: THREE.Material
  throat: THREE.Material
  petals: THREE.Material
  teeth: THREE.Material
}
/** How it lies: reared up out of the sand (1) or swimming low (0), its mouth open 0 to 1, how far it's gone down, m (all of it, or by how far behind its mouth). */
export interface WormPose {
  rear: number
  open: number
  sink?: number | ((behind: number) => number)
  /** How much it winds as it goes, 1 as the pet does. */
  wind?: number
}

/** Heights and wanderings along the body, every bone, of a line given by a few points. */
function lie(points: readonly P3[]): { x: number[]; y: number[] } {
  const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)))
  const pts = c.getPoints(400)
  const d = [0]
  for (let i = 1; i < pts.length; i++) d.push(d[i - 1]! + pts[i]!.distanceTo(pts[i - 1]!))
  const out = { x: [] as number[], y: [] as number[] }
  for (let b = 0, i = 0; b < BONES; b++) {
    const s = (b / (BONES - 1)) * LONG
    while (i < pts.length - 2 && d[i + 1]! < s) i++
    const q = clamp((s - d[i]!) / (d[i + 1]! - d[i]! || 1))
    out.x.push(lerp(pts[i]!.x, pts[i + 1]!.x, q))
    out.y.push(lerp(pts[i]!.y, pts[i + 1]!.y, q))
  }
  return out
}
const REARED = lie([[0.05, 0.62, 0.62], [0.02, 0.66, 0.35], [0, 0.46, 0.08], [-0.02, 0.08, -0.12], [0, -0.3, -0.4], [0.06, -0.22, -0.8], [0.08, 0.12, -1.12], [0.03, 0.16, -1.42], [-0.05, -0.12, -1.75], [-0.1, -0.5, -2.2], [-0.1, -0.7, -3.2]])
const SWIMS = lie([[0.05, 0.3, 0.75], [0, 0.42, 0.45], [-0.03, 0.34, 0.12], [0, 0.02, -0.18], [0.05, -0.24, -0.5], [0.04, 0, -0.95], [0, 0.17, -1.25], [-0.03, 0.05, -1.6], [-0.06, -0.24, -1.95], [0, -0.3, -2.4], [0, -0.4, -3.2]])

export interface Worm {
  rig: Rig
  /** Its line, mouth to tail, straight along z: where each bone is and how thick it is there. */
  line: THREE.Vector4[]
  /** Works out `line` and opens the mouth. */
  shape: (t: number, p: WormPose) => void
  /** Only opens the mouth, 0 to 1. */
  gape: (open: number, t: number) => void
  /** Puts its bones along a line, `line` itself or one bent from it. */
  lay: (line: readonly THREE.Vector4[]) => void
}

export function worm(skins: WormSkins): Worm {
  const defs: Record<string, [string | null, number, number, number]> = { root: [null, 0, 0, 0] }
  for (let i = 0; i < BONES; i++) defs[`b${i}`] = ['root', 0, 0, -(i / (BONES - 1)) * LONG]
  for (let i = 0; i < PETALS; i++) defs[`p${i}`] = ['b0', Math.cos(petalAt(i)) * THICK * 0.86, Math.sin(petalAt(i)) * THICK * 0.86, 0.02]
  const rig = new Rig(defs)
  const bind = (p: P3): Bind => {
    const f = clamp(-p[2] / LONG) * (BONES - 1)
    const i = Math.min(BONES - 2, Math.floor(f))
    return [
      [`b${i}`, 1 - (f - i)],
      [`b${i + 1}`, f - i],
    ]
  }
  const made = (skin: THREE.Material, part: () => Part): THREE.SkinnedMesh => rig.add(new THREE.SkinnedMesh(shape(() => part().geometry(rig)), skin))
  made(skins.body, () => slabs(bind))
  made(skins.throat, throat)
  made(skins.petals, petals)
  made(skins.teeth, teeth)

  const line = Array.from({ length: BONES }, (_, i) => new THREE.Vector4(0, 0, 0, thick((i / (BONES - 1)) * LONG)))
  const bones = line.map((_, i) => rig.b(`b${i}`))
  const hinges = Array.from({ length: PETALS }, (_, i) => ({ bone: rig.b(`p${i}`), axis: new THREE.Vector3(-Math.sin(petalAt(i)), Math.cos(petalAt(i)), 0) }))
  const step = LONG / (BONES - 1)
  const [X, Y, Z, M] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Matrix4()]
  const gape = (open: number, t: number): void => hinges.forEach(({ bone, axis }, i) => bone.quaternion.setFromAxisAngle(axis, lerp(-0.42, 0.95, open) + 0.05 * Math.sin(t * 2 + i * 1.7)))
  return {
    rig,
    line,
    gape,
    shape(t, { rear, open, sink = 0, wind = 1 }) {
      const from = lerp(0.75, 0.62, rear)
      let z = from
      line.forEach((p, i) => {
        const s = i * step
        // a slow wave down it, from the head back, as it swims
        const y = lerp(SWIMS.y[i]!, REARED.y[i]!, rear) - (typeof sink === 'number' ? sink : sink(from - z)) + wind * (0.035 + 0.05 * ss(0.4, 1.2, s)) * Math.sin(t * 2.6 - s * 3.4 + 0.6)
        const x = lerp(SWIMS.x[i]!, REARED.x[i]!, rear) + wind * 0.05 * Math.sin(t * 1.7 - s * 2.6)
        if (i) {
          // no longer or shorter whichever way it bends
          const was = line[i - 1]!
          const dy = clamp(y - was.y, -step * 0.96, step * 0.96)
          const dx = clamp(x - was.x, -step * 0.25, step * 0.25)
          z -= Math.sqrt(Math.max(step * step * 0.01, step * step - dy * dy - dx * dx))
          p.set(was.x + dx, was.y + dy, z, p.w)
        } else p.set(x, y, z, p.w)
      })
      gape(open, t)
    },
    lay(line) {
      bones.forEach((b, i) => {
        const [a, c] = [line[Math.max(0, i - 1)]!, line[Math.min(BONES - 1, i + 1)]!]
        Z.set(a.x - c.x, a.y - c.y, a.z - c.z).normalize()
        X.set(Z.z, 0, -Z.x).normalize()
        Y.crossVectors(Z, X)
        b.position.set(line[i]!.x, line[i]!.y, line[i]!.z)
        b.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z))
      })
    },
  }
}

/** The sand heaped over a worm where it runs just under, and thrown up where it breaks through: `heap(x, z)` is how high. */
export const HEAP = /* glsl */ `
uniform vec4 worm[${BONES}];uniform float heapT;
float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float hn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+1.),f.x),f.y);}
float heap(vec2 q){
  float h=0.;
  for(int i=0;i<${BONES - 1};i++){
    vec4 a=worm[i],b=worm[i+1];
    vec2 d=b.xz-a.xz;
    vec4 p=mix(a,b,clamp(dot(q-a.xz,d)/max(dot(d,d),1e-6),0.,1.));
    float top=p.y+p.w,w=length(q-p.xz)/(p.w*1.75);
    h=max(h,(top<.02?.17*exp(top*3.2):.2*exp(-max(0.,p.y-p.w*.6)*9.))*smoothstep(0.,.14,p.w)*exp(-w*w));
  }
  // it pours back off the worm as that goes on
  vec2 n=vec2(q.x,q.y+heapT*.5);
  h*=.75+.5*hn(n*9.);
  return h+h*.14*(hn(n*34.)-.5);
}
`
/** The ground it's drawn on: a sheet over the worm's whole length, and where it starts and how long it is. */
export const SHEET = { from: 0.95, long: 3.6, wide: 1.2 }
export const heapSheet = (): THREE.BufferGeometry =>
  shape(() => {
    const g = new THREE.PlaneGeometry(SHEET.wide, SHEET.long, lite() ? 26 : 40, lite() ? 66 : 110)
    g.rotateX(-Math.PI / 2)
    g.translate(0, 0, SHEET.from - SHEET.long / 2)
    return g
  })

/** The pet's sand, on whatever road it's on: gone at its edge, and nothing of the worm shows under it. */
function heapSkin(line: THREE.Vector4[], clock: { value: number }): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: '#c98350', roughness: 1 })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { worm: { value: line }, heapT: clock })
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${HEAP}${EYE}varying float vHeap;varying vec2 vGrain;`)
      .replace('#include <beginnormal_vertex>', 'float hp=heap(position.xz);vec3 objectNormal=normalize(vec3(hp-heap(position.xz+vec2(.014,0.)),.014,hp-heap(position.xz+vec2(0.,.014))));')
      .replace('#include <begin_vertex>', 'vec3 transformed=vec3(position.x,hp-.004,position.z);vHeap=hp;vGrain=vec2(position.x,position.z+heapT*.5);')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvViewPosition=petEye()-mvPosition.xyz;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vHeap;varying vec2 vGrain;float gh(vec2 p){return fract(sin(dot(floor(p),vec2(12.9898,78.233)))*43758.5453);}')
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\nif(vHeap<.007+.006*gh(vGrain*90.))discard;diffuseColor.rgb*=.8+.34*gh(vGrain*230.)*step(length(fwidth(vGrain)),.006)+.12*smoothstep(0.,.15,vHeap);',
      )
  }
  m.customProgramCacheKey = () => 'pet-sand'
  return m
}

/** A hide that stops at the sand. */
function above(m: THREE.MeshPhysicalMaterial): THREE.MeshPhysicalMaterial {
  const [was, key] = [m.onBeforeCompile, m.customProgramCacheKey()]
  m.onBeforeCompile = (s, r) => {
    was.call(m, s, r)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <skinning_vertex>', '#include <skinning_vertex>\nvUp=transformed.y;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(vUp<0.)discard;')
  }
  m.customProgramCacheKey = () => `${key}-above`
  return m
}

const GRAINS = 110
const DUST = 16

export function sandworm(): Pet {
  const w = worm({
    body: above(hide({ rough: 0.82, env: 0.2, bump: 'pits', freq: 70, depth: 0.0016, var: 0.3, rim: '#ffd9a8', rimK: 0.1 })),
    throat: hide({ rough: 0.55, env: 0.05, rimK: 0, glow: 0.35, bump: 'skin', freq: 90, depth: 0.001, var: 0.2, two: true }),
    petals: hide({ rough: 0.8, env: 0.2, bump: 'pits', freq: 70, depth: 0.0014, var: 0.25, two: true }),
    teeth: phys('#ffb648', { roughness: 0.12, clearcoat: 1, emissive: new THREE.Color('#c25a0c'), emissiveIntensity: 0.55 }),
  })
  const clock = { value: 0 }
  const heap = new THREE.Mesh(heapSheet(), heapSkin(w.line, clock))
  heap.frustumCulled = false
  heap.receiveShadow = true
  const spray = new Particles(GRAINS + DUST, false)
  w.rig.root.add(heap, spray.obj)
  /** Where it goes in and comes out of the sand. */
  const through = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  return {
    obj: w.rig.root,
    head: crownAt(w.rig, 'b0', [0, THICK * 0.98, -0.1], 0.2),
    update(t) {
      // up to look about, then low again, every 11 s or so
      const up = ss(-0.25, 0.75, Math.sin(t * 0.57 + 0.9))
      w.shape(t, { rear: up, open: lerp(0.2, 0.72, up) + 0.06 * Math.sin(t * 1.3) })
      w.lay(w.line)
      clock.value = t % 512
      let n = 0
      for (let i = 1; i < BONES && n < through.length; i++) {
        const [a, b] = [w.line[i - 1]!, w.line[i]!]
        if (a.y > 0 === b.y > 0) continue
        const q = a.y / (a.y - b.y)
        through[n++]!.set(lerp(a.x, b.x, q), 0, lerp(a.z, b.z, q))
      }
      for (let i = 0; i < GRAINS + DUST; i++) {
        const dust = i >= GRAINS
        const from = through[i % 3]!
        const life = dust ? 1.5 : 0.55 + 0.25 * h3(i, 1, 1)
        const turn = t / life + h3(i, 2, 1)
        const age = turn - Math.floor(turn)
        const own = h3(i, Math.floor(turn) % 97, 5)
        const a = own * TAU
        const out = (0.07 + 0.2 * h3(i, 3, 2)) * (0.5 + age)
        const rise = dust ? 0.05 + 0.22 * age : (0.12 + 0.36 * h3(i, 7, 3)) * 4 * age * (1 - age)
        spray.set(i, from.x + Math.cos(a) * out, rise, from.z + Math.sin(a) * out - 0.35 * age, dust ? '#e0a467' : own > 0.5 ? '#f0c48c' : '#d99a5c', i % 3 >= n ? 0 : dust ? 0.16 * Math.sin(Math.PI * age) : 0.95 * ss(1, 0.8, age), dust ? 0.2 + 0.25 * age : 0.009 + 0.012 * h3(i, 5, 5))
      }
      spray.done()
    },
  }
}
