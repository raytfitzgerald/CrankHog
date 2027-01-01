import * as THREE from 'three'
import type { LeanBody } from '../lean'
import { clamp, lerp, mix3, noise, RGB, rng, ss, TAU, type P3 } from '../extras-3d/pets/math'
import type { Mould } from '../extras-3d/pets/mould'
import { Part } from '../extras-3d/pets/part'
import { Rig, type Bind, type Def } from '../extras-3d/pets/rig'
import { Sculpt } from '../extras-3d/pets/sculpt'
import { hide } from '../extras-3d/pets/surface'
import { joined, Sewing } from '../spartan/sewing'
import type { Place } from '../spartan/shape'
import { BRONZE, metal } from '../spartan/materials'
import { dress, shell, v, type Mats, type V3 } from './parts'

// The chariot's horses: a black warhorse sculpted once, standing, in metres, facing +z, 1.42 at the withers, with its
// bronze and leather cut out of its own skin so they bend as it does. It gallops a stride for every turn of the cranks
// (`GALLOP`) and stands at a stop. Two are made from the same shapes, each on bones of its own.

// where the head is: from the poll down to the muzzle, and the way its face looks
const POLL: P3 = [0, 1.77, 1.0]
const NOSE: P3 = [0, 1.345, 1.345]
const HEAD_L = Math.hypot(NOSE[1] - POLL[1], NOSE[2] - POLL[2])
const ALONG: P3 = [0, (NOSE[1] - POLL[1]) / HEAD_L, (NOSE[2] - POLL[2]) / HEAD_L]
const FACE: P3 = [0, ALONG[2], -ALONG[1]]
/** A place on the head: `s` down it, `f` out of the face, `x` across. */
const H = (x: number, s: number, f: number): P3 => [x, POLL[1] + ALONG[1] * s + FACE[1] * f, POLL[2] + ALONG[2] * s + FACE[2] * f]
const headAt = (p: Place) => {
  const y = p.y - POLL[1]
  const z = p.z - POLL[2]
  return { s: y * ALONG[1] + z * ALONG[2], f: y * FACE[1] + z * FACE[2], x: p.x }
}

// ---------------- its bones ----------------

/** Each leg's joints as it stands: shoulder or hip, elbow or stifle, knee or hock, fetlock, and the middle of the hoof. */
const FORE: P3[] = [
  [0.15, 1.0, 0.44],
  [0.15, 0.86, 0.4],
  [0.14, 0.5, 0.44],
  [0.13, 0.17, 0.44],
  [0.13, 0.05, 0.51],
]
const HIND: P3[] = [
  [0.15, 1.05, -0.45],
  [0.17, 0.83, -0.36],
  [0.15, 0.53, -0.64],
  [0.14, 0.2, -0.6],
  [0.14, 0.05, -0.53],
]
const LOIN: P3 = [0, 1.1, -0.3]
const side = (p: P3, s: number): P3 => [p[0] * s, p[1], p[2]]
const LEGS = (
  [
    ['hl', HIND, 1, 0],
    ['hr', HIND, -1, 0.13],
    ['fl', FORE, 1, 0.44],
    ['fr', FORE, -1, 0.58],
  ] as const
).map(([name, joints, s, off]) => {
  const segs = joints.slice(1).map((p, i) => {
    const a = joints[i]!
    return { len: Math.hypot(p[1] - a[1], p[2] - a[2]), rest: Math.atan2(p[2] - a[2], a[1] - p[1]) }
  })
  return { name, joints: joints.map((p) => side(p, s)), off, segs, fore: joints === FORE, bones: [0, 1, 2, 3, 4].map((i) => name + i) }
})
type LegPlan = (typeof LEGS)[number]

const BONES: Def = {
  root: [null, 0, 0, 0],
  loin: ['root', ...LOIN],
  chest: ['loin', 0, 1.1, 0.12],
  neck: ['chest', 0, 1.15, 0.45],
  crest: ['neck', 0, 1.5, 0.74],
  head: ['crest', 0, 1.76, 0.95],
  t0: ['loin', 0, 1.235, -0.72],
  t1: ['t0', 0, 1.24, -0.95],
  t2: ['t1', 0, 1.12, -1.2],
  ...Object.fromEntries(LEGS.flatMap((l) => l.joints.map((p, i) => [l.bones[i]!, [i ? l.bones[i - 1]! : l.fore ? 'chest' : 'loin', ...p]]))),
}
const ORDER = Object.keys(BONES)

// ---------------- the gallop ----------------

/**
 * A leg through a stride: where in it (0 as the hoof lands), then which way each part of it points, degrees forward of
 * straight down (upper arm or thigh, forearm or gaskin, cannon, pastern), and how far the hoof's toe is up off flat.
 */
