// Cindermaw Island's road and land. The road is laid on the smooth island
// (src/core/nature/cindermaw-shape.ts): round the south coast, up through the
// jungle at a steady grade, over the rim, down inside past the lava lake and
// out by the breach. Then the island is worn down by its own rain, and written
// as heights. Writes journeys/data/cindermaw-island.json, its entry in
// index.json and features/journeys/nature/cindermaw-island.land.
//
//   node scripts/nature/cindermaw.mjs        (Node 24, which reads the .ts)
//
// Neither changes once shipped: riders' climb times, saved places and Strava
// segments are on the road. A new road is a new course with a new id.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import * as S from '../../src/core/nature/cindermaw-shape.ts'

const { clamp, smooth, rough, dice, turn, bump, polar, place, coast, rimOut, island, FLOOR_Z, EYE, FALLS, FALLS_AT } = S
const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../src/renderer/src')
const DATA = path.join(APP, 'journeys/data')
const mix = (a, b, t) => a + (b - a) * t

/** As in core/nature/cindermaw.ts. */
const ORIGIN = { lat: -33.75, lon: -133.4 }
const BOX_M = 14_000
const CELLS = 3072
const EARTH_M = 6378137
const NAME = 'Cindermaw Island'
const MILESTONES = [
  [600, 'The sea arch', 'place'],
  [9000, 'The jungle falls', 'place'],
  [11200, 'The Green Eye', 'place'],
  [18900, 'Cindermaw rim', 'summit'],
  [20100, 'The lava lake', 'place'],
  [25500, 'The steam fields', 'place'],
  [30200, 'Iguana point', 'place'],
]

// ---- the road

const slope = (x, y) => [(island(x + 20, y) - island(x - 20, y)) / 40, (island(x, y + 20) - island(x, y - 20)) / 40]

/** From the coast up to the rim at a steady grade, turning back at the bearings `lim` gives for the height. */
function climb(from, dir, grade, lim, stop) {
  let [x, y] = place(from, coast(from) - 190)
  const out = [[x, y]]
  let side = dir
  for (let i = 0; i < 4000; i++) {
    const [r, t] = polar(x, y)
    if (r < rimOut(t) + stop) break
    const z = island(x, y)
    const [gx, gy] = slope(x, y)
    const l = Math.hypot(gx, gy) || 1e-6
    const up = clamp(grade(z) / l, 0, 0.93)
    const across = Math.sqrt(1 - up * up)
    const [low, high] = lim(z)
    if (side > 0 && turn(t, high) > 0) side = -1
    else if (side < 0 && turn(t, low) < 0) side = 1
    const kx = gy / l
    const ky = -gx / l
    const clockwise = kx * Math.cos((t * Math.PI) / 180) - ky * Math.sin((t * Math.PI) / 180) > 0 ? 1 : -1
    x += ((gx / l) * up + kx * clockwise * side * across) * 10
    y += ((gy / l) * up + ky * clockwise * side * across) * 10
    out.push([x, y])
  }
  return out
}

