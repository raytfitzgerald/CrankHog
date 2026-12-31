import { noise } from '@core/nature'
import * as THREE from 'three'
import { Sculpt } from '../../rider/wardrobe/extras-3d/pets/sculpt'

// The coast's animals, each sculpted in code from rounded shapes melted into
// one skin. Metres; z is the way one faces, y up from the ground it stands on
// (the birds and the orca from their own middle). Which part is what (fur, wet
// hide, feather, horn, eye) goes in the colour's fourth number.

type P3 = [number, number, number]
type Paint = (p: P3, n: P3) => P3

const FUR = 0
const WET = 1
const FEATHER = 2
const HORN = 3
const EYE = 4
type Hide = typeof FUR | typeof WET | typeof FEATHER | typeof HORN | typeof EYE

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const rgb = (hex: string): P3 => {
  const c = new THREE.Color(hex)
  return [c.r, c.g, c.b]
}
const mix = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const dim = (a: P3, k: number): P3 => [a[0] * k, a[1] * k, a[2] * k]
const NIGHT = '#0a0705'
const SIDES = [-1, 1] as const

/** One animal's parts, put together as one shape. */
class Hides {
  private readonly at: number[] = []
  private readonly facing: number[] = []
  private readonly colour: number[] = []
  private readonly idx: number[] = []

  put(g: THREE.BufferGeometry, hide: Hide, colour: string | ((p: P3) => P3) | null): void {
    const from = this.at.length / 3
    const P = g.attributes.position!
    const N = g.attributes.normal!
    const C = g.attributes.color
    const flat = typeof colour === 'string' ? rgb(colour) : null
    for (let i = 0; i < P.count; i++) {
      const p: P3 = [P.getX(i), P.getY(i), P.getZ(i)]
      this.at.push(...p)
      this.facing.push(N.getX(i), N.getY(i), N.getZ(i))
      const c = flat ?? (typeof colour === 'function' ? colour(p) : ([C!.getX(i), C!.getY(i), C!.getZ(i)] as P3))
      // squared back in the shader, so the darks keep their steps
      this.colour.push(...c.map((v) => Math.round(Math.sqrt(Math.min(1, Math.max(0, v))) * 255)), hide)
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.idx.push(from + g.index.getX(i))
    else for (let i = 0; i < P.count; i++) this.idx.push(from + i)
  }

  skin(s: Sculpt, cell: number, hide: Hide, paint: Paint): void {
    this.put(s.mesh(cell, { paint: (p, n) => paint(p, n) }).geometry(), hide, null)
  }

  ball(c: P3, r: number, hide: Hide, colour: string, s: P3 = [1, 1, 1]): void {
    const g = new THREE.SphereGeometry(r, 10, 7)
    g.scale(...s)
    g.translate(...c)
    this.put(g, hide, colour)
  }

  eyes(x: number, y: number, z: number, r: number): void {
    for (const q of SIDES) this.ball([x * q, y, z], r, EYE, NIGHT)
  }

  /** A horn or a leg: round a curve, thinner as `r` says. */
  tube(points: readonly P3[], r: readonly number[], hide: Hide, colour: string, seg = 6): void {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)))
    const along = points.length * 4
    const g = new THREE.TubeGeometry(curve, along, 1, seg)
    const P = g.attributes.position!
    const q = new THREE.Vector3()
    for (let i = 0; i <= along; i++) {
      const t = i / along
      const middle = curve.getPointAt(t)
      const f = t * (r.length - 1)
      const a = Math.min(r.length - 2, Math.floor(f))
      const R = r[a]! + (r[a + 1]! - r[a]!) * (f - a)
      for (let k = 0; k <= seg; k++) {
        const n = i * (seg + 1) + k
        q.fromBufferAttribute(P, n).sub(middle).multiplyScalar(R).add(middle)
        P.setXYZ(n, q.x, q.y, q.z)
      }
    }
    g.computeVertexNormals()
    this.put(g, hide, colour)
  }

  done(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.at), 3))
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.facing.map((v) => Math.round(v * 127))), 3, true))
    g.setAttribute('hide', new THREE.BufferAttribute(new Uint8Array(this.colour), 4))
    g.setIndex(this.idx)
    g.computeBoundingSphere()
    return g
  }
}