type Key = readonly [at: number, upper: number, mid: number, cannon: number, pastern: number, hoof: number]
const GALLOP: { fore: readonly Key[]; hind: readonly Key[] } = {
  fore: [
    [0, 22, 24, 22, 32, 4],
    [0.12, -8, 2, 0, 62, 0],
    [0.24, -28, -22, -24, 20, -35],
    [0.38, -22, -14, -85, -115, -120],
    [0.58, 12, 45, -48, -95, -110],
    [0.78, 32, 62, 36, 25, 0],
    [0.9, 30, 44, 38, 40, 15],
  ],
  hind: [
    [0, 48, -30, 24, 35, 4],
    [0.13, 22, -42, 4, 62, 0],
    [0.27, -2, -48, -34, 15, -35],
    [0.4, 2, -75, -60, -80, -95],
    [0.58, 35, -75, -10, -60, -75],
    [0.75, 58, -45, 14, -5, -10],
    [0.9, 58, -28, 38, 42, 12],
  ],
}
/** The gallop read from tables: a smooth round of `N` steps for each part of the leg. */
const N = 96
const rounds = (keys: readonly Key[]): Float32Array[] =>
  [1, 2, 3, 4, 5].map((part) => {
    const n = keys.length
    const k = (i: number) => {
      const turn = Math.floor(i / n)
      const q = keys[i - turn * n]!
      return { at: q[0] + turn, a: (q[part]! * Math.PI) / 180 }
    }
    return Float32Array.from({ length: N + 1 }, (_, j) => {
      const u = j / N
      let i = 0
      while (k(i + 1).at <= u) i++
      const [a, b, c, d] = [k(i - 1), k(i), k(i + 1), k(i + 2)]
      const h = c.at - b.at
      const t = (u - b.at) / h
      const m1 = ((c.a - a.a) / (c.at - a.at)) * h
      const m2 = ((d.a - b.a) / (d.at - b.at)) * h
      return (2 * t ** 3 - 3 * t * t + 1) * b.a + (t ** 3 - 2 * t * t + t) * m1 + (-2 * t ** 3 + 3 * t * t) * c.a + (t ** 3 - t * t) * m2
    })
  })
const ROUNDS = { fore: rounds(GALLOP.fore), hind: rounds(GALLOP.hind) }
const read = (t: Float32Array, u: number): number => {
  const f = (((u % 1) + 1) % 1) * N
  const i = Math.floor(f)
  return t[i]! + (t[i + 1]! - t[i]!) * (f - i)
}
/** How much lower it carries itself at a gallop, and how far it bounds, m. */
const CROUCH = 0.06
const BOUND = 0.035
/** From the middle of a hoof down to its sole, and out to its toe, m. */
const SOLE = 0.05
const TOE = 0.06

// ---------------- its shape ----------------

const neckBind = (p: P3): Bind => {
  const t = ((p[1] - 1.12) * 0.6 + (p[2] - 0.45) * 0.48) / (0.6 * 0.6 + 0.48 * 0.48)
  const [a, b, c] = [ss(-0.1, 0.35, t), ss(0.3, 0.8, t), ss(0.8, 1.02, t)]
  return [
    ['chest', 1 - a],
    ['neck', a * (1 - b)],
    ['crest', a * b * (1 - c)],
    ['head', c],
  ]
}
const trunkBind = (p: P3): Bind => {
  const t = ss(-0.35, 0.15, p[2])
  return [
    ['loin', 1 - t],
    ['chest', t],
  ]
}

