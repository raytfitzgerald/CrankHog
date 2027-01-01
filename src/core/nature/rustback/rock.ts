// Rustback Canyon's rock walls as shapes: each stretch of a wall is a sheet
// folded over ledges and round buttresses, finer the nearer it is, so a wall can
// hang over the road, which a height map can't. Pure, and built in the worker.
import { clamp, noise, smooth } from '../noise'
import type { Places } from './places'
import type { Rock, Wall } from './walls'

/** How a wall is built, foot to top: how high each stretch goes and how far back it leans, in parts of a whole. */
interface Style {
  beds: readonly (readonly [number, number])[]
  /** How much the beds change along the wall, and how much its face stands in and out, m for one 100 m high. */
  vary: number
  lumps: number
  /** Upright blocks parted by joints: how wide, and how far one stands behind the next. */
  block: number
  back: number
  /** How far a cliff's top hangs over its foot. */
  lip: number
}
/** In the order rustback-land.py numbers them. */
export const STYLES: readonly Style[] = [
  { beds: [[26, 40], [70, 5], [8, 18], [34, 3], [12, 28], [60, 6], [14, 26]], vary: 0.55, lumps: 9, block: 15, back: 3.4, lip: 1.8 },
  { beds: [[10, 22], [116, 9], [6, 12], [64, 5], [12, 22]], vary: 0.45, lumps: 11, block: 22, back: 4.2, lip: 2.4 },
  { beds: [[24, 30], [26, 2], [5, 16], [32, 3], [7, 18], [22, 2], [5, 20], [36, 3], [8, 24]], vary: 0.7, lumps: 7, block: 11, back: 2.4, lip: 1.6 },
  { beds: [[2, 1], [50, 4], [44, 4], [6, 12]], vary: 0.2, lumps: 1, block: 40, back: 0.3, lip: 0.2 },
  { beds: [[30, 40], [15, 2], [5, 16], [12, 2], [4, 12]], vary: 0.6, lumps: 8, block: 9, back: 2, lip: 1.1 },
  { beds: [[14, 20], [46, 3], [4, 6], [54, 4], [3, 3], [26, 3], [5, 8]], vary: 0.5, lumps: 8, block: 13, back: 3.4, lip: 1.4 },
  { beds: [[16, 24], [40, 9], [18, 20], [34, 16], [16, 34]], vary: 0.6, lumps: 12, block: 30, back: 1.6, lip: 0.6 },
]
const SLOT = 3

/** Metres between a sheet's points at each level, and how far off a stretch may be to be drawn at it. */
export const ROCK_LEVELS = [
  { stepM: 0.8, reachM: 95 },
  { stepM: 1.9, reachM: 330 },
  { stepM: 5, reachM: 1300 },
  { stepM: 13, reachM: 60_000 },
] as const
export const PART_M = 72
export const partsOf = (w: Wall): number => Math.max(1, Math.round(w.lengthM / PART_M))

/** A stretch of rock: metres from `at` (x east, y north, z up), and what its shader wants to know of each point. */
export interface Sheet {
  at: [number, number, number]
  pos: Float32Array<ArrayBuffer>
  /** Which way it faces, -127 to 127, four to a point. */
  nor: Int8Array<ArrayBuffer>
  /** Metres along the wall, for each point. */
  along: Float32Array<ArrayBuffer>
  /** Open sky, sun, how fresh the face is, and how high up its wall it is, 0 to 255. */
  about: Uint8Array<ArrayBuffer>
  index: Uint32Array<ArrayBuffer>
}

