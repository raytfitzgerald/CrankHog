// Rustback Canyon's road and river: control points by hand, a closed curve
// through the road's, bends of a real road's size on top, and the heights
// smoothed along it. Writes src/renderer/src/journeys/data/rustback-canyon.json,
// its entry in index.json, and the road and the river in the country's own
// metres for rustback-land.py.
//
//   node scripts/nature/rustback-road.mjs <work folder>
//
// The road never changes once shipped: riders' climb times, saved places and
// Strava segments are on it. A new road is a new course with a new id.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../src/renderer/src/journeys/data')
const work = process.argv[2]
if (!work) throw new Error('say which folder the working files go in')

/** Where the country is on the globe: open South Pacific, west of the Tuskhorn Loop. As in core/nature/countries.ts. */
const ORIGIN = { lat: -33.25, lon: -136 }
const EARTH_M = 6378137
const LAP_M = 40000
/** The middle of the map the points were drawn on, km. */
const MIDDLE = [8, 5.7]
// [x km, y km]
const ROAD = [
  [3.1, 3.0], [3.2, 4.05], [4.2, 4.45], [5.0, 5.2], [5.2, 6.15], [6.0, 6.6], [6.75, 7.3], [6.75, 8.2], [7.5, 8.75], [8.45, 8.3], [8.9, 7.5],
  // the Narrows
  [9.4, 6.9], [9.2, 6.3], [9.8, 6.2], [9.8, 6.8], [10.3, 6.9], [10.5, 7.6],
  // the rim, the buttes and the sands
  [11.35, 8.4], [12.25, 8.52], [13.25, 8.35], [14.3, 7.6], [14.5, 6.4], [14.1, 5.0], [13.2, 3.9], [12.0, 3.1], [10.6, 2.7], [9.4, 2.0], [8.0, 1.5], [6.6, 1.75], [5.4, 1.4], [4.2, 1.7],
]
// upstream first
const RIVER = [
  [16.6, 9.7], [15, 9.2], [14.3, 10.2], [13.2, 10.5], [12.98, 9.6], [12.78, 8.95], [12.45, 8.65], [12.08, 8.61], [11.74, 8.8], [11.55, 9.3], [11.35, 9.95], [10.7, 10.5], [9.9, 10.1], [9.6, 9.2], [8.7, 8.9], [7.7, 9.4], [6.8, 9.2],
  [6.2, 8.4], [6.05, 7.6],
]
/** Then beside the road, on its left: [km, how far off m]. */
const BESIDE = [[5.7, 260], [5.2, 150], [4.7, 92], [4.1, 84], [3.5, 118], [2.9, 80], [2.3, 72], [1.7, 104], [1.1, 76], [0.6, 96], [0.2, 170]]
const RIVER_OUT = [
  [2.1, 2.5], [1.3, 2.2], [0.4, 1.3], [-0.7, 0.8], [-3.4, -0.6],
]
// [km, height m]
const HEIGHTS = [
  [0, 1238], [3, 1249], [5, 1245], [7, 1262], [9, 1257], [11, 1275], [13, 1287], [15, 1330], [16.5, 1368], [18.2, 1448], [19.2, 1486], [20.5, 1480], [22, 1502], [24, 1490], [26, 1511], [28, 1498], [30, 1527],
  [32, 1509], [33.5, 1524], [34.6, 1506], [35.6, 1496], [36.6, 1444], [37.6, 1376], [38.6, 1308], [39.4, 1256], [40, 1238],
]
const MILESTONES = [
  [1500, 'Cottonwood Bottom', 'place'],
  [7000, 'Rustback Arch', 'place'],
  [10000, 'Honeycomb Alcove', 'place'],
  [13400, 'The Narrows', 'place'],
  [19000, 'Rimrock Point', 'summit'],
  [27000, 'Butte Country', 'place'],
  [33800, 'Singing Sands', 'place'],
  [37200, 'Homeward gap', 'place'],
]

