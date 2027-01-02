// A country's ground: the heights in its file (scripts/nature makes it), the
// crags and small shapes too fine to keep there, and the road and the lakes cut
// in. Pure, so it runs in the worker that builds the 3D view's ground as well
// as in tests.
import type { Country, Lake } from './countries'
import { clamp, noise, smooth } from './noise'
import type { RoadPath } from './road-path'

/** The file is a grid half as fine to half a metre, then what the full one adds to it: in metres, or in twos where it's steep. */
const HALF_STEP_M = 0.5
const GENTLE_STEP_M = 1
const STEEP_STEP_M = 2
const STEEP = 0.75
const unzigzag = (v: number): number => (v >>> 1) ^ -(v & 1)

/** How much of a country's file its heights are. */
export const landBytes = (cells: number): number => (cells / 2) ** 2 * 2 + cells * cells * 2

/** A country file's heights in metres, row by row from the south-west (the file is gzipped; this takes it unzipped). */
export function decodeLand(bytes: Uint8Array, cells: number, cellM: number): Float32Array {
  const n = cells / 2
  // some countries have more after the heights (Country.unpack)
  if (bytes.length < landBytes(cells)) throw new Error(`Land file: ${bytes.length} bytes for ${cells} cells`)
  const half = new Int32Array(n * n)
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const k = y * n + x
      const left = x > 0 ? half[k - 1]! : 0
      const up = y > 0 ? half[k - n]! : 0
      const guess = x > 0 && y > 0 ? left + up - half[k - n - 1]! : left + up
      half[k] = guess + unzigzag(bytes[k]! | (bytes[n * n + k]! << 8))
    }
  }
  const steep = new Uint8Array(n * n)
  const rise = ((STEEP * 4 * cellM) / HALF_STEP_M) ** 2
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const k = y * n + x
      const e = half[x < n - 1 ? k + 1 : k]! - half[x > 0 ? k - 1 : k]!
      const f = half[y < n - 1 ? k + n : k]! - half[y > 0 ? k - n : k]!
      if (e * e + f * f > rise) steep[k] = 1
    }
  }
  const out = new Float32Array(cells * cells)
  const low = n * n * 2
  const high = low + cells * cells
  const place = Array.from({ length: cells }, (_, i) => clamp((i + 0.5) / 2 - 0.5, 0, n - 1))
  for (let y = 0; y < cells; y++) {
    const fy = place[y]!
    const y0 = Math.min(n - 2, Math.floor(fy))
    const v = fy - y0
    for (let x = 0; x < cells; x++) {
      const fx = place[x]!
      const x0 = Math.min(n - 2, Math.floor(fx))
      const u = fx - x0
      const a = y0 * n + x0
      const up = (half[a]! * (1 - u) + half[a + 1]! * u) * (1 - v) + (half[a + n]! * (1 - u) + half[a + n + 1]! * u) * v
      const k = y * cells + x
      const step = steep[(y >> 1) * n + (x >> 1)] ? STEEP_STEP_M : GENTLE_STEP_M
      out[k] = up * HALF_STEP_M + step * unzigzag(bytes[low + k]! | (bytes[high + k]! << 8))
    }
  }
  return out
}

/** Broken rock starts this far from the middle of the road. */
const ROCK_FROM_M = 5.5

/** How finely the ground is worked out: 0 far off, 1 near, 2 at the roadside. */
export type Detail = 0 | 1 | 2

export interface Near {
  /** How far off it is, metres, and how high it is there. */
  d: number
  z: number
}

const LAKE_REACH_M = 2500
const FAR_M = 1e9

/** Metres past a lake's edge (under 0, out on the water). */
export function lakeEdge(l: Lake, x: number, y: number): number {
  const dx = x - l.x
  const dy = y - l.y
  const co = Math.cos(l.turn)
  const si = Math.sin(l.turn)
  const a = (dx * co + dy * si) / l.a
  const b = (-dx * si + dy * co) / l.b
  const an = Math.atan2(b, a)
  return (Math.hypot(a, b) / (1 + 0.12 * Math.sin(3 * an + l.seed) + 0.07 * Math.sin(5 * an)) - 1) * Math.min(l.a, l.b)
}

/** The country's file has every shape down to some 40 m; the crags' sizes under that are worked out where they're near enough to see. */
const CRAG_FROM = 3
const CRAG_SIZE = 230
const CRAG_GROW = 2.13
const CRAG_FADE = 0.47
const CRAG_M = 46