const chain = (s: Sculpt, all: readonly P3[], r: number[]): void => void s.chain([...all], r)

/** 0 a bull with its head up, 1 a bull grazing, 2 a cow with her head up, 3 a cow grazing. */
function elk(k: number): THREE.BufferGeometry {
  const h = new Hides()
  const [bull, grazes] = [k < 2, k % 2 === 1]
  const s = new Sculpt(0.07)
  s.loft(-1, 0.82, [[-1, 1.2], [-0.5, 1.2], [0.3, 1.17], [0.8, 1.22]], [[-1, 0.05], [-0.85, 0.22], [-0.3, 0.3], [0.3, 0.29], [0.65, 0.23], [0.82, 0.08]], [[-1, 0.05], [-0.85, 0.22], [0, 0.25], [0.5, 0.34], [0.82, 0.12]], [[-1, 0.05], [-0.8, 0.26], [-0.2, 0.32], [0.4, 0.4], [0.82, 0.14]])
  const neck: P3[] = grazes ? [[0, 1.28, 0.62], [0, 1.05, 1.05], [0, 0.66, 1.38], [0, 0.4, 1.52]] : [[0, 1.32, 0.58], [0, 1.62, 0.86], [0, 1.92, 1.02], [0, 2.04, 1.08]]
  chain(s, neck, bull ? [0.27, 0.21, 0.15, 0.115] : [0.23, 0.15, 0.115, 0.1])
  const [, hy, hz] = neck[3]!
  const [dy, dz] = grazes ? [-0.3, 0.24] : [-0.1, 0.37]
  s.cone([0, hy, hz], [0, hy + dy * 0.55, hz + dz * 0.55], 0.115, 0.08)
  s.cone([0, hy + dy * 0.5, hz + dz * 0.5], [0, hy + dy * 1.1, hz + dz * 1.1], 0.075, 0.055)
  for (const q of SIDES) s.belly([q * 0.09, hy + 0.07, hz - 0.04], [q * 0.29, hy + 0.17, hz - 0.1], 0.055, 0.018, [0, 0.4, 1], { k: 0.02 })
  chain(s, [[0.15, 1.08, 0.52], [0.155, 0.8, 0.56], [0.14, 0.44, 0.55], [0.135, 0.12, 0.55], [0.135, 0.05, 0.6]], [0.155, 0.1, 0.05, 0.036, 0.055])
  chain(s, [[-0.15, 1.08, 0.52], [-0.155, 0.8, 0.5], [-0.14, 0.44, 0.42], [-0.135, 0.12, 0.38], [-0.135, 0.05, 0.42]], [0.155, 0.1, 0.05, 0.036, 0.055])
  chain(s, [[0.16, 1.12, -0.66], [0.17, 0.8, -0.58], [0.15, 0.56, -0.82], [0.14, 0.14, -0.76], [0.14, 0.05, -0.7]], [0.24, 0.135, 0.062, 0.038, 0.055])
  chain(s, [[-0.16, 1.12, -0.66], [-0.17, 0.8, -0.66], [-0.15, 0.56, -0.95], [-0.14, 0.14, -0.94], [-0.14, 0.05, -0.88]], [0.24, 0.135, 0.062, 0.038, 0.055])
  s.ell([0, 1.28, -1.02], [0.04, 0.09, 0.05])
  const [body, mane, rump, leg] = [rgb(bull ? '#9a7147' : '#8e6640'), rgb('#3a2415'), rgb('#d9bd8c'), rgb('#3b281a')]
  h.skin(s, 0.031, FUR, (p, n) => {
    let c = mix(body, mane, smooth(0.45, 0.95, p[2] + (grazes ? (1.3 - p[1]) * 0.3 : (p[1] - 1.3) * 0.35)) * (bull ? 0.95 : 0.7))
    c = mix(c, rump, smooth(-0.8, -0.98, p[2]) * smooth(0.75, 0.95, p[1]))
    if (p[2] < 0.8) c = mix(c, leg, smooth(0.92, 0.62, p[1]))
    c = mix(c, mane, smooth(-0.3, -0.9, n[1]) * 0.5)
    return mix(c, dim(c, 0.55), noise(p[0] * 22 + p[1] * 6, p[2] * 9 + 30) * 0.6)
  })
  h.eyes(0.092, hy + dy * 0.16 + 0.02, hz + dz * 0.22, 0.021)
  h.ball([0, hy + dy * 1.16 + 0.012, hz + dz * 1.18], 0.045, EYE, '#120d0a', [1, 0.8, 0.7])
  if (bull) {
    const tine = (points: readonly P3[], r: readonly number[]) => {
      for (const q of SIDES) h.tube(points.map(([x, y, z]): P3 => (grazes ? [x * q, hy + 0.09 + y * 0.62 + z * 0.3, hz - 0.02 - y * 0.72 + z * 0.6] : [x * q, hy + 0.09 + y, hz - 0.02 + z])), r, HORN, '#7a5f42')
    }
    tine([[0.05, 0, 0], [0.2, 0.2, -0.12], [0.4, 0.52, -0.3], [0.52, 0.92, -0.42], [0.46, 1.26, -0.4], [0.36, 1.46, -0.3]], [0.036, 0.034, 0.03, 0.026, 0.018, 0.006])
    tine([[0.09, 0.05, -0.02], [0.14, 0.12, 0.18], [0.15, 0.3, 0.36]], [0.022, 0.016, 0.004])
    tine([[0.17, 0.17, -0.09], [0.25, 0.25, 0.1], [0.27, 0.46, 0.24]], [0.021, 0.016, 0.004])
    tine([[0.36, 0.45, -0.26], [0.45, 0.56, -0.08], [0.47, 0.76, 0.03]], [0.021, 0.015, 0.004])
    tine([[0.5, 0.84, -0.4], [0.62, 1, -0.28], [0.64, 1.2, -0.2]], [0.02, 0.014, 0.004])
    tine([[0.49, 1.12, -0.42], [0.58, 1.3, -0.5], [0.6, 1.46, -0.52]], [0.016, 0.012, 0.003])
  }
  return h.done()
}

