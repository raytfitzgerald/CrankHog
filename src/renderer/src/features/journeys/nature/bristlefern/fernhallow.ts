import type { Hanging } from './banners'
import { MADE, type Mason, type V3 } from './masonry'

// Fernhallow, the fair castle: the road goes over a gorge, in at the first
// gate, across the outer ward, through a torchlit way under the great
// gatehouse, over the court, along a gallery above the sea and out. x is east
// of the road, y 0 the courts' paving and z south along the road; the keep
// stands to seaward, west, on its own higher court.

/** Bars let half down in a gateway. */
function portcullis(m: Mason, x: number, y: number, z: number): void {
  for (let i = 0; i < 10; i++) m.box(x - 4.5 + i, y, z, 0.17, 3.8, 0.17, 0, MADE.timber, 0.5)
  for (let i = 0; i < 3; i++) m.box(x, y + 0.4 + i * 1.1, z, 9.4, 0.15, 0.15, 0, MADE.timber, 0.5)
}

/** Two towers and a way between them for the road, on y 0. */
export function gate(m: Mason, z: number, seed: number, look: { h?: number; lit?: number; foot?: number } = {}): void {
  const h = look.h ?? 34
  const foot = look.foot ?? -8
  m.arch([0, 0, z], 0, { w: 17, h: 22, thick: 12 }, { w: 9.6, h: 10.2 }, { foot: -3 })
  for (const s of [-1, 1]) m.tower(s * 11.8, z, foot, h - foot, 6.2, { roof: 20, seed: seed + s, lit: look.lit ?? 0.8, flag: s > 0, sides: 18 })
  for (const q of [-6, 6]) for (let i = 0; i < 6; i++) m.box(-6.2 + i * 2.5, 22, z + q, 1.4, 1.8, 0.8)
  m.hall(0, z, 20, 14, 8, 6, 0, 9, 0.9)
  portcullis(m, 0, 6.6, z)
}

/** The great gatehouse: a long vaulted way with a hall on top. */
function passage(m: Mason, from: number, to: number): void {
  const long = to - from
  const mid = (from + to) / 2
  m.arch([0, 0, mid], 0, { w: 21, h: 25, thick: long }, { w: 9.6, h: 10.6 }, { foot: -3 })
  for (let i = 0; i <= 6; i++) m.arch([0, 0, from + 1.2 + ((long - 2.4) * i) / 6], 0, { w: 10.4, h: 11, thick: 1.1 }, { w: 8.2, h: 9.5 }, { foot: -3 })
  for (const s of [-1, 1]) {
    for (const z of [from, to]) m.tower(s * 15.5, z, -8, 50, 7, { roof: 23, seed: 200 + s * 3 + z, lit: 0.8, flag: s * z > 0, sides: 18 })
    m.box(s * 15.5, -6, mid, 10, 30, long)
  }
  m.hall(0, mid, 24, long + 4, 17, 10, Math.PI / 2, 13, 0.95)
  for (const z of [from + 0.2, to - 0.2]) portcullis(m, 0, 6.9, z)
}

/** How high the gallery's vault is over the road, `u` across it from -1 to 1. */
const vault = (u: number, spring: number, rise: number): number => spring + rise * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 1.55)))
const VAULT = 16
const REACH = 5.2

