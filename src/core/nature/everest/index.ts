import type { Country, CountryLook } from '../countries'
import { crags, type Land } from '../land'
import { clamp, noise, pick, smooth } from '../noise'
import { LEDGE_EDGE_M, ledgesNear, type Ledge } from './blocks'
import { gapsOf, ICE_HIGH_M, ICE_LOW_M } from './sites'

// Everest as it is: the one country that isn't made up. Its middle is where it
// really is on the globe, its heights come from public elevation, and the route
// is the South Col's. What's too small for a height file is worked out here:
// the icefall's broken blocks, the cracks in the glacier, and the crags.

export * from './sites'

/** Cells across the picture of snow and rock that follows the heights in its file, 0 to 31 to a cell. */
const SNOW_CELLS = 1024
export const SNOW_MOST = 31

const MORNING: CountryLook = {
  // round to the south-west, where it lights the faces the way goes up
  sunAz: 212,
  sunEl: 43,
  sun: '#fff1dc',
  sunPower: 4.7,
  sky: '#86aee8',
  ground: '#aab4c4',
  skyPower: 1.75,
  top: '#07265f',
  mid: '#2460b0',
  horizon: '#b9d3ec',
  haze: '#8fb3de',
  hazeSun: '#eef0ee',
  hazeM: 62_000,
  cirrus: 0.28,
  exposure: 0.86,
  snowM: 5_300,
  grass: ['#77716a', '#8f8980'],
  shrubs: ['#77716a', '#77716a', '#77716a'],
  tundra: 0,
  golden: 0,
}

/** The afternoon's end, before the sun's on the horizon. */
const LATE: CountryLook = {
  ...MORNING,
  sunAz: 262,
  sunEl: 11,
  sun: '#ffc283',
  sunPower: 5.2,
  sky: '#8fa6dc',
  ground: '#a2a6b8',
  skyPower: 1.8,
  top: '#0c2a66',
  mid: '#3a69b2',
  horizon: '#f2cfa6',
  haze: '#98aad0',
  hazeSun: '#ffd3a2',
  cirrus: 0.6,
}

const SUNRISE: CountryLook = {
  ...MORNING,
  sunAz: 112,
  sunEl: 7,
  sun: '#ffa64e',
  sunPower: 7.4,
  sky: '#a4b6ea',
  ground: '#9aa0b4',
  skyPower: 2.3,
  top: '#12408f',
  mid: '#6c97d8',
  horizon: '#ffc272',
  haze: '#8ea2d2',
  hazeSun: '#ffb870',
  cirrus: 0.9,
  low: { far: '#eab68c', cloud: '#ff9c54', cloudShade: '#7c86c0', deep: '#ff8a40', softM: 90 },
}

const SUNSET: CountryLook = {
  ...MORNING,
  sunAz: 256,
  sunEl: 6,
  sun: '#ff9438',
  sunPower: 7.8,
  sky: '#a2a8da',
  ground: '#8e8ea4',
  skyPower: 2.2,
  top: '#102668',
  mid: '#4a63b0',
  horizon: '#ff9034',
  haze: '#7c84bc',
  hazeSun: '#ff964e',
  cirrus: 0.9,
  low: { far: '#dc9c7c', cloud: '#ff7c2c', cloudShade: '#4e5494', deep: '#ff7628', softM: 90 },
}

/** A crack's depth under the ice beside it at a place, m, 0 off it: straight enough to lay a ladder over, ragged enough to be a crack. */
export function crackAt(land: Pick<Land, 'road'>, x: number, y: number): number {
  let deep = 0
  for (const g of gapsOf(land.road)) {
    const dx = x - g.x
    const dy = y - g.y
    if (Math.abs(dx) > g.reach + 8 || Math.abs(dy) > g.reach + 8) continue
    const side = dx * g.fy - dy * g.fx
    if (Math.abs(side) > g.reach) continue
    const bend = smooth(3, 26, Math.abs(side)) * (noise(side / 17 + g.m, 4.5) - 0.5) * 16 + smooth(2, 8, Math.abs(side)) * (noise(side / 3.1, g.m) - 0.5) * 1.5
    const off = Math.abs(dx * g.fx + dy * g.fy + bend)
    const half = (g.wide / 2) * (1 - smooth(0.55, 1, Math.abs(side) / g.reach))
    deep = Math.max(deep, g.deep * smooth(half + 0.35, half - 0.45, off))
  }
  return deep
}