/** 0 a black bear with its nose down, 1 a cub (drawn at a bear's size), 2 one looking up. */
function bear(k: number): THREE.BufferGeometry {
  const h = new Hides()
  const s = new Sculpt(0.1)
  s.loft(-0.85, 0.62, [[-0.85, 0.76], [0, 0.8], [0.6, 0.8]], [[-0.85, 0.08], [-0.55, 0.33], [0, 0.37], [0.4, 0.32], [0.62, 0.12]], [[-0.85, 0.08], [-0.5, 0.28], [0.1, 0.28], [0.35, 0.31], [0.62, 0.12]], [[-0.85, 0.1], [-0.5, 0.36], [0, 0.36], [0.62, 0.16]])
  const big = k === 1 ? 1.3 : 1
  const hy = k === 2 ? 0.98 : 0.72
  s.cone([0, 0.86, 0.45], [0, hy + 0.02, 0.86], 0.25, 0.19 * big)
  s.ell([0, hy, 0.98], [0.185 * big, 0.175 * big, 0.2 * big])
  s.cone([0, hy - 0.05, 1.1], [0, hy - 0.1, 1.32], 0.095 * big, 0.062 * big, { k: 0.04 })
  for (const q of SIDES) s.ell([q * 0.135 * big, hy + 0.165 * big, 0.92], [0.062, 0.066, 0.03], { k: 0.02 })
  chain(s, [[0.21, 0.72, 0.4], [0.22, 0.4, 0.46], [0.21, 0.1, 0.48], [0.21, 0.07, 0.6]], [0.19, 0.135, 0.105, 0.085])
  chain(s, [[-0.21, 0.72, 0.4], [-0.22, 0.4, 0.36], [-0.21, 0.1, 0.28], [-0.21, 0.07, 0.4]], [0.19, 0.135, 0.105, 0.085])
  chain(s, [[0.21, 0.68, -0.55], [0.23, 0.4, -0.44], [0.22, 0.1, -0.54], [0.22, 0.07, -0.4]], [0.25, 0.16, 0.105, 0.09])
  chain(s, [[-0.21, 0.68, -0.55], [-0.23, 0.4, -0.6], [-0.22, 0.1, -0.74], [-0.22, 0.07, -0.6]], [0.25, 0.16, 0.105, 0.09])
  const [coat, worn, tan] = [rgb(k === 1 ? '#1d1511' : '#120f0e'), rgb('#30251e'), rgb('#6b4a2c')]
  h.skin(s, 0.032, FUR, (p) => mix(mix(coat, worn, noise(p[0] * 14 + p[1] * 5, p[2] * 9) * 0.7), tan, smooth(1.12, 1.2, p[2]) * smooth(hy + 0.06, hy - 0.02, p[1])))
  h.eyes(0.085 * big, hy + 0.045, 1.125, 0.018)
  h.ball([0, hy - 0.075, 1.385], 0.042, EYE, '#060505', [1.1, 0.8, 0.7])
  return h.done()
}

