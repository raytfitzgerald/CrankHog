// Bristlefern Coast: a rainforest of giant mossy trees that ends at cliffs
// over a cold sea. Its light, what covers it and what grows on it; its shape
// is in bristlefern-shape.ts.
import { HERDS, standsAt } from './bristlefern-herds'
import { CASTLE, riverNear, shape, spans } from './bristlefern-shape'
import type { Country, CountryLook } from './countries'
import type { Land } from './land'
import { clamp, noise, pick, smooth } from './noise'
import type { Grower, Scatter } from './plants'
import { sunAt } from './shade'

const DAY: CountryLook = {
  sunAz: 228,
  sunEl: 31,
  sun: '#ffe9c8',
  sunPower: 3.9,
  sky: '#b4cfe6',
  ground: '#5d6a4c',
  skyPower: 1.85,
  top: '#3c6f9e',
  mid: '#8fb2c8',
  horizon: '#dde4e2',
  haze: '#b4c3c8',
  hazeSun: '#fff0d8',
  hazeM: 3_700,
  cirrus: 1,
  exposure: 0.95,
  // no snow, no tundra and no larches
  snowM: 9_000,
  grass: ['#4b5c28', '#7d8440'],
  shrubs: ['#33501f', '#48602a', '#6c7434'],
  tundra: 0,
  golden: 0,
}

/** The four numbers of the cover picture: forest, how far inland (4 m a step), bare rock and the sea bed's depth (0.1 m a step from 5 m above the water). */
export const BED_TOP_M = 5
export const BED_STEP_M = 0.1
export const INLAND_STEP_M = 4

const SEA_CELLS = 512
const seas = new WeakMap<Land, Float32Array>()

/** Metres to the sea from every cell, worked out once for a land. */
function seaField(land: Land): Float32Array {
  const known = seas.get(land)
  if (known) return known
  const n = SEA_CELLS
  const cell = land.country.boxM / n
  const out = new Float32Array(n * n)
  for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) out[b * n + a] = land.fileHeight((a + 0.5) * cell - land.country.boxM / 2, (b + 0.5) * cell - land.country.boxM / 2) < 0.5 ? 0 : 1e6
  const near = (k: number, a: number, b: number, d: number) => {
    if (a >= 0 && b >= 0 && a < n && b < n) out[k] = Math.min(out[k]!, out[b * n + a]! + d)
  }
  for (const dir of [1, -1]) {
    for (let q = 0; q < n * n; q++) {
      const k = dir > 0 ? q : n * n - 1 - q
      const a = k % n
      const b = (k - a) / n
      near(k, a - dir, b, cell)
      near(k, a, b - dir, cell)
      near(k, a - dir, b - dir, cell * Math.SQRT2)
      near(k, a + dir, b - dir, cell * Math.SQRT2)
    }
  }
  seas.set(land, out)
  return out
}

/** Metres to the sea. */
export function inland(land: Land, x: number, y: number): number {
  const field = seaField(land)
  const n = SEA_CELLS
  const fx = clamp(((x + land.country.boxM / 2) / land.country.boxM) * n - 0.5, 0, n - 1.001)
  const fy = clamp(((y + land.country.boxM / 2) / land.country.boxM) * n - 0.5, 0, n - 1.001)
  const i = Math.floor(fx)
  const j = Math.floor(fy)
  const u = fx - i
  const v = fy - j
  const k = j * n + i
  return (field[k]! * (1 - u) + field[k + 1]! * u) * (1 - v) + (field[k + n]! * (1 - u) + field[k + n + 1]! * u) * v
}

/** Nothing tall grows here: middle, reach. The sights, and what the rider sees them across. */
const CLEARINGS: readonly (readonly [number, number, number])[] = [
  [-3760, -3300, 190], [-3780, -3560, 330], [-4050, 620, 260], [3900, 1700, 235], [-3850, 1130, 330], [1550, 5300, 150], [-2850, 4860, 70], [-3650, 950, 200],
]

/** The old city's two gates, on the road. */
export const CITY_IN = { x: -3167.8, y: -2399.7, heading: -2.4 }
export const CITY_OUT = { x: -3748, y: -3182.6 }

