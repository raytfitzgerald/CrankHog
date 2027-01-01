import type { Builder, Country, CountryLook } from '../countries'
import type { Land } from '../land'
import { clamp, noise, pick, smooth } from '../noise'
import type { Grower, Rgb, Scatter } from '../plants'
import { sunAt, type Shade } from '../shade'
import { FAR_M, Places } from './places'
import { buildArch, buildWall, partsOf, ROCK_LEVELS, type Lit } from './rock'
import { buildRiver, riverPieces } from './river'
import { decodeRock } from './walls'

// Rustback Canyon: red rock country. A river between striped walls, a slot, a
// rim of buttes and a field of dunes. The walls are shapes of their own
// (rock.ts); the ground under them comes from the height file, with the dunes
// and the small shapes worked out here.

/** The dunes at Singing Sands: the middle of them and how far they go. */
const SANDS = { x: -500, y: -4950, a: 2900, b: 1150 }
/** They lie on the high ground alone. */
const SANDS_FROM_M = 1455

/** How sandy a place is, 0 to 1. */
export function sandAt(x: number, y: number, z: number): number {
  const d = Math.hypot((x - SANDS.x) / SANDS.a, (y - SANDS.y) / SANDS.b) + (noise(x / 420, y / 420) - 0.5) * 0.5
  return smooth(1.02, 0.62, d) * smooth(SANDS_FROM_M, SANDS_FROM_M + 35, z)
}

/** The dunes' own height: long backs the wind climbs, and a steep slip face behind each crest. */
export function dunes(x: number, y: number): number {
  const wander = 46 * (noise(x / 210, y / 210) - 0.5) + 16 * (noise(x / 74 + 5, y / 74) - 0.5)
  const ridge = (u: number, over: number) => {
    const t = u - Math.floor(u)
    return t < over ? smooth(0, 1, t / over) ** 0.8 : 1 - smooth(0, 1, (t - over) / (1 - over))
  }
  const big = ridge((x * 0.42 + y * 0.91 + wander * 1.9) / 235, 0.74) * (0.35 + 0.95 * noise(x / 330 + 7, y / 330))
  const small = ridge((x * 0.62 + y * 0.78 + wander) / 64, 0.7) * noise(x / 120 + 3, y / 120)
  return 24 * big + 4.5 * small
}

function shape(x: number, y: number, z: number, near: boolean, _land: Land, roadM: number): number {
  const sand = sandAt(x, y, z)
  // low swells and washes
  let h = z + ((noise(x / 58, y / 58) - 0.5) * 3 + (noise(x / 17, y / 17) - 0.5) * 0.9) * (1 - sand)
  // the dunes stand back from the road and only their skirts reach it, so it never runs in a trench
  if (sand > 0) h += (dunes(x, y) - 5) * sand * (0.14 + 0.86 * smooth(18, 210, roadM))
  if (near) h += (noise(x / 3.6, y / 3.6) - 0.5) * 0.2 * (1 - sand * 0.7)
  return h
}

const PLACES = new WeakMap<Land, Places>()

/** How bright what grows is in a wall's shadow, next to in the open: less sky reaches it there. */
const SKYLIT = 0.8

/** The river's height is kept in quarters of a metre from here (rustback/strata.ts reads it). */
export const RIVER_FROM_M = 1220
/** What the ground's shader reads: sand, how green the river keeps it, how near the rock is, and the river's height. */
function cover(x: number, y: number, z: number, land: Land): readonly [number, number, number, number] {
  const p = PLACES.get(land)
  const water = p?.water(x, y) ?? { d: FAR_M, z: 0 }
  const wall = p?.wall(x, y)
  const green = smooth(70, 8, water.d) * smooth(9, 3, z - water.z)
  const talus = wall ? smooth(38, 4, Math.abs(wall.out)) : 0
  return [sandAt(x, y, z) * 255, green * 255, talus * 255, water.d < FAR_M ? Math.max(1, (water.z - RIVER_FROM_M) * 4) : 0]
}

