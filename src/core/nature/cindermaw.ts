// Cindermaw Island: a smoking volcano in a warm sea. Its light, what covers it
// and what grows on it; its shape is in cindermaw-shape.ts.
import { BOARS_M } from './cindermaw-herds'
import { PLACES } from './cindermaw-places'
import { broken, clamp, coast, EYE, FALLS, FALLS_AT, jungleAt, lavaAt, LAVA_LAKE, lavaRiver, polar, small, smooth } from './cindermaw-shape'
import type { Country, CountryLook } from './countries'
import type { Land } from './land'
import { noise, pick } from './noise'
import type { Grower, Scatter } from './plants'
import { sunAt } from './shade'

const DAY: CountryLook = {
  sunAz: 215,
  sunEl: 47,
  sun: '#fff3dc',
  sunPower: 4.4,
  sky: '#a9cdf5',
  ground: '#5d6a45',
  skyPower: 2.5,
  top: '#1457b4',
  mid: '#4f9be6',
  horizon: '#bfe0f0',
  haze: '#9cc6e6',
  hazeSun: '#eef0ea',
  hazeM: 17_000,
  cirrus: 0.35,
  exposure: 0.98,
  // no snow, no tundra and no larches
  snowM: 9_000,
  grass: ['#4d5f22', '#7c8436'],
  shrubs: ['#3c5a1c', '#4a6b22', '#6d7c2c'],
  tundra: 0,
  golden: 0,
}

/** The falls' pool: where its water is, and how far it reaches. */
export const POOL = { x: FALLS_AT.x - FALLS_AT.ox * 8, y: FALLS_AT.y - FALLS_AT.oy * 8, z: FALLS.z + 0.9, r: 30 }

/** The four numbers of the cover picture: lava, jungle, how fresh the lava is, and the sea bed's depth, 0.1 m to a step from 5 m above the water. */
export const BED_TOP_M = 5
export const BED_STEP_M = 0.1

function cover(x: number, y: number, z: number): readonly [number, number, number, number] {
  const bed = clamp((BED_TOP_M - z) / BED_STEP_M, 0, 255)
  if (z < -1) return [0, 0, 0, bed]
  const [lava, fresh] = lavaAt(x, y)
  return [lava * 255, jungleAt(x, y, z, lava) * 255, fresh * 255, bed]
}

export type IslandPlant = 'tree' | 'palm' | 'treefern' | 'blade' | 'fern' | 'boulder' | 'stone' | 'grass'

const ISLAND_SCATTER: Readonly<Record<IslandPlant, Scatter>> = {
  tree: { chunkM: 128, stepM: 8, reachM: 1500, seed: 11 },
  palm: { chunkM: 128, stepM: 7.5, reachM: 1100, seed: 71 },
  treefern: { chunkM: 64, stepM: 4.6, reachM: 190, seed: 81 },
  blade: { chunkM: 32, stepM: 2.6, reachM: 105, seed: 85 },
  fern: { chunkM: 32, stepM: 1.4, reachM: 72, seed: 83 },
  boulder: { chunkM: 128, stepM: 6, reachM: 420, seed: 43 },
  stone: { chunkM: 32, stepM: 1.6, reachM: 62, seed: 41 },
  grass: { chunkM: 16, stepM: 0.32, reachM: 38, seed: 61 },
}

/** Room kept between a plant and the middle of the road, m. */
const ROOM: Readonly<Record<IslandPlant, number>> = { tree: 6.8, palm: 5.2, treefern: 5.4, blade: 4.6, fern: 3.9, boulder: 3.6, stone: 3.4, grass: 2.8 }

/** Where the rider looks out over the sea, the falls or the lava, nothing tall stands in the way: middle, reach, metres. */
const CLEARINGS: readonly (readonly [number, number, number])[] = [
  // from the road's climb toward the falls to their pool: metres out from the wall, along it, and how wide
  ...[[26, 0, 62], [100, -6, 60], [165, -16, 60], [230, -32, 56], [300, -52, 46]].map(([u, v, reach]) => {
    const { x, y, ox, oy } = FALLS_AT
    return [x + ox * u! + oy * v!, y + oy * u! - ox * v!, reach!] as const
  }),
  [LAVA_LAKE.x, LAVA_LAKE.y, 700],
]

/** Where the boars root there's only grass. */
const ROOTED = PLACES.herds.filter((h) => h.kind === 'boar').map(({ homes }) => [homes.reduce((s, h) => s + h[0], 0) / homes.length, homes.reduce((s, h) => s + h[1], 0) / homes.length] as const)

/** Between the road and the sea, on the way up to the arch and past it. */
function hidesArch(land: Land, x: number, y: number, road: number): boolean {
  const [rc, deg] = polar(x, y)
  const d = (deg + 360) % 360
  if (d < 170 || d > 189 || coast(d) - rc > 150) return false
  return land.roadNear(x * (1 + 6 / rc), y * (1 + 6 / rc)).d > road
}

