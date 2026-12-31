import type { Animal } from '@core/nature/rustback'
import * as THREE from 'three'
import { clamp, lerp, mix3, noise, rng, RGB, ss, type P3 } from '../../rider/wardrobe/extras-3d/pets/math'
import type { Part } from '../../rider/wardrobe/extras-3d/pets/part'
import { Sculpt } from '../../rider/wardrobe/extras-3d/pets/sculpt'

// The canyon's animals, made in code: bodies melted together from simple
// shapes, standing, nose along +z, in metres. Each point says what it hangs
// from (a leg, the neck, a wing), so the shader can walk, gallop, graze or fly
// a whole herd in one draw (herd-scene.ts). Worked out in a worker.

export const BEASTS: readonly Animal[] = ['deer', 'buck', 'ram', 'ewe', 'horse', 'pronghorn', 'coyote', 'hare', 'mouse', 'runner', 'heron', 'flyingHeron', 'condor']

export interface BeastShape {
  pos: Float32Array<ArrayBuffer>
  nor: Int8Array<ArrayBuffer>
  col: Uint8Array<ArrayBuffer>
  /** What a point hangs from (`HANGS`), how much of the first and the second joint's turn it takes, and whose tone it has. */
  bend: Uint8Array<ArrayBuffer>
  index: Uint32Array<ArrayBuffer>
  /** y and z of: front hip, front knee, back hip, hock, foot of the neck, top of the neck, root of the tail. */
  joints: number[]
}

export const HANGS = { body: 0, frontLeft: 1, frontRight: 2, backLeft: 3, backRight: 4, neck: 5, tail: 6, wing: 7 } as const
const TONE = { none: 0, mane: 128, coat: 255 } as const
type Paint = (p: P3, n: P3) => P3
type Bend = [number, number, number, number]

const DARK: P3 = [0.01, 0.007, 0.005]
const PALE = RGB('#e6d8c0')
const HOOF = RGB('#2a1d16')
const far = (p: P3, q: P3) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])

/** A body being put together: skins, ears and hair, all in one shape at the end. */
class Hide {
  private readonly pos: number[] = []
  private readonly nor: number[] = []
  private readonly col: number[] = []
  private readonly bend: number[] = []
  private readonly index: number[] = []
  joints: number[] = Array.from({ length: 14 }, () => 0)

  constructor(
    /** The size of the triangles, m. */
    readonly cell: number,
    readonly near: boolean,
  ) {}

  /** A thin limb is never thinner than its triangles, or it comes out in bits. */
  limb(r: number): number {
    return Math.max(r, this.cell * 0.74)
  }

  add(p: P3, n: P3, c: P3, b: Bend): number {
    this.pos.push(...p)
    this.nor.push(...n)
    this.col.push(...c)
    this.bend.push(...b)
    return this.pos.length / 3 - 1
  }

  skin(s: Sculpt, paint: Paint, o: { cell?: number; soft?: number; tone?: (p: P3) => number; hangs?: (p: P3) => Bend } = {}): void {
    const part: Part = s.mesh(o.cell ?? this.cell, { paint, boneK: o.soft ?? 0.012 })
    const from = this.pos.length / 3
    for (let i = 0; i < part.n; i++) {
      const p: P3 = [part.pos[i * 3]!, part.pos[i * 3 + 1]!, part.pos[i * 3 + 2]!]
      const n: P3 = [part.nor[i * 3]!, part.nor[i * 3 + 1]!, part.nor[i * 3 + 2]!]
      const shade = 0.35 + 0.65 * part.ao[i]!
      const b = o.hangs ? o.hangs(p) : hangs(part.si[i]!)
      b[3] = o.tone ? o.tone(p) : TONE.coat
      this.add(p, n, [part.col[i * 3]! * shade, part.col[i * 3 + 1]! * shade, part.col[i * 3 + 2]! * shade], b)
    }
    for (const i of part.idx) this.index.push(i + from)
  }

  tri(a: number, b: number, c: number): void {
    this.index.push(a, b, c)
  }