function headAndNeck(S: Sculpt): void {
  // neck: deep and flat, arched at the crest
  const n = { bind: neckBind }
  S.belly([0, 1.0, 0.44], [0, 1.52, 0.86], 0.125, 0.25, [1, 0, 0], { ...n, k: 0.09 })
  S.belly([0, 1.2, 0.6], [0, 1.74, 0.98], 0.092, 0.165, [1, 0, 0], { ...n, k: 0.07 })
  S.belly([0, 1.42, 0.72], [0, 1.83, 0.93], 0.06, 0.1, [1, 0, 0], { ...n, k: 0.06 })
  const crest: P3[] = [
    [0, 1.3, 0.5],
    [0, 1.52, 0.66],
    [0, 1.7, 0.8],
    [0, 1.795, 0.93],
  ]
  S.chain(crest, [0.06, 0.05, 0.045, 0.045], { ...n, k: 0.06 })
  const h = { bone: 'head' }
  for (const s of [1, -1]) {
    S.cone([s * 0.07, 1.12, 0.62], [s * 0.055, 1.6, 0.98], 0.06, 0.035, { ...n, k: 0.04 })
    // the cheek, and the bones down the face
    S.ell(H(s * 0.045, 0.16, -0.075), [0.047, 0.115, 0.1], { ...h, k: 0.03, rot: [-0.68, 0, 0] })
    S.cone(H(s * 0.045, 0.1, -0.005), H(s * 0.032, 0.3, 0.0), 0.045, 0.03, { ...h, k: 0.025 })
    S.cone(H(s * 0.062, 0.17, -0.02), H(s * 0.045, 0.3, -0.025), 0.012, 0.007, { ...h, k: 0.016 })
    // the brow over the eye, and its socket
    S.ell(H(s * 0.068, 0.118, 0.018), [0.022, 0.018, 0.03], { ...h, k: 0.016 })
    S.ell(H(s * 0.092, 0.14, -0.002), [0.02, 0.016, 0.024], { ...h, k: 0.01, cut: true, col: '#050403' })
    // nostril
    S.ell(H(s * 0.032, 0.475, 0.008), [0.026, 0.032, 0.026], { ...h, k: 0.018 })
    S.ell(H(s * 0.05, 0.487, 0.022), [0.012, 0.022, 0.011], { ...h, k: 0.007, cut: true, col: '#1a0b08', rot: [-0.3, 0, s * 0.35] })
    // ears, pricked
    S.cone([s * 0.05, 1.8, 0.985], [s * 0.066, 1.87, 1.0], 0.026, 0.024, { ...h, k: 0.015 })
    S.cone([s * 0.066, 1.87, 1.0], [s * 0.058, 1.95, 1.025], 0.024, 0.004, { ...h, k: 0.01 })
    S.ell([s * 0.07, 1.875, 1.028], [0.013, 0.05, 0.015], { ...h, k: 0.008, cut: true, col: '#0b0706' })
  }
  S.ell(H(0, 0.05, -0.03), [0.075, 0.08, 0.085], { ...h, k: 0.04 })
  S.cone(H(0, 0.06, 0.005), H(0, 0.3, 0.008), 0.052, 0.036, { ...h, k: 0.03 })
  S.cone(H(0, 0.3, 0.0), H(0, 0.46, 0.0), 0.04, 0.04, { ...h, k: 0.03 })
  S.ell(H(0, 0.5, -0.016), [0.046, 0.034, 0.045], { ...h, k: 0.025, rot: [-0.68, 0, 0] })
  // lower jaw, chin, and the line of the mouth
  S.cone(H(0, 0.22, -0.11), H(0, 0.46, -0.062), 0.034, 0.024, { ...h, k: 0.025 })
  S.ell(H(0, 0.475, -0.07), [0.03, 0.026, 0.022], { ...h, k: 0.014 })
  S.cone(H(-0.06, 0.475, -0.047), H(0.06, 0.475, -0.047), 0.004, 0.004, { ...h, k: 0.008, cut: true, col: '#080504' })
}

function trunk(S: Sculpt): void {
  S.loft(
    -0.76,
    0.68,
    [
      [-0.76, 1.13],
      [-0.4, 1.11],
      [0, 1.06],
      [0.4, 1.07],
      [0.68, 1.06],
    ],
    [
      [-0.76, 0.02],
      [-0.66, 0.16],
      [-0.45, 0.25],
      [-0.12, 0.235],
      [0.12, 0.262],
      [0.42, 0.22],
      [0.6, 0.15],
      [0.68, 0.03],
    ],
    [
      [-0.76, 0.02],
      [-0.66, 0.17],
      [-0.45, 0.265],
      [-0.12, 0.225],
      [0.12, 0.255],
      [0.36, 0.34],
      [0.52, 0.27],
      [0.68, 0.03],
    ],
    [
      [-0.76, 0.02],
      [-0.66, 0.16],
      [-0.45, 0.2],
      [-0.12, 0.23],
      [0.12, 0.3],
      [0.42, 0.3],
      [0.6, 0.19],
      [0.68, 0.03],
    ],
    { bind: trunkBind, k: 0.06 },
  )
  S.cone([0, 1.2, -0.6], [0, 1.25, -0.77], 0.06, 0.03, { bone: 'loin', k: 0.04 })
}

