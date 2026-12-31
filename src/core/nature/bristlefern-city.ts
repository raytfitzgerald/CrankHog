import { HOUSES, STREET } from './bristlefern-city-plan'
import { CITY } from './bristlefern-shape'
import { noise, pick } from './noise'

// The old city below Fernhallow: where its street runs, what's built along it
// and who's about. What had to be read off the land is in
// bristlefern-city-plan.ts, which scripts/nature/bristlefern-city.ts writes.

export interface StreetSpot {
  x: number
  y: number
  z: number
  /** Which way the street goes, radians clockwise from north. */
  heading: number
}

/** The street at `m` metres round the lap, `right` metres to the right of its middle. */
export function streetAt(m: number, right = 0): StreetSpot {
  const { from, stepM, line } = STREET
  const last = line.length / 3 - 1
  const point = (i: number) => {
    const k = Math.min(last, Math.max(0, i)) * 3
    return [line[k]!, line[k + 1]!, line[k + 2]!] as const
  }
  const f = Math.min(last - 0.001, Math.max(0, (m - from) / stepM))
  const i = Math.floor(f)
  const t = f - i
  const [a, b, before, after] = [point(i), point(i + 1), point(i - 1), point(i + 2)]
  // turning evenly from one point to the next
  const [ux, uy, vx, vy] = [b[0] - before[0], b[1] - before[1], after[0] - a[0], after[1] - a[1]]
  const heading = Math.atan2(ux + (vx - ux) * t, uy + (vy - uy) * t)
  return {
    x: a[0] + (b[0] - a[0]) * t + Math.cos(heading) * right,
    y: a[1] + (b[1] - a[1]) * t - Math.sin(heading) * right,
    z: a[2] + (b[2] - a[2]) * t,
    heading,
  }
}

/** The market square opens on the right, between these. */
export const MARKET = { from: 31_235, to: 31_285, deep: 27 } as const
export const inMarket = (m: number, right: number): boolean => m > MARKET.from && m < MARKET.to && right > 0

/** The city's streets are built and put up a length at a time. */
export const LENGTHS = 10
export const LENGTH_M = (CITY.to - CITY.from) / LENGTHS
export const lengthOf = (m: number): number => Math.min(LENGTHS - 1, Math.max(0, Math.floor((m - CITY.from) / LENGTH_M)))

export interface House {
  /** The middle of its front, and the height of its doorstep. */
  x: number
  y: number
  z: number
  /** The way its front faces, radians to the left of south seen from above. */
  turn: number
  wide: number
  deep: number
  floors: number
  seed: number
  /** How far its walls go down below the step. */
  foot: number
  /** 2 on the street, 1 behind it, 0 further off. */
  detail: number
  /** Where on the street, m round the lap. */
  m: number
}

const A_HOUSE = 11
export const HOUSE_COUNT = HOUSES.length / A_HOUSE
export function houseAt(i: number): House {
  const n = (k: number) => HOUSES[i * A_HOUSE + k]!
  return { x: n(0) / 10, y: n(1) / 10, z: n(2) / 10, turn: n(3) / 100, wide: n(4) / 10, deep: n(5) / 10, floors: n(6), seed: n(7), foot: n(8) / 10, detail: n(9), m: n(10) }
}

/** Someone standing about, or walking the street. */
export interface Person {
  x: number
  y: number
  z: number
  /** The way they face, radians to the left of south seen from above. */
  turn: number
  size: number
  /** Which figure, and which robe. */
  figure: number
  robe: number
}
export interface Walker {
  /** Where they start, how far to the right, and how fast they go (under 0, down the street), m and m/s. */
  m: number
  right: number
  speed: number
  size: number
  figure: number
  robe: number
}

export const FIGURES = 6
/** Robes by a Mason's hue: browns and greys mostly, and a few with money for dye. */
const ROBES = [9, 12, 11, 14, 5, 6, 4, 3, 13, 2] as const
const dressed = (i: number) => ({ size: 0.92 + 0.16 * pick(i, 1), figure: Math.floor(pick(i, 12) * FIGURES), robe: ROBES[Math.floor(pick(i, 2) * ROBES.length)]! })

/** Looking along the street, or against it. */
const facing = (heading: number, i: number): number =>
  pick(i, 4) < 0.6 ? Math.PI - heading + (pick(i, 5) < 0.5 ? Math.PI : 0) + (pick(i, 6) - 0.5) * 0.6 : pick(i, 7) * Math.PI * 2

const STANDING = 250
const SHOPPERS = 85