/** A round curve through the points, `steps` to each stretch. */
function curve(points, closed, steps) {
  const n = points.length
  const out = []
  const at = (i) => (closed ? points[(i + n) % n] : points[Math.min(n - 1, Math.max(0, i))])
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p = [-1, 0, 1, 2].map((k) => at(i + k))
    for (let s = 0; s < steps; s++) {
      const t = s / steps
      out.push(
        [0, 1].map((a) => {
          const [q, b, c, d] = p.map((v) => v[a])
          return 0.5 * (2 * b + (c - q) * t + (2 * q - 5 * b + 4 * c - d) * t * t + (3 * b - q - 3 * c + d) * t * t * t)
        }),
      )
    }
  }
  return out
}
/** Points `stepM` apart along a line. */
function spaced(line, closed, stepM) {
  const pts = []
  let acc = 0
  let next = 0
  for (let i = 0; i < line.length - (closed ? 0 : 1); i++) {
    const a = line[i]
    const b = line[(i + 1) % line.length]
    const s = Math.hypot(b[0] - a[0], b[1] - a[1])
    while (next < acc + s) {
      const t = (next - acc) / s
      pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
      next += stepM
    }
    acc += s
  }
  return pts
}
const lengthOf = (line) => line.reduce((s, p, i) => s + Math.hypot(line[(i + 1) % line.length][0] - p[0], line[(i + 1) % line.length][1] - p[1]), 0)
const ease = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** The road with its bends, and the scale that makes the lap LAP_M long. */
function road(stepM) {
  let scale = 1100
  let line = []
  for (let pass = 0; pass < 6; pass++) {
    const plain = curve(ROAD, true, 60).map((p) => [(p[0] - MIDDLE[0]) * scale, (p[1] - MIDDLE[1]) * scale])
    const n = plain.length
    const total = lengthOf(plain)
    let along = 0
    line = plain.map((p, i) => {
      const a = plain[(i - 1 + n) % n]
      const b = plain[(i + 1) % n]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      const u = along / total
      along += Math.hypot(b[0] - p[0], b[1] - p[1])
      const km = u * 40
      // straight under the arch and past the alcove, tight in the Narrows, long and easy up on top
      const calm = Math.min(1 - Math.exp(-(((km - 7) / 0.45) ** 2)), 1 - 0.8 * Math.exp(-(((km - 10) / 0.4) ** 2)))
      const top = ease(18, 20, km) * (1 - ease(34, 36, km))
      const slot = ease(13, 13.8, km) * (1 - ease(16.6, 17.4, km))
      const t = u * 2 * Math.PI
      const w = calm * ((1 - slot * 0.6) * 60 * Math.sin(t * 16 + 0.6) + (1 - top) * (22 * Math.sin(t * 41 + 2) + 12 * Math.sin(t * 67)) + slot * 13 * Math.sin(t * 173 + 1) + top * 45 * Math.sin(t * 9 + 1))
      return [p[0] - ((b[1] - a[1]) / l) * w, p[1] + ((b[0] - a[0]) / l) * w]
    })
    scale *= LAP_M / lengthOf(line)
  }
  const pts = spaced(line, true, stepM)
  const m = pts.length
  const z = pts.map((_, i) => {
    const km = (i / m) * 40
    const k = HEIGHTS.findIndex((h) => h[0] > km)
    const [a, b] = [HEIGHTS[k - 1], HEIGHTS[k]]
    return a[1] + ((b[1] - a[1]) * (km - a[0])) / (b[0] - a[0])
  })
  return {
    scale,
    pts: pts.map((p, i) => {
      let a = 0
      let w = 0
      for (let q = -60; q <= 60; q++) {
        const e = Math.exp((-q * q) / 900)
        a += e * z[(i + q + m) % m]
        w += e
      }
      const u = (i / m) * 2 * Math.PI
      return [p[0], p[1], a / w + 2.2 * Math.sin(u * 23) + 1.3 * Math.sin(u * 47 + 1)].map((v) => +v.toFixed(2))
    }),
  }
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

const { scale, pts } = road(12)
fs.mkdirSync(work, { recursive: true })
fs.writeFileSync(path.join(work, 'road.json'), JSON.stringify(pts))
fs.writeFileSync(path.join(work, 'scale.json'), JSON.stringify(scale))
const onMap = (p) => [(p[0] - MIDDLE[0]) * scale, (p[1] - MIDDLE[1]) * scale]
const beside = BESIDE.map(([km, off]) => {
  const i = Math.round((km / 40) * pts.length)
  const [a, b] = [pts.at((i - 8) % pts.length), pts[i + 8]]
  const l = Math.hypot(b[0] - a[0], b[1] - a[1])
  return [pts[i][0] - ((b[1] - a[1]) / l) * off, pts[i][1] + ((b[0] - a[0]) / l) * off]
})
const river = spaced(curve([...RIVER.map(onMap), ...beside, ...RIVER_OUT.map(onMap)], false, 60), false, 20)
fs.writeFileSync(path.join(work, 'river.json'), JSON.stringify(river.map((p) => p.map((v) => +v.toFixed(1)))))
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
  id: 'rustback-canyon',
  name: 'Rustback Canyon',
  kind: 'nature',
  blurb: 'A red rock desert that isn’t on any map: a river between striped walls, an arch over the road, a slot just wide enough, then a rim with buttes to the horizon. No buildings, no end: lap after lap.',
  start: 'Cottonwood Bottom',
  end: 'Cottonwood Bottom',
  lengthM: Math.round(lengthM),
  gainM: Math.round(gainM),
  loop: true,
}
const milestones = [...MILESTONES.map(([m, name, kind]) => ({ m, name, kind })), { m: Math.round(lengthM), name: 'The end of the lap', kind: 'finish' }]
fs.writeFileSync(path.join(DATA, 'rustback-canyon.json'), JSON.stringify({ v: 1, ...meta, line: encode(ll, 1e6), linePerDeg: 1e6, ele: { stepM, m: ele }, milestones }))
const indexFile = path.join(DATA, 'index.json')
const index = JSON.parse(fs.readFileSync(indexFile, 'utf8')).filter((j) => j.id !== meta.id)
fs.writeFileSync(indexFile, JSON.stringify([...index, meta], null, 1))
console.log(`${meta.name}: ${(lengthM / 1000).toFixed(2)} km, ${meta.gainM} m up, top at km ${((ele.indexOf(Math.max(...ele)) * stepM) / 1000).toFixed(1)}`)