/** 0 a wolf watching, 1 one howling. */
function wolf(k: number): THREE.BufferGeometry {
  const h = new Hides()
  const howls = k === 1
  const s = new Sculpt(0.05)
  s.loft(-0.62, 0.45, [[-0.62, 0.68], [0, 0.7], [0.45, 0.7]], [[-0.62, 0.06], [-0.4, 0.165], [0, 0.18], [0.3, 0.205], [0.45, 0.12]], [[-0.62, 0.06], [-0.4, 0.15], [0.2, 0.18], [0.45, 0.14]], [[-0.62, 0.06], [-0.4, 0.16], [0, 0.2], [0.25, 0.27], [0.45, 0.18]])
  const [hy, hz, dy, dz] = howls ? [1.13, 0.6, 0.24, 0.16] : [0.93, 0.68, -0.07, 0.27]
  chain(s, [[0, 0.74, 0.3], [0, hy, hz]], [0.235, 0.155])
  s.ell([0, hy, hz], [0.125, 0.115, 0.12])
  s.cone([0, hy + dy * 0.4, hz + dz * 0.4], [0, hy + dy, hz + dz], 0.062, 0.036, { k: 0.03 })
  for (const q of SIDES) s.cone([q * 0.06, hy + 0.07, hz - (howls ? 0.07 : 0.02)], [q * 0.075, hy + (howls ? 0.13 : 0.19), hz - (howls ? 0.17 : 0.04)], 0.04, 0.008, { k: 0.015 })
  chain(s, [[0.1, 0.66, 0.3], [0.1, 0.4, 0.32], [0.095, 0.1, 0.32], [0.095, 0.035, 0.37]], [0.12, 0.068, 0.04, 0.048])
  chain(s, [[-0.1, 0.66, 0.3], [-0.1, 0.4, 0.28], [-0.095, 0.1, 0.22], [-0.095, 0.035, 0.27]], [0.12, 0.068, 0.04, 0.048])
  chain(s, [[0.1, 0.66, -0.45], [0.11, 0.45, -0.36], [0.1, 0.28, -0.52], [0.095, 0.05, -0.47], [0.095, 0.035, -0.42]], [0.145, 0.088, 0.047, 0.038, 0.048])
  chain(s, [[-0.1, 0.66, -0.45], [-0.11, 0.45, -0.46], [-0.1, 0.28, -0.64], [-0.095, 0.05, -0.62], [-0.095, 0.035, -0.57]], [0.145, 0.088, 0.047, 0.038, 0.048])
  chain(s, [[0, 0.7, -0.6], [0, 0.52, -0.8], [0, 0.3, -0.92]], [0.07, 0.115, 0.035])
  const [coat, pale, dark] = [rgb('#5d5a55'), rgb('#b9ad98'), rgb('#24211f')]
  h.skin(s, 0.021, FUR, (p, n) => {
    let c = mix(coat, dark, smooth(0.72, 0.86, p[1]) * (p[2] < 0.45 ? 0.75 : 0.35))
    c = mix(c, pale, smooth(0.62, 0.45, p[1]) * 0.8)
    c = mix(c, pale, smooth(-0.2, -0.8, n[1]) * 0.8)
    return mix(c, dim(c, 0.45), noise(p[0] * 30 + p[1] * 9, p[2] * 14) * 0.7)
  })
  h.eyes(0.055, hy + (howls ? 0.08 : 0.025), hz + (howls ? 0.03 : 0.088), 0.012)
  h.ball([0, hy + dy * 1.12, hz + dz * 1.1], 0.022, EYE, '#070606')
  return h.done()
}

