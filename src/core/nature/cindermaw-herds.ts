import { dice, polar, smooth } from './cindermaw-shape'
import type { Land } from './land'
import { pathAt, type RoadPath } from './road-path'

// The animals of Cindermaw Island: which are met where along the lap, and how
// each goes about its spot. Where they stand is found once from the land and
// kept in cindermaw-places.ts. How they move is worked out from the clock alone,
// so nothing has to be kept from frame to frame, and with the clock stopped
// (Reduce Motion) they hold still.

export type BeastKind = 'crab' | 'dolphin' | 'macaw' | 'boar' | 'piglet' | 'frigate' | 'iguana' | 'turtle'

/** Where one belongs: metres east and north, and which way it faces, radians clockwise from north. */
export type Home = readonly [x: number, y: number, dir: number]

export interface Herd {
  readonly kind: BeastKind
  /** Where on the lap it's beside. */
  readonly m: number
  /** For those that fly or swim: the height they do it about. Null for those on the ground. */
  readonly z: number | null
  readonly homes: readonly Home[]
}

/** A flock on the wing or a pod: one home, and this many round it. */
export const FLOCK: Readonly<Partial<Record<BeastKind, number>>> = { macaw: 8, frigate: 8, dolphin: 6 }

const tenth = (v: number) => Math.round(v * 10) / 10
const home = (x: number, y: number, dir: number): Home => [tenth(x), tenth(y), Math.round(dir * 100) / 100]

/** `off` metres to the right of the road (left when negative), and the road's heading there. */
function beside(path: RoadPath, m: number, off: number): [x: number, y: number, heading: number] {
  const p = pathAt(path, m)
  return [p.x + Math.cos(p.heading) * off, p.y - Math.sin(p.heading) * off, p.heading]
}

/** Which side the sea is on: 1 is right. */
function seaward(path: RoadPath, m: number): 1 | -1 {
  const [ax, ay] = beside(path, m, 20)
  const [bx, by] = beside(path, m, -20)
  return polar(ax, ay)[0] > polar(bx, by)[0] ? 1 : -1
}

const steep = (land: Land, x: number, y: number) => Math.hypot(land.height(x + 1, y, 2) - land.height(x - 1, y, 2), land.height(x, y + 1, 2) - land.height(x, y - 1, 2)) / 2

/** Red crabs on the march along both edges of the road. */
function crabs(path: RoadPath, land: Land, m: number): Herd {
  const homes: Home[] = []
  for (let i = 0; i < 34; i++) {
    const side = dice(m, i) > 0.35 ? seaward(path, m) : -seaward(path, m)
    const [x, y, dir] = beside(path, m - 24 + 48 * dice(m + 1, i), side * (3.45 + 1.5 * dice(m + 2, i) ** 2))
    if (land.roadNear(x, y).d > 3.3) homes.push(home(x, y, dir + (side * Math.PI) / 2 + (dice(m + 3, i) - 0.5) * 0.9))
  }
  return { kind: 'crab', m, z: null, homes }
}

/** Turtles hauled out on the sand, looking up the beach or back to the sea. */
function turtles(path: RoadPath, land: Land, m: number): Herd {
  const homes: Home[] = []
  const side = seaward(path, m)
  for (let i = 0; i < 6; i++) {
    const at = m - 20 + 8.5 * i + 3 * dice(m, i)
    const high = 1.1 + 1.6 * dice(m + 1, i)
    for (let off = 9; off < 130; off += 0.5) {
      const [x, y, dir] = beside(path, at, side * off)
      const z = land.height(x, y, 2)
      if (z > high || land.roadNear(x, y).d < 8) continue
      if (z > 0.35) homes.push(home(x, y, dir + side * (dice(m + 2, i) > 0.4 ? 1 : -1) * (Math.PI / 2 + (dice(m + 3, i) - 0.5) * 1.1)))
      break
    }
  }
  return { kind: 'turtle', m, z: null, homes }
}

