// The orca, earned on Bristlefern Coast: it swims through the air at the rider's side, its tail beating up and down as
// a whale's does. Now and then it leaps, and over FTP it blows. The curves of its white patches are drawn point by point
// as it's sculpted; the one by the eye is cut in the shader, so its edge is sharp however close you get.
import * as THREE from 'three'
import { Particles } from '../kit'
import { RGB, TAU, clamp, lerp, mix3, noise, prof, rng, ss, type P3 } from './math'
import { pouring } from './mould'
import { Part } from './part'
import type { Pet } from './pet'
import { puffTex, sizeOf } from './plume'
import { crownAt, Rig, type Bind, type Def } from './rig'
import { Sculpt } from './sculpt'
import { eye, hide, phys } from './surface'

/** Spine joints, nose to tail, m along it. */
const BZ = [0.24, 0.13, 0.02, -0.1, -0.2, -0.3, -0.4]
const spine = (p: P3): Bind => {
  const z = p[2]
  if (z >= BZ[0]!) return [['s0', 1]]
  for (let i = 0; i < 6; i++)
    if (z >= BZ[i + 1]!) {
      const t = (BZ[i]! - z) / (BZ[i]! - BZ[i + 1]!)
      const q = t * t * (3 - 2 * t)
      return [
        [`s${i}`, 1 - q],
        [`s${i + 1}`, q],
      ]
    }
  return [['s6', 1]]
}
const SIDES = [
  ['l', 1],
  ['r', -1],
] as const

const BLACK = RGB('#0b0e14')
const SHEEN = RGB('#151b25')
const WHITE = RGB('#f2f4f2')
const SADDLE = RGB('#8b97a1')
const MOUTH = RGB('#3f1410')
/** Under this line it's white, chin to tail: [z, y]. */
const UNDER: [number, number][] = [
  [-0.42, -0.05], [-0.33, -0.048], [-0.24, -0.066], [-0.14, -0.088], [-0.02, -0.102], [0.1, -0.108],
  [0.19, -0.108], [0.27, -0.085], [0.33, -0.052], [0.38, -0.036], [0.5, -0.03],
]
/** Half the head's width where the mouth is: [z, x]. */
const LIPS: [number, number][] = [[0.3, 0.1], [0.4, 0.086], [0.455, 0.062], [0.488, 0.035], [0.5, 0.006]]
/** How soft the patches' edges are, m. */
const EDGE = 0.0062

/** A leap every so often: how long it is between two, and how long one takes, s. */
const LEAP_EVERY = 17
const LEAP_S = 2.4
const LEAP_UP = 0.75
/** Where it is in a leap at `t`: 0 to 1, or null for swimming along. None in the first seconds. */
export function leapAt(t: number): number | null {
  const s = (((t - 9) % LEAP_EVERY) + LEAP_EVERY) % LEAP_EVERY
  return t < 9 || s > LEAP_S ? null : s / LEAP_S
}