const n2 = (x: number, y: number) => 2 * noise(x, y) - 1
const hash = (a: number, b: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return s - Math.floor(s)
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** The outline of the hollow the road goes under, [out over the road, up], m from the wall's foot. */
const HOLLOW: readonly (readonly [number, number])[] = [[2, -3], [-3, 1], [-9, 8], [-13, 20], [-12, 31], [-5, 42], [7, 50], [19, 55.5], [27, 60], [29, 65], [27, 78], [24, 100]]

interface Spot { x: number; y: number; nx: number; ny: number; foot: number; top: number; run: number; alcove: number; style: number; mix: number }

/** Where a wall's foot is so far along it, and which way is into the rock. */
function spotAt(w: Wall, s: number, out: Spot): Spot {
  const n = w.count
  let d = s
  if (w.closed) d = ((s % w.lengthM) + w.lengthM) % w.lengthM
  let lo = 0
  let hi = n - 1
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1
    if (w.along[m]! <= d) lo = m
    else hi = m
  }
  let i = lo
  if (d >= w.along[n - 1]! && w.closed) i = n - 1
  const j = (k: number) => (w.closed ? (k + n) % n : Math.min(n - 1, Math.max(0, k)))
  const from = w.along[i]!
  const to = i === n - 1 ? w.lengthM : w.along[i + 1]!
  const t = to > from ? (d - from) / (to - from) : 0
  const [a, b, c, e] = [j(i - 1), i, j(i + 1), j(i + 2)]
  const round = (v: Float32Array) => 0.5 * (2 * v[b]! + t * (v[c]! - v[a]! + t * (2 * v[a]! - 5 * v[b]! + 4 * v[c]! - v[e]! + t * (3 * (v[b]! - v[c]!) + v[e]! - v[a]!))))
  // the way in is smoother than the line itself, so the ledges don't fold where it turns
  const [p, q] = [j(i - 2), j(i + 3)]
  const tx = lerp(w.x[c]! - w.x[p]!, w.x[q]! - w.x[b]!, t)
  const ty = lerp(w.y[c]! - w.y[p]!, w.y[q]! - w.y[b]!, t)
  const l = Math.hypot(tx, ty) || 1
  out.x = round(w.x)
  out.y = round(w.y)
  out.nx = -ty / l
  out.ny = tx / l
  out.foot = lerp(w.foot[b]!, w.foot[c]!, t)
  out.top = lerp(w.top[b]!, w.top[c]!, t)
  out.run = lerp(w.run[b]!, w.run[c]!, t)
  out.alcove = lerp(w.alcove[b]!, w.alcove[c]!, t)
  out.style = w.style[t < 0.5 ? b : c]!
  return out
}

const NEARBY_M = [-100, -70, -40, -18, 18, 40, 70, 100]
/** How high the rock once stood here: where a wall comes down in a short way its layers stay level, and their tops are gone. */
function stood(w: Wall, s: number, H: number): number {
  const a: Spot = { x: 0, y: 0, nx: 0, ny: 0, foot: 0, top: 0, run: 0, alcove: 0, style: 0, mix: 0 }
  let most = H
  for (const d of NEARBY_M) {
    if (!w.closed && (s + d < 0 || s + d > w.lengthM)) continue
    spotAt(w, s + d, a)
    most = Math.max(most, a.top - a.foot - 0.5 * Math.abs(d))
  }
  return most
}