  /** A cupped ear: dark at its edge, pale in it. */
  ear(at: P3, up: P3, face: P3, long: number, wide: number, out: P3, inside: P3, b: Bend): void {
    const u = new THREE.Vector3(...up).normalize()
    const f = new THREE.Vector3(...face).addScaledVector(u, -new THREE.Vector3(...face).dot(u)).normalize()
    const side = u.clone().cross(f)
    const [rows, across] = this.near ? [7, 6] : [3, 2]
    const from = this.pos.length / 3
    for (let i = 0; i <= rows; i++) {
      for (let k = 0; k <= across; k++) {
        const t = i / rows
        const s = (k / across - 0.5) * 2
        const w = wide * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.84)) ** 0.75
        const p = new THREE.Vector3(...at).addScaledVector(u, t * long).addScaledVector(side, s * w * 0.5).addScaledVector(f, -(1 - s * s) * w * 0.34 * (1 - t * 0.5))
        const n = f.clone().addScaledVector(side, -s * 0.8).normalize()
        this.add([p.x, p.y, p.z], [n.x, n.y, n.z], mix3(inside, out, clamp(ss(0.55, 0.95, Math.abs(s)) + ss(0.8, 1, t) * 0.8)), [...b])
      }
    }
    for (let i = 0; i < rows; i++) {
      for (let k = 0; k < across; k++) {
        const e = from + i * (across + 1) + k
        this.index.push(e, e + 1, e + across + 1, e + 1, e + across + 2, e + across + 1)
      }
    }
  }

  /** A lock of hair or a feather: a flat strip through `at(t)`, `wide(t)` across along `side`. */
  strip(steps: number, at: (t: number) => P3, wide: (t: number) => number, side: P3, normal: P3, colour: (t: number) => P3, bend: (p: P3, t: number) => Bend): void {
    let last = -1
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const p = at(t)
      const w = wide(t)
      const c = colour(t)
      const a = this.add([p[0] - side[0] * w, p[1] - side[1] * w, p[2] - side[2] * w], normal, c, bend(p, t))
      this.add([p[0] + side[0] * w, p[1] + side[1] * w, p[2] + side[2] * w], normal, c, bend(p, t))
      if (last >= 0) this.index.push(last, last + 1, a + 1, last, a + 1, a)
      last = a
    }
  }

  /** Puts its feet on the ground, whatever its legs came to. */
  land(): void {
    let low = Infinity
    for (let i = 1; i < this.pos.length; i += 3) low = Math.min(low, this.pos[i]!)
    for (let i = 1; i < this.pos.length; i += 3) this.pos[i]! -= low
    this.joints = this.joints.map((v, i) => (i % 2 === 0 ? v - low : v))
  }

  done(): BeastShape {
    const byte = (v: number) => Math.round(clamp(v) * 255)
    return {
      pos: new Float32Array(this.pos),
      nor: Int8Array.from(this.nor, (v) => Math.round(clamp(v, -1, 1) * 127)),
      // kept as roots, as dark coats need the room
      col: Uint8Array.from(this.col, (v) => byte(Math.sqrt(Math.max(0, v)))),
      bend: Uint8Array.from(this.bend, Math.round),
      index: new Uint32Array(this.index),
      joints: this.joints,
    }
  }
}

/** Bones by name: `l1u` and `l1d` are a leg's upper and lower half, `n0`, `n1` and `h` the neck and the head, `t` the tail. */
function hangs(binds: readonly [string, number][]): Bend {
  let all = 0
  const legs = [0, 0, 0, 0, 0]
  let [lower, neck, head, tail] = [0, 0, 0, 0]
  for (const [bone, w] of binds) {
    all += w
    if (bone[0] === 'l') {
      legs[Number(bone[1])]! += w
      if (bone[2] === 'd') lower += w
    } else if (bone[0] === 'n') neck += w * (bone === 'n0' ? 0.4 : 0.85)
    else if (bone === 'h') head += w
    else if (bone === 't') tail += w
  }
  const share = (w: number) => (w / (all || 1)) * 255
  const leg = legs.indexOf(Math.max(...legs))
  if (legs[leg]! > 0 && legs[leg]! >= neck + head) return [leg, share(legs[leg]!), share(lower), 0]
  if (neck + head > 0) return [HANGS.neck, share(neck + head), share(head), 0]
  return tail > 0 ? [HANGS.tail, share(tail), 0, 0] : [HANGS.body, 0, 0, 0]
}

/** What makes one kind of four-legged animal differ from the next. */
interface Quad {
  leg: number
  long: number
  deep: number
  wide: number
  neck: number
  /** Which way the neck goes, radians up from level. */
  up: number
  head: number
  snout: number
  thin: number
  ear: number
  earWide: number
  rump: number
  belly?: number
  thick?: number
  paws?: boolean
  tail?: [long: number, down: number, thick: number]
  paint: Paint
  earOut: P3
  earIn: P3
  tone?: (p: P3) => number
}
interface Head {
  at: (along: number, up?: number, side?: number) => P3
  size: number
  neckTop: P3
  neckFoot: P3
  back: number
  half: number
  deep: number
}