function growAll(kind: IslandPlant, i: number, j: number, land: Land, shade: Parameters<Grower['plant']>[4]): Float32Array<ArrayBuffer> {
  const { chunkM, stepM, seed } = ISLAND_SCATTER[kind]
  const out: number[] = []
  const boxM = land.country.boxM
  const a0 = Math.ceil((i * chunkM) / stepM)
  const a1 = Math.ceil(((i + 1) * chunkM) / stepM)
  const b0 = Math.ceil((j * chunkM) / stepM)
  const b1 = Math.ceil(((j + 1) * chunkM) / stepM)
  // most squares are sea, lava or bare rim: nothing to try there
  if (kind !== 'boulder' && kind !== 'stone') {
    let any = false
    for (let q = 0; q <= 4 && !any; q++) for (let r = 0; r <= 4 && !any; r++) any = land.fileHeight((i + q / 4) * chunkM, (j + r / 4) * chunkM) > 0.5
    if (!any) return new Float32Array(0)
  }
  const tall = kind === 'tree' || kind === 'palm' || kind === 'treefern'
  const high = tall || kind === 'blade'
  for (let a = a0; a < a1; a++) {
    for (let b = b0; b < b1; b++) {
      const x = (a + pick(a + seed, b)) * stepM
      const y = (b + pick(a, b + seed)) * stepM
      const r = (k: number) => pick(a * 7 + k * 31 + seed, b * 13 + k)
      const zf = land.fileHeight(x, y)
      if (zf < (kind === 'boulder' || kind === 'stone' ? -2.5 : 1)) continue
      if (tall && CLEARINGS.some(([cx, cy, cr]) => Math.hypot(x - cx, y - cy) < cr)) continue
      if (kind !== 'grass' && ROOTED.some(([bx, by]) => Math.hypot(x - bx, y - by) < BOARS_M + (high ? 5 : 0))) continue
      if (high && PLACES.windows.some(([wx, wy, wr]) => Math.hypot(x - wx, y - wy) < wr)) continue
      const road = land.roadNear(x, y).d
      if (road < ROOM[kind]) continue
      if (tall && road < 130 && hidesArch(land, x, y, road) && (kind !== 'palm' || r(10) > 0.12)) continue
      const eye = Math.hypot(x - EYE.x, y - EYE.y)
      if (eye < EYE.r + 45 && land.lakeNear(x, y).d < 2) continue
      const pool = Math.hypot(x - POOL.x, y - POOL.y)
      if (pool < POOL.r + 2 && kind !== 'boulder' && kind !== 'stone') continue
      const put = (z: number, size: number, wide: number, high: number, c: readonly [number, number, number], bright: number, tilt = 0) => {
        const light = bright * (0.36 + 0.64 * sunAt(shade, boxM, x, y))
        out.push(x, y, z, size, r(7) * 6.3, wide, high, r(12), c[0] * light, c[1] * light, c[2] * light, tilt)
      }
      const [lava] = lavaAt(x, y)
      if (kind === 'boulder' || kind === 'stone') {
        const size = 0.16 + (kind === 'boulder' ? 3.4 : 0.9) * r(2) ** 4
        if (kind === 'boulder' && size < 0.45) continue
        if (road < 3.5 + size * 1.3 || lavaRiver(x, y) < 14) continue
        const inLake = Math.hypot(x - LAVA_LAKE.x, y - LAVA_LAKE.y)
        if (inLake < LAVA_LAKE.r + 8) continue
        const shore = smooth(9, 3, zf) * smooth(0.52, 0.7, noise(x / 37, y / 37))
        const wet = pool < 48 ? 1.2 : 0
        if (r(3) > (0.05 + lava * 0.6 + shore * 1.1 + wet + smooth(620, 740, zf) * 0.35) * smooth(0.25, 0.7, noise(x / 13, y / 13))) continue
        const steep = land.slope(x, y)
        if (steep > 0.85) continue
        put(land.height(x, y, 2) - size * (0.25 + 0.3 * steep), size, 1, 0.65 + 0.45 * r(8), [1, 1, 1], 0.75 + 0.5 * r(9), r(6) * 0.7)
        continue
      }
      if (kind === 'palm') {
        const w = smooth(2.6, 4, zf) * smooth(17, 9, zf) * smooth(0.4, 0.58, noise(x / 33 + 7, y / 33) * 0.7 + noise(x / 11, y / 11) * 0.3) * 0.75 * (1 - lava)
        // between the road and the water they're thin, so the sea stays in view
        const [rc, deg] = polar(x, y)
        const seaward = coast(deg) - rc < 120 && road < 90 ? 0.3 : 1
        if (r(3) > w * seaward) continue
        put(land.height(x, y, 1) - 0.2, 0.8 + 0.35 * r(4), 0.95 + 0.2 * r(8), 1, r(11) > 0.7 ? [0.95, 0.82, 0.42] : [1, 1, 1], 0.8 + 0.4 * r(9))
        continue
      }
      if (kind === 'grass') {
        if (r(6) > smooth(3.6, 7, zf) * smooth(620, 470, zf) * (1 - 0.93 * lava) * smooth(0.2, 0.5, noise(x / 5, y / 5) + 0.15)) continue
        const t = noise(x / 7, y / 7)
        const size = (0.14 + 0.24 * r(5)) * (road < 5 ? 0.6 : 1) * (0.6 + 0.9 * noise(x / 4, y / 4))
        put(land.height(x, y, 2) - 0.02, size, 1.2, 1, [0.07 + 0.13 * t, 0.14 + 0.1 * t, 0.028 + 0.016 * t], 0.8 + 0.8 * r(8))
        continue
      }
      const jungle = jungleAt(x, y, zf, lava) * smooth(7, 11, zf + (noise(x / 20, y / 20) - 0.5) * 4)
      if (jungle < 0.02) continue
      if (kind === 'tree') {
        if (pool < 46 || r(3) > jungle * (road < 16 ? 0.3 : 0.92)) continue
        // a wall of trees on the sea's side of the road would hide it for miles
        const [rc, deg] = polar(x, y)
        if (coast(deg) - rc < 260 && road < 150 && r(10) > 0.3) continue
        if (land.slope(x, y) > 1.5) continue
        put(land.height(x, y, 1) - 0.3, 0.7 + 0.5 * r(4), 0.95 + 0.25 * r(8), 1, r(11) > 0.8 ? [0.8, 0.65, 0.2] : r(13) > 0.5 ? [0.62, 0.77, 0.39] : [1, 1, 1], 0.7 + 0.55 * r(9))
        continue
      }
      const share = kind === 'treefern' ? 0.62 : kind === 'fern' ? 0.75 : 0.55
      if (r(3) > jungle * share * smooth(0.25, 0.6, noise(x / 9 + seed, y / 9)) * (pool < 70 ? 1.3 : 1)) continue
      if (land.slope(x, y) > 2.4) continue
      put(land.height(x, y, 2) - 0.05, 0.65 + 0.7 * r(4), 1, 1, r(11) > 0.7 ? [0.82, 0.74, 0.32] : [1, 1, 1], 0.65 + 0.6 * r(9))
    }
  }
  return new Float32Array(out)
}