function leg(S: Sculpt, l: LegPlan): void {
  const [a, b, c, d, e] = l.joints as [P3, P3, P3, P3, P3]
  const [n0, n1, n2, n3] = l.bones as [string, string, string, string]
  const s = Math.sign(a[0])
  const mid = (p: P3, q: P3, t: number): P3 => mix3(p, q, t)
  // the big muscles over the top joint go part of the way with it
  const top = (low: number, high: number) => ({
    bind: (p: P3): Bind => {
      const t = ss(high, low, p[1])
      return [
        [l.fore ? 'chest' : 'loin', 1 - t],
        [n0, t],
      ]
    },
  })
  if (l.fore) {
    S.ell([s * 0.085, 1.0, 0.6], [0.095, 0.13, 0.1], { bone: 'chest', k: 0.03 })
    S.belly([s * 0.15, 1.36, 0.34], [s * 0.17, 0.92, 0.55], 0.055, 0.12, [1, 0, 0], { ...top(0.9, 1.3), k: 0.035 })
    S.belly([s * 0.18, 1.12, 0.3], [s * 0.17, 0.82, 0.4], 0.055, 0.1, [1, 0, 0], { ...top(0.85, 1.15), k: 0.03 })
    S.cone(a, b, 0.11, 0.085, { ...top(0.85, 1.08), k: 0.05 })
    S.belly(mid(b, a, 0.1), mid(b, c, 0.55), 0.062, 0.078, [1, 0, 0], { bone: n1, k: 0.04 })
    S.cone(b, c, 0.062, 0.036, { bone: n1, k: 0.03 })
  } else {
    S.ell([s * 0.15, 1.13, -0.45], [0.125, 0.24, 0.24], { ...top(0.88, 1.25), k: 0.05 })
    S.ell([s * 0.13, 1.0, -0.6], [0.1, 0.2, 0.13], { ...top(0.84, 1.15), k: 0.04 })
    S.cone(a, b, 0.165, 0.105, { ...top(0.84, 1.15), k: 0.05 })
    S.belly(mid(b, a, 0.05), mid(b, c, 0.6), 0.07, 0.095, [1, 0, 0], { bone: n1, k: 0.04 })
    S.cone(b, c, 0.085, 0.036, { bone: n1, k: 0.03 })
    // the point of the hock
    S.cone([c[0], c[1] + 0.03, c[2] - 0.045], c, 0.02, 0.03, { bone: n2, k: 0.02 })
  }
  S.ell(c, l.fore ? 0.043 : 0.046, { bone: n2, k: 0.018 })
  S.cone(c, d, l.fore ? 0.029 : 0.034, l.fore ? 0.024 : 0.027, { bone: n2, k: 0.016 })
  S.ell(d, 0.036, { bone: n3, k: 0.014 })
  S.cone(d, mid(d, e, 0.75), 0.027, 0.038, { bone: n3, k: 0.014 })
}

const COAT = RGB('#150d0b')
const SHEEN = RGB('#2c1b13')
const MUZZLE = RGB('#3a2e2a')
const painted = (p: P3, n: P3, c: P3): P3 => {
  if (Math.abs(c[0] - COAT[0]) > 0.004) return c
  const q = mix3(COAT, SHEEN, clamp(n[1] * 0.5 + 0.35 + 0.4 * (noise(p[0] * 9, p[1] * 9, p[2] * 9) - 0.5)))
  const low = p[1] > 1.2 && p[2] > 1 ? 0.6 * ss(0.42, 0.5, headAt({ x: p[0], y: p[1], z: p[2] }).s) : 0
  return mix3(q, MUZZLE, low)
}

/** The part of a sculpture inside `keep` (over 0), made of squares `cell` across: fine where it's small, coarse where it's plain. */
function region(S: Sculpt, cell: number, keep: (p: P3) => number): Part {
  const some = new Sculpt(S.k, S.col, S.bone)
  // only the shapes that can reach it: the rest would only make the box bigger
  some.prims = S.prims.filter((p) => keep(p.c) > -p.R - 0.02)
  const whole = some.mesh(cell, { paint: painted, only: keep })
  const out = new Part()
  const at = new Map<number, number>()
  const inside = (i: number) => keep([whole.pos[i * 3]!, whole.pos[i * 3 + 1]!, whole.pos[i * 3 + 2]!]) >= 0
  const corner = (i: number) => {
    let k = at.get(i)
    if (k === undefined) {
      const three = (a: number[]): P3 => [a[i * 3]!, a[i * 3 + 1]!, a[i * 3 + 2]!]
      at.set(i, (k = out.vert(three(whole.pos), three(whole.nor), three(whole.col), whole.si[i]!, whole.ao[i]!)))
    }
    return k
  }
  for (let t = 0; t < whole.idx.length; t += 3) {
    const q = [whole.idx[t]!, whole.idx[t + 1]!, whole.idx[t + 2]!]
    if (q.some(inside)) out.idx.push(...q.map(corner))
  }
  return out
}

/** A skin to cut plates from, on the horse's own bones. */
function skinOf(part: Part): LeanBody {
  const count = part.n
  const [p, n] = [Float32Array.from(part.pos), Float32Array.from(part.nor)]
  const [bones, weights] = [new Uint16Array(count * 4), new Float32Array(count * 4)]
  const main = new Uint16Array(count)
  part.si.forEach((b, i) => {
    const most = [...b].sort((x, y) => y[1] - x[1]).slice(0, 4)
    const sum = most.reduce((t, x) => t + x[1], 0) || 1
    most.forEach(([name, w], j) => {
      bones[i * 4 + j] = ORDER.indexOf(name)
      weights[i * 4 + j] = w / sum
    })
    main[i] = bones[i * 4]!
  })
  return { count, rest: p, skin: p, drape: p, skinNormal: n, drapeNormal: n, bones, weights, main, triangles: Uint32Array.from(part.idx) }
}

/** A plain shape carried whole by one bone. */
function carried(g: THREE.BufferGeometry, bone: string): THREE.BufferGeometry {
  const n = g.getAttribute('position').count
  if (!g.getAttribute('cav')) dress(g)
  const [si, sw] = [new Uint16Array(n * 4), new Float32Array(n * 4)]
  const b = ORDER.indexOf(bone)
  for (let i = 0; i < n; i++) {
    si[i * 4] = b
    sw[i * 4] = 1
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4))
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4))
  return g
}