function quad(h: Hide, q: Quad): Head {
  const s = new Sculpt(q.deep * 0.16, '#888888', 'body')
  const L = q.long / 2
  const H = q.leg + q.deep * 0.42
  const D = q.deep / 2
  const W = q.wide / 2
  // chest, barrel, rump and back
  s.ell([0, H - 0.02 * D, L * 0.62], [W * 0.92, D * 1.02, L * 0.48])
  s.ell([0, H - D * (0.05 + (q.belly ?? 0)), 0], [W, D * 0.92, L * 0.72])
  s.ell([0, H + D * q.rump, -L * 0.66], [W * 0.98, D * 0.94, L * 0.46])
  s.ell([0, H + D * 0.55, L * 0.45], [W * 0.45, D * 0.5, L * 0.36])
  s.chain(
    [[0, H + D * 0.62, L * 0.72], [0, H + D * 0.56, L * 0.2], [0, H + D * (0.54 + q.rump * 0.5), -L * 0.3], [0, H + D * (0.4 + q.rump), -L * 0.82]],
    [D * 0.36, D * 0.36, D * 0.38, D * 0.34],
    { k: D * 0.35 },
  )
  const t = q.thin
  const lim = (r: number) => h.limb(r * t)
  const down = (o: P3, long: number, a: number): P3 => [o[0], o[1] - Math.cos(a) * long, o[2] + Math.sin(a) * long]
  const foot = (o: P3, bone: string) => {
    if (q.paws) s.ell([o[0], o[1] + t * 0.1, o[2] + t * 0.8], [lim(1.35), lim(0.95), lim(2)], { k: t, bone })
    else s.cone([o[0], o[1] + t * 0.6, o[2]], [o[0], o[1] - t * 0.7, o[2] + t * 0.5], lim(1), lim(1.35), { k: t * 0.5, bone })
  }
  for (const [n, side] of [[1, -1], [2, 1]] as const) {
    const [u, d] = [`l${n}u`, `l${n}d`]
    const top: P3 = [side * W * 0.55, H - D * 0.35, L * 0.62]
    const elbow = down(top, q.leg * 0.4, -0.12)
    const knee = down(elbow, q.leg * 0.4, 0.05)
    const fetlock = down(knee, q.leg * 0.32, 0)
    const toe = down(fetlock, q.leg * 0.09, 0.7)
    s.chain([top, elbow, knee, fetlock, toe], [lim(2.7), lim(1.75), lim(1.12), lim(0.92), lim(0.98)], { k: t * 1.2 }, [u, u, d, d])
    s.ell(knee, [lim(1.15), lim(1.3), lim(1.2)], { k: t, bone: d })
    foot(toe, d)
    h.joints.splice(0, 4, top[1], top[2], knee[1], knee[2])
  }
  for (const [n, side] of [[3, -1], [4, 1]] as const) {
    const [u, d] = [`l${n}u`, `l${n}d`]
    const top: P3 = [side * W * 0.55, H - D * 0.05, -L * 0.72]
    const stifle = down(top, q.leg * 0.46, 0.42)
    const hock = down(stifle, q.leg * 0.42, -0.62)
    const fetlock = down(hock, q.leg * 0.4, 0.1)
    const toe = down(fetlock, q.leg * 0.09, 0.6)
    s.ell([top[0] * 0.92, top[1] - q.leg * 0.1, top[2] + 0.02], [W * 0.52, D * 0.72, L * 0.34], { k: t * 2, bind: () => [['body', 0.6], [u, 0.4]] })
    s.chain([top, stifle, hock, fetlock, toe], [lim(4), lim(2.7), lim(1.2), lim(0.95), lim(1)], { k: t * 1.4 }, [u, u, d, d])
    foot(toe, d)
    h.joints.splice(4, 4, top[1], top[2], hock[1], hock[2])
  }
  const foot0: P3 = [0, H + D * 0.25, L * 0.82]
  const mid: P3 = [0, foot0[1] + Math.sin(q.up) * q.neck * 0.5, foot0[2] + Math.cos(q.up) * q.neck * 0.5]
  const neckTop: P3 = [0, foot0[1] + Math.sin(q.up + 0.12) * q.neck, foot0[2] + Math.cos(q.up + 0.12) * q.neck]
  const thick = D * (q.thick ?? 1)
  s.chain([[0, foot0[1] - D * 0.12, foot0[2] - L * 0.12], mid, neckTop], [thick * 0.66, thick * 0.44, thick * 0.33], { k: D * 0.4 }, ['n0', 'n1'])
  const size = q.head
  const tip = -0.38
  const at = (along: number, up = 0, side = 0): P3 => [
    side,
    neckTop[1] + Math.sin(tip) * size * along + up * Math.cos(tip),
    neckTop[2] + Math.cos(tip) * size * along - up * Math.sin(tip),
  ]
  const bone = 'h'
  s.ell(at(0.16, size * 0.05), [size * 0.21, size * 0.23, size * 0.3], { k: size * 0.12, bone })
  s.cone(at(0.2), at(0.84, -size * 0.03), size * 0.205, size * q.snout * 1.18, { k: size * 0.12, bone })
  s.cone(at(0.08, -size * 0.13), at(0.74, -size * 0.12), size * 0.16, size * q.snout * 0.9, { k: size * 0.08, bone })
  for (const x of [-1, 1]) s.ell(at(0.33, size * 0.12, x * size * 0.155), size * 0.055, { k: size * 0.05, bone })
  const root: P3 = [0, H + D * (q.rump + 0.5), -L * 1.06]
  if (q.tail) {
    const [long, fall, r] = q.tail
    s.chain(
      [root, [0, root[1] - long * fall * 0.5, root[2] - long * 0.4], [0, root[1] - long * fall, root[2] - long * (1 - fall * 0.6)]],
      [h.limb(r * 0.7), h.limb(r), h.limb(r * 0.35)],
      { k: r * 0.6, bone: 't' },
    )
  }
  h.joints.splice(8, 6, foot0[1], foot0[2], neckTop[1], neckTop[2], root[1], root[2])
  const eyes = [-1, 1].map((x) => at(0.335, size * 0.135, x * size * 0.2))
  const nose = at(0.86)
  h.skin(
    s,
    (p, n) => {
      if (Math.min(far(p, eyes[0]!), far(p, eyes[1]!)) < Math.max(size * 0.062, h.cell * 0.8)) return DARK
      const c = mix3(q.paint(p, n), [0.03, 0.022, 0.02], ss(size * 0.13, size * 0.07, far(p, nose)))
      // hooves
      const coat = q.paws ? c : mix3(c, HOOF, ss(q.leg * 0.075, q.leg * 0.05, p[1]))
      const v = 0.8 + 0.24 * noise(p[0] * 9, p[1] * 9, p[2] * 9) + 0.2 * noise(p[0] * 60, p[1] * 26, p[2] * 60)
      return [coat[0] * v, coat[1] * v, coat[2] * v]
    },
    { soft: t * 0.8, tone: q.tone },
  )
  for (const x of [-1, 1]) h.ear(at(0.06, size * 0.2, x * size * 0.14), [x * 0.75, 1, -0.25], [x * 0.35, -0.1, 1], q.ear, q.earWide, q.earOut, q.earIn, [HANGS.neck, 255, 255, TONE.none])
  return { at, size, neckTop, neckFoot: foot0, back: H, half: L, deep: D }
}
const ON_HEAD = (): Bend => [HANGS.neck, 255, 255, TONE.none]