const SCATTER: Record<string, Scatter> = {
  cottonwood: { chunkM: 256, stepM: 8.5, reachM: 1500, seed: 23 },
  juniper: { chunkM: 128, stepM: 12, reachM: 620, seed: 29 },
  boulder: { chunkM: 128, stepM: 7, reachM: 460, seed: 43 },
  sage: { chunkM: 64, stepM: 2.2, reachM: 230, seed: 51 },
  yucca: { chunkM: 64, stepM: 5, reachM: 150, seed: 57 },
  stone: { chunkM: 32, stepM: 1.6, reachM: 62, seed: 41 },
  tuft: { chunkM: 16, stepM: 0.42, reachM: 44, seed: 61 },
}

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const SAGE: Rgb = [1, 1, 1]
const STRAW: Rgb = [0.6, 0.38, 0.14]
const REED: Rgb = [0.26, 0.3, 0.06]
/** The first of the gold is in some of the cottonwoods. */
const TURNED: Rgb = [1.75, 1.12, 0.5]

const grows: Grower = {
  scatter: SCATTER,
  plant(kind: string, i: number, j: number, land: Land, shade: Shade): Float32Array<ArrayBuffer> {
    const { chunkM, stepM, seed } = SCATTER[kind]!
    const places = PLACES.get(land)
    const out: number[] = []
    if (!places) return new Float32Array(0)
    const put = (x: number, y: number, z: number, size: number, turn: number, wide: number, high: number, rank: number, c: Rgb, bright: number, tilt: number, dark: number) => {
      // the sun itself is kept off it in the shader
      const light = bright * (dark + (1 - dark) * sunAt(shade, land.country.boxM, x, y))
      out.push(x, y, z, size, turn, wide, high, rank, c[0] * light, c[1] * light, c[2] * light, tilt)
    }
    const a1 = Math.ceil(((i + 1) * chunkM) / stepM)
    const b1 = Math.ceil(((j + 1) * chunkM) / stepM)
    for (let a = Math.ceil((i * chunkM) / stepM); a < a1; a++) {
      for (let b = Math.ceil((j * chunkM) / stepM); b < b1; b++) {
        const x = (a + pick(a + seed, b)) * stepM
        const y = (b + pick(a, b + seed)) * stepM
        const r = (k: number) => pick(a * 7 + k + seed, b * 13 + k)
        if (kind === 'cottonwood') {
          const w = places.water(x, y)
          if (w.d < 2 || w.d > 62) continue
          const road = land.roadNear(x, y).d
          if (road < 9) continue
          // gaps in them by the road, so the water shows
          const room = road < 26 ? 0.4 : road < 80 && w.d < 26 ? 0.55 : 1
          if (r(1) > 0.85 * room * smooth(0.3, 0.62, noise(x / 74 + 3, y / 74) * 0.65 + noise(x / 27, y / 27) * 0.35) * smooth(62, 30, w.d)) continue
          if (places.inRock(x, y, 7)) continue
          const z = land.height(x, y, 1)
          if (z > w.z + 12) continue
          put(x, y, z - 0.25, 8 + 8 * r(3) * r(4) + 3 * r(5), r(2) * 6.28, 0.95 + 0.3 * r(6), 1, r(8), r(9) > 0.66 ? TURNED : mix([1, 1, 1], TURNED, r(9) * 0.5), 0.8 + 0.4 * r(7), 0, SKYLIT)
          continue
        }
        const road = land.roadNear(x, y).d
        if (kind === 'tuft') {
          if (road < 2.9 + r(2) * 0.9) continue
          const w = places.water(x, y).d
          if (w < 0.3) continue
          const wet = smooth(16, 3, w)
          const base = land.fileHeight(x, y)
          const sand = sandAt(x, y, base)
          if (r(6) > Math.max(wet * 0.9, (0.55 - 0.5 * sand) * smooth(0.38, 0.68, noise(x / 5 + 7, y / 5) * 0.6 + noise(x / 38, y / 38) * 0.45))) continue
          if (places.inRock(x, y, 0.8) || land.slope(x, y) > 0.7) continue
          put(x, y, land.height(x, y, 2) - 0.02, (0.17 + 0.3 * r(5)) * (1 + 0.5 * wet) * (road < 5 ? 0.7 : 1), r(4) * 6.28, 1, 1, r(1), mix(STRAW, REED, wet * (0.4 + 0.6 * r(3))), 0.75 + 0.55 * r(7), 0, SKYLIT)
          continue
        }
        const base = land.fileHeight(x, y)
        const sand = sandAt(x, y, base)
        const w = places.water(x, y).d
        if (kind === 'boulder' || kind === 'stone') {
          const wall = places.wall(x, y)
          // most of it has come off the walls and lies at their feet
          const fallen = wall && wall.out > 0 ? smooth(34, 3, wall.out) * smooth(12, 60, wall.high) : 0
          const size = 0.18 + (kind === 'boulder' ? 1.6 + 4.2 * fallen : 0.9) * r(2) ** 3.4
          if (kind === 'boulder' && size < 0.5) continue
          if (road < 3.7 + size * 1.4 || (w < 1 && r(3) > 0.12)) continue
          if (r(3) > (0.1 + 0.6 * fallen + 0.3 * smooth(0.55, 0.8, noise(x / 23, y / 23))) * (1 - sand)) continue
          if (places.inRock(x, y, -1.5) || land.slope(x, y) > (size > 0.6 ? 0.55 : 0.8)) continue
          put(x, y, land.height(x, y, 2) + size * 0.12, size, r(5) * 6.28, 0.8 + 0.4 * r(10), 0.75 + 0.45 * r(8), r(4), [1, 1, 1], 0.78 + 0.4 * r(9), (r(6) - 0.5) * 0.5, SKYLIT)
          continue
        }
        if (w < 4 || places.inRock(x, y, kind === 'juniper' ? 3 : 1)) continue
        if (kind === 'juniper') {
          if (road < 8 || w < 12) continue
          if (r(1) > 0.3 * (1 - sand) * smooth(0.42, 0.66, noise(x / 95 + 4, y / 95)) * smooth(1225, 1330, base + 90 * r(12))) continue
          if (land.slope(x, y) > 0.7) continue
          put(x, y, land.height(x, y, 1) - 0.1, 2.2 + 2.6 * r(4), r(3) * 6.28, 1 + 0.35 * r(6), 0.85 + 0.3 * r(7), r(8), [1, 1, 1], 0.8 + 0.4 * r(5), 0, SKYLIT)
        } else if (kind === 'sage') {
          if (road < 4.4) continue
          const thick = smooth(0.34, 0.66, noise(x / 13 + 4, y / 13) * 0.55 + noise(x / 60, y / 60) * 0.45)
          if (r(1) > 0.62 * thick * (1 - 0.86 * sand)) continue
          if (land.slope(x, y) > 0.8) continue
          // rabbitbrush in yellow flower here and there, greener by the water
          const flower = noise(x / 31 + 8, y / 31) > 0.58 && r(2) > 0.55
          const c: Rgb = flower ? [2.6, 1.55, 0.3] : mix(SAGE, [0.8, 1.05, 0.45], smooth(45, 8, w))
          put(x, y, land.height(x, y, 2) - 0.05, (0.42 + 0.62 * r(4) * r(10)) * (1 + 0.6 * smooth(30, 6, w)), r(3) * 6.28, 1.1 + 0.5 * r(6), 0.85 + 0.3 * r(7), r(8), c, 0.78 + 0.45 * r(5), 0, SKYLIT)
        } else {
          if (road < 4.8) continue
          if (r(1) > 0.2 * (1 - sand) * smooth(0.36, 0.6, noise(x / 44 + 2, y / 44))) continue
          if (land.slope(x, y) > 0.8) continue
          put(x, y, land.height(x, y, 2) - 0.02, 0.55 + 0.6 * r(4), r(3) * 6.28, 1, 0.9 + 0.3 * r(7), r(8), [1, 1, 1], 0.8 + 0.4 * r(5), 0, SKYLIT)
        }
      }
    }
    return new Float32Array(out)
  },
}