/** One column of a wall: its points from under its foot to behind its top, [back, up] from the foot. */
function profile(w: Wall, seed: number, s: number, p: Spot, rows: readonly number[], back: Float32Array, up: Float32Array, fresh: Float32Array): void {
  const style = STYLES[p.style]!
  const H = Math.max(3, p.top - p.foot)
  const beds = style.beds.length
  const whole = p.style === SLOT ? H : stood(w, s, H)
  // the beds here, thicker and thinner along the wall
  let sumH = 0
  let sumB = 0
  const h = new Array<number>(beds)
  const b = new Array<number>(beds)
  for (let k = 0; k < beds; k++) {
    const [rise, lean] = style.beds[k]!
    h[k] = rise * Math.max(0.12, 1 + style.vary * 1.5 * n2(s / 170 + k * 7.3, seed + k) + style.vary * 0.6 * n2(s / 46 + k * 3.1, seed + 40))
    b[k] = lean * Math.max(0.1, 1 + style.vary * 1.7 * n2(s / 120 + k * 5.7, seed + 20 + k))
    sumH += h[k]!
    sumB += b[k]!
  }
  const m = Math.min(1.4, H / 100)
  const amp = style.lumps * Math.min(1, H / 70)
  // how the whole face stands in and out here
  const bulge = amp * (n2(s / 62, seed + 3) + 0.5 * n2(s / 23, seed + 5))
  const warp = s + 5 * n2(s / 31, seed + 9)
  const cell = Math.floor(warp / style.block)
  const within = warp / style.block - cell
  const crack = Math.exp(-((Math.min(within, 1 - within) * style.block) ** 2) / 0.5)
  const worn = 1 - 0.13 * Math.max(0, n2(s / 40, seed + 13)) - (p.style === 5 ? 0.1 * hash(cell, seed) ** 2 : 0.07 * hash(cell, seed) ** 3)
  const hollow = p.alcove
  let r = 0
  const put = (outBack: number, height: number, f: number) => {
    back[r] = outBack
    up[r] = height
    fresh[r] = f
    r++
  }
  put(-4 - 0.03 * H, -3.5, 0)
  let y = 0
  let x = 0
  for (let k = 0; k < beds; k++) {
    const dh = (h[k]! / sumH) * whole
    const db = (b[k]! / sumB) * p.run
    const steep = smooth(1.2, 4, dh / Math.max(0.2, db))
    const behind = steep * style.back * m * (hash(cell, k + seed * 3) - 0.35)
    const count = rows[k]!
    for (let i = 1; i <= count; i++) {
      const t = i / count
      const yy = y + dh * t
      const q = Math.min(1, yy / H)
      let out = bulge * (0.35 + 0.65 * smooth(0, 0.2, q)) * (1 - 0.35 * q) - behind
      // each cliff hangs a little over its own foot, and joints run up it
      out += steep * style.lip * Math.min(1, dh / 18) * (smooth(0.55, 0.97, t) - 0.6 * (1 - smooth(0, 0.16, t))) * (0.5 + hash(cell + 7, k))
      out -= steep * crack * (1.1 + 1.6 * hash(cell, k)) * m
      if (p.style === SLOT) {
        // water-worn: long swells that lean with the height, the same on both sides of the way through
        const [px, py] = [p.x / 21, p.y / 21]
        out = 2.1 * n2(px + yy / 34, py - yy / 40) * smooth(1, 9, yy) + 1.1 * n2(px * 2.3 - yy / 13, py * 2.3 + 4) + 0.45 * n2(px * 4 + yy / 7, py * 4) * smooth(1, 5, yy)
      }
      out += (1.1 * n2(s / 8.5, yy / 11 + seed) + 0.45 * n2(s / 3.1 + 9, yy / 2.6)) * (p.style === SLOT ? 0.12 : 0.35 + 0.65 * steep)
      put(x + db * t - out, Math.min(yy, H * worn + 0.12 * (Math.min(yy, H) - H * worn) + 0.02 * Math.max(0, yy - H)), steep * (1 - 0.4 * hash(cell, k + 9)))
    }
    y += dh
    x += db
  }
  const last = up[r - 1]!
  const rim = back[r - 1]!
  const lift = Math.max(0, H - last)
  put(rim + 7, last + lift * 0.5 + 0.35, 0)
  put(rim + 15, last + lift * 0.9 + 0.3, 0)
  put(rim + 40, last + lift - 5, 0)
  if (hollow > 0.01) {
    // the same rows, spread along the hollow's outline
    const total = r
    let len = 0
    const cum = HOLLOW.map((q, i) => (len += i ? Math.hypot(q[0] - HOLLOW[i - 1]![0], q[1] - HOLLOW[i - 1]![1]) : 0))
    const share = 0.8
    for (let i = 0; i < total; i++) {
      const t = i / (total - 1)
      let bx: number
      let by: number
      if (t < share) {
        const d = (t / share) * len
        let k = 1
        while (k < HOLLOW.length - 1 && cum[k]! < d) k++
        const u = (d - cum[k - 1]!) / (cum[k]! - cum[k - 1]!)
        const wave = 1.6 * n2(s / 19, d / 15) + 0.7 * n2(s / 6.5, d / 5) + 0.25 * n2(s / 2, d / 1.7)
        bx = -lerp(HOLLOW[k - 1]![0], HOLLOW[k]![0], u) + wave
        by = lerp(HOLLOW[k - 1]![1], HOLLOW[k]![1], u) + wave * 0.6
      } else {
        const u = (t - share) / (1 - share)
        bx = lerp(-24, p.run + 34, u * u)
        by = lerp(100, H - 3 * smooth(0.8, 1, u), smooth(0, 0.55, u))
      }
      const mix = smooth(0, 1, hollow)
      back[i] = lerp(back[i]!, bx, mix)
      up[i] = lerp(up[i]!, by, mix)
      fresh[i] = lerp(fresh[i]!, 0.8, mix)
    }
  }
}