function road() {
  const up = climb(247, 1, (z) => (z < 60 ? 0.05 : 0.066), (z) => [mix(244, 306, smooth(120, 800, z)), mix(332, 352, smooth(200, 800, z))], 9)
  const down = climb(112, -1, (z) => (z < 60 ? 0.05 : 0.069), (z) => [mix(62, 93, smooth(300, 560, z)), mix(114, 110, smooth(80, 560, z))], 9).reverse()
  const [, inDeg] = polar(...up.at(-1))
  const [outR, outDeg] = polar(...down[0])
  // over the rim, down the wall inside against the clock, along the lava's shore and out by the breach
  const onWall = (t, z) => {
    let a = rimOut(t) * 0.5
    let b = rimOut(t)
    for (let i = 0; i < 30; i++) {
      const m = (a + b) / 2
      if (island(...place(t, m)) < z) a = m
      else b = m
    }
    return (a + b) / 2
  }
  const rim = []
  const from = island(...up.at(-1))
  for (let i = 6; i <= 900; i++) {
    const f = i / 900
    const t = inDeg - (inDeg - outDeg - 3) * f
    const z = mix(from + 2, FLOOR_Z + 4, Math.min(1, f / 0.8))
    let r = onWall(t, Math.max(z, FLOOR_Z + 4))
    r = mix(r, 266, smooth(0.66, 0.8, f) * smooth(1, 0.93, f))
    r = mix(r, outR, smooth(0.93, 1, f))
    rim.push(place(t, r))
  }
  // and home along the coast, close to the water at the bays
  const home = []
  const n = Math.round((247 - 112) / 0.15)
  for (let i = 1; i < n; i++) {
    const f = i / n
    const t = mix(112, 247, f)
    const inland = mix(190, 82, clamp(bump(t, 181, 14) + bump(t, 206, 9) + bump(t, 160, 8)))
    const bends = smooth(0, 0.05, f) * smooth(1, 0.95, f) * (28 * Math.sin(t * 0.9) + 16 * Math.sin(t * 2.3 + 1))
    home.push(place(t, coast(t) - inland - bends))
  }
  let lap = [...home, ...up, ...rim, ...down]
  const start = lap.findIndex((p) => Math.abs(turn(polar(...p)[1], 178)) < 0.2)
  lap = [...lap.slice(start), ...lap.slice(0, start)]
  lap = evenly(lap, 10)
  const xs = blurred(lap, 3.2, 0)
  const ys = blurred(lap, 3.2, 1)
  lap = evenly(lap.map((_, i) => [xs[i], ys[i]]), 10)
  lap = lap.map((p) => [...p, Math.max(4.5, island(p[0], p[1]))])
  const zs = blurred(lap, 13, 2)
  return lap.map(([x, y], i) => [x, y, zs[i] + 2.5 * Math.sin((i / lap.length) * 6.2832 * 19) * smooth(10, 60, zs[i])].map((v) => +v.toFixed(2)))
}

function evenly(pts, step) {
  const out = []
  let acc = 0
  let next = 0
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length]
    const s = Math.hypot(b[0] - a[0], b[1] - a[1])
    for (; next < acc + s; next += step) {
      const t = (next - acc) / s
      out.push([mix(a[0], b[0], t), mix(a[1], b[1], t)])
    }
    acc += s
  })
  return out
}

function blurred(pts, wide, k) {
  return pts.map((_, i) => {
    let a = 0
    let w = 0
    for (let q = -Math.ceil(3 * wide); q <= 3 * wide; q++) {
      const e = Math.exp((-q * q) / (2 * wide * wide))
      a += e * pts[(i + q + pts.length) % pts.length][k]
      w += e
    }
    return a / w
  })
}

