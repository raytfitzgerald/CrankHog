// What grows and lies on a country's ground: spruces and larches, boulders,
// stones, shrubs and grass, each where the ground suits it, off the road and
// out of the water. By the square, and the same every time.
import type { CountryLook } from './countries'
import type { Land } from './land'
import { noise, pick, smooth } from './noise'
import { sunAt, type Shade } from './shade'

export type PlantKind = 'tree' | 'boulder' | 'stone' | 'shrub' | 'grass'

export interface Scatter {
  /** The squares they're planted by, metres across. */
  chunkM: number
  /** One try to each step of this many metres. */
  stepM: number
  /** Seen out to here. */
  reachM: number
  seed: number
}

export const SCATTER: Readonly<Record<PlantKind, Scatter>> = {
  tree: { chunkM: 256, stepM: 9, reachM: 1750, seed: 23 },
  boulder: { chunkM: 128, stepM: 7, reachM: 420, seed: 43 },
  stone: { chunkM: 32, stepM: 1.7, reachM: 62, seed: 41 },
  shrub: { chunkM: 64, stepM: 1.5, reachM: 170, seed: 51 },
  grass: { chunkM: 16, stepM: 0.3, reachM: 40, seed: 61 },
}

/** What grows in a country with plants of its own (countries.ts `grows`). */
export interface Grower {
  scatter: Readonly<Record<string, Scatter>>
  /** Everything of a kind in one square, PLANT_STRIDE numbers to each. */
  plant: (kind: string, i: number, j: number, land: Land, shade: Shade, look: CountryLook) => Float32Array<ArrayBuffer>
}

/** To a plant: x, y, z, size; turn, width, height, rank; red, green, blue, tilt. */
export const PLANT_STRIDE = 12

export type Rgb = readonly [number, number, number]
/** The look's colours as light, not as a screen has them. */
export interface PlantColours {
  grass: readonly [Rgb, Rgb]
  shrubs: readonly [Rgb, Rgb, Rgb]
}

const linear = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
export function rgb(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16)
  return [linear((n >> 16) / 255), linear(((n >> 8) & 255) / 255), linear((n & 255) / 255)]
}

export const plantColours = (look: CountryLook): PlantColours => ({
  grass: [rgb(look.grass[0]), rgb(look.grass[1])],
  shrubs: [rgb(look.shrubs[0]), rgb(look.shrubs[1]), rgb(look.shrubs[2])],
})

/** How wooded a place is, 0 to 1. */
const woods = (x: number, y: number, z: number): number =>
  smooth(0.4, 0.6, noise(x / 170 + 3, y / 170) * 0.6 + noise(x / 55, y / 55) * 0.4) * smooth(2130, 1930, z + (noise(x / 300, y / 300) - 0.5) * 200)

/** Whether a tree could stand below the snow, 0 to 1: it lies lower away from the road and the lakes, as the ground has it (ground-material.ts). */
const belowSnow = (z: number, snowM: number, road: number, lake: number, slope: number): number => {
  const line = snowM - 430 * smooth(220, 1300, road) * smooth(60, 600, lake) * (0.3 + 0.7 * smooth(0.3, 0.6, slope))
  return smooth(line - 20, line - 260, z)
}

