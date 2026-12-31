// The ground in squares: small fine ones about the rider, each step out twice
// as wide with cells twice as big, so mountains 15 km off cost no more than the
// verge. Every point also knows the height the next coarser square has it at,
// and slides to it before that square takes over, so nothing jumps or cracks.
import type { Detail, Land } from './land'

/** Cells along a square's side. */
export const TILE_CELLS = 48
/** The finest squares: 29 m wide in a 30 km country. */
export const FINEST = 10
/**
 * A square is split while the camera is nearer it than this many times its size: the big ones sooner, as they're what
 * stands on the skyline.
 */
export const splitAt = (level: number): number => (level <= SKYLINE ? 2.7 : 1.45)
const SKYLINE = 5

const M = TILE_CELLS + 1
/** How far a square's edge hangs down behind its neighbour's, in cells. */
const SKIRT_CELLS = 1.2

export interface TileKey {
  level: number
  /** Which square along, from the west and from the south. */
  i: number
  j: number
}

export interface Tile {
  /** Its south-west corner and its size, metres. */
  x: number
  y: number
  size: number
  low: number
  high: number
  /** East, up, south of the corner, the way three.js has them. */
  position: Float32Array
  normal: Int8Array
  /** How far off the road and the nearest lake are, what to add to the height to be the coarser square's, and how far off it has to be that by. */
  about: Float32Array
  /** Its triangles, where it's broken rock (`Country.rock`): each cut along the slope, or a cliff comes out as saw teeth. Without it, `tileIndex`. */
  index?: Uint16Array
}

export const tileSize = (boxM: number, level: number): number => boxM / 2 ** level

const detailOf = (cellM: number): Detail => (cellM < 2.5 ? 2 : cellM < 5.5 ? 1 : 0)

export function buildTile(land: Land, { level, i, j }: TileKey): Tile {
  const size = tileSize(land.country.boxM, level)
  const cell = size / TILE_CELLS
  const x0 = i * size - land.country.boxM / 2
  const y0 = j * size - land.country.boxM / 2
  const goneBy = level > 0 ? 2 * size * splitAt(level - 1) : 1e9
  const detail = detailOf(cell)
  const coarser = level > 0 ? detailOf(cell * 2) : detail
  // one more point all round, for which way the edges face
  const W = M + 2
  const z = new Float32Array(W * W)
  const road = new Float32Array(W * W)
  const lake = new Float32Array(W * W)
  const out = { road: 0, lake: 0 }
  let low = Infinity
  let high = -Infinity
  for (let b = 0; b < W; b++) {
    for (let a = 0; a < W; a++) {
      const k = b * W + a
      const h = land.height(x0 + (a - 1) * cell, y0 + (b - 1) * cell, detail, out)
      z[k] = h
      road[k] = out.road
      lake[k] = out.lake
      if (h < low) low = h
      if (h > high) high = h
    }
  }
  const wides: number[] = []
  /** The coarser square's height at each of its own points here. */
  const wide = (a: number, b: number): number =>
    coarser === detail ? z[(b + 1) * W + a + 1]! : (wides[(b >> 1) * (TILE_CELLS / 2 + 1) + (a >> 1)] ??= land.height(x0 + a * cell, y0 + b * cell, coarser))
  const slideTo = (a: number, b: number): number => {
    const ox = a & 1
    const oy = b & 1
    if (!ox && !oy) return wide(a, b)
    if (ox && !oy) return (wide(a - 1, b) + wide(a + 1, b)) / 2
    if (!ox) return (wide(a, b - 1) + wide(a, b + 1)) / 2
    return (wide(a + 1, b - 1) + wide(a - 1, b + 1)) / 2
  }

  const count = M * M + 4 * M
  const position = new Float32Array(count * 3)
  const normal = new Int8Array(count * 4)
  const about = new Float32Array(count * 4)
  const set = (v: number, a: number, b: number, down: number) => {
    const k = (b + 1) * W + a + 1
    position[v * 3] = a * cell
    position[v * 3 + 1] = z[k]! - down
    position[v * 3 + 2] = -b * cell
    const gx = (z[k + 1]! - z[k - 1]!) / (2 * cell)
    const gy = (z[k + W]! - z[k - W]!) / (2 * cell)
    const l = 127 / Math.sqrt(gx * gx + gy * gy + 1)
    normal[v * 4] = -gx * l
    normal[v * 4 + 1] = l
    normal[v * 4 + 2] = gy * l
    about[v * 4] = Math.min(5000, road[k]!)
    about[v * 4 + 1] = Math.min(5000, lake[k]!)
    about[v * 4 + 2] = level > 0 ? slideTo(a, b) - z[k]! : 0
    about[v * 4 + 3] = goneBy
  }
  for (let b = 0; b < M; b++) for (let a = 0; a < M; a++) set(b * M + a, a, b, 0)
  const down = cell * SKIRT_CELLS
  for (let s = 0; s < M; s++) {
    set(M * M + s, s, 0, down)
    set(M * M + M + s, s, M - 1, down)
    set(M * M + 2 * M + s, 0, s, down)
    set(M * M + 3 * M + s, M - 1, s, down)
  }
  const tile: Tile = { x: x0, y: y0, size, low: low - down, high, position, normal, about }
  if (land.country.rock && detail > 0) tile.index = alongSlopes(position)
  return tile
}