const rad = Math.PI / 180
const k = 1 / Math.cos(ORIGIN.lat * rad)
const north0 = Math.asinh(Math.tan(ORIGIN.lat * rad))
const toLatLon = ([x, y]) => [Math.atan(Math.sinh(north0 + (y * k) / EARTH_M)) / rad, ORIGIN.lon + (x * k) / EARTH_M / rad]
const haversine = (a, b) => {
  const h = Math.sin(((b[0] - a[0]) * rad) / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(((b[1] - a[1]) * rad) / 2) ** 2
  return 2 * 6371008.8 * Math.asin(Math.sqrt(h))
}
function encode(pts, perDeg) {
  let out = ''
  let was = [0, 0]
  for (const p of pts) {
    const now = p.map((v) => Math.round(v * perDeg))
    for (const d of [now[0] - was[0], now[1] - was[1]]) {
      let v = d < 0 ? ~(d << 1) : d << 1
      while (v >= 0x20) {
        out += String.fromCharCode((0x20 | (v & 0x1f)) + 63)
        v >>= 5
      }
      out += String.fromCharCode(v + 63)
    }
    was = now
  }
  return out
}

function writeRoad(pts) {
  const closed = [...pts, pts[0]]
  const ll = closed.map(toLatLon)
  const cum = [0]
  for (let i = 1; i < ll.length; i++) cum.push(cum[i - 1] + haversine(ll[i - 1], ll[i]))
  const lengthM = cum.at(-1)
  const stepM = 25
  const ele = []
  for (let d = 0, j = 0; d <= Math.ceil(lengthM / stepM) * stepM; d += stepM) {
    const at = Math.min(d, lengthM)
    while (j < cum.length - 2 && cum[j + 1] < at) j++
    ele.push(+mix(closed[j][2], closed[j + 1][2], (at - cum[j]) / (cum[j + 1] - cum[j])).toFixed(1))
  }
  let gainM = 0
  for (let i = 1; i < ele.length; i++) gainM += Math.max(0, ele[i] - ele[i - 1])
  const meta = {
    id: 'cindermaw-island',
    name: NAME,
    kind: 'nature',
    blurb: 'A lap of a volcano that isn’t on any map: black sand, jungle and falls, then over the rim and down beside a lava lake, and home across the old flows. No buildings, no end.',
    start: 'The black sand bay',
    end: 'The black sand bay',
    lengthM: Math.round(lengthM),
    gainM: Math.round(gainM),
    loop: true,
  }
  const milestones = [...MILESTONES.map(([m, name, kind]) => ({ m, name, kind })), { m: meta.lengthM, name: 'The end of the lap', kind: 'finish' }]
  fs.writeFileSync(path.join(DATA, `${meta.id}.json`), JSON.stringify({ v: 1, ...meta, line: encode(ll, 1e6), linePerDeg: 1e6, ele: { stepM, m: ele }, milestones }))
  const file = path.join(DATA, 'index.json')
  const index = JSON.parse(fs.readFileSync(file, 'utf8')).filter((j) => j.id !== meta.id)
  fs.writeFileSync(file, JSON.stringify([...index, meta], null, 1))
  const top = Math.max(...ele)
  let steep = 0
  for (let i = 4; i < ele.length; i++) steep = Math.max(steep, Math.abs(ele[i] - ele[i - 4]))
  console.log(`${NAME}: ${(lengthM / 1000).toFixed(2)} km, ${meta.gainM} m up, top ${top} m at km ${((ele.indexOf(top) * stepM) / 1000).toFixed(1)}, steepest 100 m ${steep.toFixed(1)} %`)
}

// ---- the land

/** Rain runs downhill and takes the ground with it, more where more of it meets (the usual stream power rule, solved from the sea up). */
function worn(h, pool) {
  const N = CELLS
  const c = BOX_M / N
  const all = N * N
  const to = new Int32Array(all)
  const far = new Float32Array(all)
  const starts = new Int32Array(all + 1)
  const from = new Int32Array(all)
  const order = new Int32Array(all)
  const area = new Float32Array(all)
  const fixed = new Uint8Array(all)
  const soft = new Float32Array(all)
  const next = [1, -1, N, -N, N + 1, N - 1, -N + 1, -N - 1]
  const long = [1, 1, 1, 1, 1.414, 1.414, 1.414, 1.414]
  for (let i = 0; i < all; i++) {
    const cx = i % N
    const cy = (i / N) | 0
    const x = (cx + 0.5) * c - BOX_M / 2
    const y = (cy + 0.5) * c - BOX_M / 2
    if (h[i] < 3 || cx < 2 || cy < 2 || cx > N - 3 || cy > N - 3) {
      fixed[i] = 1
      continue
    }
    const [r, t] = polar(x, y)
    const rim = rimOut(t)
    if (r < rim * 0.98) fixed[i] = 1
    soft[i] = (0.75 + 0.5 * rough(x / 500, y / 500, 2)) * smooth(rim, rim + 260, r)
  }
  for (let q = 0; q < 34; q++) {
    for (let i = 0; i < all; i++) {
      to[i] = i
      if (fixed[i]) continue
      let best = 0
      for (let e = 0; e < 8; e++) {
        const o = i + next[e]
        const s = ((h[i] - h[o]) / long[e]) * (0.8 + 0.4 * dice(i, e + (q & 3) * 9))
        if (s > best) {
          best = s
          to[i] = o
          far[i] = long[e] * c
        }
      }
    }
    starts.fill(0)
    for (let i = 0; i < all; i++) if (to[i] !== i) starts[to[i] + 1]++
    for (let i = 0; i < all; i++) starts[i + 1] += starts[i]
    const pos = starts.slice()
    for (let i = 0; i < all; i++) if (to[i] !== i) from[pos[to[i]]++] = i
    let count = 0
    for (let i = 0; i < all; i++) if (to[i] === i) order[count++] = i
    for (let s = 0; s < count; s++) for (let e = starts[order[s]]; e < starts[order[s] + 1]; e++) order[count++] = from[e]
    area.fill(c * c)
    for (let s = count - 1; s >= 0; s--) if (to[order[s]] !== order[s]) area[to[order[s]]] += area[order[s]]
    for (let s = 0; s < count; s++) {
      const i = order[s]
      if (fixed[i] || to[i] === i) continue
      const f = ((0.00085 * soft[i] * area[i] ** 0.48) / far[i]) * 13
      h[i] = Math.min((h[i] + f * h[to[i]]) / (1 + f), h[to[i]] + far[i] * (0.85 + 0.5 * dice(i, 3)))
    }
    const g = h.slice()
    for (let i = N; i < all - N; i++) if (!fixed[i]) h[i] = g[i] * 0.6 + 0.1 * (g[i - 1] + g[i + 1] + g[i - N] + g[i + N])
  }
  const eyeZ = island(EYE.x, EYE.y)
  console.log(`the Green Eye's water: ${(eyeZ - 34).toFixed(1)} m`)
  for (let i = 0; i < all; i++) {
    const x = ((i % N) + 0.5) * c - BOX_M / 2
    const y = (((i / N) | 0) + 0.5) * c - BOX_M / 2
    if (h[i] < 1) continue
    const [r, t] = polar(x, y)
    if (r > rimOut(t)) {
      // lava fills what the rain cut
      const [lava] = S.lavaAt(x, y)
      const was = island(x, y)
      if (was > 1) h[i] = mix(h[i], was + (h[i] - was) * 0.25 + 7 * lava + (rough(x / 60, y / 60, 3) - 0.5) * 9 * lava, lava * 0.9)
    }
    const d = Math.hypot(x - EYE.x, y - EYE.y) * (1 + 0.14 * (rough(Math.atan2(y - EYE.y, x - EYE.x) * 1.3 + 9, 2, 3) - 0.5))
    if (d < 900) {
      const rim = Math.max(h[i], eyeZ + 46 * Math.exp(-(((d - EYE.r - 90) / 230) ** 2)))
      h[i] = d < EYE.r + 90 ? mix(eyeZ - 60, eyeZ + 46, smooth(EYE.r - 70, EYE.r + 90, d)) : mix(rim, h[i], smooth(EYE.r + 90, 850, d))
    }
    h[i] = S.cliff(x, y, h[i], pool)
  }
  return h
}

/** As core/nature/land.ts reads it: the half-size grid in half metres, each cell less what its neighbours say, then what the full one adds. */
function packed(h) {
  const N = CELLS
  const n = N / 2
  const cell = BOX_M / N
  const half = new Int32Array(n * n)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) half[y * n + x] = Math.round((h[2 * y * N + 2 * x] + h[2 * y * N + 2 * x + 1] + h[(2 * y + 1) * N + 2 * x] + h[(2 * y + 1) * N + 2 * x + 1]) / 2)
  const bytes = new Uint8Array(n * n * 2 + N * N * 2)
  const put = (at, planes, i, v) => {
    const z = ((v << 1) ^ (v >> 31)) >>> 0
    bytes[at + i] = z & 255
    bytes[at + planes + i] = z >> 8
  }
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x
      const left = x > 0 ? half[i - 1] : 0
      const up = y > 0 ? half[i - n] : 0
      put(0, n * n, i, half[i] - (x > 0 && y > 0 ? left + up - half[i - n - 1] : left + up))
    }
  }
  const at = (y, x) => half[clamp(y, 0, n - 1) * n + clamp(x, 0, n - 1)]
  let off = 0
  for (let y = 0; y < N; y++) {
    const fy = clamp((y + 0.5) / 2 - 0.5, 0, n - 1)
    const y0 = Math.min(n - 2, Math.floor(fy))
    const v = fy - y0
    for (let x = 0; x < N; x++) {
      const fx = clamp((x + 0.5) / 2 - 0.5, 0, n - 1)
      const x0 = Math.min(n - 2, Math.floor(fx))
      const u = fx - x0
      const e = at(y >> 1, (x >> 1) + 1) - at(y >> 1, (x >> 1) - 1)
      const f = at((y >> 1) + 1, x >> 1) - at((y >> 1) - 1, x >> 1)
      const step = e * e + f * f > ((0.75 * 4 * cell) / 0.5) ** 2 ? 2 : 1
      const guess = ((at(y0, x0) * (1 - u) + at(y0, x0 + 1) * u) * (1 - v) + (at(y0 + 1, x0) * (1 - u) + at(y0 + 1, x0 + 1) * u) * v) * 0.5
      // the deep is never seen: nothing finer is kept of it
      const more = h[y * N + x] < -12 ? 0 : Math.round((h[y * N + x] - guess) / step)
      off = Math.max(off, h[y * N + x] < -12 ? 0 : Math.abs(guess + more * step - h[y * N + x]))
      put(n * n * 2, N * N, y * N + x, more)
    }
  }
  const file = gzipSync(bytes, { level: 9 })
  console.log(`${(file.length / 1e6).toFixed(2)} MB, off by ${off.toFixed(2)} m at most`)
  return file
}

