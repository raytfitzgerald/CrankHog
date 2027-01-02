// What the light does over a whole country, worked out once: where the
// mountains' shadows fall, how deep in a gully every place is, and which way
// the ground faces: one picture, four numbers to a cell. And a small one of
// how deep it is in the land's larger hollows.
import { clamp } from './noise'

export interface Shade {
  /** To a cell: sunlight, gully (128 is level with the ground about it, over is lower), and the way it faces east and north. */
  px: Uint8Array
  n: number
  /** The hollows, 128 level again, `m` cells across. */
  hollow: Uint8Array
  m: number
}

/** The land about a place is this far round it, and the ground about it this far. */
const HOLLOW_M = 264
const GULLY_M = 36
/** The hollows' picture has a cell for this many of the land's, each way. */
const HOLLOW_CELLS = 4
/** A mountain's shadow goes from full to none over this much height at its edge, in the middle of the day. */
const SOFT_M = 14

export function bakeShade(grid: Float32Array, n: number, cellM: number, sunAz: number, sunEl: number, softM = SOFT_M): Shade {
  const px = new Uint8Array(n * n * 4)
  const about = blur(grid, n, Math.max(1, Math.round(GULLY_M / cellM)))
  const lit = shadows(grid, n, cellM, sunAz, sunEl, softM)
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const k = y * n + x
      const z = grid[k]!
      const gx = (grid[y * n + Math.min(n - 1, x + 1)]! - grid[y * n + Math.max(0, x - 1)]!) / (2 * cellM)
      const gy = (grid[Math.min(n - 1, y + 1) * n + x]! - grid[Math.max(0, y - 1) * n + x]!) / (2 * cellM)
      const l = Math.sqrt(gx * gx + gy * gy + 1)
      px[k * 4] = lit[k]!
      px[k * 4 + 1] = clamp(128 + (about[k]! - z) * 5, 0, 255)
      px[k * 4 + 2] = 127.5 - (gx / l) * 127.5
      px[k * 4 + 3] = 127.5 - (gy / l) * 127.5
    }
  }
  return { px, n, ...hollows(grid, n, cellM) }
}

function hollows(grid: Float32Array, n: number, cellM: number): Pick<Shade, 'hollow' | 'm'> {
  const m = n / HOLLOW_CELLS
  const small = new Float32Array(m * m)
  for (let y = 0; y < m * HOLLOW_CELLS; y++) {
    const row = Math.floor(y / HOLLOW_CELLS) * m
    for (let x = 0; x < m * HOLLOW_CELLS; x++) small[row + Math.floor(x / HOLLOW_CELLS)]! += grid[y * n + x]! / HOLLOW_CELLS ** 2
  }
  const about = blur(small, m, Math.round(HOLLOW_M / (cellM * HOLLOW_CELLS)))
  const hollow = new Uint8Array(m * m)
  for (let k = 0; k < hollow.length; k++) hollow[k] = clamp(128 + (about[k]! - small[k]!) * 0.9, 0, 255)
  return { hollow, m }
}

/** Only the sunlight of it, for a sun that's moved on. */
export const bakeSun = (grid: Float32Array, n: number, cellM: number, sunAz: number, sunEl: number, softM = SOFT_M): Uint8Array<ArrayBuffer> => shadows(grid, n, cellM, sunAz, sunEl, softM)

/** The shadow's height is handed from cell to cell away from the sun, dropping as the light does, so once over the land does it. */
function shadows(h: Float32Array, n: number, cellM: number, az: number, el: number, softM: number): Uint8Array<ArrayBuffer> {
  const rad = Math.PI / 180
  const dx = Math.sin(az * rad)
  const dy = Math.cos(az * rad)
  const alongX = Math.abs(dx) > Math.abs(dy)
  const main = alongX ? dx : dy
  const side = alongX ? dy : dx
  const lean = side / Math.abs(main)
  const drop = Math.tan(el * rad) * cellM * Math.sqrt(1 + lean * lean)
  const out = new Uint8Array(n * n)
  let was = new Float32Array(n).fill(-1e6)
  let now = new Float32Array(n)
  for (let a = 0; a < n; a++) {
    // starting on the sun's side
    const i = main > 0 ? n - 1 - a : a
    for (let b = 0; b < n; b++) {
      const f = clamp(b + lean, 0, n - 1.001)
      const b0 = Math.floor(f)
      const t = f - b0
      const top = was[b0]! * (1 - t) + was[b0 + 1]! * t - drop
      const k = alongX ? b * n + i : i * n + b
      const z = h[k]!
      out[k] = 255 * clamp(1 - (top - z) / softM)
      now[b] = Math.max(z, top)
    }
    ;[was, now] = [now, was]
  }
  return out
}

/** The mean of the square about each cell, twice over. */
export function blur(h: Float32Array, n: number, r: number): Float32Array {
  let from = h
  for (let pass = 0; pass < 2; pass++) {
    const across = new Float32Array(n * n)
    const out = new Float32Array(n * n)
    const w = 1 / (2 * r + 1)
    for (let y = 0; y < n; y++) {
      const row = y * n
      let s = 0
      for (let i = -r; i <= r; i++) s += from[row + clamp(i, 0, n - 1)]!
      for (let x = 0; x < n; x++) {
        across[row + x] = s * w
        s += from[row + Math.min(n - 1, x + r + 1)]! - from[row + Math.max(0, x - r)]!
      }
    }
    // a whole row at a time: down each column in turn is far slower on a grid this size
    const s = new Float64Array(n)
    for (let i = -r; i <= r; i++) {
      const row = clamp(i, 0, n - 1) * n
      for (let x = 0; x < n; x++) s[x]! += across[row + x]!
    }
    for (let y = 0; y < n; y++) {
      const add = Math.min(n - 1, y + r + 1) * n
      const less = Math.max(0, y - r) * n
      for (let x = 0; x < n; x++) {
        out[y * n + x] = s[x]! * w
        s[x]! += across[add + x]! - across[less + x]!
      }
    }
    from = out
  }
  return from
}

/** The sunlight at a place, 0 in a mountain's shadow to 1. */
export function sunAt(shade: Shade, boxM: number, x: number, y: number): number {
  const { px, n } = shade
  const fx = clamp(((x + boxM / 2) / boxM) * n - 0.5, 0, n - 1.001)
  const fy = clamp(((y + boxM / 2) / boxM) * n - 0.5, 0, n - 1.001)
  const i = Math.floor(fx)
  const j = Math.floor(fy)
  const u = fx - i
  const v = fy - j
  const at = (a: number, b: number) => px[(b * n + a) * 4]!
  return ((at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v) / 255
}