/** Everyone who stands about in the city: in knots along the house fronts, and thick in the market. */
export function townsfolk(): Person[] {
  const out: Person[] = []
  for (let i = 0; i < STANDING + SHOPPERS; i++) {
    const shops = i >= STANDING
    const long = CITY.to - CITY.from - 50
    const knot = (Math.floor(pick(i, 1) * 46) + 0.5 + 0.16 * (pick(i, 21) + pick(i, 22) - 1)) / 46
    const m = shops ? MARKET.from + 2 + 46 * pick(i, 1) : CITY.from + 20 + long * (pick(i, 20) < 0.6 ? knot : pick(i, 1))
    const side = shops ? 1 : pick(i, 2) < 0.5 ? -1 : 1
    const right = inMarket(m, side) ? 4 + 20 * pick(i, 3) : side * (2.95 + 0.65 * pick(i, 3))
    const at = streetAt(m, right)
    out.push({ x: at.x, y: at.y, z: at.z - (inMarket(m, side) ? 0.16 : 0.05), turn: facing(at.heading, i), ...dressed(i + 500) })
  }
  return out
}

export function walkers(): Walker[] {
  return Array.from({ length: 46 }, (_, i) => {
    const speed = (0.75 + 0.5 * pick(i, 41)) * (i % 2 ? 1 : -1)
    // keeping right, as the rider does
    return { m: CITY.from + 25 + (CITY.to - CITY.from - 50) * pick(i, 42), right: Math.sign(speed) * (2.4 + 0.3 * pick(i, 43)), speed, ...dressed(i + 900) }
  })
}

/** The people in the castle, about its court's middle: knots of x, z (south), how wide and how many. */
const IN_CASTLE: readonly (readonly [number, number, number, number])[] = [
  [-19, -280, 7, 12], [-22, -255, 9, 14], [-24, -232, 7, 8], [24, -280, 6, 9], [27, -244, 6, 9], [17, -210, 4, 5], [-7, -160, 5, 9], [8, -190, 4, 7],
  [-19, -203, 5, 9], [-16, -168, 5, 9], [-25, -146, 6, 8], [-13, -138, 4, 7], [17, -194, 5, 9], [18, -164, 5, 9], [28, -183, 6, 8], [16, -142, 5, 8], [16, -279, 4, 7], [15, -236, 5, 8],
  [-9, -225, 4, 7], [8, -300, 3, 6], [-8, -300, 3, 4], [-13, -40, 8, 12], [14, -30, 6, 9], [-12, 20, 8, 12], [13, 40, 7, 10], [-8, 70, 4, 7], [7, -75, 4, 6],
  [15, -47, 5, 9], [-15, 35, 5, 8], [-24, -10, 7, 9],
]
/** Those who've come to the roadside to watch the riders go by, between z and z: how many on each side. */
const WATCHING: readonly (readonly [number, number, number])[] = [[-296, -132, 38], [-62, 62, 20]]
/** How near the road anyone in the castle stands. */
const ROOM_M = 3.4

export function courtFolk(castle: { x: number; y: number; z: number }): Person[] {
  const out: Person[] = []
  const add = (x: number, z: number, turn: number, i: number) => out.push({ x: castle.x + x, y: castle.y - z, z: castle.z - 0.14 + (noise(x, z) - 0.5) * 0.02, turn, ...dressed(i) })
  let i = 2000
  for (const [cx, cz, r, n] of IN_CASTLE) {
    for (let k = 0; k < n; k++) {
      i++
      const a = pick(i, 61) * Math.PI * 2
      const far = Math.sqrt(pick(i, 62)) * r
      const [x, z] = [cx + Math.cos(a) * far, cz + Math.sin(a) * far]
      if (Math.abs(x) < ROOM_M) continue
      // most of a knot look in at the others
      const turn = pick(i, 63) < 0.65 ? Math.atan2(cx - x, cz - z) + (pick(i, 64) - 0.5) : pick(i, 65) * Math.PI * 2
      add(x, z, turn, i)
    }
  }
  for (const [from, to, n] of WATCHING) {
    for (let k = 0; k < n * 2; k++) {
      i++
      // in threes and fours, not evenly
      const group = Math.floor(k / 2 / 4) * 4 + 1.5 + (Math.floor(k / 2) % 4 - 1.5) * 0.55
      const z = from + ((to - from) * (group + 0.5 + 0.5 * pick(i, 71))) / (n + 1)
      const x = (k % 2 ? 1 : -1) * (5.1 + 1.1 * pick(i, 72))
      // up the road at whoever's coming
      add(x, z, Math.atan2(-x, -7 * pick(i, 73)), i)
    }
  }
  return out
}