// ---------------- mane, tail and plume ----------------

interface Lock {
  root: V3
  dir: V3
  bend: V3
  len: number
  r: number
  col: string
  /** What carries it, `t` of the way along. */
  bind: (t: number) => Bind
}
function locks(list: readonly Lock[], steps: number): Part {
  const out = new Part()
  for (const l of list) {
    const c = RGB(l.col)
    const across = l.dir.clone().cross(l.bend).normalize()
    const from = out.n
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const p = l.root
        .clone()
        .addScaledVector(l.dir, l.len * t)
        .addScaledVector(l.bend, l.len * t * t)
      const r = l.r * (1 - t ** 2.2) + 0.0005
      const n = l.dir.clone().addScaledVector(l.bend, 2 * t).normalize().cross(across)
      const b = 0.65 + 0.6 * t
      for (const [x, y] of [
        [1, 0],
        [-0.5, 0.87],
        [-0.5, -0.87],
      ] as const) {
        const d = across.clone().multiplyScalar(x).addScaledVector(n, y)
        const q = p.clone().addScaledVector(d, r)
        out.vert([q.x, q.y, q.z], [d.x, d.y, d.z], [c[0] * b, c[1] * b, c[2] * b], l.bind(t))
      }
      if (i)
        for (let j = 0; j < 3; j++) {
          const a = from + (i - 1) * 3 + j
          const e = from + (i - 1) * 3 + ((j + 1) % 3)
          out.idx.push(a, e, a + 3, e, e + 3, a + 3)
        }
    }
  }
  return out
}
/** The roached mane, standing like the helmet's crest: black, going red toward the poll. */
function mane(): Part {
  const c = new THREE.CatmullRomCurve3([v(0, 1.4, 0.42), v(0, 1.57, 0.6), v(0, 1.73, 0.755), v(0, 1.835, 0.895), v(0, 1.84, 1.02)])
  const R = rng(4)
  return locks(
    Array.from({ length: 230 }, () => {
      const u = R()
      const p = c.getPointAt(u)
      const t = c.getTangentAt(u)
      const n = v(0, t.z, -t.y)
      const b = neckBind([p.x, p.y, p.z])
      return {
        root: p.add(v((R() - 0.5) * 0.034, 0, 0)).addScaledVector(n, -0.02),
        dir: n
          .clone()
          .add(v((R() - 0.5) * 0.35, 0, 0))
          .addScaledVector(t, (R() - 0.5) * 0.5 - 0.15)
          .normalize(),
        bend: t.clone().multiplyScalar(-0.25),
        len: (0.1 + 0.045 * R()) * (0.55 + 0.45 * Math.sin(Math.PI * clamp(u * 0.9 + 0.1))),
        r: 0.0078,
        col: u > 0.78 ? '#8a1213' : '#0c0a0a',
        bind: () => b,
      }
    }),
    2,
  )
}
/** The tail streaming out behind: it hangs when its bones are let down. */
function tail(): Part {
  const R = rng(9)
  const bind = (t: number): Bind => {
    const [a, b] = [ss(0.15, 0.45, t), ss(0.5, 0.85, t)]
    return [
      ['t0', 1 - a],
      ['t1', a * (1 - b)],
      ['t2', a * b],
    ]
  }
  return locks(
    Array.from({ length: 90 }, () => {
      const a = R() * TAU
      const r = Math.sqrt(R()) * 0.035
      return {
        root: v(Math.cos(a) * r, 1.235 + Math.sin(a) * r, -0.665),
        dir: v((R() - 0.5) * 0.28, 0.3 + (R() - 0.5) * 0.25, -1).normalize(),
        bend: v((R() - 0.5) * 0.25, -0.5 + (R() - 0.5) * 0.3, 0.1),
        len: 0.55 + 0.35 * R(),
        r: 0.0115,
        col: R() > 0.8 ? '#1d1614' : '#0c0a0a',
        bind,
      }
    }),
    5,
  )
}
function plume(): Part {
  const R = rng(2)
  return locks(
    Array.from({ length: 56 }, () => {
      const a = R() * TAU
      const q = Math.sqrt(R())
      return {
        root: v(Math.cos(a) * 0.012, 1.885, 1.03 + Math.sin(a) * 0.012),
        dir: v(Math.cos(a) * q * 0.4, 1, Math.sin(a) * q * 0.4).normalize(),
        bend: v(Math.cos(a) * q * 0.2, -0.15, -0.45),
        len: 0.17 + R() * 0.09,
        r: 0.0084,
        col: '#94161a',
        bind: (): Bind => [['head', 1]],
      }
    }),
    2,
  )
}

// ---------------- its tack ----------------

const width = (s: number) => 0.062 - 0.05 * Math.max(0, s - 0.1)
const keel = (p: Place) => 0.009 * Math.exp(-((p.x / 0.009) ** 2))
/** Where the girth goes round. */
const GIRTH = 0.235