/** A cloister on the cliff's edge, its west side open to the sea between the piers. */
function gallery(m: Mason, from: number, to: number): void {
  const bays = Math.round((to - from) / 7.75)
  const bay = (to - from) / bays
  const mid = (from + to) / 2
  for (let i = 0; i <= bays; i++) {
    const z = from + i * bay
    for (const x of [-5.6, 5.6]) {
      m.box(x, -14, z, 1.7, 18.6, 1.7, 0, MADE.ashlar, 0.95)
      m.box(x, 4.4, z, 2.2, 0.5, 2.2, 0, MADE.ashlar, 1.12, 1, true)
      m.box(x, 0, z, 2.3, 0.7, 2.3, 0, MADE.ashlar, 1.05)
    }
    m.box(-7.3, -14, z, 2.2, 17, 1.5, 0, MADE.ashlar, 0.9, 0.6)
    // a pointed rib over the road
    for (let k = 0; k < VAULT; k++) {
      const [a, b] = [(2 * k) / VAULT - 1, (2 * (k + 1)) / VAULT - 1]
      const [ya, yb] = [vault(a, 4.8, 4.6), vault(b, 4.8, 4.6)]
      const [xa, xb] = [a * REACH, b * REACH]
      const [n, s] = [z - 0.55, z + 0.55]
      m.quad([xa, ya, s], [xb, yb, s], [xb, yb + 0.9, s], [xa, ya + 0.9, s])
      m.quad([xb, yb, n], [xa, ya, n], [xa, ya + 0.9, n], [xb, yb + 0.9, n])
      m.quad([xa, ya, n], [xb, yb, n], [xb, yb, s], [xa, ya, s], MADE.ashlar, 0.85)
    }
  }
  for (let i = 0; i < bays; i++) {
    const z = from + (i + 0.5) * bay
    for (const x of [-5.6, 5.6]) m.arch([x, 4.9, z], Math.PI / 2, { w: bay, h: 6.4, thick: 1.1 }, { w: bay - 2.1, h: 4.6 }, { foot: 0 })
    m.box(-5.6, -14, z, 0.8, 14.9, bay)
    for (let k = 0; k < 6; k++) m.box(-5.6, 0.9, z - bay / 2 + 1.1 + (k * (bay - 2.2)) / 5, 0.22, 0.9, 0.22, 0, MADE.ashlar, 1.1)
    m.box(-5.6, 1.7, z, 0.7, 0.22, bay - 1.5, 0, MADE.ashlar, 1.15, 1, true)
    for (let k = 0; k < VAULT; k++) {
      const [a, b] = [(2 * k) / VAULT - 1, (2 * (k + 1)) / VAULT - 1]
      const [ya, yb] = [vault(a, 5.5, 4.5), vault(b, 5.5, 4.5)]
      const [n, s] = [z - bay / 2, z + bay / 2]
      m.quad([a * REACH, ya, n], [b * REACH, yb, n], [b * REACH, yb, s], [a * REACH, ya, s], MADE.ashlar, 0.82)
    }
    m.box(6, 1.6, z, 0.5, 2.6, 2, 0, i % 2 ? MADE.lit : MADE.dark)
  }
  m.box(8.6, -6, mid, 5, 20, to - from)
  m.quad([-6.9, 11, to], [-6.9, 11, from], [2.5, 17, from], [2.5, 17, to], MADE.slate)
  m.quad([11.8, 11, from], [11.8, 11, to], [2.5, 17, to], [2.5, 17, from], MADE.slate)
  m.box(0, 10.7, mid, 13.4, 0.7, to - from)
}

/** x, z, the tower's height over the courts, its radius and its roof; radius 0 is where a wall meets a gate. */
type Post = readonly [x: number, z: number, h: number, r: number, roof: number]

function curtain(m: Mason, posts: readonly Post[], look: { foot: number; walk: number; thick: number; seed: number; flags: 0 | 1 }): void {
  posts.forEach(([x, z, h, r, roof], i) => {
    if (r) m.tower(x, z, look.foot, h - look.foot, r, { roof, lit: 0.5, seed: look.seed + i + x, flag: i % 2 === look.flags, sides: 16 })
    const next = posts[i + 1]
    if (next) m.wall([x, z], [next[0], next[1]], look.foot, look.walk, look.thick)
  })
}