export const CINDERMAW: Country = {
  courseId: 'cindermaw-island',
  lat: -33.75,
  lon: -133.4,
  boxM: 14_000,
  cells: 3072,
  lakes: [{ name: 'The Green Eye', x: EYE.x, y: EYE.y, a: EYE.r, b: EYE.r, turn: 0.4, z: 143.1, seed: 1.7, bank: 40 }],
  shape: (x, y, z, near) => small(x, y, z, near, FALLS.z),
  rock: broken,
  cover,
  grows: { scatter: ISLAND_SCATTER, plant: (kind, i, j, land, shade) => growAll(kind as IslandPlant, i, j, land, shade) },
  vergeM: 42,
  hazeBaseM: 500,
  look: DAY,
  golden: {
    ...DAY,
    sunAz: 240,
    sunEl: 12,
    sun: '#ffc27a',
    sunPower: 4.6,
    sky: '#93b0dc',
    ground: '#5e5a40',
    skyPower: 1.9,
    top: '#2358a4',
    mid: '#7fa8d4',
    horizon: '#ffd79a',
    haze: '#9aa9bb',
    hazeSun: '#ffc98a',
    hazeM: 15_000,
    cirrus: 0.7,
  },
  sunrise: {
    ...DAY,
    sunAz: 97,
    sunEl: 5,
    sun: '#ffa850',
    sunPower: 7.4,
    sky: '#a4bfe4',
    ground: '#6e6a52',
    skyPower: 2.5,
    top: '#1f58b4',
    mid: '#76a8dc',
    horizon: '#ffc670',
    haze: '#8ea6bd',
    hazeSun: '#ffbe74',
    hazeM: 15_000,
    cirrus: 0.9,
    low: { far: '#efc08c', cloud: '#ffa850', cloudShade: '#7b8cae', deep: '#ff9040', softM: 40 },
  },
  sunset: {
    ...DAY,
    sunAz: 262,
    sunEl: 4,
    sun: '#ff9c3a',
    sunPower: 7.6,
    sky: '#7f9cc0',
    ground: '#57493c',
    skyPower: 2.2,
    top: '#12305e',
    mid: '#3f6c98',
    horizon: '#ff9a40',
    haze: '#5f7c98',
    hazeSun: '#ffa04a',
    hazeM: 15_000,
    cirrus: 0.9,
    low: { far: '#cfa27c', cloud: '#ff8f34', cloudShade: '#3f526e', deep: '#ff8230', softM: 40 },
  },
}