interface Shapes {
  coat: THREE.BufferGeometry
  hair: THREE.BufferGeometry
  horn: THREE.BufferGeometry
  eyes: THREE.BufferGeometry
  bronze: THREE.BufferGeometry
  trim: THREE.BufferGeometry
  leather: THREE.BufferGeometry
  /** The ram's head on the end of the chariot's pole. */
  ram: THREE.BufferGeometry
}
/** The order they're sent from the worker in. */
const SHAPES = ['coat', 'hair', 'horn', 'eyes', 'bronze', 'trim', 'leather', 'ram'] as const satisfies readonly (keyof Shapes)[]

function tack(face: LeanBody, breast: LeanBody): Pick<Shapes, 'bronze' | 'trim' | 'leather'> {
  const [bronze, trim, straps]: [THREE.BufferGeometry[], THREE.BufferGeometry[], THREE.BufferGeometry[]] = [[], [], []]
  const onHead = (f: (h: ReturnType<typeof headAt>) => number) => (p: Place) => (p.y > 1.25 && p.z > 0.9 ? f(headAt(p)) : -1)
  const head = () => ORDER.indexOf('head')
  // bronze over the face, with holes for the eyes and a keel down the middle
  bronze.push(
    shell(face, {
      hems: [
        onHead((h) => Math.min(h.s - 0.045, 0.4 - Math.abs(h.x) * 0.9 - h.s, h.f + 0.03)),
        (p) => {
          const h = headAt(p)
          return width(h.s) + 0.028 * ss(0.16, 0.08, h.s) + 0.02 * ss(0.17, 0.22, h.s) * ss(0.33, 0.25, h.s) - Math.abs(h.x)
        },
        (p) => {
          const h = headAt(p)
          return Math.hypot((Math.abs(h.x) - 0.085) * 0.6, h.s - 0.138, h.f) - 0.03
        },
      ],
      off: (i, p) => 0.007 + keel(p) + 0.004 * ss(0.012, 0, i),
      lip: 0.006,
      relief: keel,
      bone: head,
    }),
  )
  // the bridle: a noseband, the cheek straps and the one behind the ears
  for (const f of [
    onHead((h) => 0.011 - Math.abs(h.s - 0.335 - h.f * 0.15)),
    onHead((h) => Math.min(0.01 - Math.abs(h.f + 0.045 + (h.s - 0.06) * 0.06), h.s - 0.03, 0.445 - h.s, Math.abs(h.x) - 0.02)),
    onHead((h) => 0.01 - Math.abs(h.s - 0.055 + (h.f + 0.05) * 0.5)),
  ])
    straps.push(shell(face, { hems: [f], off: () => 0.006, lip: 0.004, bone: head }))
  for (const s of [1, -1]) {
    const ring = dress(new THREE.SphereGeometry(0.017, 12, 6), () => -0.2)
    ring.scale(0.45, 1, 1)
    ring.translate(...H(s * 0.054, 0.44, -0.045))
    trim.push(carried(ring, 'head'))
  }
  const sock = dress(new THREE.CylinderGeometry(0.018, 0.026, 0.07, 12))
  sock.translate(0, 1.86, 1.03)
  trim.push(carried(sock, 'head'))
  // a breastplate in three lames, scalloped, and the girth it's buckled to
  const chest = (p: Place) => p.z - 0.3 - 0.12 * ss(1.15, 1.35, p.y)
  for (let i = 0; i < 3; i++) {
    const top = 1.235 - i * 0.105
    const low = top - 0.135
    const up = (p: Place) => 0.12 * Math.min(1, Math.abs(p.x) / 0.2)
    const scallop = (p: Place) => 0.013 * Math.abs(Math.sin(Math.atan2(p.x, p.z - 0.3) * 7))
    ;(i === 1 ? trim : bronze).push(
      shell(breast, {
        hems: [(p) => Math.min(chest(p), top + up(p) - p.y, p.y - low - up(p) - scallop(p), 0.3 - Math.abs(p.x))],
        off: (q) => 0.012 + 0.0063 * (2 - i) + 0.003 * ss(0.014, 0, q),
        lip: 0.006,
      }),
    )
  }
  const round = (half: number) => (p: Place) => (p.y < 0.6 ? -1 : half - Math.abs(p.z - GIRTH))
  straps.push(shell(breast, { hems: [round(0.032)], off: () => 0.01, lip: 0.004 }))
  trim.push(shell(breast, { hems: [round(0.008)], off: () => 0.014, lip: 0.004 }))
  const st = new Sewing()
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) st.stud(v(s * (0.262 - i * 0.012), 1.16 - i * 0.055, GIRTH), v(s, 0.001, 0), 0.011, [[ORDER.indexOf('chest'), 1]])
  trim.push(st.done())
  return { bronze: joined(bronze), trim: joined(trim), leather: joined(straps) }
}