/** Marches toward the sun over the ground, for the walls: 1 in it, 0 in shade, soft at a shadow's edge. */
function sunlight(land: Land, look: CountryLook, highest: number): Lit {
  const az = (look.sunAz * Math.PI) / 180
  const el = (look.sunEl * Math.PI) / 180
  const [dx, dy, rise] = [Math.sin(az), Math.cos(az), Math.tan(el)]
  const softM = look.low?.softM ?? 14
  return (x, y, z) => {
    let lit = 1
    for (let d = 6; ; d += 7 + d * 0.06) {
      const up = z + d * rise
      if (up > highest) return lit
      const over = up - land.fileHeight(x + dx * d, y + dy * d)
      lit = Math.min(lit, clamp(0.5 + over / Math.max(3, Math.min(softM, d * 0.09))))
      if (lit <= 0) return 0
    }
  }
}

/** Pieces by name: `w/<wall>/<part>/<level>`, `arch/<level>` and `river/<piece>`. */
function builds(file: Uint8Array, land: Land): Builder {
  const rock = decodeRock(file)
  const places = new Places(rock)
  PLACES.set(land, places)
  let highest = 0
  for (const h of land.grid) if (h > highest) highest = h
  let made: { look: CountryLook; lit: Lit } | null = null
  return (id, look) => {
    if (made?.look !== look) made = { look, lit: sunlight(land, look, highest) }
    const [kind, ...rest] = id.split('/')
    const n = rest.map(Number)
    if (kind === 'arch') return ROCK_LEVELS[n[0]!] ? buildArch(rock, n[0]!, made.lit) : null
    if (kind === 'river') return n[0]! < riverPieces(rock.river) ? buildRiver(rock.river, n[0]!, land, made.lit) : null
    const wall = rock.walls[n[0]!]
    if (kind !== 'w' || !wall || !(n[1]! < partsOf(wall)) || !ROCK_LEVELS[n[2]!]) return null
    return buildWall(places, wall, n[0]!, n[1]!, n[2]!, made.lit)
  }
}

