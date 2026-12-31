// The Tuskhorn Loop's road: control points by hand, a closed curve through
// them, a few bends on top, and the heights smoothed along it. Writes
// src/renderer/src/journeys/data/tuskhorn-loop.json, its entry in index.json,
// and the road in the country's own metres for tuskhorn-land.py.
//
//   node scripts/nature/tuskhorn-road.mjs <work folder>
//
// The road never changes once shipped: riders' climb times, saved places and
// Strava segments are on it. A new road is a new course with a new id.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../src/renderer/src/journeys/data')
const work = process.argv[2]
if (!work) throw new Error('say which folder the working files go in')

/** Where the country is on the globe: open South Pacific, 80 km from the flat courses. As in core/nature/countries.ts. */
const ORIGIN = { lat: -33.25, lon: -135 }
const EARTH_M = 6378137
const SCALE = 1.28
// [x km, y km, height m, how wide the valley floor is to each side m]
const POINTS = [
  [-4.2, -3.9, 1420, 500], [-4.35, -2.7, 1405, 450], [-4.05, -1.3, 1410, 380], [-4.5, 0.2, 1460, 260], [-4.1, 1.6, 1540, 130],
  [-3.1, 2.5, 1625, 70], [-2.2, 3.6, 1720, 110], [-1.3, 4.0, 1800, 200],
  // the hairpins
  [-0.55, 3.75, 1850, 200], [-0.75, 4.1, 1885, 200], [-0.1, 3.95, 1925, 200], [-0.35, 4.35, 1965, 200], [0.25, 4.2, 2005, 200], [0.0, 4.65, 2050, 200], [0.6, 4.5, 2095, 200],
  // over the top and down the far side
  [0.9, 5.2, 2150, 160], [1.7, 5.3, 2215, 350], [2.7, 4.9, 2225, 420], [3.5, 4.1, 2180, 250], [4.5, 3.4, 2090, 160], [4.9, 2.2, 1970, 160], [4.2, 1.1, 1890, 300],
  [4.6, 0, 1800, 400], [5.2, -1.1, 1690, 350], [4.6, -2.2, 1590, 250], [3.4, -2.5, 1520, 400], [2.4, -2.0, 1530, 350], [1.5, -2.9, 1560, 120],
  [0.6, -3.7, 1580, 100], [-0.5, -3.3, 1540, 160], [-1.4, -4.0, 1500, 300], [-2.5, -4.6, 1455, 400], [-3.5, -4.6, 1430, 450],
]
const MILESTONES = [
  [2400, 'The glacier lake', 'place'],
  [10000, 'The gorge', 'place'],
  [14000, 'The hairpins', 'place'],
  [20700, 'Tuskhorn Pass', 'summit'],
  [21900, 'The mirror tarn', 'place'],
  [25500, 'The needles', 'place'],
  [34000, 'The slab lake', 'place'],
]

function road(stepM) {
  const n = POINTS.length
  const curve = []
  for (let i = 0; i < n; i++) {
    const p = [-1, 0, 1, 2].map((k) => POINTS[(i + k + n) % n])
    for (let s = 0; s < 60; s++) {
      const t = s / 60
      const f = (a) => {
        const [q, b, c, d] = p.map((v) => v[a])
        return 0.5 * (2 * b + (c - q) * t + (2 * q - 5 * b + 4 * c - d) * t * t + (3 * b - q - 3 * c + d) * t * t * t)
      }
      curve.push([f(0) * 1000 * SCALE, f(1) * 1000 * SCALE, f(2), Math.max(50, f(3))])
    }
  }
  // bends of a real road's size, but not on the hairpins
  const N = curve.length
  const along = []
  let total = 0
  for (let i = 0; i < N; i++) {
    along.push(total)
    const b = curve[(i + 1) % N]
    total += Math.hypot(b[0] - curve[i][0], b[1] - curve[i][1])
  }
  const bent = curve.map((p, i) => {
    const a = curve[(i - 1 + N) % N]
    const b = curve[(i + 1) % N]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const hairpins = p[1] > 3600 * SCALE && p[1] < 4800 * SCALE && p[0] > -1500 * SCALE && p[0] < 800 * SCALE
    const u = (along[i] / total) * 2 * Math.PI
    const w = hairpins ? 0 : 38 * Math.sin(u * 37 + 1) + 26 * Math.sin(u * 61 + 2) + 70 * Math.sin(u * 17)
    return [p[0] - ((b[1] - a[1]) / l) * w, p[1] + ((b[0] - a[0]) / l) * w, p[2], p[3]]
  })
  const pts = []
  let acc = 0
  let next = 0
  for (let i = 0; i < N; i++) {
    const a = bent[i]
    const b = bent[(i + 1) % N]
    const s = Math.hypot(b[0] - a[0], b[1] - a[1])
    while (next < acc + s) {
      const t = (next - acc) / s
      pts.push([0, 1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * t))
      next += stepM
    }
    acc += s
  }
  // smooth the heights, then the small rises a real road has
  const m = pts.length
  const z = pts.map((p) => p[2])
  pts.forEach((p, i) => {
    let a = 0
    let w = 0
    for (let q = -45; q <= 45; q++) {
      const e = Math.exp((-q * q) / 600)
      a += e * z[(i + q + m) % m]
      w += e
    }
    const u = (i / m) * 2 * Math.PI
    p[2] = a / w + 5 * Math.sin(u * 23) + 3 * Math.sin(u * 41 + 1)
  })
  return pts.map((p) => p.map((v) => +v.toFixed(2)))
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

const pts = road(12)
fs.mkdirSync(work, { recursive: true })
fs.writeFileSync(path.join(work, 'road.json'), JSON.stringify(pts))
// closed: the last point is the first again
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
  const t = (at - cum[j]) / (cum[j + 1] - cum[j])
  ele.push(+(closed[j][2] + (closed[j + 1][2] - closed[j][2]) * t).toFixed(1))
}
let gainM = 0
for (let i = 1; i < ele.length; i++) gainM += Math.max(0, ele[i] - ele[i - 1])
const meta = {
  id: 'tuskhorn-loop',
  name: 'Tuskhorn Loop',
  kind: 'nature',
  blurb: 'A high mountain road round a peak that isn’t on any map: a gorge, hairpins, a pass and three lakes, in autumn. No buildings, no end: lap after lap.',
  start: 'The glacier lake road',
  end: 'The glacier lake road',
  lengthM: Math.round(lengthM),
  gainM: Math.round(gainM),
  loop: true,
}
const milestones = [...MILESTONES.map(([m, name, kind]) => ({ m, name, kind })), { m: Math.round(lengthM), name: 'The end of the lap', kind: 'finish' }]
fs.writeFileSync(path.join(DATA, 'tuskhorn-loop.json'), JSON.stringify({ v: 1, ...meta, line: encode(ll, 1e6), linePerDeg: 1e6, ele: { stepM, m: ele }, milestones }))
const indexFile = path.join(DATA, 'index.json')
const index = JSON.parse(fs.readFileSync(indexFile, 'utf8')).filter((j) => j.id !== meta.id)
fs.writeFileSync(indexFile, JSON.stringify([...index, meta], null, 1))
console.log(`${meta.name}: ${(lengthM / 1000).toFixed(2)} km, ${meta.gainM} m up, top at km ${((ele.indexOf(Math.max(...ele)) * stepM) / 1000).toFixed(1)}`)