/**
 * The road was laid before the rain cut the slopes, so in places it lay in a trench or up on a bank. The land beside it
 * goes down or up to it, all of it together, so its own shape stays. Not in the crater nor at the falls.
 */
function meet(h, pts) {
  const N = CELLS
  const c = BOX_M / N
  const at = (x, y) => h[clamp(Math.floor((y + BOX_M / 2) / c), 0, N - 1) * N + clamp(Math.floor((x + BOX_M / 2) / c), 0, N - 1)]
  const over = pts.map(([x, y, z]) => {
    let sum = 0
    let n = 0
    for (const r of [12, 26, 42]) for (let a = 0; a < 12; a++) {
      sum += at(x + r * Math.cos(a * 0.5236), y + r * Math.sin(a * 0.5236))
      n++
    }
    const [r, t] = polar(x, y)
    const rim = rimOut(t)
    return (sum / n - z) * smooth(rim + 60, rim + 320, r) * smooth(260, 520, Math.hypot(x - FALLS_AT.x, y - FALLS_AT.y))
  })
  const step = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1])
  const span = Math.max(1, Math.round(60 / step))
  const even = over.map((_, i) => {
    let sum = 0
    for (let k = -span; k <= span; k++) sum += over[(i + k + over.length) % over.length]
    return sum / (2 * span + 1)
  })
  const REACH = 320
  const near = new Float32Array(N * N).fill(1e9)
  const by = new Float32Array(N * N)
  const weight = new Float32Array(N * N)
  const every = Math.max(1, Math.round(16 / step))
  const R = Math.ceil(REACH / c)
  for (let k = 0; k < pts.length; k += every) {
    const [x, y] = pts[k]
    const ci = Math.floor((x + BOX_M / 2) / c)
    const cj = Math.floor((y + BOX_M / 2) / c)
    for (let j = Math.max(0, cj - R); j <= Math.min(N - 1, cj + R); j++) {
      for (let i = Math.max(0, ci - R); i <= Math.min(N - 1, ci + R); i++) {
        const d = Math.hypot((i + 0.5) * c - BOX_M / 2 - x, (j + 0.5) * c - BOX_M / 2 - y)
        if (d > REACH) continue
        const o = j * N + i
        const w = 1 / (d * d + 60) ** 2
        near[o] = Math.min(near[o], d)
        by[o] += even[k] * w
        weight[o] += w
      }
    }
  }
  for (let o = 0; o < N * N; o++) if (weight[o] > 0 && h[o] > 1) h[o] = Math.max(1, h[o] - (by[o] / weight[o]) * smooth(REACH, 40, near[o]))
  const deep = even.map(Math.abs).sort((a, b) => a - b)
  console.log(`the road was ${deep[deep.length >> 1].toFixed(1)} m off the land beside it in the middle, ${deep[deep.length - 1].toFixed(1)} m at most`)
  return h
}