/** Inside the old city, 0 to 1. */
export function cityAt(x: number, y: number): number {
  if (y > -2250 || y < -3330 || x < -4000 || x > -2850) return 0
  const along = (x - CITY_IN.x) * Math.sin(CITY_IN.heading) + (y - CITY_IN.y) * Math.cos(CITY_IN.heading)
  const across = x - (CITY_IN.x + (CITY_OUT.x - CITY_IN.x) * clamp((CITY_IN.y - y) / (CITY_IN.y - CITY_OUT.y)))
  return smooth(-4, 2, along) * smooth(-3172, -3164, y) * smooth(262, 235, across)
}
/** Between the houses on the city's street, 0 to 1, from a little before its first gate to a little past its last. */
export function narrow(x: number, y: number): number {
  if (y > -2250 || y < -3230 || x < -4000 || x > -2850) return 0
  const along = (x - CITY_IN.x) * Math.sin(CITY_IN.heading) + (y - CITY_IN.y) * Math.cos(CITY_IN.heading)
  return smooth(-36, -8, along) * smooth(CITY_OUT.y - 34, CITY_OUT.y - 6, y)
}
/** Where buildings stand, so nothing grows. */
export function builtOn(x: number, y: number): boolean {
  const X = x - CASTLE.x
  const Y = y - CASTLE.y
  return Math.max(Math.abs(X + 72) - 170, Math.abs(Y) - 116) < 0 || Math.max(Math.abs(X - 6) - 80, Math.abs(Y - 45) - 275) < 0 || cityAt(x, y) > 0
}

/** How thick the forest is, 0 to 1. */
function forest(land: Land, x: number, y: number, z: number): number {
  if (z < 3) return 0
  let open = 1
  for (const [cx, cy, r] of CLEARINGS) open = Math.min(open, smooth(r * 0.65, r, Math.hypot(x - cx, y - cy)))
  if (open <= 0 || builtOn(x, y)) return 0
  const clump = noise(x / 70 + 3, y / 70) * 0.6 + noise(x / 24, y / 24) * 0.4
  const deep = smooth(110, 340, inland(land, x, y) + (noise(x / 130, y / 130) - 0.5) * 200)
  const ridge = smooth(395, 360, z + (noise(x / 90, y / 90) - 0.5) * 40) * 0.9 + 0.1
  return smooth(0.7 - 0.58 * deep, 0.86 - 0.58 * deep, clump) * ridge * open
}

const STANDING = HERDS.map((h) => ({ x: h.at.x, y: h.at.y, all: h.stand.map((s) => standsAt(h, s)) }))

/** How far off the nearest animal stands, m: the grass is cropped round them, and nothing grows through one. */
function fromHerd(x: number, y: number): number {
  let d = Infinity
  for (const h of STANDING) {
    if (Math.abs(h.x - x) > 130 || Math.abs(h.y - y) > 130) continue
    for (const s of h.all) d = Math.min(d, Math.hypot(s.x - x, s.y - y))
  }
  return d
}

function steepness(land: Land, x: number, y: number): number {
  return Math.hypot(land.fileHeight(x + 8, y) - land.fileHeight(x - 8, y), land.fileHeight(x, y + 8) - land.fileHeight(x, y - 8)) / 16
}

function cover(x: number, y: number, z: number, land: Land): readonly [number, number, number, number] {
  const bed = clamp((BED_TOP_M - z) / BED_STEP_M, 0, 255)
  if (z < -1) return [0, 0, 0, bed]
  return [forest(land, x, y, z) * 255, clamp(inland(land, x, y) / INLAND_STEP_M, 0, 255), smooth(0.45, 1, steepness(land, x, y)) * 255, bed]
}

export type CoastPlant = 'tree' | 'snag' | 'log' | 'bigfern' | 'fern' | 'heath' | 'boulder' | 'stone' | 'grass'