const WARD: readonly (readonly Post[])[] = [
  [[17, -316, 0, 0, 0], [66, -306, 27, 6, 18], [74, -232, 25, 5.4, 0], [72, -160, 28, 6, 18], [64, -86, 0, 0, 0]],
  [[-17, -316, 0, 0, 0], [-39, -306, 27, 5.6, 18], [-46, -236, 24, 5, 0], [-54, -164, 28, 5.8, 18], [-66, -98, 0, 0, 0]],
]
const COURT: readonly (readonly Post[])[] = [
  [[17, -92, 0, 0, 0], [64, -86, 30, 6.6, 21], [82, -26, 28, 6.2, 20], [80, 42, 31, 7, 0], [60, 88, 29, 6.4, 21], [17, 92, 0, 0, 0]],
  [
    [-17, 92, 0, 0, 0], [-66, 98, 31, 6.8, 21], [-136, 102, 34, 7.4, 23], [-202, 70, 30, 6.6, 0], [-226, 2, 38, 8, 25],
    [-202, -70, 30, 6.6, 21], [-134, -104, 33, 7.2, 22], [-66, -98, 30, 6.6, 0], [-17, -92, 0, 0, 0],
  ],
]

/** The keep's court stands this much higher. */
const KEEP_Y = 11
const KEEP_X = -128

function keep(m: Mason): void {
  const [x, y] = [KEEP_X, KEEP_Y]
  m.tower(x, 0, y, 92, 11, { lit: 0.5, roof: 38, flag: true, seed: 3 })
  m.tower(x + 17, 13, y, 66, 7.6, { lit: 0.5, roof: 29, seed: 4 })
  m.tower(x + 14, -16, y, 74, 7, { lit: 0.5, roof: 28, seed: 6, flag: true })
  m.tower(x - 15, -13, y, 58, 6.6, { lit: 0.5, roof: 25, seed: 9, sides: 16 })
  m.tower(x - 14, 15, y, 50, 6.2, { lit: 0.5, roof: 24, seed: 12, sides: 16 })
  m.box(x, y - 4, 0, 34, 40, 34)
  m.hall(x + 2, 34, y, 40, 16, 27, 0.05, 19, 0.9)
  m.hall(x + 4, -37, y, 34, 15, 23, -0.08, 17, 0.9)
  m.hall(x - 36, 2, y, 40, 14, 20, Math.PI / 2, 16, 0.9)
}

/** Between the court and the keep: a tall wall, a gate in it and a stair up. */
function innerWall(m: Mason): void {
  for (const [a, b] of [[-96, -46], [-46, -10], [10, 46], [46, 96]] as const) m.wall([-54, a], [-54, b], -4, 24, 3)
  for (const z of [-46, 46]) m.tower(-54, z, -2, 38, 5.2, { lit: 0.5, roof: 18, seed: 60 + z, sides: 16 })
  for (const z of [-11, 11]) m.tower(-54, z, -2, 35, 4.4, { lit: 0.5, roof: 16, seed: 90 + z, flag: z > 0, sides: 16 })
  m.arch([-54, 8, 0], Math.PI / 2, { w: 16, h: 19, thick: 5 }, { w: 6.6, h: 8.6 }, { foot: -8 })
  for (let i = 0; i < 20; i++) m.box(-39.5 - i * 0.62, -1, 0, 0.64, 1.4 + i * 0.44, 11)
  m.box(-56, -2, 0, 10, 10, 12)
  m.box(-53.2, 8, 0, 0.5, 9, 7, 0, MADE.timber, 0.6)
  for (let i = 0; i < 4; i++) m.box(-52.8, 9 + i * 2, 0, 0.15, 0.3, 6.6, 0, MADE.timber, 0.2)
}