let alike: Uint16Array | null = null

/** The square's triangles with each pair cut between the two corners nearest in height. */
function alongSlopes(position: Float32Array): Uint16Array | undefined {
  const idx = new Uint16Array((alike ??= tileIndex()))
  const up = (v: number): number => position[v * 3 + 1]!
  let turned = false
  for (let b = 0; b < TILE_CELLS; b++) {
    for (let a = 0; a < TILE_CELLS; a++) {
      const k = b * M + a
      if (Math.abs(up(k) - up(k + M + 1)) >= Math.abs(up(k + 1) - up(k + M))) continue
      idx.set([k, k + 1, k + M + 1, k, k + M + 1, k + M], (b * TILE_CELLS + a) * 6)
      turned = true
    }
  }
  return turned ? idx : undefined
}

/** The triangles of every square, all alike. */
export function tileIndex(): Uint16Array {
  const idx: number[] = []
  for (let b = 0; b < TILE_CELLS; b++) {
    for (let a = 0; a < TILE_CELLS; a++) {
      const k = b * M + a
      idx.push(k, k + 1, k + M, k + 1, k + M + 1, k + M)
    }
  }
  const skirt = (from: number, edge: (s: number) => number, flip: boolean) => {
    for (let s = 0; s < TILE_CELLS; s++) {
      const [a, b, c, d] = [edge(s), edge(s + 1), from + s, from + s + 1]
      if (flip) idx.push(a, b, c, b, d, c)
      else idx.push(a, c, b, b, c, d)
    }
  }
  skirt(M * M, (s) => s, false)
  skirt(M * M + M, (s) => (M - 1) * M + s, true)
  skirt(M * M + 2 * M, (s) => s * M, true)
  skirt(M * M + 3 * M, (s) => s * M + M - 1, false)
  return new Uint16Array(idx)
}

/** How far a place is from a square, 0 when it's in it. */
export function tileFrom(boxM: number, k: TileKey, x: number, y: number): number {
  const size = tileSize(boxM, k.level)
  const x0 = k.i * size - boxM / 2
  const y0 = k.j * size - boxM / 2
  return Math.hypot(Math.max(x0 - x, 0, x - x0 - size), Math.max(y0 - y, 0, y - y0 - size))
}

/** Up to here the squares are the whole country's shape, asked for before anything finer. */
const SHAPE_LEVEL = 4

/**
 * Which squares to work out first from a place: the whole country coarsely, then what's underfoot at every size before
 * anything further off, as a square too coarse for the road it's under covers it.
 */
export function soonest(boxM: number, x: number, y: number, keys: readonly TileKey[]): TileKey[] {
  const by = (k: TileKey) => (k.level <= SHAPE_LEVEL ? k.level - 100 : tileFrom(boxM, k, x, y))
  return keys.map((k) => ({ k, d: by(k) })).sort((a, b) => a.d - b.d || a.k.level - b.k.level).map((o) => o.k)
}

/** The squares to draw from a place, coarse to fine. `split` can refuse one whose parts aren't built yet; `reach` under 1 splits them that much nearer. */
export function tilesFrom(boxM: number, x: number, y: number, split: (k: TileKey) => boolean = () => true, reach = 1): TileKey[] {
  const out: TileKey[] = []
  const visit = (k: TileKey) => {
    const size = tileSize(boxM, k.level)
    if (k.level < FINEST && tileFrom(boxM, k, x, y) < splitAt(k.level) * size * reach && split(k)) {
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) visit({ level: k.level + 1, i: k.i * 2 + a, j: k.j * 2 + b })
    } else out.push(k)
  }
  visit({ level: 0, i: 0, j: 0 })
  return out
}

export const tileId = (k: TileKey): number => (k.level * 4096 + k.i) * 4096 + k.j