function curledHorn(h: Hide, root: P3, side: number, r: number, thick: number, turns: number): void {
  const s = new Sculpt(0.004, '#8a7355')
  const pts: P3[] = []
  const rs: number[] = []
  const steps = h.near ? 26 : 12
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const a = 1.35 + t * turns * 6.28
    const rr = r * (1 - 0.3 * t)
    pts.push([root[0] + side * (0.02 + 0.075 * t + 0.075 * t * t), root[1] + Math.sin(a) * rr - r * 0.88, root[2] + Math.cos(a) * rr + r * 0.35 - r * 0.6])
    rs.push(Math.max(h.cell * 0.4, thick * (1 - 0.78 * t) * (1 + 0.07 * Math.sin(i * 2.6))))
  }
  s.chain(pts, rs)
  h.skin(
    s,
    (p) => {
      const v = 0.75 + 0.35 * Math.abs(Math.sin((p[1] + p[2]) * 110))
      return [0.33 * v, 0.24 * v, 0.155 * v]
    },
    { cell: h.near ? 0.011 : 0.024, hangs: ON_HEAD, tone: () => TONE.none },
  )
}

function antler(h: Hide, root: P3, side: number): void {
  const cell = h.near ? 0.009 : 0.02
  const s = new Sculpt(0.006, '#a08a68')
  const q = (x: number, y: number, z: number): P3 => [root[0] + side * x, root[1] + y, root[2] + z]
  const r = (...rs: number[]) => rs.map((v) => Math.max(cell * 0.72, v))
  const [fork, out, back] = [q(0.1, 0.14, -0.06), q(0.22, 0.28, -0.02), q(0.17, 0.43, -0.06)]
  s.chain([q(0, 0, 0), fork, out, q(0.26, 0.46, 0.1)], r(0.018, 0.016, 0.013, 0.004))
  s.chain([out, q(0.34, 0.38, 0.06)], r(0.011, 0.003))
  s.chain([fork, back, q(0.12, 0.5, -0.1)], r(0.013, 0.01, 0.003))
  s.chain([back, q(0.22, 0.54, -0.04)], r(0.009, 0.003))
  h.skin(s, () => [0.42, 0.31, 0.19], { cell, hangs: ON_HEAD, tone: () => TONE.none })
}

const DEER = RGB('#a07650')
function deer(h: Hide, buck: boolean): void {
  const head = quad(h, {
    leg: 0.56, long: 0.98, deep: 0.42, wide: 0.34, neck: 0.44, up: 0.95, head: 0.3, snout: 0.085, thin: 0.021, ear: 0.23, earWide: 0.105, rump: 0.02, tail: [0.16, 0.8, 0.032], thick: 0.82,
    earOut: HOOF,
    earIn: RGB('#d9b79c'),
    paint: (p, n) => {
      const under = ss(-0.2, -0.8, n[1]) * 0.75 * ss(0.35, 0.5, p[1])
      const rump = ss(-0.36, -0.44, p[2]) * ss(0.52, 0.62, p[1]) * ss(0.25, -0.25, n[2])
      return mix3(mix3(DEER, RGB('#7c5a3c'), ss(0.3, 0.9, n[1]) * 0.6), PALE, Math.max(under, rump))
    },
  })
  if (buck) for (const x of [-1, 1]) antler(h, head.at(0.1, head.size * 0.2, x * head.size * 0.09), x)
}

const SHEEP = RGB('#8c6a4c')
function bighorn(h: Hide, ram: boolean): void {
  const head = quad(h, {
    leg: 0.48, long: 1.02, deep: 0.5, wide: 0.42, neck: 0.36, up: 0.72, head: 0.31, snout: 0.1, thin: 0.025, ear: 0.11, earWide: 0.05, rump: 0.05, tail: [0.07, 0.9, 0.022], thick: 0.98, belly: 0.08,
    earOut: SHEEP,
    earIn: RGB('#c8a585'),
    paint: (p, n) => {
      const rump = ss(-0.36, -0.43, p[2]) * ss(0.46, 0.56, p[1]) * ss(0.3, -0.2, n[2])
      const under = ss(-0.3, -0.9, n[1]) * 0.8 * ss(0.42, 0.55, p[1])
      return mix3(mix3(SHEEP, RGB('#6d4f38'), ss(0.45, 0.25, p[1]) * 0.8), PALE, Math.max(rump, under))
    },
  })
  for (const x of [-1, 1]) curledHorn(h, head.at(0.1, head.size * 0.3, x * head.size * 0.1), x, ram ? 0.165 : 0.1, ram ? 0.044 : 0.017, ram ? 0.86 : 0.35)
}