function well(m: Mason, x: number, z: number): void {
  m.drum(x, z, [[0, 1.9], [1.1, 1.9], [1.1, 1.35]], 16, MADE.ashlar, 1, false)
  m.drum(x, z, [[0.4, 1.4], [0.4, 0.01]], 12, MADE.dark, 1, false)
  for (const s of [-1, 1]) m.box(x + s * 1.7, 0, z, 0.22, 3.4, 0.22, 0, MADE.timber)
  const [w, e] = [x - 2.4, x + 2.4]
  m.quad([w, 3.2, z + 1.6], [e, 3.2, z + 1.6], [e, 4.6, z], [w, 4.6, z], MADE.slate)
  m.quad([e, 3.2, z - 1.6], [w, 3.2, z - 1.6], [w, 4.6, z], [e, 4.6, z], MADE.slate)
}

/** Long banners down the insides of the outer ward's walls, and either side of the great gatehouse's way. */
export const wardBanners = (): Hanging[] => [
  ...WARD.flatMap((posts, side) =>
    posts.slice(1, -1).flatMap(([x, z], i) => {
      const [x1, z1] = posts[i + 2]!
      const long = Math.hypot(x1 - x, z1 - z)
      // inwards, towards the road
      const [nx, nz] = [(side ? 1 : -1) * Math.abs((z1 - z) / long), ((side ? -1 : 1) * (x1 - x)) / long]
      const n = Math.floor(long / 15)
      return Array.from({ length: n }, (_, k) => {
        const t = (k + 0.75) / (n + 0.5)
        return { x: x + (x1 - x) * t + nx * 2.1, y: 13.4, z: z + (z1 - z) * t + nz * 2.1, turn: Math.atan2(nx, nz), w: 3, h: 8.4 }
      })
    }),
  ),
  ...[-7, 7].map((x) => ({ x, y: 21.5, z: -119.3, turn: Math.PI, w: 2.6, h: 11 })),
]

/** The first gate, the outer ward and the bridge over the gorge to it. */
export function fernhallowWard(m: Mason): Mason {
  // its arches carry the road, which is drawn a hand's breadth above
  const [from, to]: readonly [V3, V3] = [[0, -0.15, -388], [0, -0.15, -326]]
  m.bridge(from, to, 20.6, 9, -86, 4)
  gate(m, -316, 91, { h: 28 })
  for (const s of [-1, 1]) m.tower(s * 22, -330, -60, 84, 5.4, { lit: 0.5, seed: 40 + s, batter: 1.7, sides: 16 })
  WARD.forEach((w, i) => curtain(m, w, { foot: -44, walk: 15, thick: 3.4, seed: 140 + i * 40, flags: 1 }))
  m.hall(52, -196, -1, 46, 11, 9, Math.PI / 2, 9, 0.85)
  m.hall(50, -268, -1, 24, 10, 8, Math.PI / 2 + 0.06, 8, 0.8)
  m.hall(-36, -142, -1, 22, 9, 8, Math.PI / 2 - 0.1, 8, 0.7)
  passage(m, -119, -86)
  return m
}

/** The court with the halls round it, the keep over it, the sea gallery and the last gate. */
export function fernhallowCourt(m: Mason): Mason {
  gate(m, 92, 81)
  gallery(m, 103, 196)
  gate(m, 206, 97, { h: 26 })
  keep(m)
  COURT.forEach((w, i) => curtain(m, w, { foot: -34, walk: 18, thick: 3.6, seed: 20 + i * 40, flags: 0 }))
  innerWall(m)
  m.hall(56, 8, -1, 52, 17, 21, Math.PI / 2, 18, 0.95)
  m.hall(48, -58, -1, 26, 12, 12, Math.PI / 2 + 0.05, 11, 0.8)
  m.hall(44, 62, -1, 22, 11, 11, Math.PI / 2 - 0.04, 10, 0.8)
  m.tower(46, 40, -1, 40, 4.2, { lit: 0.5, roof: 20, seed: 33, sides: 14 })
  m.hall(-38, -66, -1, 26, 10, 8, Math.PI / 2, 9, 0.8)
  m.hall(-38, 68, -1, 24, 10, 8, Math.PI / 2, 9, 0.7)
  well(m, -20, -30)
  return m
}
