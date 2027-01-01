import type { Land } from '../land'
import { clamp } from '../noise'
import type { Lit, Sheet } from './rock'
import type { River } from './walls'

/** Bends of the river to a piece. */
const BENDS = 48
/** Across it, from bank to bank; the outermost lie under the sand. */
const ACROSS = [-1.25, -1, -0.8, -0.4, 0, 0.4, 0.8, 1, 1.25] as const
const LOOK_M = 420

export const riverPieces = (r: River): number => Math.ceil((r.count - 1) / BENDS)

/** How high the land stands that way from the water, as a share of straight up. */
function skyline(land: Land, x: number, y: number, z: number, dx: number, dy: number): number {
  let most = 0
  for (let d = 14; d < LOOK_M; d += 6 + d * 0.12) most = Math.max(most, (land.fileHeight(x + dx * d, y + dy * d) - z) / d)
  return Math.atan(most) / (Math.PI / 2)
}

/**
 * A length of the river. It faces the way it flows; `about` is the skyline to its left and right, the sun, and how deep it
 * is, and `along` the metres from its start.
 */
export function buildRiver(r: River, piece: number, land: Land, lit: Lit): Sheet {
  const from = piece * BENDS
  const to = Math.min(r.count - 1, from + BENDS)
  const rows = to - from + 1
  const wide = ACROSS.length
  const at: [number, number, number] = [r.x[from]!, r.y[from]!, r.z[from]!]
  const pos = new Float32Array(rows * wide * 3)
  const nor = new Int8Array(rows * wide * 4)
  const along = new Float32Array(rows * wide)
  const about = new Uint8Array(rows * wide * 4)
  const index = new Uint32Array((rows - 1) * (wide - 1) * 6)
  let m = 0
  for (let i = 1; i <= from; i++) m += Math.hypot(r.x[i]! - r.x[i - 1]!, r.y[i]! - r.y[i - 1]!)
  let o = 0
  for (let i = 0; i < rows; i++) {
    const k = from + i
    if (i > 0) m += Math.hypot(r.x[k]! - r.x[k - 1]!, r.y[k]! - r.y[k - 1]!)
    const a = Math.max(0, k - 1)
    const b = Math.min(r.count - 1, k + 1)
    const l = Math.hypot(r.x[b]! - r.x[a]!, r.y[b]! - r.y[a]!) || 1
    const [tx, ty] = [(r.x[b]! - r.x[a]!) / l, (r.y[b]! - r.y[a]!) / l]
    const [x, y, z] = [r.x[k]!, r.y[k]!, r.z[k]!]
    const left = skyline(land, x, y, z, -ty, tx)
    const right = skyline(land, x, y, z, ty, -tx)
    ACROSS.forEach((c, j) => {
      const p = i * wide + j
      const d = c * r.half[k]!
      pos[p * 3] = x + ty * d - at[0]
      pos[p * 3 + 1] = y - tx * d - at[1]
      pos[p * 3 + 2] = z - at[2]
      nor[p * 4] = Math.round(tx * 127)
      nor[p * 4 + 1] = Math.round(ty * 127)
      along[p] = m
      about[p * 4] = Math.round(clamp(left) * 255)
      about[p * 4 + 1] = Math.round(clamp(right) * 255)
      about[p * 4 + 2] = Math.round(lit(x + ty * d, y - tx * d, z + 1) * 255)
      about[p * 4 + 3] = Math.round(clamp(1.02 - c * c) * 255)
      if (i === 0 || j === 0) return
      index.set([p - wide - 1, p - 1, p - wide, p - wide, p - 1, p], o)
      o += 6
    })
  }
  return { at, pos, nor, along, about, index }
}