/** Marine iguanas laid out on the old lava to warm up, close together. */
function iguanas(path: RoadPath, land: Land, m: number): Herd {
  const homes: Home[] = []
  const side = seaward(path, m)
  for (let i = 0; homes.length < 11 && i < 80; i++) {
    const [x, y, dir] = beside(path, m - 11 + 22 * dice(m, i), side * (5.4 + 6.5 * dice(m + 1, i)))
    if (land.roadNear(x, y).d < 5.2 || steep(land, x, y) > 0.5) continue
    if (homes.some(([hx, hy]) => Math.hypot(hx - x, hy - y) < 1.15)) continue
    homes.push(home(x, y, dir + (dice(m + 2, i) - 0.5) * 4.4))
  }
  return { kind: 'iguana', m, z: null, homes }
}

/** How far a family of boars roots round its middle, so nothing grows over them there. */
export const BOARS_M = 6

/** A sow or two and their piglets, on whichever side of the road is the flatter. */
function boars(path: RoadPath, land: Land, m: number): Herd[] {
  const spots = [9, -9, 10.5, -10.5].map((off) => beside(path, m, off))
  const [x, y, dir] = spots.reduce((a, b) => (steep(land, b[0], b[1]) < steep(land, a[0], a[1]) - 0.03 ? b : a))
  const round = (n: number, from: number, to: number, k: number) =>
    Array.from({ length: n }, (_, i) => {
      const a = ((i + 0.6 * dice(m + k, i)) / n) * Math.PI * 2
      const r = from + (to - from) * dice(m + k + 1, i)
      return home(x + Math.sin(a) * r, y + Math.cos(a) * r, dir + dice(m + k + 2, i) * 6.3)
    })
  return [
    { kind: 'boar', m, z: null, homes: round(2, 1.6, 2.6, 0) },
    { kind: 'piglet', m, z: null, homes: round(6, 0.8, 4.4, 10) },
  ]
}

function aloft(path: RoadPath, kind: 'macaw' | 'frigate', m: number, off: number, up: number): Herd {
  const [x, y, dir] = beside(path, m, off)
  return { kind, m, z: tenth(pathAt(path, m).z + up), homes: [home(x, y, dir)] }
}

/** Dolphins off the shore, out where it's deep enough. */
function dolphins(path: RoadPath, land: Land, m: number): Herd {
  const side = seaward(path, m)
  let off = 40
  while (off < 420 && land.height(...(beside(path, m, side * off).slice(0, 2) as [number, number]), 1) > -0.5) off += 5
  const [x, y, dir] = beside(path, m, side * (off + POD_M))
  return { kind: 'dolphin', m, z: 0, homes: [home(x, y, dir)] }
}

/**
 * Where nothing tall may stand, so what's down on the beach or out at sea is in view: a window from the road, opening
 * as it goes, for each herd there. Middle and reach, metres.
 */
function windows(path: RoadPath, herds: readonly Herd[]): (readonly [x: number, y: number, reach: number])[] {
  // a family of boars is seen from a little way back
  const boarsAt = herds
    .filter((h) => h.kind === 'boar')
    .flatMap(({ m, homes }) => {
      const [x, y] = homes[0]!
      const p = pathAt(path, m)
      const side = Math.cos(p.heading) * (x - p.x) - Math.sin(p.heading) * (y - p.y) > 0 ? 1 : -1
      return [-20, -13].map((back) => [...beside(path, m + back, side * 8).slice(0, 2).map(tenth), 7] as unknown as readonly [number, number, number])
    })
  const views = herds
    .filter((h) => h.kind === 'dolphin' || h.kind === 'turtle')
    .flatMap(({ m, homes }) => {
      const side = seaward(path, m)
      // from where the rider first looks out to it
      const far = Math.min(150, Math.max(...homes.map(([x, y]) => Math.hypot(x - pathAt(path, m).x, y - pathAt(path, m).y))))
      return [-94, -70, -46, -22, 4].flatMap((back) =>
        [14, 34, 58, 86, 116].filter((off) => off < far).map((off) => {
          const [x, y] = beside(path, m + back + off * 0.35, side * off)
          return [tenth(x), tenth(y), 15 + off * 0.12] as const
        }),
      )
    })
    .map(([x, y, r]) => [x, y, tenth(r)] as const)
  return [...boarsAt, ...views]
}

