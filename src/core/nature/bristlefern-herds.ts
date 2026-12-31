import { pick } from './noise'
import type { Place } from './bristlefern-places'

// The coast's animals: which, where, and how they stand. Each herd is set out
// from a spot on the road, metres on and to the right of it, so the numbers
// read as a rider sees them. bristlefern.test.ts holds the spots to the road.

export type AnimalKind = 'elk' | 'bear' | 'wolf' | 'sealion' | 'otter' | 'puffin' | 'orca' | 'eagle' | 'raven'

export interface Standing {
  /** Which of its kind's shapes. */
  shape: number
  on: number
  right: number
  /** Turned to the left of the way the road goes, radians. */
  turn: number
  size: number
}

export interface Herd {
  kind: AnimalKind
  at: Place
  /** Where on the lap, m. */
  m: number
  /** Drawn from this near, m. */
  within: number
  stand: readonly Standing[]
}

/** Birds going round a spot of the air. */
export interface Flight {
  kind: 'eagle' | 'raven'
  x: number
  y: number
  z: number
  /** How wide the round is, and how far up and down they are of each other, m. */
  r: number
  deep: number
  count: number
  size: number
  within: number
}

/** Orcas, swimming to and fro along the shore where the road runs low beside it. */
export interface Pod {
  x: number
  y: number
  /** The way they swim, radians clockwise from north. */
  heading: number
  count: number
  size: number
  within: number
}

const all = (rows: readonly (readonly [shape: number, on: number, right: number, turn: number, size: number])[]): Standing[] =>
  rows.map(([shape, on, right, turn, size]) => ({ shape, on, right, turn, size }))

const PUFFINS = Array.from({ length: 26 }, (_, i): Standing => ({ shape: 0, on: 13 + pick(i, 41) * 16, right: 7 + pick(i, 42) * 9, turn: (pick(i, 43) - 0.35) * 5, size: 1.05 + pick(i, 44) * 0.25 }))

const SEA_LIONS = Array.from({ length: 24 }, (_, i): Standing => {
  const r = 1.5 + 13 * Math.sqrt(pick(i, 51))
  const a = i * 2.4
  return { shape: Math.floor(pick(i, 52) * 3), on: 70 + Math.sin(a) * r, right: 72 + Math.cos(a) * r * 0.55, turn: pick(i, 53) * 6.28, size: 0.95 + pick(i, 54) * 0.4 }
})

/** A raft of them, holding together on the swell. */
const OTTERS = Array.from({ length: 13 }, (_, i): Standing => {
  const r = 1.25 * Math.sqrt(i + 0.3)
  return { shape: 0, on: 55 + Math.sin(i * 2.4) * r, right: 86 + Math.cos(i * 2.4) * r, turn: 1.2 + (pick(i, 61) - 0.5) * 1.6, size: 1.2 + pick(i, 62) * 0.2 }
})

export const HERDS: readonly Herd[] = [
  {
    kind: 'elk', m: 4_800, at: { x: 2997.9, y: -3787.2, z: 54.3, heading: 0.17 }, within: 380,
    stand: all([[0, 30, 8.5, 1.9, 1.08], [3, 34, 12.5, 0.6, 1], [2, 40, 10, 2.6, 0.95], [3, 27, 13.5, -0.6, 0.92], [2, 46, 15, 1.2, 1], [1, 44, -9, -1.2, 1], [2, 50, -12, -2, 0.95]]),
  },
  {
    kind: 'bear', m: 10_950, at: { x: 3791.9, y: 1668, z: 172.3, heading: 0.322 }, within: 340,
    stand: all([[0, 26, 10.5, 2.2, 1.05], [1, 29, 9, 1.2, 0.5], [1, 31, 11.5, 2.9, 0.5], [2, 40, 14, -2, 1]]),
  },
  {
    kind: 'wolf', m: 17_000, at: { x: 1536.3, y: 5276.5, z: 414, heading: -1.625 }, within: 380,
    stand: all([[1, 30, -7, -1, 1.15], [0, 33, -9.5, -1.6, 1.1], [0, 27, -10.5, -0.4, 1.05], [0, 38, -8, -2.2, 1.1], [0, 25, -7.2, 0.5, 1]]),
  },
  { kind: 'puffin', m: 24_200, at: { x: -2757.7, y: 3095.5, z: 63.3, heading: 2.484 }, within: 200, stand: PUFFINS },
  { kind: 'sealion', m: 28_500, at: { x: -2582.6, y: -482.5, z: 15.6, heading: 2.773 }, within: 500, stand: SEA_LIONS },
  { kind: 'otter', m: 34_100, at: { x: -2771.3, y: -5177.2, z: 31, heading: 2.427 }, within: 420, stand: OTTERS },
]

export const FLIGHTS: readonly Flight[] = [
  { kind: 'eagle', x: -2740, y: 3062, z: 80, r: 24, deep: 8, count: 2, size: 1.35, within: 700 },
  { kind: 'eagle', x: -2962, y: 4781, z: 113, r: 16, deep: 3, count: 1, size: 1.35, within: 600 },
  { kind: 'raven', x: -3660, y: 1290, z: 90, r: 34, deep: 12, count: 9, size: 1.25, within: 500 },
  // round Wrackspire's towers, and over Fernhallow
  { kind: 'raven', x: -4345, y: 640, z: 150, r: 62, deep: 40, count: 14, size: 1.6, within: 1_400 },
  { kind: 'raven', x: -3745, y: -3330, z: 125, r: 60, deep: 30, count: 14, size: 1.25, within: 700 },
]

export const PODS: readonly Pod[] = [{ x: -2702, y: -1623, heading: -2.7, count: 4, size: 1.6, within: 900 }]

/** Where one of a herd stands: metres east and north, and the way it faces about the up axis, as three.js turns things. */
export function standsAt({ at }: Pick<Herd, 'at'>, s: Pick<Standing, 'on' | 'right' | 'turn'>): { x: number; y: number; turn: number } {
  const [e, n] = [Math.sin(at.heading), Math.cos(at.heading)]
  return { x: at.x + e * s.on + n * s.right, y: at.y + n * s.on - e * s.right, turn: Math.PI - at.heading + s.turn }
}