/** Everything of a kind in one square, i and j counted from the country's middle. */
export function plant(kind: PlantKind, i: number, j: number, land: Land, shade: Shade, look: CountryLook, colours: PlantColours): Float32Array<ArrayBuffer> {
  const { chunkM, stepM, seed } = SCATTER[kind]
  const out: number[] = []
  const about = { road: 0, lake: 0 }
  // tries belong to the country, not to the square, so a step needn't go into it evenly
  const a0 = Math.ceil((i * chunkM) / stepM)
  const a1 = Math.ceil(((i + 1) * chunkM) / stepM)
  const b0 = Math.ceil((j * chunkM) / stepM)
  const b1 = Math.ceil(((j + 1) * chunkM) / stepM)
  const put = (x: number, y: number, z: number, size: number, turn: number, wide: number, high: number, rank: number, c: Rgb, bright: number, tilt: number, dark: number) => {
    // the sun reaches it in the shader; this is the light it lives in
    const light = bright * (dark + (1 - dark) * sunAt(shade, land.country.boxM, x, y))
    out.push(x, y, z, size, turn, wide, high, rank, c[0] * light, c[1] * light, c[2] * light, tilt)
  }
  for (let a = a0; a < a1; a++) {
    for (let b = b0; b < b1; b++) {
      const x = (a + pick(a + seed, b)) * stepM
      const y = (b + pick(a, b + seed)) * stepM
      const r = (k: number) => pick(a * 7 + k + seed, b * 13 + k)
      if (kind === 'tree') {
        const road = land.roadNear(x, y).d
        if (road < 11) continue
        const lake = land.lakeNear(x, y).d
        if (lake < 14) continue
        const z = land.height(x, y, 1)
        // thinner by the road, and where they'd hide the water
        const room = road < 340 && lake < 420 ? 0.12 : road < 34 ? 0.35 : 1
        if (r(3) > woods(x, y, z) * room) continue
        const slope = land.slope(x, y)
        // none on bare rock, and none so small that they'd be specks
        if (r(13) > belowSnow(z, look.snowM, road, lake, slope) * smooth(0.74, 0.58, slope)) continue
        const size = (9 + 15 * r(4) * r(5) + 4 * r(6)) * smooth(2250, 1750, z) + 2.5
        if (size < 4.5) continue
        const larch = r(10) < look.golden * 2.2 * smooth(0.45, 0.75, noise(x / 90 + 7, y / 90))
        put(x, y, z - 0.3, size, r(7) * 6.3, 0.8 + 0.45 * r(8), 1, r(12), larch ? [4.1 + 1.3 * r(11), 1.95 + 0.5 * r(2), 0.35] : [1, 1, 1], 0.75 + 0.5 * r(9), 0, 0.4)
      } else if (kind === 'boulder' || kind === 'stone') {
        const size = 0.18 + (kind === 'boulder' ? 4.2 : 1.1) * r(2) ** 4
        if (kind === 'boulder' && size < 0.5) continue
        const road = land.roadNear(x, y).d
        if (road < 3.6 + size * 1.3) continue
        if (r(3) > smooth(0.35, 0.8, noise(x / 23, y / 23)) * 0.55) continue
        if (land.lakeNear(x, y).d < -4) continue
        if (size > 0.5 && land.slope(x, y) > 0.75) continue
        put(x, y, land.height(x, y, 2) - size * 0.25, size, r(5) * 6.3, 1, 0.65 + 0.4 * r(8), r(4), [1, 1, 1], 0.75 + 0.45 * r(9), r(6) * 0.6, 0.5)
      } else if (kind === 'shrub') {
        const road = land.roadNear(x, y).d
        if (road < 4.6 || land.lakeNear(x, y).d < 2.5) continue
        if (r(3) > smooth(0.42, 0.72, noise(x / 14 + 5, y / 14)) * 0.62) continue
        const z = land.height(x, y, 2)
        if (r(9) > smooth(2480, 2250, z)) continue
        const c = colours.shrubs[Math.min(2, Math.floor((noise(x / 9, y / 9) * 0.8 + r(4) * 0.35) * 3))]!
        put(x, y, z - 0.05, 0.3 + 0.75 * r(6) * r(10), r(5) * 6.3, 1.25 + 0.6 * r(8), 1, r(11), c, 0.8 + 0.5 * r(7), 0, 0.5)
      } else {
        const z = land.height(x, y, 2, about)
        if (about.road < 2.75 + r(2) * 0.5 || about.lake < 1.5 + 4 * r(3)) continue
        if (r(6) > smooth(2420, 2150, z) * 0.95 + 0.06) continue
        const t = noise(x / 7, y / 7)
        const [g, h] = colours.grass
        const size = (0.1 + 0.17 * r(5)) * (about.road < 5 ? 0.6 : 1) * (0.6 + 0.9 * noise(x / 4, y / 4))
        put(x, y, z - 0.02, size, r(4) * 6.3, 1.5, 1, r(1), [g[0] + (h[0] - g[0]) * t, g[1] + (h[1] - g[1]) * t, g[2] + (h[2] - g[2]) * t], 0.75 + 0.8 * r(7), 0, 0.5)
      }
    }
  }
  return new Float32Array(out)
}

/** The squares of a kind that come within reach of a place, nearest first. */
export const chunksNear = (kind: PlantKind, x: number, y: number, reachM: number) => squaresNear(SCATTER[kind].chunkM, x, y, reachM)

export function squaresNear(chunkM: number, x: number, y: number, reachM: number): { i: number; j: number; d: number }[] {
  const out: { i: number; j: number; d: number }[] = []
  for (let i = Math.floor((x - reachM) / chunkM); i * chunkM <= x + reachM; i++) {
    for (let j = Math.floor((y - reachM) / chunkM); j * chunkM <= y + reachM; j++) {
      const d = Math.hypot(Math.max(i * chunkM - x, 0, x - (i + 1) * chunkM), Math.max(j * chunkM - y, 0, y - (j + 1) * chunkM))
      if (d <= reachM) out.push({ i, j, d })
    }
  }
  return out.sort((a, b) => a.d - b.d)
}