/** White, for each horse's own coat and mane to colour (herd-scene.ts): its legs and nose stay dark. */
function horse(h: Hide): void {
  const head = quad(h, {
    leg: 0.86, long: 1.5, deep: 0.6, wide: 0.52, neck: 0.74, up: 0.8, head: 0.6, snout: 0.135, thin: 0.036, ear: 0.16, earWide: 0.07, rump: 0.1, thick: 1.12,
    earOut: [0.16, 0.1, 0.07],
    earIn: [0.08, 0.05, 0.04],
    paint: (p) => {
      const v = 1 - 0.86 * ss(0.62, 0.3, p[1])
      return [v, v, v]
    },
  })
  const r = rng(7)
  const { at, size, neckTop, neckFoot, back, half, deep } = head
  const steps = h.near ? 5 : 2
  const w = h.near ? 0.0085 : 0.026
  const lock = (o: P3, first: P3, then: P3, long: number, bend: (p: P3, t: number) => Bend) => {
    const side: P3 = [r() - 0.5, 0.15, r() - 0.5]
    const v = 0.7 + 0.6 * r()
    h.strip(
      steps,
      (t) => [0, 1, 2].map((j) => o[j]! + long * (first[j]! * t + (then[j]! - first[j]!) * t * t * 0.5)) as P3,
      (t) => w * (1.05 - t * t),
      side, [side[0], 0.8, side[2]], () => [v, v, v], bend,
    )
  }
  const share = h.near ? 1 : 0.3
  for (let i = 0; i < 230 * share; i++) {
    const t = r()
    const crest = Math.sin(t * 3.1)
    const o: P3 = [(r() - 0.5) * 0.03, lerp(back + deep * 0.75, neckTop[1] + size * 0.18, t) + crest * 0.04, lerp(half * 0.72, neckTop[2] - 0.05, t) - 0.07 - 0.03 * crest]
    const x = r() > 0.4 ? 1 : -1
    const on = clamp((o[1] - neckFoot[1]) / (neckTop[1] - neckFoot[1]))
    lock(o, [x * 0.7, 0.15, -0.15], [x * 0.25, -1.9, -0.05], 0.26 + 0.12 * r(), () => [HANGS.neck, 255 * on, on > 0.93 ? 255 * (on - 0.93) * 14 : 0, TONE.mane])
  }
  for (let i = 0; i < 24 * share; i++) lock(at(0.08, size * 0.24, (r() - 0.5) * 0.05), [(r() - 0.5) * 0.4, 0.1, 0.3], [(r() - 0.5) * 0.5, -1.2, 0.6], 0.2, () => [HANGS.neck, 255, 255, TONE.mane])
  const root: P3 = [0, back + deep * 0.62, -half * 1.03]
  h.joints.splice(12, 2, root[1], root[2])
  for (let i = 0; i < 170 * share; i++)
    lock([(r() - 0.5) * 0.05, root[1], root[2]], [(r() - 0.5) * 0.12, 0.1, -0.55], [(r() - 0.5) * 0.18, -2, 0.12], 0.7 + 0.2 * r(), (_, t) => [HANGS.tail, 255 * Math.min(1, t * 1.6), 0, TONE.mane])
}

const TAN = RGB('#b0875a')
function pronghorn(h: Hide): void {
  const { at, size } = quad(h, {
    leg: 0.56, long: 0.92, deep: 0.42, wide: 0.33, neck: 0.36, up: 1, head: 0.28, snout: 0.085, thin: 0.018, ear: 0.14, earWide: 0.06, rump: 0.02, tail: [0.08, 0.6, 0.03], thick: 0.8,
    earOut: TAN,
    earIn: PALE,
    paint: (p) => {
      const flank = ss(0.62, 0.55, p[1]) * ss(0.38, 0.45, p[1])
      const rump = ss(-0.4, -0.46, p[2]) * ss(0.55, 0.65, p[1])
      const throat = p[2] > 0.45 && p[1] < 1.02 && Math.sin(p[1] * 32) > 0.45 ? 0.9 : 0
      return mix3(RGB('#b98350'), PALE, Math.max(flank, rump, throat))
    },
  })
  const cell = h.near ? 0.009 : 0.022
  const r = (...rs: number[]) => rs.map((v) => Math.max(cell * 0.72, v))
  for (const x of [-1, 1]) {
    const o = at(0.12, size * 0.2, x * size * 0.1)
    const prong: P3 = [o[0] + x * 0.02, o[1] + 0.13, o[2] + 0.02]
    const s = new Sculpt(0.006, '#111111')
    s.chain([o, prong, [o[0] + x * 0.05, o[1] + 0.25, o[2] - 0.01], [o[0] + x * 0.02, o[1] + 0.29, o[2] - 0.05]], r(0.018, 0.015, 0.009, 0.003))
    s.chain([prong, [o[0] + x * 0.02, o[1] + 0.17, o[2] + 0.08]], r(0.011, 0.003))
    h.skin(s, () => [0.02, 0.016, 0.014], { cell, hangs: ON_HEAD, tone: () => TONE.none })
  }
}

function coyote(h: Hide): void {
  quad(h, {
    leg: 0.36, long: 0.66, deep: 0.24, wide: 0.2, neck: 0.24, up: 0.62, head: 0.235, snout: 0.075, thin: 0.0175, ear: 0.115, earWide: 0.075, rump: 0, tail: [0.4, 0.75, 0.068], thick: 1.35, paws: true,
    earOut: RGB('#8a5a34'),
    earIn: RGB('#dcc3a0'),
    paint: (p, n) => mix3(mix3(RGB('#9a7f62'), RGB('#54473c'), ss(0.3, 0.95, n[1]) * 0.75), RGB('#c9925c'), Math.max(ss(0.3, 0.12, p[1]) * 0.8, ss(0.42, 0.55, p[2]) * 0.7)),
  })
}