const DAY: CountryLook = {
  sunAz: 122,
  sunEl: 40,
  sun: '#fff0d8',
  sunPower: 4.4,
  sky: '#a4c6f0',
  ground: '#b9683e',
  skyPower: 2.1,
  top: '#1b57ae',
  mid: '#5a9ae0',
  horizon: '#cfe0ee',
  haze: '#9db9d8',
  hazeSun: '#eddcc4',
  hazeM: 9_000,
  cirrus: 0.35,
  exposure: 0.94,
  snowM: 9_000,
  grass: ['#a08040', '#c09a58'],
  shrubs: ['#6f7a55', '#8f9470', '#c9a227'],
  tundra: 0,
  golden: 0.3,
}

export const RUSTBACK: Country = {
  courseId: 'rustback-canyon',
  lat: -33.25,
  lon: -136,
  boxM: 24_576,
  cells: 2048,
  lakes: [],
  look: DAY,
  golden: {
    ...DAY,
    sunAz: 112,
    sunEl: 11,
    sun: '#ffb873',
    sunPower: 4.6,
    sky: '#93a6da',
    ground: '#a85c3a',
    skyPower: 1.75,
    top: '#2d4f92',
    mid: '#8c9ac4',
    horizon: '#ffcf98',
    haze: '#a99fb8',
    hazeSun: '#ffc68c',
    cirrus: 0.8,
  },
  sunrise: {
    ...DAY,
    sunAz: 97,
    sunEl: 6,
    sun: '#ffa24a',
    sunPower: 7.6,
    sky: '#aab6e6',
    ground: '#a5684c',
    skyPower: 2.7,
    top: '#2352ae',
    mid: '#86a4dc',
    horizon: '#ffc27a',
    haze: '#979cc4',
    hazeSun: '#ffb878',
    hazeM: 11_000,
    cirrus: 1,
    exposure: 0.98,
    low: { far: '#efb48e', cloud: '#ff9c58', cloudShade: '#8086bc', deep: '#ff9048', softM: 22 },
  },
  sunset: {
    ...DAY,
    sunAz: 262,
    sunEl: 5,
    sun: '#ff8f38',
    sunPower: 8,
    sky: '#a7a8d8',
    ground: '#a05c48',
    skyPower: 2.55,
    top: '#182e7a',
    mid: '#5868b2',
    horizon: '#ff8a30',
    haze: '#8480b2',
    hazeSun: '#ff944e',
    hazeM: 11_000,
    cirrus: 1,
    exposure: 0.98,
    low: { far: '#dd9a80', cloud: '#ff7a2c', cloudShade: '#544f8c', deep: '#ff7a30', softM: 24 },
  },
  shape,
  cover,
  grows,
  builds,
  vergeM: 26,
  hazeBaseM: 1_250,
}
