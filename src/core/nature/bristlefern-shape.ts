// The shape of Bristlefern Coast: what's too small for its height file (the
// rock's ribs, the forest floor's hummocks, the river's bed, the castle's
// level courts and the gorge before them), and where its places are.
import { RIVER } from './bristlefern-river'
import type { Land } from './land'
import { clamp, noise, smooth } from './noise'

/** The middle of Fernhallow's court, and how high it stands. */
export const CASTLE = { x: -3748, y: -3560, z: 86 }
/** The falls: the river's lip, and the pool under it. */
export const FALLS = { x: 3985, y: 1700, pool: 167, drop: 96 }
/** Wrackspire's rock. */
export const WRACKSPIRE = { x: -4345, y: 640, z: 62, r: 78 }
/** The old city's street, metres into the lap. */
export const CITY = { from: 30_735, to: 31_772 }

/** The city's market square, level on the right of the street: a spot on the street, the way it goes and how it climbs. */
const SQUARE = { x: -3509.6, y: -2772.2, z: 65.99, heading: -2.782, climb: 0.0245 }

/** The sea stacks: where, how wide, how high. */
export const STACKS: readonly (readonly [number, number, number, number])[] = [
  [-4345, 640, 78, 62], [-3420, 3560, 24, 58], [-3560, 3330, 15, 41], [-3300, 2700, 30, 70], [-3640, 2550, 19, 48], [-3480, 2180, 13, 30],
  [-3960, 1900, 26, 52], [-4240, 1250, 17, 36], [-4160, 1420, 11, 22], [-3560, -900, 34, 66], [-3420, -560, 17, 40], [-3830, -1200, 22, 50],
  [-4300, -3150, 24, 48], [-4420, -3700, 30, 58], [-4180, -4150, 20, 42], [-3180, 4250, 16, 38], [-3650, 4000, 28, 60], [-3330, -1900, 18, 44],
]

const RIVER_CELL_M = 60
let riverSquares: Map<number, number[]> | null = null
const riverKey = (a: number, b: number) => (a + 1000) * 4000 + b + 1000

function riverIndex(): Map<number, number[]> {
  if (riverSquares) return riverSquares
  riverSquares = new Map()
  RIVER.forEach(([x, y], i) => {
    const a = Math.floor(x / RIVER_CELL_M)
    const b = Math.floor(y / RIVER_CELL_M)
    for (let q = -1; q <= 1; q++) {
      for (let r = -1; r <= 1; r++) {
        const key = riverKey(a + q, b + r)
        const list = riverSquares!.get(key)
        if (list) list.push(i)
        else riverSquares!.set(key, [i])
      }
    }
  })
  return riverSquares
}