/** Sitting up: it goes in bounds, the whole of it at once. */
function hare(h: Hide): void {
  const s = new Sculpt(0.03, '#999999', 'body')
  s.ell([0, 0.13, -0.06], [0.085, 0.115, 0.13])
  s.ell([0, 0.17, 0.05], [0.06, 0.1, 0.08])
  for (const x of [-0.06, 0.06]) {
    const n = x < 0 ? 3 : 4
    s.ell([x, 0.09, -0.07], [0.035, 0.075, 0.09])
    s.ell([x, 0.016, 0], [0.018, 0.016, 0.09], { bone: `l${n}u` })
    s.chain([[x * 0.6, 0.13, 0.09], [x * 0.6, 0.02, 0.12]], [0.02, 0.012].map((r) => h.limb(r)), { bone: `l${n - 2}u` })
  }
  h.joints.splice(0, 8, 0.13, 0.08, 0.05, 0.1, 0.07, -0.1, 0.03, -0.05)
  s.cone([0, 0.24, 0.07], [0, 0.29, 0.11], 0.04, 0.04)
  s.ell([0, 0.31, 0.12], [0.036, 0.042, 0.058])
  s.ell([0, 0.298, 0.165], [0.024, 0.024, 0.028])
  s.ell([0, 0.05, -0.2], 0.028)
  h.skin(s, (p, n) =>
    Math.hypot(Math.abs(p[0]) - 0.034, p[1] - 0.322, p[2] - 0.132) < 0.012 ? DARK : mix3(mix3(RGB('#a98c6c'), RGB('#6b5744'), ss(0, 1, n[1]) * 0.6), PALE, ss(-0.1, -0.8, n[1]) * 0.7),
  )
  for (const x of [-1, 1]) h.ear([x * 0.018, 0.34, 0.1], [x * 0.22, 1, -0.12], [x * 0.5, 0, 1], 0.17, 0.058, RGB('#4a3a2e'), RGB('#d9a986'), [0, 0, 0, TONE.none])
}

/** A kangaroo mouse. */
function mouse(h: Hide): void {
  const s = new Sculpt(0.008, '#cccccc', 'body')
  s.ell([0, 0.04, 0], [0.024, 0.03, 0.03])
  s.ell([0, 0.072, 0.014], [0.017, 0.017, 0.021])
  s.cone([0, 0.07, 0.026], [0, 0.066, 0.041], 0.011, 0.004)
  for (const x of [-1, 1]) {
    s.ell([x * 0.019, 0.026, -0.004], [0.011, 0.019, 0.018])
    s.chain([[x * 0.021, 0.016, -0.012], [x * 0.021, 0.006, -0.004], [x * 0.021, 0.004, 0.034]], [0.007, 0.004, 0.0035].map((r) => h.limb(r)))
    s.chain([[x * 0.01, 0.05, 0.022], [x * 0.008, 0.043, 0.036]], [0.0042, 0.0025].map((r) => h.limb(r)))
  }
  s.chain([[0, 0.022, -0.026], [0, 0.012, -0.07], [0, 0.022, -0.115], [0, 0.045, -0.145]], [0.004, 0.0026, 0.0022, 0.0022].map((r) => h.limb(r)))
  s.ell([0, 0.052, -0.152], [0.006, 0.013, 0.009])
  h.skin(s, (p, n) => {
    if (Math.hypot(Math.abs(p[0]) - 0.0145, p[1] - 0.077, p[2] - 0.026) < 0.0052) return DARK
    const pale = Math.max(ss(0.1, -0.6, n[1]), ss(0.018, 0.03, p[2]) * ss(0.062, 0.05, p[1]))
    return mix3(mix3(RGB('#d2a673'), RGB('#b07f4e'), ss(0, 1, n[1]) * 0.6), RGB('#f4ead8'), pale)
  })
  for (const x of [-1, 1]) h.ear([x * 0.009, 0.083, 0.006], [x * 0.62, 1, -0.15], [x * 0.35, 0, 1], 0.042, 0.034, RGB('#c99a68'), RGB('#eab795'), [0, 0, 0, TONE.none])
}

function runner(h: Hide): void {
  const s = new Sculpt(0.014, '#776655', 'body')
  s.ell([0, 0.2, 0], [0.045, 0.052, 0.1], { rot: [0.15, 0, 0] })
  s.chain([[0, 0.23, 0.07], [0, 0.28, 0.11], [0, 0.315, 0.125]], [0.035, 0.022, 0.022])
  s.ell([0, 0.325, 0.135], [0.021, 0.022, 0.032])
  for (const x of [-1, 1]) {
    const n = x < 0 ? 1 : 2
    s.chain([[x * 0.022, 0.17, -0.01], [x * 0.022, 0.11, -0.02], [x * 0.022, 0.012, 0]], [0.02, h.limb(0.008), h.limb(0.006)], {}, [`l${n}u`, `l${n}d`])
    s.chain([[x * 0.022, 0.01, 0], [x * 0.022, 0.006, 0.045]], [h.limb(0.006), h.limb(0.004)], { bone: `l${n}d` })
  }
  h.joints.splice(0, 4, 0.17, -0.01, 0.11, -0.02)
  s.chain([[0, 0.335, 0.105], [0, 0.375, 0.065]], [0.016, h.limb(0.003)])
  s.chain([[0, 0.2, -0.09], [0, 0.22, -0.22], [0, 0.29, -0.36]], [0.022, 0.02, 0.014], { bone: 't' })
  h.joints.splice(12, 2, 0.2, -0.09)
  h.skin(
    s,
    (p, n) => {
      if (Math.hypot(Math.abs(p[0]) - 0.02, p[1] - 0.33, p[2] - 0.143) < 0.0055) return DARK
      if (p[1] < 0.13 && Math.abs(p[2]) < 0.12) return RGB('#8a7a62')
      if (p[1] > 0.33 && p[2] < 0.12) return [0.025, 0.02, 0.03]
      if (p[2] < -0.11) return mix3(RGB('#23201f'), RGB('#4a5a52'), 0.5 + 0.2 * Math.sin(p[2] * 90))
      const streak = Math.sin(p[2] * 150 + p[1] * 60) * Math.sin(p[0] * 170 + p[2] * 40) > 0.25
      const c = streak ? mix3(RGB('#3b2a20'), RGB('#d8c5a0'), 0.85) : RGB('#3b2a20')
      return n[1] < -0.2 ? mix3(c, PALE, 0.7) : c
    },
    { soft: 0.005 },
  )
  const bill = new Sculpt(0.003, '#333333')
  bill.chain([[0, 0.323, 0.155], [0, 0.322, 0.195], [0, 0.312, 0.212]], [0.009, 0.006, 0.002].map((r) => h.limb(r * 0.8)))
  h.skin(bill, () => [0.05, 0.045, 0.045], { tone: () => TONE.none })
}