/** How much sun gets to a place, 0 to 1. */
export type Lit = (x: number, y: number, z: number) => number

/** Which way each point of a grid faces, from its neighbours; `cols` and `rows` across, written as four signed bytes. */
function facing(grid: Float32Array, cols: number, rows: number, c: number, r: number, out: Float32Array): void {
  const at = (a: number, b: number) => (Math.min(cols - 1, Math.max(0, a)) * rows + Math.min(rows - 1, Math.max(0, b))) * 3
  const [e, w, u, d] = [at(c + 1, r), at(c - 1, r), at(c, r + 1), at(c, r - 1)]
  const [ax, ay, az] = [grid[e]! - grid[w]!, grid[e + 1]! - grid[w + 1]!, grid[e + 2]! - grid[w + 2]!]
  const [bx, by, bz] = [grid[u]! - grid[d]!, grid[u + 1]! - grid[d + 1]!, grid[u + 2]! - grid[d + 2]!]
  const [nx, ny, nz] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx]
  const l = Math.hypot(nx, ny, nz) || 1
  out[0] = nx / l
  out[1] = ny / l
  out[2] = nz / l
}

/** Points to a sheet: columns `pad`ded by one each side for the way they face, then a skirt at both ends to hide the joins. */
function sheetOf(grid: Float32Array, along: Float32Array, about: Float32Array, cols: number, rows: number, at: [number, number, number], skirtM: number): Sheet {
  const inner = cols - 2
  const wide = inner + 2
  const count = wide * rows
  const pos = new Float32Array(count * 3)
  const nor = new Int8Array(count * 4)
  const far = new Float32Array(count)
  const info = new Uint8Array(count * 4)
  const n = new Float32Array(3)
  for (let c = 0; c < wide; c++) {
    const from = Math.min(inner, Math.max(1, c))
    const skirt = c === 0 || c === wide - 1
    for (let r = 0; r < rows; r++) {
      const g = from * rows + r
      const k = c * rows + r
      facing(grid, cols, rows, from, r, n)
      for (let a = 0; a < 3; a++) {
        pos[k * 3 + a] = grid[g * 3 + a]! - at[a]! - (skirt ? n[a]! * skirtM : 0)
        nor[k * 4 + a] = Math.round(n[a]! * 127)
      }
      far[k] = along[from]!
      for (let a = 0; a < 4; a++) info[k * 4 + a] = Math.round(clamp(about[g * 4 + a]!) * 255)
    }
  }
  const index = new Uint32Array((wide - 1) * (rows - 1) * 6)
  let o = 0
  for (let c = 0; c < wide - 1; c++) {
    for (let r = 0; r < rows - 1; r++) {
      const a = c * rows + r
      const b = a + rows
      index.set([a, b, a + 1, a + 1, b, b + 1], o)
      o += 6
    }
  }
  return { at, pos, nor, along: far, about: info, index }
}

