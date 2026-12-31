import { pick } from '@core/nature'
import { frame, left, bar } from './houses'
import { MADE, type Mason, type V3 } from './masonry'
import { brazier } from './street'

// What fills Fernhallow's two courts: the tilt yard with its pavilions,
// targets and a stone-thrower in the outer ward, awnings and barrels in the
// inner. About the inner court's middle, as fernhallow.ts is.

/** Cloth by a Mason's hue: a house's colour and the pale it's striped with. */
const STRIPES = [[5, 0], [4, 8], [6, 0], [7, 8]] as const

function pavilion(m: Mason, x: number, z: number, i: number): void {
  const sides = 24
  const on = (k: number, r: number, y: number): V3 => [x + Math.cos((k / sides) * Math.PI * 2) * r, y, z + Math.sin((k / sides) * Math.PI * 2) * r]
  const rows = [[0, 3.2], [2.7, 2.9]] as const
  // the roof sags from its ring to its peak
  const roof = [[2.72, 3.7], [3.35, 2.35], [4.25, 1.1], [5.55, 0.06]] as const
  for (let k = 0; k < sides; k++) {
    // two sides to a stripe, and a way in
    m.hue = STRIPES[i % 4]![Math.floor(k / 2) % 2]!
    const band = (a: readonly [number, number], b: readonly [number, number], shade = 1) => m.quad(on(k + 1, a[1], a[0]), on(k, a[1], a[0]), on(k, b[1], b[0]), on(k + 1, b[1], b[0]), MADE.cloth, shade)
    const door = Math.abs(((k + 0.5) / sides) * Math.PI * 2 - (x < 0 ? 0 : Math.PI)) < 0.2 || (x < 0 && k === sides - 1)
    if (!door) band(rows[0], rows[1])
    for (let j = 0; j + 1 < roof.length; j++) band(roof[j]!, roof[j + 1]!, 1.05)
    band([2.28, 3.66], roof[0], 0.9)
  }
  m.box(x, 5.4, z, 0.08, 2, 0.08, 0, MADE.timber)
  m.hue = STRIPES[i % 4]![0]
  m.quad([x, 6.55, z], [x + 1.45, 6.85, z + 0.4], [x + 1.45, 6.85, z + 0.4], [x, 7.2, z], MADE.cloth)
}

const PAVILIONS = [[-22, -288], [-27, -268], [-28, -246], [-31, -224], [26, -292], [31, -240]] as const
const TILT = { x: -14.5, from: -290, to: -226 }

function tilt(m: Mason): void {
  const bay = 8
  for (let z = TILT.from, i = 0; z <= TILT.to; z += bay, i++) {
    m.box(TILT.x, 0, z, 0.16, 1.5, 0.16, 0, MADE.timber)
    if (z === TILT.to) return
    m.box(TILT.x, 1.4, z + bay / 2, 0.1, 0.12, bay, 0, MADE.timber, 1, 1, true)
    for (let k = 0; k < 8; k++) {
      m.hue = STRIPES[i % 4]![k % 2]!
      const [a, b] = [z + k, z + k + 1]
      m.quad([TILT.x, 0.42, b], [TILT.x, 0.42, a], [TILT.x, 1.42, a], [TILT.x, 1.42, b], MADE.cloth)
    }
  }
}

function targets(m: Mason): void {
  for (let i = 0; i < 4; i++) {
    const [x, z] = [20, -222 + i * 7]
    // straw butts, their rings to the archers
    const rings = [[0.75, 1, MADE.thatch], [0.45, 4, MADE.cloth], [0.16, 7, MADE.cloth]] as const
    rings.forEach(([r, hue, made], k) => {
      m.hue = hue
      const at = (a: number, d: number): V3 => [x - 0.13 - k * 0.012 + d, 1.35 + Math.sin(a) * r, z + Math.cos(a) * r]
      for (let j = 0; j < 20; j++) {
        const [a, b] = [(j / 20) * Math.PI * 2, ((j + 1) / 20) * Math.PI * 2]
        const c: V3 = [x - 0.13 - k * 0.012, 1.35, z]
        m.quad(at(a, 0), at(b, 0), c, c, made, 1.2)
        if (!k) m.quad(at(b, 0), at(a, 0), at(a, 0.26), at(b, 0.26), made)
      }
    })
    for (const q of [-0.4, 0.4]) m.box(x + 0.3, 0, z + q, 0.1, 1.95, 0.1, 0, MADE.timber)
  }
}

function spears(m: Mason): void {
  for (let i = 0; i < 9; i++) bar(m, frame(-12.5, 0, -206 + i * 0.35, 0, 0.18), [-0.03, 0.03], [0, 3.1], [-0.03, 0.03], MADE.timber)
  m.box(-12.3, 1.45, -204.6, 0.12, 0.1, 3.4, 0, MADE.timber)
}