/** Wading. */
function heron(h: Hide): void {
  const s = new Sculpt(0.03, '#888899', 'body')
  const lim = (rs: number[]) => rs.map((r) => h.limb(r))
  s.ell([0, 0.72, -0.04], [0.085, 0.1, 0.24], { rot: [-0.35, 0, 0] })
  s.cone([0, 0.66, -0.2], [0, 0.55, -0.4], 0.055, 0.02)
  s.chain([[0, 0.8, 0.14], [0, 0.92, 0.22], [0, 1.02, 0.16], [0, 1.14, 0.13], [0, 1.24, 0.18]], lim([0.052, 0.032, 0.025, 0.022, 0.022]), { k: 0.02 }, ['n0', 'n0', 'n1', 'n1'])
  s.ell([0, 1.255, 0.215], [0.026, 0.027, 0.05], { k: 0.015, bone: 'h' })
  s.chain([[0, 1.262, 0.16], [0, 1.25, 0.06]], lim([0.01, 0.003]), { k: 0.006, bone: 'h' })
  h.joints.splice(8, 4, 0.8, 0.12, 1.2, 0.16)
  for (const x of [-0.035, 0.035]) {
    const f = x < 0 ? 0.1 : -0.02
    s.chain([[x, 0.66, -0.04], [x, 0.5, -0.02], [x, 0.32, f * 0.4 - 0.03], [x, 0.02, f]], lim([0.034, 0.014, 0.0095, 0.008]), { k: 0.012 })
    for (const a of [-0.4, 0, 0.4]) s.chain([[x, 0.018, f], [x + Math.sin(a) * 0.08, 0.008, f + Math.cos(a) * 0.08]], lim([0.007, 0.004]), { k: 0.004 })
  }
  h.skin(
    s,
    (p, n) => {
      if (Math.hypot(Math.abs(p[0]) - 0.022, p[1] - 1.262, p[2] - 0.232) < 0.008) return [0.02, 0.015, 0.005]
      if (p[1] < 0.52 && Math.abs(p[2]) < 0.2) return RGB('#7a6a4c')
      if (p[1] > 1.2) return p[1] > 1.268 || p[2] < 0.15 ? [0.02, 0.025, 0.03] : RGB('#eef0ee')
      if (p[1] > 0.84) return mix3(RGB('#b7a99a'), RGB('#e8e4da'), ss(0, 0.5, n[2]))
      return mix3(RGB('#5d7389'), RGB('#9fb0bd'), 0.45 + 0.18 * Math.sin(p[2] * 70 + p[1] * 50) + 0.3 * noise(p[0] * 30, p[1] * 30, p[2] * 12))
    },
    { soft: 0.01 },
  )
  const bill = new Sculpt(0.004, '#ddaa44')
  bill.cone([0, 1.253, 0.245], [0, 1.235, 0.4], h.limb(0.013) * 0.8, 0.002)
  h.skin(bill, () => RGB('#d3983a'), { cell: h.near ? 0.006 : 0.014, hangs: ON_HEAD, tone: () => TONE.none })
}

interface Bird {
  long: number
  span: number
  body: number
  wing: number
  neck: number
  leg: number
  lift: number
  fingers: number
  back: P3
  tip: P3
  under: P3
  head: P3
  bill: P3
  /** A pale band along the front of the wing's underside. */
  band?: P3
}