export function crags(x: number, y: number, from: number, to: number): number {
  const wx = x + 60 * noise(x / 170, y / 170)
  const wy = y + 60 * noise(x / 170 + 9, y / 170 + 4)
  let a = CRAG_FADE ** from
  let f = CRAG_GROW ** from / CRAG_SIZE
  let s = 0
  for (let o = from; o < to; o++) {
    const q = 1 - Math.abs(2 * noise(wx * f + o * 17, wy * f + o * 5) - 1)
    s += a * (q * q - 0.4)
    a *= CRAG_FADE
    f *= CRAG_GROW
  }
  return s * CRAG_M
}

/** The road's points, by the square of ground they're near. */
const NEAR_CELL_M = 50
const NEAR_CELLS = 3
/** Out to here the road's place is exact. */
export const ROAD_EXACT_M = NEAR_CELL_M * NEAR_CELLS
/** And past it, to a cell of this many across. */
const FAR_CELLS = 512

export class Land {
  readonly n: number
  readonly cellM: number
  /** The heights, and how craggy it is there, 0 to 255. */
  readonly grid: Float32Array
  private readonly craggy: Uint8Array
  private readonly near = new Map<number, number[]>()
  /** For every far cell, the road's nearest point. */
  private readonly farRoad: Int32Array

  constructor(
    readonly country: Country,
    heights: Float32Array,
    readonly road: RoadPath,
    /** What its file had after the heights (Country.unpack). */
    readonly extra: Uint8Array | null = null,
  ) {
    this.n = country.cells
    this.cellM = country.boxM / country.cells
    this.craggy = new Uint8Array(heights.length)
    this.grid = heights
    this.findCrags()
    for (let i = 0; i < road.count; i++) {
      const a = Math.floor(road.at[i * 3]! / NEAR_CELL_M)
      const b = Math.floor(road.at[i * 3 + 1]! / NEAR_CELL_M)
      for (let q = -NEAR_CELLS; q <= NEAR_CELLS; q++) {
        for (let r = -NEAR_CELLS; r <= NEAR_CELLS; r++) {
          const key = (a + q) * 100_003 + b + r
          const list = this.near.get(key)
          if (list) list.push(i)
          else this.near.set(key, [i])
        }
      }
    }
    this.farRoad = this.nearestRoad()
  }

  private findCrags(): void {
    if (this.country.shape) return
    const { n, cellM: c, grid: h } = this
    for (let y = 0; y < n; y++) {
      const up = Math.min(n - 1, y + 1) * n
      const down = Math.max(0, y - 1) * n
      for (let x = 0; x < n; x++) {
        const k = y * n + x
        const z = h[k]!
        const gx = h[y * n + Math.min(n - 1, x + 1)]! - h[y * n + Math.max(0, x - 1)]!
        const gy = h[up + x]! - h[down + x]!
        const slope = Math.sqrt(gx * gx + gy * gy) / (2 * c)
        const rough = smooth(0.45, 1, slope) * smooth(1500, 1900, z + 300 * slope)
        this.craggy[k] = Math.round(rough * 255)
      }
    }
  }

  /** Spread out from the road, cell to cell, there and back. */
  private nearestRoad(): Int32Array {
    const m = FAR_CELLS
    const size = this.country.boxM / m
    const half = this.country.boxM / 2
    const best = new Int32Array(m * m).fill(-1)
    const dist = new Float32Array(m * m).fill(1e12)
    const { at, count } = this.road
    const offer = (k: number, cx: number, cy: number, i: number) => {
      const d = (at[i * 3]! - cx) ** 2 + (at[i * 3 + 1]! - cy) ** 2
      if (d < dist[k]!) {
        dist[k] = d
        best[k] = i
      }
    }
    for (let i = 0; i < count; i++) {
      const x = Math.floor((at[i * 3]! + half) / size)
      const y = Math.floor((at[i * 3 + 1]! + half) / size)
      if (x < 0 || y < 0 || x >= m || y >= m) continue
      offer(y * m + x, (x + 0.5) * size - half, (y + 0.5) * size - half, i)
    }
    const sweep = (dir: 1 | -1) => {
      for (let a = 0; a < m; a++) {
        const y = dir > 0 ? a : m - 1 - a
        const cy = (y + 0.5) * size - half
        for (const across of [1, -1]) {
          for (let b = 0; b < m; b++) {
            const x = across > 0 ? b : m - 1 - b
            const k = y * m + x
            const cx = (x + 0.5) * size - half
            const from = (nx: number, ny: number) => {
              if (nx < 0 || ny < 0 || nx >= m || ny >= m) return
              const i = best[ny * m + nx]!
              if (i >= 0 && i !== best[k]) offer(k, cx, cy, i)
            }
            from(x - across, y)
            from(x - 1, y - dir)
            from(x, y - dir)
            from(x + 1, y - dir)
          }
        }
      }
    }
    for (const dir of [1, -1, 1] as const) sweep(dir)
    return best
  }