const COAST_SCATTER: Readonly<Record<CoastPlant, Scatter>> = {
  tree: { chunkM: 128, stepM: 10, reachM: 1500, seed: 11 },
  snag: { chunkM: 128, stepM: 42, reachM: 420, seed: 19 },
  log: { chunkM: 64, stepM: 17, reachM: 120, seed: 23 },
  bigfern: { chunkM: 32, stepM: 3, reachM: 110, seed: 81 },
  fern: { chunkM: 32, stepM: 1.35, reachM: 46, seed: 83 },
  heath: { chunkM: 32, stepM: 2.1, reachM: 90, seed: 87 },
  boulder: { chunkM: 128, stepM: 7, reachM: 380, seed: 43 },
  stone: { chunkM: 32, stepM: 1.6, reachM: 55, seed: 41 },
  grass: { chunkM: 16, stepM: 0.38, reachM: 52, seed: 61 },
}

/** Room kept between a plant and the middle of the road, m. */
const ROOM: Readonly<Record<CoastPlant, number>> = { tree: 6.6, snag: 9, log: 9, bigfern: 4.5, fern: 3.5, heath: 4.2, boulder: 3.8, stone: 3.3, grass: 2.85 }

/** Half a fallen trunk's length and how thick it is, fern tips and all, at size 1. */
const TRUNK = { halfM: 7.6, roundM: 1.15 }
/** Ways a trunk is tried before there's no room for one, each a golden angle on from the last. */
const TRUNK_TURNS = 5
/** How far a bush and a fern's fronds reach out at size 1. */
const BUSH_M = 0.8
const FROND_M = 1.2
/** The road's edge and a little more: nothing leans in past it, m from its middle. */
export const ROADSIDE_M = 2.8

/** A turn that keeps a fallen trunk clear of the road, the river and the walls all along it, or null where there's none. */
function lies(land: Land, x: number, y: number, turn: number, size: number): number | null {
  for (let k = 0; k < TRUNK_TURNS; k++) {
    const a = turn + k * 2.4
    let clear = true
    // it lies as the shader turns it: along (cos, sin), east and north
    for (let t = -1; t <= 1 && clear; t += 0.125) {
      const px = x + Math.cos(a) * TRUNK.halfM * size * t
      const py = y + Math.sin(a) * TRUNK.halfM * size * t
      clear = land.roadNear(px, py).d > ROADSIDE_M + TRUNK.roundM * size && !builtOn(px, py) && (riverNear(px, py)?.d ?? Infinity) > 9 && fromHerd(px, py) > 2.4
    }
    if (clear) return a
  }
  return null
}

/** The leaves' colours: moss, sea and yellow-greens. */
const GREENS: readonly (readonly [number, number, number])[] = [[1, 1, 1], [0.82, 0.95, 0.88], [1.12, 1.08, 0.72], [0.9, 1.04, 0.74]]

const COURT_TREE = { x: CASTLE.x - 24, y: CASTLE.y - 24 }