export function findWindows(land: Land, path: RoadPath): (readonly [x: number, y: number, reach: number])[] {
  return windows(path, findHerds(land, path))
}

export function findHerds(land: Land, path: RoadPath): Herd[] {
  return [
    ...[750, 3_000].map((m) => dolphins(path, land, m)),
    aloft(path, 'frigate', 900, 60 * seaward(path, 900), 26),
    ...[1_750, 2_450, 3_150, 3_900].map((m) => crabs(path, land, m)),
    ...[34_700, 35_520, 36_280].map((m) => dolphins(path, land, m)),
    ...[7_900, 8_750, 9_700, 10_350, 11_500, 12_250, 13_200, 14_600].map((m) => aloft(path, 'macaw', m, 0, 4.4)),
    ...[7_350, 8_350, 10_600, 15_700].flatMap((m) => boars(path, land, m)),
    aloft(path, 'frigate', 19_900, -70, 24),
    ...[28_900, 29_600, 30_250, 30_900].map((m) => iguanas(path, land, m)),
    ...[34_920, 35_480, 36_200].map((m) => turtles(path, land, m)),
  ].map((h) => ({ ...h, m: (h.m + path.lapM) % path.lapM })).sort((a, b) => a.m - b.m)
}

/** One animal at one moment. */
export interface Pose {
  x: number
  y: number
  /** Over the ground, or over the herd's own height for those that have one. */
  up: number
  /** Which way it faces, radians clockwise from north; nose up; rolled to its right. */
  dir: number
  pitch: number
  roll: number
  /** For what moves on it: where in its stride or stroke it is, radians, and how much it's at it, 0 to 1. */
  phase: number
  going: number
}

/** How wide a pod's round is. */
const POD_M = 24

const { sin, cos, PI } = Math