export function orca(): Pet {
  const defs: Def = { root: [null, 0, 0, 0], body: ['root', 0, 0, 0.02], s2: ['body', 0, 0, BZ[2]!], s1: ['s2', 0, 0, BZ[1]!], s0: ['s1', 0, 0, BZ[0]!] }
  for (let i = 3; i < 7; i++) defs[`s${i}`] = [`s${i - 1}`, 0, 0, BZ[i]!]
  defs.jaw = ['s0', 0, -0.035, 0.31]
  for (const [n, s] of SIDES) {
    defs[`p_${n}`] = ['s1', s * 0.1, -0.062, 0.17]
    defs[`f_${n}`] = ['s6', s * 0.03, 0.004, -0.45]
  }
  const rig = new Rig(defs)
  const S = new Sculpt(0.03, '#0b0e14', 's2')
  S.loft(
    -0.45,
    0.5,
    [[-0.44, 0.004], [-0.25, 0.004], [0, 0], [0.3, 0], [0.5, -0.012]],
    [[-0.45, 0.012], [-0.38, 0.017], [-0.28, 0.043], [-0.12, 0.098], [0.03, 0.129], [0.18, 0.131], [0.3, 0.112], [0.4, 0.087], [0.455, 0.063], [0.488, 0.036], [0.5, 0.008]],
    [[-0.45, 0.013], [-0.38, 0.03], [-0.28, 0.062], [-0.12, 0.108], [0.03, 0.134], [0.18, 0.134], [0.3, 0.114], [0.37, 0.097], [0.43, 0.072], [0.475, 0.044], [0.494, 0.022], [0.5, 0.008]],
    [[-0.45, 0.013], [-0.38, 0.03], [-0.28, 0.06], [-0.12, 0.106], [0.03, 0.134], [0.18, 0.132], [0.28, 0.108], [0.34, 0.074], [0.42, 0.044], [0.48, 0.022], [0.5, 0.006]],
    { bind: spine },
  )
  // the lower jaw, on a bone of its own, and the mouth between
  S.ell([0, -0.058, 0.375], [0.072, 0.036, 0.112], { bone: 'jaw', k: 0.02, rot: [-0.1, 0, 0] })
  S.ell([0, -0.038, 0.438], [0.115, 0.0105, 0.105], { cut: true, k: 0.004, col: '#6a1a1c', rot: [0.1, 0, 0] })
  for (const [, s] of SIDES) {
    // the brow, the flipper's shoulder and the flukes' root
    S.ell([s * 0.082, 0.026, 0.345], [0.022, 0.013, 0.04], { bone: 's0', k: 0.03, rot: [0, s * 0.3, 0] })
    S.belly([s * 0.085, -0.05, 0.18], [s * 0.135, -0.076, 0.165], 0.05, 0.012, [0, 0, 1], { k: 0.035, bone: 's1' })
    S.belly([0, 0.004, -0.425], [s * 0.06, 0.004, -0.455], 0.034, 0.011, [0, 0, 1], { k: 0.02, bone: 's6' })
  }
  // the foot of the tall fin, and the blowhole
  S.belly([0, 0.112, 0.05], [0, 0.128, -0.085], 0.013, 0.022, [1, 0, 0], { k: 0.03, bone: 's2' })
  S.ell([0, 0.128, 0.268], [0.012, 0.01, 0.009], { cut: true, k: 0.008, col: '#05070a', rot: [0.35, 0, 0] })

  const paint = ([x0, y, z]: P3): P3 => {
    const x = Math.abs(x0)
    if (Math.hypot(x / 0.115, (y + 0.038 + (z - 0.438) * 0.1) / 0.0105, (z - 0.438) / 0.105) < 1.16 && x < 0.9 * (prof(LIPS, z) - 0.004)) return MOUTH
    let c = mix3(BLACK, SHEEN, noise(x0 * 22, y * 22, z * 14))
    // chin, chest and belly
    let w = ss(EDGE, -EDGE, y - prof(UNDER, z)) * ss(-0.4, -0.37, z)
    // the lobe that sweeps up the flank toward the tail
    if (z < -0.05 && z > -0.275) {
      const t = clamp((-0.06 - z) / 0.2)
      const mid = lerp(-0.092, 0.004, Math.pow(t, 1.25))
      const high = 0.03 * Math.sin(Math.PI * clamp(0.16 + t * 0.84)) + 0.002
      w = Math.max(w, ss(EDGE, -EDGE, Math.abs(y - mid) - high) * ss(-0.05, -0.07, z))
    }
    // the grey saddle behind the fin
    const v = (y - 0.085) / 0.052
    const saddle = Math.hypot((z + 0.105) / 0.075 + 0.25 * v, v) + 0.1 * (noise(z * 30, y * 30, x0 * 30) - 0.5)
    c = mix3(c, SADDLE, 0.85 * ss(1.12, 0.72, saddle) * ss(0.012, 0.03, x) * ss(0.02, 0.05, y))
    return mix3(c, WHITE, w)
  }
  const body = S.mesh(0.0051, { ao: 0.03, crease: 0.5, paint, boneK: 0.014 })

  const fins = new Part()
  const dark = (s: number, c: number): P3 => mix3(BLACK, SHEEN, 0.5 + 0.5 * Math.sin(c * 3 + s * 2))
  fins.fin(
    [
      { le: [0, 0.105, 0.082], te: [0, 0.1, -0.09], t: 0.015 },
      { le: [0, 0.185, 0.032], te: [0, 0.18, -0.078], t: 0.011 },
      { le: [0, 0.265, -0.022], te: [0, 0.26, -0.082], t: 0.007 },
      { le: [0, 0.325, -0.076], te: [0, 0.322, -0.103], t: 0.004 },
      { le: [0, 0.352, -0.112], te: [0, 0.351, -0.12], t: 0.0016 },
    ],
    [1, 0, 0],
    dark,
    spine,
    20,
    18,
  )
  for (const [n, s] of SIDES) {
    fins.fin(
      [
        { le: [s * 0.098, -0.055, 0.222], te: [s * 0.1, -0.055, 0.128], t: 0.014 },
        { le: [s * 0.155, -0.086, 0.225], te: [s * 0.15, -0.083, 0.1], t: 0.011 },
        { le: [s * 0.215, -0.118, 0.198], te: [s * 0.205, -0.113, 0.064], t: 0.0075 },
        { le: [s * 0.258, -0.141, 0.15], te: [s * 0.25, -0.137, 0.052], t: 0.0045 },
        { le: [s * 0.276, -0.151, 0.105], te: [s * 0.274, -0.15, 0.07], t: 0.0018 },
      ],
      [s * 0.47, 0.88, 0],
      dark,
      `p_${n}`,
      18,
      18,
    )
    fins.fin(
      [
        { le: [0, 0.004, -0.395], te: [0, 0.004, -0.478], t: 0.013 },
        { le: [s * 0.055, 0.004, -0.42], te: [s * 0.05, 0.004, -0.497], t: 0.009 },
        { le: [s * 0.115, 0.006, -0.462], te: [s * 0.11, 0.006, -0.518], t: 0.006 },
        { le: [s * 0.165, 0.01, -0.512], te: [s * 0.163, 0.01, -0.543], t: 0.0035 },
        { le: [s * 0.196, 0.014, -0.556], te: [s * 0.195, 0.014, -0.562], t: 0.0014 },
      ],
      [0, 1, 0],
      dark,
      (p) => {
        const t = ss(0, 0.09, Math.abs(p[0]))
        return [
          ['s6', 1 - t],
          [`f_${n}`, t],
        ]
      },
      16,
      18,
    )
  }
  // white under the flukes, with a dark edge
  if (!pouring())
    for (let i = 0; i < fins.n; i++) {
      const x = Math.abs(fins.pos[i * 3]!) / 0.196
      const z = fins.pos[i * 3 + 2]!
      if (z > -0.39 || fins.nor[i * 3 + 1]! >= 0) continue
      const u = (-0.398 - Math.pow(x, 1.45) * 0.155 - z) / lerp(0.08, 0.012, x)
      const c = mix3(BLACK, WHITE, ss(0.12, 0.24, u) * ss(0.93, 0.8, u) * ss(0.89, 0.77, x))
      for (let k = 0; k < 3; k++) fins.col[i * 3 + k] = c[k]!
    }

  const look = { rough: 0.2, clear: 0.7, env: 0.32, bump: 'skin' as const, freq: 90, depth: 0.0002, var: 0.05, rimK: 0.08, rim: '#bcd8ec' }
  const skin = hide(look)
  const was = skin.onBeforeCompile.bind(skin)
  skin.onBeforeCompile = (s, r) => {
    was(s, r)
    s.fragmentShader = s.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      /* glsl */ `{ float z = vAt.z - 0.272, u = z / 0.062, v = (vAt.y - 0.040 + z * 0.16) / 0.0235;
        float d = length(vec2(u * (u > 0.0 ? 1.12 : 0.92), v * (1.0 + 0.25 * u))), a = max(fwidth(d), 0.012);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.89, 0.90, 0.885) * mix(0.5, 1.0, vOcc), smoothstep(1.0 + a, 1.0 - a, d)); }
#include <roughnessmap_fragment>`,
    )
  }
  skin.customProgramCacheKey = () => 'pet-hide-orca'
  rig.skin(body, skin)
  rig.skin(fins, hide({ ...look, two: true }))

  for (const [, s] of SIDES) {
    const [y, z] = [0.012, 0.352]
    let x = 0.14
    while (x > 0 && S.d(x, y, z) > -0.0062) x -= 0.0005
    rig.hang('s0', eye([s * x, y, z], 0.0155, [s, 0.12, 0.42], { iris: '#3a2415', iris2: '#7d5330', white: '#0a0b0e', size: 0.9, ps: 0.6 }))
  }
  // small even teeth round each jaw, and the tongue
  const ivory = phys('#f8f5e8', { roughness: 0.22, clearcoat: 0.6 })
  for (const row of [0, 1] as const) {
    const near = [S.prims[row]!]
    for (let i = -8; i <= 8; i++) {
      const a = (i + (row ? 0.5 : 0)) * 0.17
      const [y, dx, dz] = [row ? -0.05 : -0.0265, Math.sin(a), Math.cos(a)]
      let q = 0.012
      while (q < 0.16 && S.d(dx * q, y, 0.385 + dz * q, near) < -0.0085) q += 0.0008
      const h = 0.0165 * (1 - 0.03 * Math.abs(i))
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.0044, h, 6), ivory)
      tooth.position.set(dx * q, y + (row ? 0.42 : -0.42) * h, 0.385 + dz * q)
      tooth.rotation.set(row ? 0 : Math.PI, a, 0)
      rig.hang(row ? 'jaw' : 's0', tooth)
    }
  }
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), phys('#6a2419', { roughness: 0.5, envMapIntensity: 0.15 }))
  tongue.scale.set(0.036, 0.009, 0.06)
  tongue.position.set(0, -0.049, 0.4)
  rig.hang('jaw', tongue)

  const head = crownAt(rig, 's0', S.top(0, 0.3, 1), 0.15)
  const blow = spray()
  rig.b('s0').add(blow.obj)
  blow.obj.position.set(0, 0.132, 0.268 - BZ[0]!)
  const wet = drips()
  rig.root.add(wet.obj)

  return {
    obj: rig.root,
    head,
    update(t, breath = 0, narrow = 0) {
      const w = t * 1.15 * TAU
      const u = leapAt(t)
      // up and over: it bends the way it's going, and comes down where it left
      const arc = u === null ? 0 : Math.sin(Math.PI * u)
      // (a small hop between houses, under what's hung over the street)
      const high = LEAP_UP * (1 - 0.7 * narrow)
      const tilt = u === null ? 0 : -0.62 * Math.cos(Math.PI * u) * Math.sqrt(arc)
      const swim = [0, 0, 0, 0.07, 0.11, 0.15, 0.2]
      for (let i = 3; i < 7; i++) rig.b(`s${i}`).rotation.x = swim[i]! * Math.sin(w - (i - 3) * 0.75) - arc * 0.15
      rig.b('s1').rotation.x = 0.035 * Math.sin(w + 1.2) + arc * 0.09
      rig.b('s0').rotation.x = 0.045 * Math.sin(w + 1.7) + arc * 0.1
      for (const [n, s] of SIDES) {
        rig.b(`f_${n}`).rotation.z = s * 0.16 * Math.sin(w - 3.2)
        rig.b(`p_${n}`).rotation.set(0.12 * Math.sin(w * 0.5), 0, s * (0.1 * Math.sin(w * 0.5 + 0.6) + arc * 0.25))
      }
      rig.b('jaw').rotation.x = 0.05 + 0.05 * Math.sin(t * 1.9) + 0.2 * arc
      const b = rig.b('body')
      b.position.y = 0.012 * Math.sin(w + 2.4) + high * arc
      b.rotation.set(0.035 * Math.sin(w + 2.9) + tilt, 0.05 * Math.sin(t * 0.7), 0.1 * Math.sin(t * 0.9))
      blow.update(t, breath)
      wet.update(u, high)
    },
  }
}