function growAll(kind: CoastPlant, i: number, j: number, land: Land, shade: Parameters<Grower['plant']>[4]): Float32Array<ArrayBuffer> {
  const { chunkM, stepM, seed } = COAST_SCATTER[kind]
  const out: number[] = []
  const boxM = land.country.boxM
  // the old tree in Fernhallow's inner court, the one thing that grows between its walls
  if (kind === 'tree' && Math.floor(COURT_TREE.x / chunkM) === i && Math.floor(COURT_TREE.y / chunkM) === j) {
    out.push(COURT_TREE.x, COURT_TREE.y, CASTLE.z - 0.3, 0.86, 2.2, 1.15, 1, 0.4, 0.95, 1, 0.78, 0)
  }
  // most squares off the coast are sea: nothing to try there
  let any = false
  for (let q = 0; q <= 4 && !any; q++) for (let r = 0; r <= 4 && !any; r++) any = land.fileHeight((i + q / 4) * chunkM, (j + r / 4) * chunkM) > -2
  if (!any) return new Float32Array(0)
  const a1 = Math.ceil(((i + 1) * chunkM) / stepM)
  const b1 = Math.ceil(((j + 1) * chunkM) / stepM)
  const rock = kind === 'boulder' || kind === 'stone'
  for (let a = Math.ceil((i * chunkM) / stepM); a < a1; a++) {
    for (let b = Math.ceil((j * chunkM) / stepM); b < b1; b++) {
      const x = (a + pick(a + seed, b)) * stepM
      const y = (b + pick(a, b + seed)) * stepM
      const r = (k: number) => pick(a * 7 + k * 31 + seed, b * 13 + k)
      const zf = land.fileHeight(x, y)
      if (zf < (rock ? -1.5 : 2.6)) continue
      const road = land.roadNear(x, y).d
      if (road < ROOM[kind] || builtOn(x, y)) continue
      const river = riverNear(x, y)
      if (river && river.d < (rock ? 5 : kind === 'tree' || kind === 'snag' || kind === 'log' ? 12 : 9)) continue
      const herd = fromHerd(x, y)
      if (herd < (kind === 'grass' ? 0 : kind === 'tree' || kind === 'log' || kind === 'boulder' ? 4 : 2.4)) continue
      const steep = steepness(land, x, y)
      const put = (z: number, size: number, wide: number, high: number, c: readonly [number, number, number], bright: number, tilt = 0, turn = r(7) * 6.3) => {
        const light = bright * (0.4 + 0.6 * sunAt(shade, boxM, x, y))
        out.push(x, y, z, size, turn, wide, high, r(12), c[0] * light, c[1] * light, c[2] * light, tilt)
      }
      if (rock) {
        const size = 0.16 + (kind === 'boulder' ? 2.6 : 0.8) * r(2) ** 4
        if ((kind === 'boulder' && size < 0.45) || road < 3.5 + size * 1.3 || steep > 0.9) continue
        const shore = smooth(6, 2, zf) * smooth(0.42, 0.62, noise(x / 37, y / 37))
        const wet = river ? 0.55 * smooth(26, 8, river.d) : 0
        const scree = smooth(0.4, 0.8, steep) * 0.5
        if (r(3) > (0.045 + shore + wet + scree) * smooth(0.25, 0.7, noise(x / 13, y / 13))) continue
        put(land.height(x, y, 2) - size * (0.25 + 0.3 * steep), size, 1, 0.65 + 0.45 * r(8), [1, 1, 1], 0.75 + 0.5 * r(9), r(6) * 0.7)
        continue
      }
      const wood = forest(land, x, y, zf)
      const sea = inland(land, x, y)
      const deep = smooth(110, 420, sea)
      const green = GREENS[Math.floor(r(11) * GREENS.length)]!
      if (kind === 'tree' || kind === 'snag' || kind === 'log') {
        if (steep > (kind === 'log' ? 0.45 : 1.25) || sea < 14) continue
        if (r(3) > wood * (kind === 'tree' ? 0.96 : kind === 'log' ? 0.34 : 0.2)) continue
        const old = r(4)
        // small by the sea, giants inland, a giant now and then right by the road
        const tall = kind === 'log' ? 0.7 + 0.8 * old : (15 + 13 * old) * (1 - deep) + (27 + 38 * old * old) * deep
        if (kind === 'tree' && road < 6.2 + tall * 0.034) continue
        const z = land.height(x, y, 1)
        if (kind === 'log') {
          const wide = 0.8 + 0.6 * r(8)
          const turn = lies(land, x, y, r(7) * 6.3, tall * wide)
          if (turn !== null) put(land.height(x, y, 2), tall, wide, 1, [1, 1, 1], 0.8 + 0.4 * r(9), 0, turn)
        } else put(z - 0.3, tall / 40, (0.9 + 0.35 * r(8)) * (1 + 0.35 * (1 - deep)), 1, green, 0.72 + 0.5 * r(9))
        continue
      }
      if (kind === 'grass') {
        if (steep > 0.75 || r(6) > smooth(3, 6, zf) * (1 - 0.86 * wood) * smooth(0.12, 0.42, noise(x / 5, y / 5) + 0.15)) continue
        const t = noise(x / 7, y / 7)
        const size = (0.2 + 0.34 * r(5)) * (road < 4.4 ? 0.55 : 1) * (0.3 + 0.7 * smooth(1.5, 5, herd)) * (0.55 + 1 * noise(x / 4, y / 4)) * (1 - 0.4 * wood)
        put(land.height(x, y, 2) - 0.02, size, 1.2, 1, [0.15 + 0.32 * t, 0.125 + 0.16 * t, 0.045 + 0.075 * t], 0.8 + 0.8 * r(8))
        continue
      }
      if (kind === 'heath') {
        if (steep > 0.8 || r(3) > (1 - wood) * 0.9 * smooth(3, 9, zf) * smooth(0.45, 0.6, noise(x / 17 + 40, y / 17)) * (1 - smooth(500, 900, sea) * 0.7)) continue
        // gorse in yellow, heather here and there in a dusty violet
        const gorse = noise(x / 41, y / 41 + 9) > 0.5
        // none along the cliffs, where it would hide the sea
        if (gorse && sea < 60 && r(10) > smooth(25, 60, sea) * 0.5) continue
        if (!gorse && r(10) > 0.4) continue
        const size = gorse ? 1.2 + 1.3 * r(4) : 0.6 + 0.5 * r(4)
        const wide = 1.1 + 0.3 * r(8)
        if (road < ROADSIDE_M + BUSH_M * size * wide) continue
        put(land.height(x, y, 2) - 0.06, size, wide, 1, gorse ? [1, 0.92, 0.42] : [0.27, 0.28, 2.6], 0.75 + 0.5 * r(9))
        continue
      }
      // ferns: thick under the trees, a few in the open
      if (steep > 1.5) continue
      const share = (0.1 + 0.9 * wood) * (kind === 'bigfern' ? 0.6 : 0.85) * smooth(3, 9, zf)
      if (r(3) > share * smooth(0.22, 0.55, noise(x / 9 + seed, y / 9))) continue
      const size = (kind === 'bigfern' ? 1.3 : 0.6) * (0.7 + 0.7 * r(4))
      if (road < ROADSIDE_M + FROND_M * size) continue
      put(land.height(x, y, 2) - 0.05, size, 1, 1, green, 0.72 + 0.6 * r(9))
    }
  }
  return new Float32Array(out)
}