/** 0 and 2 sit up, 1 lies flat; 2 is a paler one. */
function sealion(k: number): THREE.BufferGeometry {
  const h = new Hides()
  const lies = k === 1
  const s = new Sculpt(0.09)
  chain(s, lies ? [[0, 0.12, -1.25], [0, 0.25, -0.75], [0, 0.34, -0.1], [0, 0.36, 0.45], [0, 0.3, 0.85], [0, 0.27, 1.08]] : [[0, 0.12, -1.15], [0, 0.25, -0.7], [0, 0.42, -0.1], [0, 0.86, 0.28], [0, 1.25, 0.4], [0, 1.42, 0.5]], [0.08, 0.23, 0.36, 0.31, 0.19, 0.145])
  const [hy, hz] = lies ? [0.27, 1.12] : [1.46, 0.54]
  s.cone([0, hy, hz], [0, hy + (lies ? 0 : 0.07), hz + 0.24], 0.13, 0.06, { k: 0.04 })
  for (const q of SIDES) {
    s.belly([q * 0.22, lies ? 0.25 : 0.55, 0.22], [q * 0.62, 0.05, -0.08], 0.13, 0.04, [0, 0, 1], { k: 0.05 })
    s.belly([q * 0.05, 0.1, -1.15], [q * 0.28, 0.04, -1.5], 0.1, 0.03, [1, 0, 0], { k: 0.04 })
  }
  const hide = rgb(k === 2 ? '#6d4a2c' : '#3b2719')
  h.skin(s, 0.045, WET, (p) => mix(hide, dim(hide, 0.5), noise(p[0] * 7, p[2] * 6 + p[1] * 5)))
  h.eyes(0.1, hy + 0.05, hz + 0.075, 0.024)
  h.ball([0, hy + (lies ? 0.01 : 0.08), hz + 0.3], 0.035, EYE, '#0a0807')
  return h.done()
}

/** Floating on its back. */
function otter(): THREE.BufferGeometry {
  const h = new Hides()
  const s = new Sculpt(0.04)
  chain(s, [[0, 0, -0.85], [0, 0, -0.5], [0, 0.02, -0.2], [0, 0.03, 0.15], [0, 0.07, 0.38]], [0.03, 0.07, 0.15, 0.15, 0.1])
  s.ell([0, 0.13, 0.5], [0.105, 0.095, 0.1])
  s.ell([0, 0.175, 0.555], [0.055, 0.04, 0.045], { k: 0.02 })
  for (const q of SIDES) {
    s.cone([q * 0.1, 0.12, 0.22], [q * 0.035, 0.2, 0.24], 0.04, 0.032, { k: 0.02 })
    s.belly([q * 0.07, 0.06, -0.45], [q * 0.13, 0.16, -0.6], 0.05, 0.018, [1, 0, 0.3], { k: 0.02 })
    s.ell([q * 0.09, 0.14, 0.46], [0.018, 0.022, 0.02], { k: 0.01 })
  }
  const [coat, face] = [rgb('#3a2517'), rgb('#b79c78')]
  h.skin(s, 0.0175, WET, (p) => mix(mix(coat, face, smooth(0.34, 0.46, p[2])), [0.02, 0.012, 0.008], noise(p[0] * 30, p[2] * 24) * 0.4))
  h.eyes(0.045, 0.215, 0.52, 0.012)
  h.ball([0, 0.225, 0.575], 0.02, EYE, '#0b0807', [1.2, 0.7, 1])
  return h.done()
}