/** The river's middle and its water there, or null past 45 m from it. */
export function riverNear(x: number, y: number): { d: number; z: number } | null {
  const list = riverIndex().get(riverKey(Math.floor(x / RIVER_CELL_M), Math.floor(y / RIVER_CELL_M)))
  if (!list) return null
  let best = 45 * 45
  let z = NaN
  for (const i of list) {
    const p = RIVER[i]!
    const q = RIVER[Math.min(RIVER.length - 1, i + 1)]!
    const dx = q[0] - p[0]
    const dy = q[1] - p[1]
    const t = clamp(((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1))
    const d = (p[0] + dx * t - x) ** 2 + (p[1] + dy * t - y) ** 2
    if (d < best) {
      best = d
      z = p[2] + (q[2] - p[2]) * t
    }
  }
  return Number.isNaN(z) ? null : { d: Math.sqrt(best), z }
}

/** How much of the gorge before the castle is here: 1 down in it. */
export function gorgeAt(x: number, y: number): number {
  const X = x - CASTLE.x
  const Y = y - CASTLE.y
  if (X < -90 || X > 110 || Y < 335 || Y > 385) return 0
  return smooth(19, 11, Math.abs(Y - 360 + 5 * Math.sin(X / 23))) * smooth(110, 70, X)
}

/** How much of the castle's level ground is here, and how high it is. */
function courts(x: number, y: number, z: number): number {
  const X = x - CASTLE.x
  const Y = y - CASTLE.y
  if (X < -230 || X > 230 || Y < -180 || Y > 380) return z
  // only on the headland: its cliffs stay the file's own
  const land = smooth(30, 62, z)
  const main = (1 - smooth(0, 45, Math.max(Math.abs(X + 78) - 165, Math.abs(Y) - 112))) * land
  if (main > 0) {
    const level = CASTLE.z - 0.14 + 13 * smooth(-58, -80, X) + (noise(x / 6, y / 6) - 0.5) * 0.04 + (noise(x / 21, y / 21) - 0.5) * 0.1 * smooth(3, 14, Math.abs(X))
    z += (level - z) * main
  }
  const outer = (1 - smooth(0, 30, Math.max(Math.abs(X - 5) - 85, Math.abs(Y - 45) - 287))) * land
  if (outer > 0) z += (Math.max(main > 0.99 ? z : 0, CASTLE.z - 0.14 + (noise(x / 6, y / 6) - 0.5) * 0.04) - z) * outer
  return z
}

/** Where the ground keeps the shape given here right up to the road, with no verge or ditch: the gorge and the castle's courts. */
export function spans(x: number, y: number): number {
  const X = Math.abs(x - CASTLE.x - 5)
  // from the gorge down to the south gate, where the road starts to drop
  const Y = Math.abs(y - CASTLE.y - 117)
  return Math.max(gorgeAt(x, y), X < 90 && Y < 218 ? smooth(90, 80, X) * smooth(218, 205, Y) : 0)
}

/** The square's own ground, laid nearly level where the hill falls away. */
function square(x: number, y: number, z: number): number {
  const [X, Y] = [x - SQUARE.x, y - SQUARE.y]
  if (X * X + Y * Y > 2500) return z
  const [s, c] = [Math.sin(SQUARE.heading), Math.cos(SQUARE.heading)]
  const [on, right] = [X * s + Y * c, X * c - Y * s]
  const here = 1 - smooth(0, 5, Math.max(Math.abs(on) - 26, right - 29, 2 - right))
  return here > 0 ? z + (SQUARE.z + on * SQUARE.climb - 0.16 - z) * here : z
}

/** The cliffs' ribs and ledges. */
function ribs(x: number, y: number, z: number, near: boolean): number {
  let a = 1
  let f = 1 / 42
  let sum = 0
  for (let o = 0; o < (near ? 5 : 3); o++) {
    const q = 1 - Math.abs(2 * noise(x * f + o * 17 + z * f * 0.5, y * f + o * 5) - 1)
    sum += a * (q * q - 0.42)
    a *= 0.5
    f *= 2.2
  }
  return sum
}

/** The ground's height, from the height file's. */
export function shape(x: number, y: number, z: number, near: boolean, land: Land): number {
  if (z < -12) return z
  const file = z
  const river = riverNear(x, y)
  const steep = Math.hypot(land.fileHeight(x + 8, y) - land.fileHeight(x - 8, y), land.fileHeight(x, y + 8) - land.fileHeight(x, y - 8)) / 16
  const rock = smooth(0.5, 1.1, steep)
  const floor = smooth(3, 14, z) * (1 - rock)
  if (rock > 0.01) z += Math.min(ribs(x, y, z, near) * 11, 1.2) * rock * smooth(-2, 5, z)
  // the forest floor's hummocks, and rough ground under the grass
  if (floor > 0) {
    let up = (noise(x / 31, y / 31) - 0.5) * 3.4 + (noise(x / 9, y / 9) - 0.5) * 1.1
    if (near) up += (noise(x / 2.4, y / 2.4) - 0.5) * 0.3
    z += up * floor
  } else if (near && z > -2) z += (noise(x / 5, y / 5) - 0.5) * 0.35
  z = square(x, y, courts(x, y, z))
  if (river) {
    const { d } = river
    if (d < 40) z = Math.min(z, river.z - 1.3 + smooth(5.5, 9, d) * 1.6 + smooth(9, 40, d) * 14)
  }
  const gorge = gorgeAt(x, y)
  if (gorge > 0) z = Math.min(z, Math.max(file, CASTLE.z) - gorge * 70 + (noise(x / 4, y / 4) - 0.5) * 3 * gorge)
  return z
}