function stoneThrower(m: Mason): void {
  const base = frame(26, 0, -262, 0.5)
  const beam = (u: number, w: number, from: readonly [h: number, v: number], to: readonly [h: number, v: number], thick: number) => {
    const [dh, dv] = [to[0] - from[0], to[1] - from[1]]
    const l = Math.hypot(dh, dv) || 1
    const [nh, nv] = [(-dv / l) * thick * 0.5, (dh / l) * thick * 0.5]
    const side = (q: number, s: readonly [number, number], k: number) => base(u + q * w * 0.5, s[0] + nh * k, s[1] + nv * k)
    for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]] as const) {
      m.quad(side(a[0], from, a[1]), side(b[0], from, b[1]), side(b[0], to, b[1]), side(a[0], to, a[1]), MADE.timber)
    }
  }
  for (const s of [-1.6, 1.6]) {
    beam(s, 0.4, [0.3, -4.5], [0.3, 4.5], 0.4)
    beam(s, 0.34, [0.3, -2.8], [6.9, 0], 0.34)
    beam(s, 0.34, [0.3, 2.8], [6.9, 0], 0.34)
  }
  for (const v of [-4, 0, 4]) bar(m, base, [-1.8, 1.8], [0.1, 0.45], [v - 0.18, v + 0.18], MADE.timber)
  bar(m, base, [-1.9, 1.9], [6.5, 6.9], [-0.18, 0.18], MADE.timber, 1, true)
  beam(0, 0.36, [4.6, -2.9], [11.4, 7.4], 0.36)
  bar(m, base, [-1.1, 1.1], [3.2, 5.2], [-3.9, -1.9], MADE.boards, 1, true)
}

const WARD_FIRES = [[-8, -303], [8, -303], [-8, -126], [8, -126], [-8.5, -210], [9, -180]] as const
const COURT_FIRES = [[-7.5, -76], [7.5, -76], [-7.5, 76], [7.5, 76], [-38, -8], [-38, 8]] as const

/** The torches down the great gatehouse's way, in pairs. */
export const TORCHES = { x: 4, y: 2.95, from: -116, stepM: 5.4, pairs: 6 } as const

interface Flame {
  x: number
  y: number
  z: number
  size: number
}

export const castleBraziers = (): Flame[] => [...WARD_FIRES, ...COURT_FIRES].map(([x, z]) => ({ x, y: 1.6, z, size: 0.75 }))
const torches = (): Flame[] =>
  Array.from({ length: TORCHES.pairs * 2 }, (_, i) => ({ x: i % 2 ? TORCHES.x : -TORCHES.x, y: TORCHES.y, z: TORCHES.from + TORCHES.stepM * Math.floor(i / 2), size: 0.34 }))
/** Every flame in the castle. */
export const castleFires = (): Flame[] => [...castleBraziers(), ...torches()]

export function wardLife(m: Mason): Mason {
  PAVILIONS.forEach(([x, z], i) => pavilion(m, x, z, i))
  tilt(m)
  targets(m)
  spears(m)
  stoneThrower(m)
  for (const [x, z] of WARD_FIRES) brazier(m, [x, 0.5, z])
  for (const { x, z } of torches()) {
    bar(m, frame(x * 1.02, 2.35, z, 0), [-0.05, 0.05], [0, 0.55], [-0.05, 0.05], MADE.timber, 0.6)
  }
  m.hue = 0
  return m
}

export function courtLife(m: Mason): Mason {
  for (let i = 0; i < 7; i++) {
    const west = i < 4
    const [x, z] = west ? [-15, -62 + i * 9.5] : [14, 26 + (i - 4) * 9.5]
    for (const a of [-2, 2]) for (const b of [-3, 3]) m.box(x + a, 0, z + b, 0.15, 2.9, 0.15, 0, MADE.timber)
    // cloth over four posts, hanging in the middle
    const hang = (u: number, v: number): V3 => [x + u * 2.5, 2.8 - 0.4 * Math.cos(u * 1.5) * Math.cos(v * 1.5), z + v * 3.6]
    const [across, along] = [8, 8]
    for (let j = 0; j < across; j++) {
      m.hue = STRIPES[i % 4]![j % 2]!
      for (let k = 0; k < along; k++) {
        const [u0, u1, v0, v1] = [(2 * j) / across - 1, (2 * (j + 1)) / across - 1, (2 * k) / along - 1, (2 * (k + 1)) / along - 1]
        m.quad(hang(u0, v1), hang(u1, v1), hang(u1, v0), hang(u0, v0), MADE.cloth)
      }
    }
    m.hue = 0
    m.box(x, 0, z, 2.6, 0.9, 5, 0, MADE.boards, 1.1)
    for (let k = 0; k < 12; k++) {
      m.hue = [7, 4, 14, 10, 12, 15][Math.floor(pick(i, k + 3) * 6)]!
      m.box(x + (k % 2 ? 0.55 : -0.55), 0.9, z - 2.1 + Math.floor(k / 2) * 0.84, 0.5, 0.14 + 0.16 * pick(k, i), 0.5, pick(k, 9), MADE.skin)
    }
    for (let k = 0; k < 6; k++) left(m, [x + (west ? 1.8 : -1.8) + (pick(k, i) - 0.5) * 0.6, 0.05, z - 3 + k * 1.05], pick(k, i + 20), pick(k, i + 40) * 3)
  }
  for (const [x, z] of COURT_FIRES) brazier(m, [x, 0.5, z])
  m.hue = 0
  return m
}