function orca(): THREE.BufferGeometry {
  const h = new Hides()
  const s = new Sculpt(0.12)
  s.loft(-3.2, 3.1, [[-3.2, 0.05], [-1.5, 0.02], [1, 0], [3.1, -0.08]], [[-3.2, 0.08], [-2.4, 0.22], [-1, 0.7], [0.4, 0.92], [1.6, 0.8], [2.6, 0.45], [3.1, 0.1]], [[-3.2, 0.09], [-2.4, 0.26], [-1, 0.72], [0.4, 0.95], [1.6, 0.8], [2.6, 0.45], [3.1, 0.12]], [[-3.2, 0.09], [-2.4, 0.26], [-1, 0.68], [0.4, 0.9], [1.6, 0.8], [2.6, 0.48], [3.1, 0.12]])
  // the fin, taller than a man
  s.add((x, y, z) => {
    const t = (y - 0.7) / 1.75
    const half = 0.62 * Math.pow(Math.max(0, 1 - t), 0.8) + 0.03
    const middle = 0.1 - 0.8 * t - 0.12 * t * t
    return Math.max(Math.abs(z - middle) - half, Math.abs(x) - 0.085 * (1 - t) - 0.012, y - 2.42, 0.2 - y) * 0.8
  }, [0, 1.4, -0.4], 1.4, { k: 0.16 })
  for (const q of SIDES) {
    s.belly([q * 0.65, -0.35, 1.25], [q * 1.65, -0.85, 0.75], 0.42, 0.07, [0, 0, 1], { k: 0.1 })
    s.belly([0, 0.05, -3.1], [q * 1.15, 0.05, -3.65], 0.34, 0.05, [0, 0, 1], { k: 0.08 })
  }
  const [black, white]: [P3, P3] = [[0.006, 0.007, 0.009], [0.75, 0.76, 0.74]]
  h.skin(s, 0.075, WET, (p) => {
    const x = Math.abs(p[0])
    let t = x > 1 ? 0 : smooth(-0.28, -0.42, p[1] - 0.1 * Math.sin(p[2] * 1.3) - (p[2] > 2 ? 0.25 : 0)) * smooth(-2.2, -1.8, p[2])
    const u = (p[2] - 1.95) / 0.42
    t = Math.max(t, smooth(1.1, 0.85, Math.hypot(u, (p[1] - 0.3 - u * 0.05) / 0.16)))
    const saddle = smooth(0.35, 0.1, Math.abs(p[2] + 0.62) - 0.25 * p[1]) * smooth(0.35, 0.65, p[1]) * smooth(1.1, 0.8, p[1])
    return mix(mix(black, white, t), [0.16, 0.17, 0.18], saddle * 0.8)
  })
  return h.done()
}

function puffin(): THREE.BufferGeometry {
  const h = new Hides()
  const s = new Sculpt(0.02)
  s.belly([0, 0.09, -0.03], [0, 0.27, 0.02], 0.072, 0.068, [1, 0, 0])
  s.ell([0, 0.315, 0.035], [0.048, 0.046, 0.05])
  for (const q of SIDES) s.belly([q * 0.066, 0.23, -0.005], [q * 0.062, 0.09, -0.07], 0.042, 0.012, [0, 0.2, 1], { k: 0.012 })
  s.belly([0, 0.1, -0.07], [0, 0.06, -0.13], 0.03, 0.012, [1, 0, 0])
  const [black, white] = [rgb('#0f1013'), rgb('#ece9e1')]
  h.skin(s, 0.0088, FEATHER, (p) => {
    const x = Math.abs(p[0])
    if (p[1] > 0.275) return mix(black, white, smooth(0.012, 0.02, x) * smooth(0.36, 0.348, p[1]) * smooth(0, 0.015, p[2]))
    return mix(black, white, smooth(0, 0.018, p[2]) * smooth(0.066, 0.056, x))
  })
  const bill = new THREE.ConeGeometry(0.034, 0.075, 10, 6)
  bill.scale(0.36, 1, 1)
  bill.rotateX(Math.PI / 2 - 0.12)
  bill.translate(0, 0.312, 0.108)
  const [slate, yellow, orange] = [rgb('#4a5560'), rgb('#e6c34a'), rgb('#d8481a')]
  h.put(bill, HORN, (p) => (p[2] < 0.088 ? slate : p[2] < 0.096 ? yellow : orange))
  for (const q of SIDES) {
    h.ball([q * 0.03, 0.008, 0.03], 0.026, HORN, '#e2631c', [0.9, 0.25, 1.3])
    h.tube([[q * 0.03, 0.1, 0], [q * 0.03, 0.01, 0.005]], [0.008, 0.008], HORN, '#e2631c', 5)
  }
  h.eyes(0.04, 0.328, 0.058, 0.0062)
  return h.done()
}