/** On the wing: a sculpted body and feathers laid one by one. */
function bird(h: Hide, b: Bird): void {
  const s = new Sculpt(0.03, '#333333', 'body')
  const l = b.long / 2
  s.ell([0, 0, 0], [b.body, b.body * 0.85, l * 0.62])
  s.chain([[0, 0.01, l * 0.5], [0, 0.03, l * 0.62 + b.neck]], [b.body * 0.55, b.body * 0.36])
  s.ell([0, 0.03, l * 0.68 + b.neck], [b.body * 0.38, b.body * 0.38, b.body * 0.55], { k: 0.012 })
  if (b.leg) s.chain([[0, -0.03, -l * 0.5], [0, -0.02, -l * 0.5 - b.leg]], [h.limb(0.02), h.limb(0.009)])
  h.skin(s, (p, n) => (p[2] > l * 0.62 + b.neck * 0.6 ? b.head : b.leg && p[2] < -l * 0.62 ? RGB('#6a5c44') : mix3(b.back, b.under, ss(0, -0.7, n[1]) * 0.6)))
  const z = l * 0.68 + b.neck + b.body * 0.45
  const bill = new Sculpt(0.004, '#ffffff')
  bill.chain([[0, 0.028, z], [0, 0.026, z + b.body * (b.leg ? 1.5 : 0.4)], [0, b.leg ? 0.02 : 0.005, z + b.body * (b.leg ? 2 : 0.62)]], [b.body * 0.17, b.body * 0.12, b.body * 0.03].map((r) => h.limb(r) * 0.8))
  h.skin(bill, () => b.bill, { cell: h.cell * 0.6, tone: () => TONE.none })
  const half = b.span / 2
  const steps = h.near ? 4 : 2
  const feather = (o: P3, way: P3, long: number, wide: number, from: P3, to: P3, up: number, onWing: boolean) => {
    const d = Math.hypot(...way)
    const w: P3 = [way[0] / d, way[1] / d, way[2] / d]
    h.strip(
      steps,
      (t) => [o[0] + w[0] * long * t, o[1] + w[1] * long * t - 0.02 * long * t * t, o[2] + w[2] * long * t],
      (t) => wide * 0.5 * Math.sqrt(Math.max(0, 1 - t ** 6)) * (0.75 + 0.25 * t),
      [-w[2], 0, w[0]], [0, up, 0], (t) => mix3(from, to, t * t),
      (p) => (onWing ? [HANGS.wing, 255 * clamp((Math.abs(p[0]) - b.body * 0.5) / half), 0, TONE.coat] : [0, 0, 0, TONE.coat]),
    )
  }
  const n = h.near ? 22 : 11
  const wider = h.near ? 1 : 2
  for (const x of [-1, 1]) {
    const arm = (t: number): P3 => [
      x * (b.body * 0.5 + half * 0.74 * t),
      0.02 + Math.sin(b.lift) * half * 0.74 * t + 0.03 * Math.sin(t * 3),
      l * 0.28 + Math.sin(t * 2.6) * b.wing * 0.22 - t * t * b.wing * 0.12,
    ]
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1)
      const o = arm(t)
      feather(o, [x * (0.05 + 0.35 * t * t), 0, -1], b.wing * (0.98 - 0.18 * t), half * 0.075 * wider, b.back, b.tip, 1, true)
      feather([o[0], o[1] + 0.012, o[2] + b.wing * 0.05], [x * 0.1, 0, -1], b.wing * 0.45, half * 0.08 * wider, mix3(b.back, b.under, 0.25), b.back, 1, true)
      feather([o[0], o[1] - 0.012, o[2] + b.wing * 0.02], [x * 0.1, 0, -1], b.wing * 0.42, half * 0.08 * wider, b.band ?? b.under, b.band ?? b.back, -1, true)
    }
    for (let i = 0; i < b.fingers; i++) {
      const t = i / (b.fingers - 1)
      const a = 0.25 + 1.15 * t
      feather(arm(0.93 + 0.07 * t), [x * Math.sin(a), 0.16 * t + Math.sin(b.lift) * 0.4, -Math.cos(a) + 0.25 * t], half * (0.24 + 0.1 * Math.sin(t * 2.6)), half * 0.05, b.back, b.tip, 1, true)
    }
  }
  for (let i = -4; i <= 4; i++) feather([i * 0.012, 0, -l * 0.45], [i * 0.09, 0, -1], l * 0.85, l * 0.17, b.back, b.tip, 1, false)
}

/** Each kind's triangles, m across, near and far, and how it's made. */
const MADE: Record<Animal, [near: number, far: number, make: (h: Hide) => void]> = {
  deer: [0.0185, 0.036, (h) => deer(h, false)],
  buck: [0.0185, 0.039, (h) => deer(h, true)],
  ram: [0.0215, 0.043, (h) => bighorn(h, true)],
  ewe: [0.0215, 0.04, (h) => bighorn(h, false)],
  horse: [0.029, 0.056, horse],
  pronghorn: [0.018, 0.034, pronghorn],
  coyote: [0.013, 0.027, coyote],
  hare: [0.0082, 0.019, hare],
  mouse: [0.0027, 0.0052, mouse],
  runner: [0.006, 0.012, runner],
  heron: [0.009, 0.02, heron],
  flyingHeron: [0.013, 0.026, (h) => bird(h, { long: 0.95, span: 1.85, body: 0.1, wing: 0.4, neck: 0.25, leg: 0.45, lift: 0.1, fingers: 5, back: RGB('#6f8296'), tip: RGB('#2c3540'), under: RGB('#8a9aa8'), head: RGB('#eef0f0'), bill: RGB('#d9a441') })],
  condor: [0.018, 0.036, (h) => bird(h, { long: 0.72, span: 2.9, body: 0.13, wing: 0.44, neck: 0.1, leg: 0, lift: 0.22, fingers: 7, back: RGB('#241c18'), tip: RGB('#15100e'), under: RGB('#3a322d'), head: RGB('#b8583a'), bill: RGB('#e2d4bb'), band: RGB('#e9e2d4') })],
}

/** One kind of animal, finely made to be seen close by or plainly for further off. */
export function beast(kind: Animal, near: boolean): BeastShape {
  const [fine, plain, make] = MADE[kind]
  const h = new Hide(near ? fine : plain, near)
  make(h)
  if (kind !== 'condor' && kind !== 'flyingHeron') h.land()
  return h.done()
}