/** Where the `i`th of a herd is at `t` seconds. `o` is written to and handed back. */
export function poseOf(kind: BeastKind, [hx, hy, dir]: Home, i: number, t: number, o: Pose): Pose {
  // of its own, for one at the same home as others as much as for one with its own
  const k = dice(Math.round(hx * 10) + i * 17, Math.round(hy * 10) + i * 5)
  const k2 = dice(Math.round(hy * 10) + i * 29, Math.round(hx * 10) - i * 3)
  o.x = hx
  o.y = hy
  o.dir = dir
  o.up = o.pitch = o.roll = o.phase = o.going = 0
  if (kind === 'crab') {
    // a dash sideways, a rest, and back again
    const T = 5 + 4 * k
    const u = ((t / T + k2) % 1) * 2
    const go = (v: number) => smooth(0.25, 0.75, v)
    const along = (u < 1 ? go(u) : 1 - go(u - 1)) * (0.8 + 1.3 * k2)
    const v = u % 1
    o.going = smooth(0.2, 0.3, v) * (1 - smooth(0.7, 0.8, v))
    o.x += cos(dir) * along
    o.y -= sin(dir) * along
    o.phase = t * 21 + k * 6
  } else if (kind === 'turtle') {
    // a few heaves of its flippers, then a long breather
    const u = (t / (9 + 5 * k) + k2) % 1
    o.going = smooth(0.05, 0.15, u) * (1 - smooth(0.5, 0.62, u))
    o.phase = t * 2.4 + k * 6
    const s = 0.11 * sin(o.phase) * o.going
    o.x += sin(dir) * s
    o.y += cos(dir) * s
    o.up = 0.05 * Math.max(0, cos(o.phase)) * o.going
    o.pitch = o.up * 0.9
  } else if (kind === 'iguana') {
    // lying still but for its head, and its tail now and then
    const u = (t / (7 + 6 * k) + k2) % 1
    o.going = smooth(0.1, 0.16, u) * (1 - smooth(0.34, 0.42, u))
    o.phase = t * 5.5
  } else if (kind === 'boar' || kind === 'piglet') {
    // round in a small ring, stopping to root
    const small = kind === 'piglet'
    const r = small ? 0.9 + 0.7 * k : 0.8 + 0.5 * k
    const T = small ? 9 + 5 * k2 : 34 + 12 * k2
    const turns = t / T + k
    const u = turns % 1
    // two walks and two stops a round
    const half = (u * 2) % 1
    const at = (Math.floor(turns) + (Math.floor(u * 2) + smooth(0.08, 0.72, half)) / 2) * 2 * PI * (k2 > 0.5 ? 1 : -1)
    o.going = smooth(0.08, 0.2, half) * (1 - smooth(0.6, 0.72, half))
    o.x += sin(at) * r
    o.y += cos(at) * r
    o.dir = at + (k2 > 0.5 ? PI / 2 : -PI / 2)
    o.phase = t * (small ? 15 : 6.5) + k * 6
  } else if (kind === 'macaw') {
    // a long loop over the road and back through the trees' tops, strung out behind each other
    // two parties of them, at either end of it
    const a = (t * 7) / 25 - (i >> 1) * 0.16 - k * 0.05 + (i & 1) * PI + hx
    const [ea, eb] = [32, 10]
    const e = sin(a) * ea + (k - 0.5) * 3
    const n = cos(a) * eb + (k2 - 0.5) * 6
    o.x += sin(dir) * e + cos(dir) * n
    o.y += cos(dir) * e - sin(dir) * n
    const de = cos(a) * ea
    const dn = -sin(a) * eb
    o.dir = Math.atan2(sin(dir) * de + cos(dir) * dn, cos(dir) * de - sin(dir) * dn)
    // up over the crowns either side, and low across the road
    o.up = 3 * smooth(3, 9, Math.abs(n)) + (k2 - 0.5) * 3 + sin(t * 1.3 + k * 6) * 0.4
    o.roll = 0.25 + 0.35 * Math.abs(sin(a)) ** 3
    o.phase = t * (17 + 3 * k) + k * 6
    o.going = 0.35 + 0.65 * smooth(-0.5, 0.1, sin(t * 0.8 + k * 6.3))
  } else if (kind === 'frigate') {
    // round and round on the warm air, hardly a wingbeat
    const r = 34 + 62 * k
    const a = (t * 7.5) / r + k2 * 6.3
    o.x += sin(a) * r
    o.y += cos(a) * r
    o.dir = a + PI / 2
    o.up = 32 * k2 + 5 * sin(t * 0.11 + k * 6)
    o.roll = 0.3 + 0.12 * sin(t * 0.4 + k * 9)
    o.phase = t * 5.5 + k * 6
    o.going = smooth(0.8, 0.95, sin(t * 0.33 + k2 * 6.3))
  } else {
    // a round off the shore, up and over in twos and threes
    const a = (t * 5.4) / POD_M - Math.floor(i / 2) * 0.12 - (i % 2) * 0.035
    const r = POD_M + (i % 2) * 2.4 + (k - 0.5) * 5
    o.x += sin(a) * r
    o.y += cos(a) * r
    o.dir = a + PI / 2
    const leap = t * 1.5 + k * 1.1 + Math.floor(i / 2) * 2
    o.up = sin(leap) * 2.3 - 0.9
    o.pitch = cos(leap) * 0.62
    o.phase = leap
    o.going = 1
  }
  return o
}