/** Every fourth point's sun, and straight between them: it's the slowest thing to ask. */
function sunOver(grid: Float32Array, about: Float32Array, cols: number, rows: number, stepM: number, lit: Lit, off: (c: number) => readonly [number, number]): void {
  const every = Math.max(1, Math.round(5 / stepM))
  const have = new Map<number, number>()
  const at = (c: number, r: number) => {
    const k = c * rows + r
    let v = have.get(k)
    if (v === undefined) {
      const [ox, oy] = off(c)
      v = lit(grid[k * 3]! + ox, grid[k * 3 + 1]! + oy, grid[k * 3 + 2]!)
      have.set(k, v)
    }
    return v
  }
  for (let c = 0; c < cols; c++) {
    const c0 = Math.min(cols - 1, Math.floor(c / every) * every)
    const c1 = Math.min(cols - 1, c0 + every)
    const u = c1 > c0 ? (c - c0) / (c1 - c0) : 0
    for (let r = 0; r < rows; r++) {
      const r0 = Math.min(rows - 1, Math.floor(r / every) * every)
      const r1 = Math.min(rows - 1, r0 + every)
      const v = r1 > r0 ? (r - r0) / (r1 - r0) : 0
      const i = (c * rows + r) * 4 + 1
      about[i] = about[i]! * lerp(lerp(at(c0, r0), at(c1, r0), u), lerp(at(c0, r1), at(c1, r1), u), v)
    }
  }
}

/** A butte this short round its foot is a lone stack. */
const STACK_M = 260
/** How far from a join a wall starts to turn into the next part's kind, m, and how finely that one's asked, points a bed. */
const MEET_M = 26
const OTHER_ROWS = 7

const centreOf = (w: Wall): [number, number] => [w.x.reduce((a, v) => a + v / w.count, 0), w.y.reduce((a, v) => a + v / w.count, 0)]
/** Round a butte the noise has to meet itself, so it's asked by place. */
const around = (p: Spot): number => 400 + (p.x + p.y) * 0.71 + 160 * Math.sin((p.x - p.y) / 170)

/** How often along a wall how deep the rock is there is worked out, m. */
const DEEP_M = 4

/** How far in from a place on a wall's foot, straight in, before another stretch of wall is clearly nearer: a fin's middle, or where a nose's sides meet. */
function deepAt(places: Places, p: Spot): number {
  const far = p.run + 44
  for (let b = 5; b < far; b += 3 + b * 0.08) {
    const near = places.wall(p.x + p.nx * b, p.y + p.ny * b)
    if (near && -near.out < 0.72 * Math.min(b, 50)) return b
  }
  return far * 1.5
}

/** `deepAt` for the length of a part, even along the wall; neighbouring parts ask at the same places, so they agree. */
function depths(places: Places, w: Wall, s0: number, s1: number): (s: number) => number {
  const from = Math.floor(s0 / DEEP_M) - 4
  const count = Math.ceil(s1 / DEEP_M) + 5 - from
  const spot: Spot = { x: 0, y: 0, nx: 0, ny: 0, foot: 0, top: 0, run: 0, alcove: 0, style: 0, mix: 0 }
  const each = Array.from({ length: count }, (_, k) => {
    const s = (from + k) * DEEP_M
    return deepAt(places, spotAt(w, w.closed ? s : clamp(s, 0, w.lengthM), spot))
  })
  const even = each.map((_, k) => {
    let [sum, all] = [0, 0]
    for (let d = -3; d <= 3; d++) {
      const v = each[k + d]
      if (v === undefined) continue
      const much = Math.exp((-d * d) / 4)
      sum += much / v
      all += much
    }
    return all / sum
  })
  return (s) => {
    const at = s / DEEP_M - from
    const k = Math.min(count - 2, Math.max(0, Math.floor(at)))
    return lerp(even[k]!, even[k + 1]!, clamp(at - k))
  }
}

/** How far in the way into the rock is worked out afresh, m. */
const WAYS_M = [0, 10, 24, 48, 85, 140, 220]
/**
 * The way into the rock from a place on a wall, for each of WAYS_M: the deeper, the more of the wall to both sides it goes
 * by. Straight in from a tight corner the ledges high up would run into each other and tear.
 */