/** A hoof standing flat under a leg, longer at the toe. */
function hoof(l: LegPlan): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(0.043, 0.06, 0.088, 16, 2)
  const at = g.getAttribute('position')
  for (let i = 0; i < at.count; i++) {
    const low = 0.5 - at.getY(i) / 0.088
    at.setZ(i, at.getZ(i) * (1 + 0.08 * low) + 0.03 * low)
  }
  g.computeVertexNormals()
  const [x, , z] = l.joints[4]!
  g.translate(x, 0.044, z)
  return carried(g, l.bones[4]!)
}

function sculpt(): Shapes {
  const S = new Sculpt(0.03, '#150d0b')
  trunk(S)
  for (const l of LEGS) leg(S, l)
  headAndNeck(S)
  const neck = (p: P3) => (p[1] - 1.62) * 0.7 + (p[2] - 0.9) * 0.7
  const LEG = 0.8
  const face = region(S, 0.0155, (p) => neck(p))
  const coat = new Part().join(
    region(S, 0.034, (p) => Math.min(p[1] - LEG, -neck(p))),
    region(S, 0.019, (p) => LEG - p[1]),
    face,
  )
  const breast = region(S, 0.017, (p) => Math.min(p[2] - GIRTH + 0.05, p[1] - 0.72, 1.42 - p[1]))
  const horn = joined(LEGS.map(hoof))
  const eyes = joined(
    [1, -1].map((s) => {
      const g = new THREE.SphereGeometry(0.02, 14, 10)
      g.translate(...H(s * 0.072, 0.14, -0.002))
      return carried(g, 'head')
    }),
  )
  const bones = new Rig(BONES)
  return {
    coat: coat.geometry(bones),
    hair: new Part().join(mane(), tail(), plume()).geometry(bones),
    horn,
    eyes,
    ...tack(skinOf(face), skinOf(breast)),
    ram: ramShape(),
  }
}

let made: Shapes | null = null
/** Sculpted once: every chariot's horses are made of the same shapes. */
const shapes = (): Shapes => (made ??= sculpt())

/** The chariot's shapes worked out from nothing, for the worker to send (extras-3d/pets/pour.ts `prepareMount`). */
export const sculptTeam = (): Mould => {
  const s = sculpt()
  return SHAPES.map((k) => s[k])
}
/** Whether they're here, so a chariot goes up without a wait. */
export const teamReady = (): boolean => !!made
/** Takes them from the worker, unless a chariot that couldn't wait has sculpted its own by now. */
export function takeTeam(m: Mould): void {
  made ??= Object.fromEntries(SHAPES.map((k, i) => [k, m[i]!])) as unknown as Shapes
}

export interface Warhorse {
  root: THREE.Group
  /** The bit's two ends, for the reins: carried by the head. */
  bits: [THREE.Object3D, THREE.Object3D]
  /**
   * Poses it `u` of the way through a stride, `k` of a gallop (0 standing, 1 flat out), its tail out in `wind` (0 to 1)
   * at `clock` seconds; `still` holds everything but the legs. Returns how far its back is off its rest, m.
   */
  pose: (u: number, k: number, wind: number, clock: number, still: boolean) => number
}