/** Broken ice: every place belongs to a block of its own, tilted and up or down from its neighbours, with a step between. */
function brokenIce(x: number, y: number, size: number, seed: number): number {
  const fx = x / size
  const fy = y / size
  const i0 = Math.floor(fx)
  const j0 = Math.floor(fy)
  let best = 9
  let second = 9
  let bi = 0
  let bj = 0
  let bx = 0
  let by = 0
  for (let j = j0 - 1; j <= j0 + 1; j++) {
    for (let i = i0 - 1; i <= i0 + 1; i++) {
      const px = i + 0.15 + 0.7 * pick(i + seed, j)
      const py = j + 0.15 + 0.7 * pick(i, j + seed)
      const d = Math.max(Math.abs(fx - px), Math.abs(fy - py)) * 0.6 + Math.hypot(fx - px, fy - py) * 0.4
      if (d < best) {
        second = best
        best = d
        bi = i
        bj = j
        bx = px
        by = py
      } else if (d < second) second = d
    }
  }
  const up = pick(bi * 3 + seed, bj * 7)
  const tilt = (pick(bi + 11, bj + seed) - 0.5) * (fx - bx) + (pick(bi + seed, bj + 23) - 0.5) * (fy - by)
  // a dark seam between blocks
  return size * (0.62 * (up - 0.35) + 0.5 * tilt - 0.34 * smooth(0.1, 0.0, second - best))
}

/** How much of a place is the icefall, by how high the route is beside it and how far off it is. */
export const icefallAt = (road: { d: number; z: number }, x: number, y: number): number =>
  smooth(ICE_LOW_M - 12, ICE_LOW_M + 30, road.z) * smooth(ICE_HIGH_M + 30, ICE_HIGH_M - 10, road.z) * smooth(520, 330, road.d + (noise(x / 60, y / 60) - 0.5) * 160)

/** The rubble on the ice that Base Camp stands on. */
export const moraineAt = (road: { d: number; z: number }): number => smooth(ICE_LOW_M + 14, ICE_LOW_M - 22, road.z) * smooth(620, 380, road.d)

const within = (from: number, to: number, z: number): number => smooth(from - 12, from + 12, z) * smooth(to + 12, to - 12, z)

function shape(x: number, y: number, z: number, near: boolean, land: Land): number {
  const gx = (land.fileHeight(x + 14, y) - land.fileHeight(x - 14, y)) / 28
  const gy = (land.fileHeight(x, y + 14) - land.fileHeight(x, y - 14)) / 28
  const slope = Math.hypot(gx, gy)
  const road = land.roadNear(x, y)
  const ice = icefallAt(road, x, y)
  // crags on everything steep that isn't the glacier
  const rough = smooth(0.6, 1.25, slope) * (1 - ice) * (0.12 + 0.88 * smooth(15, 110, road.d))
  if (rough > 0.01) z += rough * crags(x, y, 1, near ? 9 : 6) * 1.15
  // wind-packed snow
  z += (noise(x / 41, y / 41) - 0.5) * 4 * (1 - rough) * (1 - ice) + (noise(x / 9 + y / 31, y / 13) - 0.5) * 0.7
  if (near) z += (noise(x / 2.3, y / 3.1) - 0.5) * 0.16
  const stones = moraineAt(road) * smooth(1, 9, road.d)
  if (stones > 0.01) z += stones * ((noise(x / 27, y / 27) - 0.5) * 13 + (noise(x / 8.1, y / 8.1) - 0.5) * 3.4 + (near ? (noise(x / 2.1, y / 2.1) - 0.5) * 1.1 : 0))
  if (ice > 0.01) {
    const wild = ice * smooth(3, 24, road.d)
    z += wild * (brokenIce(x, y, 31, 5) + brokenIce(x + 7, y, 11.5, 9)) + ice * smooth(1, 7, road.d) * brokenIce(x, y, 4.1, 3) * 0.55
  } else {
    // long cracks across the valley glacier, clear of the way up
    const flat = smooth(0.32, 0.16, slope) * smooth(5_980, 6_060, z) * smooth(6_600, 6_500, z)
    const off = smooth(14, 40, road.d)
    if (flat * off > 0.01) {
      const u = (x + (noise(x / 120, y / 120) - 0.5) * 120 + (noise(y / 23, 3) - 0.5) * 9) / 74
      const k = Math.floor(u)
      const open = smooth(0.52, 0.72, noise(k * 7.7, y / 190 + k * 3))
      const gap = Math.abs(u - k - 0.5) * 74
      z -= flat * off * 15 * smooth(open * 3.6 + 0.5, open * 3.6 - 0.8, gap) * smooth(0, 0.2, open)
    }
  }
  // Base Camp is on the glacier, clear of the slope beside it
  const camp = moraineAt(road) * smooth(95, 22, road.d)
  if (camp > 0.01) z += (road.z + (z - road.z) * 0.12 - z) * camp
  // the last ridge is an edge with a long way down on both sides
  const edge = smooth(8_690, 8_742, road.z) * smooth(260, 90, road.d)
  if (edge > 0.01) {
    const wall = road.z - Math.max(0, road.d - 2.6) * (1.02 + 0.25 * (noise(x / 37, y / 37) - 0.5)) + (near ? (noise(x / 5.3, y / 5.3) - 0.5) * 1.6 * smooth(4, 12, road.d) : 0)
    if (z > wall) z += (wall - z) * edge
  }
  return z - crackAt(land, x, y)
}