function waysIn(w: Wall, s: number, p: Spot, deepest: number, x: Float32Array, y: Float32Array): void {
  x[0] = p.nx
  y[0] = p.ny
  const a: Spot = { ...p }
  for (let i = 1; i < WAYS_M.length; i++) {
    if (WAYS_M[i - 1]! > deepest) {
      x[i] = x[i - 1]!
      y[i] = y[i - 1]!
      continue
    }
    const reach = Math.min(1.5 * WAYS_M[i]!, w.lengthM * 0.2)
    const [from, to] = w.closed ? [s - reach, s + reach] : [Math.max(0, s - reach), Math.min(w.lengthM, s + reach)]
    spotAt(w, from, a)
    const [ax, ay] = [a.x, a.y]
    spotAt(w, to, a)
    const l = Math.hypot(a.x - ax, a.y - ay)
    // where the wall comes right back on itself there's no telling: as it was further out
    const sure = smooth(0.08, 0.3, l / Math.max(1, to - from))
    const mx = lerp(x[i - 1]!, -(a.y - ay) / (l || 1), sure)
    const my = lerp(y[i - 1]!, (a.x - ax) / (l || 1), sure)
    const m = Math.hypot(mx, my) || 1
    x[i] = mx / m
    y[i] = my / m
  }
}

/** How far out from a wall the sun is asked after, so it isn't hidden by the heights behind that same wall. */
const CLEAR_M = 17