export function warhorse(mats: Mats): Warhorse {
  const s = shapes()
  const rig = new Rig(BONES)
  const skin = (g: THREE.BufferGeometry, m: THREE.Material) => rig.add(new THREE.SkinnedMesh(g, m))
  skin(s.coat, hide({ rough: 0.5, env: 0.2, bump: 'skin', freq: 40, depth: 0.0016, var: 0.2, rimK: 0.05 }))
  skin(s.hair, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }))
  skin(s.horn, new THREE.MeshStandardMaterial({ color: '#2c2520', roughness: 0.45 }))
  skin(s.eyes, new THREE.MeshStandardMaterial({ color: '#0d0604', roughness: 0.16 }))
  skin(s.bronze, mats.bronze)
  skin(s.trim, mats.trim)
  skin(s.leather, mats.leather)
  const bits = [1, -1].map((x) => {
    const o = new THREE.Object3D()
    o.position.set(...H(x * 0.058, 0.44, -0.045))
    rig.hang('head', o)
    return o
  }) as Warhorse['bits']

  const [loin, neck, crest, head] = ['loin', 'neck', 'crest', 'head'].map((n) => rig.b(n)) as [THREE.Bone, THREE.Bone, THREE.Bone, THREE.Bone]
  const [t0, t1, t2] = ['t0', 't1', 't2'].map((n) => rig.b(n)) as [THREE.Bone, THREE.Bone, THREE.Bone]
  const legs = LEGS.map((l) => ({ ...l, rounds: l.fore ? ROUNDS.fore : ROUNDS.hind, parts: l.bones.map((b) => rig.b(b)) }))
  return {
    root: rig.root,
    bits,
    pose(u, k, wind, clock, still) {
      const P = u * TAU
      // it rocks as it bounds: quarters under it as the hind legs land, forehand down as the forelegs do
      const pitch = still ? 0 : 0.055 * k * Math.sin(P - 0.6)
      let low = Infinity
      for (const l of legs) {
        let above = pitch
        // down the leg, each part as it points, and where the sole ends up
        const top = l.joints[0]!
        let y = LOIN[1] + (top[1] - LOIN[1]) * Math.cos(pitch) - (top[2] - LOIN[2]) * Math.sin(pitch)
        for (let i = 0; i < 5; i++) {
          const rest = i < 4 ? l.segs[i]!.rest : 0
          const a = lerp(rest, read(l.rounds[i]!, u - l.off), k)
          l.parts[i]!.rotation.x = rest - a - above
          above = rest - a
          if (i < 4) y -= l.segs[i]!.len * Math.cos(a)
          else y -= SOLE + TOE * Math.abs(Math.sin(a))
        }
        low = Math.min(low, y)
      }
      // carried low at a gallop, bounding once a stride, and never with a hoof under the road
      const bob = k * (still ? -CROUCH : -CROUCH + BOUND * (0.5 + 0.5 * Math.sin(P + 2.6)))
      const up = still ? bob : Math.max(bob, -low)
      loin.position.y = LOIN[1] + up
      loin.rotation.x = pitch
      const nod = still ? 0 : k * Math.sin(P + 2.2)
      neck.rotation.x = 0.16 * k + 0.07 * nod - pitch
      crest.rotation.x = 0.04 * k + 0.05 * nod
      head.rotation.x = -0.14 * k - 0.05 * nod
      // the tail streams in the wind and hangs at a stop
      const flap = still ? 0 : wind
      t0.rotation.x = lerp(-1.05, 0, wind) + 0.06 * flap * Math.sin(clock * 9)
      t1.rotation.x = lerp(-0.3, 0, wind) + 0.1 * flap * Math.sin(clock * 9 - 0.9)
      t2.rotation.x = lerp(0.1, 0, wind) + 0.16 * flap * Math.sin(clock * 9 - 1.8)
      t1.rotation.y = 0.08 * flap * Math.sin(clock * 5.3)
      return up
    },
  }
}

// ---------------- the ram on the pole's end ----------------

function ramShape(): THREE.BufferGeometry {
  const S = new Sculpt(0.03, '#ffffff')
  const neck: P3[] = [
    [0, -0.02, -0.02],
    [0, 0.06, 0.03],
    [0, 0.13, 0.075],
  ]
  S.chain(neck, [0.064, 0.06, 0.054], { k: 0.03 })
  S.ell([0, 0.16, 0.085], [0.05, 0.05, 0.06], { k: 0.02 })
  S.cone([0, 0.15, 0.12], [0, 0.07, 0.215], 0.04, 0.024, { k: 0.02 })
  S.cone([0, 0.18, 0.12], [0, 0.1, 0.215], 0.022, 0.016, { k: 0.015 })
  S.cone([0, 0.1, 0.11], [0, 0.052, 0.195], 0.026, 0.016, { k: 0.014 })
  for (const s of [1, -1]) {
    S.ell([s * 0.032, 0.165, 0.128], [0.014, 0.01, 0.016], { k: 0.01 })
    S.ell([s * 0.041, 0.148, 0.132], [0.01, 0.009, 0.012], { k: 0.005, cut: true })
    S.ell([s * 0.036, 0.149, 0.131], 0.0095, { k: 0.002 })
  }
  // the fleece, in curls
  const R = rng(6)
  for (let i = 0; i < 46; i++) {
    const a = R() * TAU
    const u = R()
    if (Math.cos(a) < -0.4 && u > 0.8) continue
    S.ell([Math.sin(a) * 0.055, -0.01 + u * 0.15 - Math.cos(a) * 0.02 * u, -0.005 + u * 0.06 + Math.cos(a) * 0.05], 0.016 + R() * 0.007, { k: 0.004 })
  }
  const part = S.mesh(0.0125)
  return dress(part.geometry(), (i) => clamp((0.85 - part.ao[i]!) * 1.6))
}

let horns: THREE.BufferGeometry | null = null
/** A ram's head in bronze, its neck's foot at the origin, facing +z, about 0.3 m tall. `horn` sweeps a horn along its curl. */
export function ramHead(mats: Mats, horn: (pts: V3[]) => THREE.BufferGeometry): THREE.Group {
  if (!horns) {
    const curl = (s: number) =>
      horn(
        Array.from({ length: 22 }, (_, i) => {
          const t = i / 21
          const a = 1.9 + t * 7
          const r = 0.072 * (1 - t * 0.62)
          return v(s * (0.045 + 0.055 * t ** 0.8), 0.145 + Math.sin(a) * r, 0.04 + Math.cos(a) * r)
        }),
      )
    horns = joined([curl(1), curl(-1)])
  }
  const g = new THREE.Group()
  g.add(new THREE.Mesh(shapes().ram, metal({ ...BRONZE, age: 0.7 })), new THREE.Mesh(horns, mats.trim))
  return g
}