/** Its blow: a jet of fine spray that opens out and is left behind. `on` is how strong, 0 to 1. */
function spray(): { obj: THREE.Points; update: (t: number, on: number) => void } {
  const n = 40
  const p = new Particles(n, false, puffTex())
  const R = rng(5)
  const bits = Array.from({ length: n }, () => [R(), R() * TAU, R()] as const)
  return {
    obj: p.obj,
    update(t, on) {
      p.obj.visible = on > 0.02
      if (!p.obj.visible) return
      const k = sizeOf(p.obj)
      for (let i = 0; i < n; i++) {
        const [a, turn, r] = bits[i]!
        const u = (((t * 1.1 + a) % 1) + 1) % 1
        const wide = 0.008 + 0.1 * Math.pow(u, 1.3) * r
        // every third is a drop that falls, the rest mist that hangs
        const drop = i % 3 === 0
        p.set(
          i,
          Math.cos(turn) * wide,
          0.46 * u * on - (drop ? 0.3 : 0.08) * u * u,
          Math.sin(turn) * wide - 0.22 * u * u,
          drop ? '#e6f4fb' : '#f4fafd',
          on * (drop ? 0.9 : 0.42) * (1 - u) * ss(0, 0.06, u),
          (drop ? 0.014 : lerp(0.05, 0.24, u)) * k,
        )
      }
      p.done()
    },
  }
}

/** The water a leap flings up, behind it as it goes and falling back. */
function drips(): { obj: THREE.Points; update: (leap: number | null, high: number) => void } {
  const n = 46
  const p = new Particles(n, false)
  const R = rng(8)
  const bits = Array.from({ length: n }, () => [R(), R() - 0.5, R() - 0.5, R()] as const)
  return {
    obj: p.obj,
    update(leap, high) {
      p.obj.visible = leap !== null
      if (leap === null) return
      const k = sizeOf(p.obj)
      for (let i = 0; i < n; i++) {
        const [a, x, z, r] = bits[i]!
        // each leaves the tail somewhere on the way up, then falls
        const born = a * 0.55
        const s = (leap - born) * LEAP_S
        const from = high * Math.sin(Math.PI * born)
        p.set(i, x * (0.3 + 0.3 * s), from + (0.5 + 0.6 * r) * s - 1.9 * s * s, -0.45 + z * 0.12 - s * (0.5 + 0.4 * r), '#e2f2fa', s < 0 ? 0 : 0.85 * ss(1.1, 0.5, s), (0.012 + 0.02 * r * r) * k)
      }
      p.done()
    },
  }
}