export const BRISTLEFERN: Country = {
  courseId: 'bristlefern-coast',
  lat: -34.25,
  lon: -136.6,
  boxM: 17_000,
  cells: 3072,
  lakes: [],
  shape,
  cover,
  spans,
  narrow,
  grows: { scatter: COAST_SCATTER, plant: (kind, i, j, land, shade) => growAll(kind as CoastPlant, i, j, land, shade) },
  // the height file has the road's own bed, so its cliffs aren't filled in beside it
  vergeM: 12,
  lipM: 60,
  hazeBaseM: 60,
  look: DAY,
  golden: {
    ...DAY,
    sunAz: 252,
    sunEl: 10,
    sun: '#ffb56c',
    sunPower: 4.4,
    sky: '#9fb0d2',
    ground: '#5c5044',
    skyPower: 1.6,
    top: '#3b5b8c',
    mid: '#93a2bb',
    horizon: '#ffd3a0',
    haze: '#a79fae',
    hazeSun: '#ffc890',
    hazeM: 7_000,
    exposure: 0.98,
  },
  sunrise: {
    ...DAY,
    sunAz: 98,
    sunEl: 6,
    sun: '#ffb068',
    sunPower: 6.4,
    sky: '#a4bbdc',
    ground: '#66614f',
    skyPower: 2.3,
    top: '#3a68a8',
    mid: '#8caace',
    horizon: '#ffcb88',
    haze: '#9aa6b8',
    hazeSun: '#ffc284',
    hazeM: 7_000,
    low: { far: '#e6bd96', cloud: '#ffae60', cloudShade: '#7f8aa8', deep: '#ff9848', softM: 40 },
  },
  sunset: {
    ...DAY,
    sunAz: 258,
    sunEl: 5,
    sun: '#ff9c48',
    sunPower: 7,
    sky: '#8a9cc0',
    ground: '#574b40',
    skyPower: 2.2,
    top: '#22406e',
    mid: '#607c9e',
    horizon: '#ff9f50',
    haze: '#7a8498',
    hazeSun: '#ffa65a',
    hazeM: 7_500,
    low: { far: '#cfa27c', cloud: '#ff9440', cloudShade: '#4b5a76', deep: '#ff8636', softM: 40 },
  },
}