export function buildWall(places: Places, w: Wall, seed: number, part: number, level: number, lit: Lit): Sheet {
  const parts = partsOf(w)
  const { stepM } = ROCK_LEVELS[level]!
  const s0 = (part / parts) * w.lengthM
  const s1 = ((part + 1) / parts) * w.lengthM
  const spot: Spot = { x: 0, y: 0, nx: 0, ny: 0, foot: 0, top: 0, run: 0, alcove: 0, style: 0, mix: 0 }
  const inner = Math.max(3, Math.round((s1 - s0) / stepM) + 1)
  const cols = inner + 2
  // a part is one style, its middle's, so its rows run through
  const middle = { ...spotAt(w, (s0 + s1) / 2, spot) }
  let tall = 0
  let wide = 0
  for (let i = 0; i <= 6; i++) {
    const p = spotAt(w, lerp(s0, s1, i / 6), spot)
    tall = Math.max(tall, p.top - p.foot)
    wide = Math.max(wide, p.run)
  }
  const { beds } = STYLES[middle.style]!
  const sumH = beds.reduce((a, b) => a + b[0], 0)
  const sumB = beds.reduce((a, b) => a + b[1], 0)
  const fine = middle.alcove > 0.05 ? 1.5 : 1
  const rows = beds.map(([h, b]) => Math.max(2, Math.ceil((fine * Math.hypot((h / sumH) * tall, (b / sumB) * wide)) / (stepM * 1.15))))
  const middleOf = w.closed && w.lengthM < STACK_M ? centreOf(w) : null
  const deep = middleOf || middle.style === SLOT ? null : depths(places, w, s0, s1)
  const R = rows.reduce((a, b) => a + b, 0) + 4
  const back = new Float32Array(R)
  const up = new Float32Array(R)
  const fresh = new Float32Array(R)
  const grid = new Float32Array(cols * R * 3)
  const about = new Float32Array(cols * R * 4)
  const along = new Float32Array(cols)
  const ways: [number, number][] = []
  const [inX, inY] = [new Float32Array(WAYS_M.length), new Float32Array(WAYS_M.length)]
  // where the next part is built another way, each leans towards the other until they meet as one
  const styleNext = (k: number): number => {
    if (!w.closed && (k < 0 || k >= parts)) return middle.style
    return spotAt(w, ((((k + parts) % parts) + 0.5) / parts) * w.lengthM, spot).style
  }
  const [before, after] = [styleNext(part - 1), styleNext(part + 1)]
  const seam = middle.style !== SLOT && [before, after].some((v) => v !== middle.style && v !== SLOT)
  const [back2, up2, fresh2] = [0, 1, 2].map(() => new Float32Array(OTHER_ROWS * 10 + 4))
  const blend = (s: number): void => {
    const [other, off] = s - s0 < s1 - s ? [before, s - s0] : [after, s1 - s]
    const much = 0.5 * smooth(MEET_M, 0, off)
    if (other === middle.style || other === SLOT || much <= 0) return
    const p = { ...spot, style: other }
    const n = STYLES[other]!.beds.length * OTHER_ROWS + 4
    profile(w, seed, w.closed ? around(p) : s, p, STYLES[other]!.beds.map(() => OTHER_ROWS), back2!, up2!, fresh2!)
    let k = 1
    for (let r = 1; r < R; r++) {
      while (k < n - 1 && up2![k]! < up[r]!) k++
      const t = clamp((up[r]! - up2![k - 1]!) / Math.max(0.01, up2![k]! - up2![k - 1]!))
      back[r] = lerp(back[r]!, r >= R - 3 ? back2![n - (R - r)]! : lerp(back2![k - 1]!, back2![k]!, t), much)
    }
  }
  for (let c = 0; c < cols; c++) {
    const s = lerp(s0, s1, (c - 1) / (inner - 1))
    const p = spotAt(w, w.closed ? s : clamp(s, 0, w.lengthM), spot)
    p.style = middle.style
    profile(w, seed, w.closed ? around(p) : s, p, rows, back, up, fresh)
    if (seam) blend(s)
    // the top of a thin fin stops half way through, not out past its other side; a lone stack is shaped about its middle
    const half = middleOf ? Math.hypot(middleOf[0] - p.x, middleOf[1] - p.y) : deep ? deep(s) : Infinity
    if (middleOf) {
      p.nx = (middleOf[0] - p.x) / half
      p.ny = (middleOf[1] - p.y) / half
    }
    if (p.alcove <= 0.01 && back[R - 1]! > 0.7 * half) {
      for (let r = 0; r < R; r++) {
        const t = back[r]! / half
        if (t > 0.7) back[r] = half * (1 - 0.3 * Math.exp((0.7 - t) / 0.3))
      }
      up[R - 1] = Math.max(up[R - 1]!, up[R - 2]!)
    }
    along[c] = s
    ways.push([-p.nx * CLEAR_M, -p.ny * CLEAR_M])
    const H = Math.max(3, p.top - p.foot)
    const bends = !middleOf && middle.style !== SLOT
    if (bends) waysIn(w, clamp(s, w.closed ? s : 0, w.closed ? s : w.lengthM), p, back[R - 1]!, inX, inY)
    for (let r = 0; r < R; r++) {
      const k = c * R + r
      let [nx, ny] = [p.nx, p.ny]
      if (bends && back[r]! > 0) {
        let i = 1
        while (i < WAYS_M.length - 1 && WAYS_M[i]! < back[r]!) i++
        const t = clamp((back[r]! - WAYS_M[i - 1]!) / (WAYS_M[i]! - WAYS_M[i - 1]!))
        nx = lerp(inX[i - 1]!, inX[i]!, t)
        ny = lerp(inY[i - 1]!, inY[i]!, t)
      }
      grid[k * 3] = p.x + nx * back[r]!
      grid[k * 3 + 1] = p.y + ny * back[r]!
      grid[k * 3 + 2] = p.foot + up[r]!
      const q = clamp(up[r]! / H)
      // open sky: less low down, under a lip and where a ledge meets the next cliff
      const lean = r > 1 && r < R - 1 ? back[r + 1]! - back[r - 1]! : 1
      const above = r + 6 < R ? Math.min(back[r + 3]!, back[r + 6]!) - back[r]! : 1
      let sky = (0.55 + 0.45 * smooth(0, 0.9, q)) * (0.72 + 0.28 * smooth(-1.5, 1.5, above)) * (lean < -0.05 ? 0.8 : 1)
      let sun = 1
      if (p.style === SLOT) {
        sky = 0.16 + 0.84 * smooth(0.1, 1, q) ** 1.6
        sun = smooth(0.3, 0.95, q)
      }
      if (p.alcove > 0) {
        const under = p.alcove * smooth(100, 62, up[r]!)
        sky *= 1 - 0.55 * under
        sun *= 1 - smooth(0.2, 0.7, under) * smooth(70, 40, up[r]!)
      }
      about[k * 4] = sky
      about[k * 4 + 1] = sun
      about[k * 4 + 2] = fresh[r]!
      about[k * 4 + 3] = q
    }
  }
  sunOver(grid, about, cols, R, stepM, lit, (c) => ways[c]!)
  // under zero tells the shader that water wore it smooth
  if (middle.style === SLOT) for (let c = 0; c < cols; c++) along[c] = -along[c]!
  return sheetOf(grid, along, about, cols, R, [middle.x, middle.y, middle.foot], Math.min(8, stepM * 1.6))
}