/** The volcano's own rock, which the rain's wear left smooth: carved last, clear of the road. */
function carved(h, pts) {
  const N = CELLS
  const c = BOX_M / N
  const near = new Float32Array(N * N).fill(1e9)
  const R = Math.ceil(100 / c)
  for (const [x, y] of pts) {
    if (Math.hypot(x, y - 300) > 2100) continue
    const ci = Math.floor((x + BOX_M / 2) / c)
    const cj = Math.floor((y + BOX_M / 2) / c)
    for (let j = cj - R; j <= cj + R; j++) for (let i = ci - R; i <= ci + R; i++) {
      const d = Math.hypot((i + 0.5) * c - BOX_M / 2 - x, (j + 0.5) * c - BOX_M / 2 - y)
      if (d < near[j * N + i]) near[j * N + i] = d
    }
  }
  for (let o = 0; o < N * N; o++) if (h[o] > 480) h[o] = S.crags(((o % N) + 0.5) * c - BOX_M / 2, (Math.floor(o / N) + 0.5) * c - BOX_M / 2, h[o], near[o])
  // no steeper than the ground's own squares can draw, or a cliff comes out as a wall of tiles: some hold a sheerer face than others
  const mid = Math.floor((300 + BOX_M / 2) / c)
  const [x0, x1, y0, y1] = [N / 2 - 460, N / 2 + 460, mid - 460, mid + 460]
  const least = (o, q, far) => {
    if (h[q] < 480 || h[o] < 480) return
    const top = h[q] + far * c * hold[o]
    if (h[o] > top) h[o] = top
  }
  const hold = new Float32Array(N * N)
  for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) hold[j * N + i] = 1.9 + 1.4 * rough(i / 14, j / 14, 3)
  for (let pass = 0; pass < 2; pass++) {
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) for (const [q, d] of [[-1, 1], [-N, 1], [-N - 1, 1.414], [-N + 1, 1.414]]) least(j * N + i, j * N + i + q, d)
    for (let j = y1; j > y0; j--) for (let i = x1; i > x0; i--) for (const [q, d] of [[1, 1], [N, 1], [N + 1, 1.414], [N - 1, 1.414]]) least(j * N + i, j * N + i + q, d)
  }
  return h
}

const pts = road()
writeRoad(pts)
const [px, py] = [FALLS_AT.x + FALLS_AT.ox * 120, FALLS_AT.y + FALLS_AT.oy * 120]
const by = pts.reduce((a, p) => (Math.hypot(p[0] - px, p[1] - py) < Math.hypot(a[0] - px, a[1] - py) ? p : a))
console.log(`the falls' pool: ${(by[2] - 3).toFixed(1)} m, the road ${Math.hypot(by[0] - px, by[1] - py).toFixed(0)} m from it; the shape file says ${FALLS.z}`)
const c = BOX_M / CELLS
const h = new Float64Array(CELLS * CELLS)
for (let j = 0; j < CELLS; j++) {
  for (let i = 0; i < CELLS; i++) {
    const x = (i + 0.5) * c - BOX_M / 2
    const y = (j + 0.5) * c - BOX_M / 2
    const z = island(x, y)
    h[j * CELLS + i] = z + (rough(x / 420, y / 420, 4) - 0.5) * 26 * smooth(6, 60, z)
  }
}
fs.writeFileSync(path.join(APP, 'features/journeys/nature/cindermaw-island.land'), packed(carved(meet(worn(h, FALLS.z), pts), pts)))