/** On the wing: 0 a bald eagle, 1 a raven. */
function flyer(k: number): THREE.BufferGeometry {
  const h = new Hides()
  const eagle = k === 0
  const s = new Sculpt(0.05)
  chain(s, [[0, 0, -0.42], [0, 0, -0.12], [0, 0.01, 0.16], [0, 0.03, 0.34]], [0.05, 0.12, 0.12, 0.075])
  s.ell([0, 0.045, 0.42], [0.066, 0.064, 0.085])
  const [dark, white] = [rgb(eagle ? '#2c1d12' : '#0b0c10'), rgb('#efece4')]
  h.skin(s, 0.024, FEATHER, (p) => (eagle && (p[2] > 0.27 + 0.03 * Math.sin(p[0] * 60) || p[2] < -0.36) ? white : mix(dark, dim(dark, 1.8), noise(p[0] * 40, p[2] * 30))))
  const at: number[] = []
  const facing: number[] = []
  const col: number[] = []
  const feather = (a: P3, b: P3, wide: number, c: P3) => {
    const d: P3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const l = Math.hypot(d[2], d[0]) || 1
    const q = (t: number, side: number): P3 => [a[0] + d[0] * t + (d[2] / l) * wide * side, a[1] + d[1] * t, a[2] + d[2] * t - (d[0] / l) * wide * side]
    const P = [q(0, -0.6), q(0, 0.6), q(0.6, 1), q(0.6, -1), q(0.92, 0.75), q(0.92, -0.75), q(1, 0)]
    for (const i of [0, 1, 2, 0, 2, 3, 3, 2, 4, 3, 4, 5, 5, 4, 6]) {
      at.push(...P[i]!)
      col.push(...dim(c, i > 3 ? 1.2 : 0.85))
      facing.push(0, 1, 0)
    }
  }
  const bend = (x: number) => 0.3 * Math.sin(Math.min(1, x / 1.15) * 1.9) - 0.02
  for (const q of SIDES) {
    for (let i = 0; i < 15; i++) {
      const t = i / 14
      const x = 0.1 + 0.66 * t
      const z = 0.17 - 0.03 * t + 0.07 * Math.sin(t * 3)
      feather([q * x, bend(x) + 0.004 * i, z], [q * (x + 0.03), bend(x) - 0.03, z - 0.42 + 0.06 * t], 0.052, i % 2 ? dim(dark, 0.6) : dark)
      feather([q * x, bend(x) + 0.02, z + 0.04], [q * (x + 0.02), bend(x) + 0.012, z - 0.16], 0.05, dim(dark, 1.7))
    }
    for (let i = 0; i < 7; i++) {
      const t = i / 6
      const x = 0.74 + 0.05 * i
      const a = -1.25 + 1.42 * t
      const long = 0.52 - 0.05 * Math.abs(i - 4)
      feather([q * x, bend(x) + 0.01, 0.2 - 0.018 * i], [q * (x + Math.cos(a) * long), bend(x) + 0.03 + 0.1 * t, 0.2 - 0.02 * i + Math.sin(a) * long], 0.034, dark)
    }
  }
  for (let i = 0; i < 9; i++) {
    const a = (i - 4) * 0.13
    feather([Math.sin(a) * 0.04, 0, -0.36], [Math.sin(a) * 0.36, -0.01, -0.38 - Math.cos(a) * 0.3], 0.04, eagle ? white : dark)
  }
  const wings = new THREE.BufferGeometry()
  wings.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  wings.setAttribute('normal', new THREE.Float32BufferAttribute(facing, 3))
  wings.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  h.put(wings, FEATHER, null)
  h.tube([[0, 0.045, 0.49], [0, 0.045, 0.555], [0, 0.015, 0.585]], [0.032, 0.024, 0.004], HORN, eagle ? '#e0a51f' : '#101114')
  h.eyes(0.045, 0.065, 0.455, 0.011)
  return h.done()
}

export const ANIMALS = { elk, bear, wolf, sealion, otter, orca, puffin, flyer } as const
export type Animal = keyof typeof ANIMALS