  /** Straight between the grid's cells. */
  private coarse(x: number, y: number): number {
    const { n, grid } = this
    const fx = clamp((x + this.country.boxM / 2) / this.cellM - 0.5, 0, n - 1.001)
    const fy = clamp((y + this.country.boxM / 2) / this.cellM - 0.5, 0, n - 1.001)
    const i = Math.floor(fx)
    const j = Math.floor(fy)
    const u = fx - i
    const v = fy - j
    const k = j * n + i
    return (grid[k]! * (1 - u) + grid[k + 1]! * u) * (1 - v) + (grid[k + n]! * (1 - u) + grid[k + n + 1]! * u) * v
  }

  /** What the height file alone has there, with none of the small shapes, the road's cuttings or the lakes' banks. */
  fileHeight(x: number, y: number): number {
    return this.coarse(x, y)
  }

  /** Round between the grid's cells. */
  private round(x: number, y: number): number {
    const { n, grid } = this
    const fx = (x + this.country.boxM / 2) / this.cellM - 0.5
    const fy = (y + this.country.boxM / 2) / this.cellM - 0.5
    const i = Math.floor(fx)
    const j = Math.floor(fy)
    if (i < 1 || j < 1 || i > n - 3 || j > n - 3) return this.coarse(x, y)
    const u = fx - i
    const v = fy - j
    const row = (k: number) => {
      const a = grid[k - 1]!
      const b = grid[k]!
      const c = grid[k + 1]!
      const d = grid[k + 2]!
      return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)))
    }
    const k = j * n + i
    const a = row(k - n)
    const b = row(k)
    const c = row(k + n)
    const d = row(k + 2 * n)
    return b + 0.5 * v * (c - a + v * (2 * a - 5 * b + 4 * c - d + v * (3 * (b - c) + d - a)))
  }

  private rough(x: number, y: number): number {
    const { n, craggy } = this
    const fx = clamp((x + this.country.boxM / 2) / this.cellM - 0.5, 0, n - 1.001)
    const fy = clamp((y + this.country.boxM / 2) / this.cellM - 0.5, 0, n - 1.001)
    const i = Math.floor(fx)
    const j = Math.floor(fy)
    const u = fx - i
    const v = fy - j
    const k = j * n + i
    return ((craggy[k]! * (1 - u) + craggy[k + 1]! * u) * (1 - v) + (craggy[k + n]! * (1 - u) + craggy[k + n + 1]! * u) * v) / 255
  }

  /** The nearest road: exact within ROAD_EXACT_M, within a few tens of metres past it. */
  roadNear(x: number, y: number): Near {
    const { at, count } = this.road
    const m = FAR_CELLS
    const size = this.country.boxM / m
    const half = this.country.boxM / 2
    const far = this.farRoad[clamp(Math.floor((y + half) / size), 0, m - 1) * m + clamp(Math.floor((x + half) / size), 0, m - 1)]!
    if (far < 0) return { d: FAR_M, z: 0 }
    const rough = Math.hypot(at[far * 3]! - x, at[far * 3 + 1]! - y)
    const list = rough < ROAD_EXACT_M + 2 * size ? this.near.get(Math.floor(x / NEAR_CELL_M) * 100_003 + Math.floor(y / NEAR_CELL_M)) : undefined
    if (!list) return { d: rough, z: at[far * 3 + 2]! }
    let best = 1e18
    let z = 0
    let weight = 0
    let sum = 0
    for (const i of list) {
      const p = i * 3
      const q = ((i + 1) % count) * 3
      const dx = at[q]! - at[p]!
      const dy = at[q + 1]! - at[p + 1]!
      const t = clamp(((x - at[p]!) * dx + (y - at[p + 1]!) * dy) / (dx * dx + dy * dy))
      const d = (at[p]! + dx * t - x) ** 2 + (at[p + 1]! + dy * t - y) ** 2
      const h = at[p + 2]! + (at[q + 2]! - at[p + 2]!) * t
      if (d < best) {
        best = d
        z = h
      }
      const w = 1 / (d * d + 30)
      weight += w
      sum += w * h
    }
    // between two legs of a hairpin the ground is a mix of both
    return { d: Math.sqrt(best), z: best < 36 ? z : sum / weight }
  }

  /** The nearest lake's edge and its water. */
  lakeNear(x: number, y: number): Near & { bank?: number } {
    let d = FAR_M
    let z = 0
    let bank: number | undefined
    for (const l of this.country.lakes) {
      if (Math.abs(x - l.x) > LAKE_REACH_M || Math.abs(y - l.y) > LAKE_REACH_M) continue
      const e = lakeEdge(l, x, y)
      if (e < d) {
        d = e
        z = l.z
        bank = l.bank
      }
    }
    return { d, z, bank }
  }

  /** The ground's height. `out` is told how far the road and the nearest lake are. */
  height(x: number, y: number, detail: Detail, out?: { road: number; lake: number }): number {
    const road = this.roadNear(x, y)
    const wild = detail > 0 ? this.wild(x, y, detail, road.d) : this.coarse(x, y)
    const lake = this.lakeNear(x, y)
    if (out) {
      out.road = road.d
      out.lake = lake.d
    }
    let z = wild
    if (lake.bank !== undefined) {
      if (lake.d < lake.bank) {
        const shore = lake.z + (lake.d > 0 ? 0.25 + lake.d * 0.3 : Math.max(-14, lake.d * 0.3))
        z = lake.d < 0 ? Math.min(shore, z) : shore + (Math.max(z, lake.z + 0.4) - shore) * smooth(2, lake.bank, lake.d)
      }
    } else if (lake.d < 260) {
      const shore = lake.z + (lake.d > 0 ? 0.25 + lake.d * 0.045 + (lake.d / 70) ** 2 * 3 : Math.max(-14, lake.d * 0.16))
      // no hollow by the bank lies under the water; that lets go before the bank's reach ends, or it would end in a step
      const dry = Math.max(z, lake.z + 1.5 - 80 * smooth(110, 250, lake.d))
      z = lake.d < 0 ? shore : shore + (dry - shore) * smooth(20, 260, lake.d)
    }
    // nothing stands between the road and the water
    if (lake.bank === undefined && lake.d > 0 && lake.d < 700 && road.d < 700 && road.d + lake.d < 900) {
      const t = road.d / (road.d + lake.d)
      const cap = road.z + (lake.z + 0.5 - road.z) * t * t * (3 - 2 * t) + 1.2 * noise(x / 30, y / 30)
      if (z > cap) z = cap + (z - cap) * Math.max(smooth(620, 900, road.d + lake.d), smooth(110, 195, road.d))
    }
    if (road.d < 140) {
      // a verge level with the road, a shallow ditch, then up or down to the hillside
      const trod = this.country.trodM
      const side = road.z - (trod ? 0.02 : 0.1) - (!trod && road.d > 3.4 && road.d < 6 ? 0.18 : 0)
      const verged = side + (z - side) * smooth(trod ?? 4.2, (trod ? trod + 2 : 14) + (this.country.vergeM ?? 90) * smooth(0, 60, Math.abs(z - road.z)), road.d)
      z = verged + (z - verged) * Math.max(this.country.spans?.(x, y) ?? 0, this.country.cuts?.(x, y, this) ?? 0)
      // a crag on the lip of a cliff would hide what's below it
      if (this.country.lipM && road.d < this.country.lipM) {
        const open = road.z - 0.2 - 0.02 * road.d + 4 * Math.max(0, this.fileHeight(x, y) - road.z + 0.3)
        if (z > open) z = open + (z - open) * smooth(this.country.lipM * 0.6, this.country.lipM, road.d)
      }
    }
    if (this.country.rock && detail > 0 && road.d > ROCK_FROM_M) z += this.country.rock(x, y, z) * smooth(ROCK_FROM_M, ROCK_FROM_M + 11, road.d)
    return z
  }

  private wild(x: number, y: number, detail: Detail, roadM: number): number {
    const { shape } = this.country
    let z = this.round(x, y)
    if (shape) return shape(x, y, z, detail > 1, this, roadM)
    const rough = this.rough(x, y)
    if (rough > 0.004) z += rough * crags(x, y, CRAG_FROM, detail > 1 ? 8 : 6)
    z += (noise(x / 38, y / 38) - 0.5) * 5 * (1 - rough) + (noise(x / 11, y / 11) - 0.5) * 1.1
    if (detail > 1) z += (noise(x / 2.7, y / 2.7) - 0.5) * 0.22
    return z
  }

  /** Rise over run. */
  slope(x: number, y: number): number {
    return Math.hypot(this.height(x + 3, y, 1) - this.height(x - 3, y, 1), this.height(x, y + 3, 1) - this.height(x, y - 3, 1)) / 6
  }
}