/** How high each ledge is, once it's been looked at. */
const levels = new WeakMap<Ledge, number>()
let looking = false

/** The ledge a place is on, and how much of its height is the ledge's. */
function ledgeAt(land: Land, x: number, y: number): { z: number; much: number } | null {
  if (looking) return null
  for (const l of ledgesNear(land.road, x, y)) {
    const much = smooth(l.r + LEDGE_EDGE_M, l.r, Math.hypot(x - l.x, y - l.y)) * smooth(0.7, 1.9, land.roadNear(x, y).d)
    if (much <= 0) continue
    let z = l.z ?? levels.get(l)
    if (z === undefined) {
      // the slope as it is without one
      looking = true
      try {
        z = land.height(l.x, l.y, 2)
      } finally {
        looking = false
      }
      levels.set(l, z)
    }
    return { z, much }
  }
  return null
}

export const EVEREST: Country = {
  courseId: 'everest',
  // scripts/nature/everest.py
  lat: 28.0035,
  lon: 86.892,
  boxM: 40_000,
  cells: 4096,
  lakes: [],
  hazeBaseM: 4_200,
  vergeM: 16,
  seenM: 230_000,
  trodM: 0.8,
  onFoot: true,
  softM: 44,
  look: MORNING,
  golden: { ...MORNING, sunAz: 112, sunEl: 12, sun: '#ffbd7c', sunPower: 4.6, top: '#143168', mid: '#6f84b4', horizon: '#ffd09a', haze: '#9aa6cc', hazeSun: '#ffcb98', skyPower: 1.5, cirrus: 0.8 },
  sunrise: SUNRISE,
  sunset: SUNSET,
  // round from the south-east to the west over a day on the mountain
  moving: {
    day: [[0, { ...MORNING, sunAz: 190, sunEl: 47 }], [6_000, MORNING], [12_700, { ...MORNING, sunAz: 228, sunEl: 33, sun: '#ffeaca' }], [25_400, LATE]],
    sunrise: [[0, SUNRISE], [6_500, { ...MORNING, sunAz: 158, sunEl: 36 }], [12_700, { ...MORNING, sunAz: 196, sunEl: 46 }], [25_400, { ...MORNING, sunAz: 236, sunEl: 29, sun: '#ffe6c2' }]],
    sunset: [[0, { ...SUNSET, sunAz: 236, sunEl: 17, sun: '#ffb56a', sunPower: 6.2 }], [12_700, SUNSET], [25_400, { ...SUNSET, sunAz: 264, sunEl: 5 }]],
  },
  shape: (x, y, z, near, land) => {
    const ground = shape(x, y, z, near, land)
    const l = ledgeAt(land, x, y)
    return l ? l.z + (ground - l.z) * (1 - l.much) : ground
  },
  cuts: (x, y, land) => Math.max(smooth(0.2, 1.2, crackAt(land, x, y)), ledgeAt(land, x, y)?.much ?? 0),
  unpack: unpackSnow,
  cover: (x, y, z, land) => {
    const road = land.roadNear(x, y)
    const i = clamp(Math.floor((x / EVEREST.boxM + 0.5) * SNOW_CELLS), 0, SNOW_CELLS - 1)
    const j = clamp(Math.floor((y / EVEREST.boxM + 0.5) * SNOW_CELLS), 0, SNOW_CELLS - 1)
    // rock by the way, where climbers cross it: the Yellow Band, the Geneva Spur and the blown stones of the South Col
    const bare = smooth(95, 30, road.d) * Math.max(0.92 * within(7_585, 7_745, road.z), 0.8 * within(7_775, 7_885, road.z), 0.8 * within(7_893, 7_925, road.z))
    const bright = (1 - bare) * (land.extra ? (land.extra[j * SNOW_CELLS + i]! / SNOW_MOST) * 255 : 200)
    // glacier that flows: bare ice shows in its cracks and under its edges
    const flows = Math.max(icefallAt(road, x, y), smooth(6_650, 6_500, z) * smooth(5_300, 5_900, z) * smooth(900, 500, road.d))
    return [bright, flows * 255, icefallAt(road, x, y) * 255, moraineAt(road) * 255]
  },
}

/** The picture after the heights, each number its difference from what its neighbours say. */
export function unpackSnow(bytes: Uint8Array): Uint8Array {
  const n = SNOW_CELLS
  const out = new Uint8Array(n * n)
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const k = y * n + x
      const guess = (x > 0 ? out[k - 1]! : 0) + (y > 0 ? out[k - n]! : 0) - (x > 0 && y > 0 ? out[k - n - 1]! : 0)
      out[k] = (guess + bytes[k]!) & SNOW_MOST
    }
  }
  return out
}