/** The arch over the road: a bent beam of rock from one fin to the other. */
export const ARCH = { halfM: 43, clearM: 84 }
/** How long the beam is, end to end. */
const ARCH_M = 235
export function buildArch({ arch: a }: Pick<Rock, 'arch'>, level: number, lit: Lit): Sheet {
  const { stepM } = ROCK_LEVELS[level]!
  const cols = Math.max(14, Math.round(ARCH_M / stepM)) + 2
  const rows = Math.max(10, Math.round(84 / stepM)) + 1
  const grid = new Float32Array(cols * rows * 3)
  const about = new Float32Array(cols * rows * 4)
  const along = new Float32Array(cols)
  for (let c = 0; c < cols; c++) {
    const t = clamp((c - 1) / (cols - 3))
    const f = Math.PI * (1.09 - 1.18 * t)
    const [co, si] = [Math.cos(f), Math.sin(f)]
    const thin = Math.max(0, si) ** 0.7
    const thick = lerp(25, 14, thin) * (1 + 0.22 * n2(t * 7, 3))
    const deep = lerp(21, 10.5, thin) * (1 + 0.24 * n2(t * 5, 9))
    const mx = (ARCH.halfM + thick * 0.95) * co * (1 + 0.05 * n2(t * 4, 1))
    const mz = (ARCH.clearM + thick * 0.95) * si ** (si > 0 ? 0.86 : 1) + 5 * n2(t * 4, 5) + 2
    along[c] = t * ARCH_M
    for (let r = 0; r < rows; r++) {
      const g = (r / (rows - 1)) * 2 * Math.PI
      const [cg, sg] = [Math.cos(g), Math.sin(g)]
      // squarer than round
      const e = 0.72
      let ring = thick * Math.sign(cg) * Math.abs(cg) ** e
      let side = deep * Math.sign(sg) * Math.abs(sg) ** e
      const z0 = mz + ring * si
      const x0 = mx + ring * co
      const bump = 2.6 * n2(x0 / 26 + 3, z0 / 21 + side / 30) + 1.5 * n2(x0 / 13 + 5, z0 / 10 + side / 17) + 0.7 * n2(x0 / 5, z0 / 4 + side / 6) + 0.3 * n2(x0 / 1.9 + side, z0 / 1.6)
      const ledge = 0.9 * n2(z0 / 5.5, 2) + 0.5 * n2(z0 / 1.8, 7)
      ring += bump * cg
      side += (bump + ledge) * sg
      const x = mx + ring * co
      const z = mz + ring * si
      const k = c * rows + r
      // across the road to its right, then along it
      grid[k * 3] = a.x + x * a.hy + side * a.hx
      grid[k * 3 + 1] = a.y - x * a.hx + side * a.hy
      grid[k * 3 + 2] = a.z - 3 + z
      const under = smooth(0.2, -0.8, cg) * thin
      about[k * 4] = 0.95 - 0.45 * under
      about[k * 4 + 1] = 1 - under
      about[k * 4 + 2] = 0.8
      about[k * 4 + 3] = clamp(z / 115)
    }
  }
  sunOver(grid, about, cols, rows, stepM, lit, () => [0, 0])
  return sheetOf(grid, along, about, cols, rows, [a.x, a.y, a.z], 0)
}
