// Lays out the old city below Fernhallow on the land as it is: the street's
// line, a plot for every house and the feet of the city wall. Writes
// src/core/nature/bristlefern-city-plan.ts. Run it again when the coast's road
// or land changes:
//
//   npx esbuild scripts/nature/bristlefern-city.ts --bundle --platform=node --format=esm --outfile=/tmp/city.mjs && node /tmp/city.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { courseFromData, type JourneyData } from '../../src/core/journeys/course'
import { countryOf, decodeLand, Land, pathAt, pick, roadPath, smooth } from '../../src/core/nature'
import { inland } from '../../src/core/nature/bristlefern'
import { CITY } from '../../src/core/nature/bristlefern-shape'
import { sampleAt } from '../../src/core/routes/lookup'

const country = countryOf('bristlefern-coast')!
const course = courseFromData(JSON.parse(readFileSync('src/renderer/src/journeys/data/bristlefern-coast.json', 'utf8')) as JourneyData)
const road = roadPath(country, course.route.points, course.lengthM, (m) => sampleAt(course.route.profile, m).ele)
const file = gunzipSync(readFileSync('src/renderer/src/features/journeys/nature/bristlefern-coast.land'))
const land = new Land(country, decodeLand(file, country.cells, country.boxM / country.cells), road)

const MARKET = { from: 31_235, to: 31_285, deep: 27 }
const inMarket = (m: number, right: number) => m > MARKET.from && m < MARKET.to && right > 0
const dm = (v: number) => Math.round(v * 10)

const at = (m: number, right: number) => {
  const p = pathAt(road, m)
  return { ...p, x: p.x + Math.cos(p.heading) * right, y: p.y - Math.sin(p.heading) * right }
}

const STEP_M = 6
const FROM = CITY.from - 48
const line: number[] = []
for (let m = FROM; m <= CITY.to + 48; m += STEP_M) {
  const p = pathAt(road, m)
  line.push(dm(p.x) / 10, dm(p.y) / 10, Math.round(p.z * 100) / 100)
}

// the wall: from the cliff to the city gate, and from it round to the gorge
const off = (m: number, r: number): [number, number] => {
  const p = at(CITY.from + m, r)
  return [p.x, p.y]
}
const WALLS: [number, number][][] = [
  [off(0, 14), off(0, 31)],
  [
    off(0, -14), off(10, -70), off(70, -140), off(170, -205), off(420, -245), off(550, -240), [-3345, -2912], [-3408, -3016], off(680, -235),
    off(920, -190), off(1010, -130), off(1037, -60), off(1037, -14),
  ],
]
/** How near a spot is to the wall. */
const wallNear = (x: number, y: number): number =>
  Math.min(...WALLS.flatMap((w) => w.slice(1).map((b, i) => {
    const a = w[i]!
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
    const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)))
    return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)
  })))
/** Whether the wall stands between two spots: the street is inside it, so then the other's outside. */
const walledOff = (a: readonly [number, number], b: readonly [number, number]): boolean => {
  const side = (p: readonly [number, number], q: readonly [number, number], r: readonly [number, number]) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
  return WALLS.some((w) => w.slice(1).some((d, i) => side(a, b, w[i]!) * side(a, b, d) < 0 && side(w[i]!, d, a) * side(w[i]!, d, b) < 0))
}

const rows: number[][] = []
const taken: [number, number, number][] = []
function plot(m: number, right: number, wide: number, deep: number, floors: number, seed: number, detail: number, squeeze = false): void {
  const side = Math.sign(right)
  const front = at(m, right)
  const [ex, ey] = [Math.cos(front.heading) * side, -Math.sin(front.heading) * side]
  const [mx, my] = [front.x + (ex * deep) / 2, front.y + (ey * deep) / 2]
  const r = Math.min(wide, deep) * 0.46
  if (!squeeze && taken.some(([x, y, q]) => Math.hypot(x - mx, y - my) < q + r)) return
  if (inland(land, mx, my) < deep * 0.8 + 6) return
  if (detail < 2 && (land.roadNear(mx, my).d < deep * 0.5 + 4.5 || wallNear(mx, my) < 9 || walledOff(off(m - CITY.from, 0), [mx, my]))) return
  const under = [land.height(front.x, front.y, 1), land.height(mx, my, 1), land.height(front.x + ex * deep, front.y + ey * deep, 1)]
  // the cliff's edge, too steep to stand on
  if (Math.max(...under) - Math.min(...under) > 7) return
  const z = detail === 2 ? front.z - (inMarket(m, right) ? 0.16 : 0.05) : Math.max(...under) - 0.4
  const turn = Math.atan2(-ex, ey)
  rows.push([dm(front.x), dm(front.y), dm(z), Math.round(turn * 100), dm(wide), dm(deep), floors, seed, dm(z - Math.min(...under) + (detail === 2 ? 3 : 4)), detail, Math.round(m)])
  taken.push([mx, my, r])
  if (wide <= 4.6) return
  const [ax, ay] = [Math.sin(front.heading) * wide * 0.22, Math.cos(front.heading) * wide * 0.22]
  taken.push([mx + ax, my + ay, r * 0.9], [mx - ax, my - ay, r * 0.9])
}

let n = 0
// the temple stands over the square
const temple = at(31_260, 50)
taken.push([temple.x, temple.y, 18])
for (const side of [-1, 1]) {
  let m = CITY.from + 16
  let run = 0
  while (m < CITY.to - 14) {
    const wide = 4.1 + 3.1 * pick(n, 1 + side)
    n++
    if (inMarket(m + wide / 2, side)) {
      plot(m + wide / 2, side * MARKET.deep, wide, 8, 2 + Math.floor(pick(n, 4) * 2), n * 17, 2)
      m += wide + 0.05
      continue
    }
    // an alley now and then
    const alley = pick(n, 2)
    if (run > 3 + 4 * alley) {
      m += 2.6 + 1.2 * alley
      run = 0
    }
    plot(m + wide / 2, side * (3.95 + 0.4 * pick(n, 3)), wide - 0.08, 7 + 3 * pick(n, 5), 1 + Math.floor(0.35 + 2.1 * pick(n, 4)), n * 17 + (side > 0 ? 1 : 0), 2, true)
    m += wide
    run++
  }
}
const ROWS = 17
for (const side of [-1, 1]) {
  for (let k = 1; k < ROWS; k++) {
    for (let m = CITY.from + 14; m < CITY.to - 12; ) {
      const wide = 5 + 3.6 * pick(n, 1)
      n++
      const off = 5 + k * 13.2 + 4 * (pick(n, 3) - 0.5)
      const few = 1 - 0.75 * smooth(0.55, 1, k / ROWS)
      if (pick(n, 6) < 0.9 * few && !(inMarket(m + wide / 2, side) && off < 40)) {
        plot(m + wide / 2 + (pick(n, 7) - 0.5) * 3, side * off, wide, 7.5 + 3 * pick(n, 5), 1 + Math.floor(1.9 * pick(n, 4)), (n * 17 + 5) % 60_000, k < 3 ? 1 : 0)
      }
      m += wide + 1 + (pick(n, 8) < 0.12 ? 6 : 0)
    }
  }
}

const walls = WALLS.map((w) => w.map(([x, y]) => [dm(x) / 10, dm(y) / 10, dm(land.height(x, y, 1)) / 10]))
/** Each stretch of wall steps down the hill in four. */
const STEPS = 4
const stretches = walls.flatMap((w) =>
  w.slice(1).flatMap((b, i) => {
    const a = w[i]!
    return Array.from({ length: STEPS }, (_, k) => {
      const p = (t: number) => [a[0]! + (b[0]! - a[0]!) * t, a[1]! + (b[1]! - a[1]!) * t] as const
      const [f, t, mid] = [p(k / STEPS), p((k + 1) / STEPS), p((k + 0.5) / STEPS)]
      const straight = a[2]! + ((b[2]! - a[2]!) * (k + 0.5)) / STEPS
      const ground = land.height(mid[0], mid[1], 1)
      return [f[0], f[1], t[0], t[1], Math.min(straight, ground) - 10, Math.max(straight, ground) + 8.5].map((v) => dm(v) / 10)
    })
  }))

const wrap = (all: readonly (number | string)[], by: number) => {
  const out: string[] = []
  for (let i = 0; i < all.length; i += by) out.push(`  ${all.slice(i, i + by).join(', ')},`)
  return out.join('\n')
}
writeFileSync('src/core/nature/bristlefern-city-plan.ts', `// Written by scripts/nature/bristlefern-city.ts: don't change it by hand.

/** The street's middle: east, north and up, a point every few metres from \`from\` metres round the lap. */
export const STREET = {
  from: ${FROM},
  stepM: ${STEP_M},
  line: [
${wrap(line, 18)}
  ],
}

/** Each house, eleven numbers: its front's middle and step (0.1 m), its turn (0.01), width, depth (0.1 m), floors, seed, foot (0.1 m), detail and where on the street (m). */
export const HOUSES: readonly number[] = [
${wrap(rows.flat(), 33)}
]

/** The city wall's towers: east, north and up. */
export const WALL_TOWERS: readonly (readonly number[])[] = [
${wrap(walls.flat().map((t) => `[${t.join(', ')}]`), 6)}
]

/** Its stretches: from, to, its foot and its walk. */
export const WALL_STRETCHES: readonly (readonly number[])[] = [
${wrap(stretches.map((t) => `[${t.join(', ')}]`), 4)}
]

/** The temple over the square: its middle and the way the street goes by. */
export const TEMPLE = { x: ${dm(temple.x) / 10}, y: ${dm(temple.y) / 10}, z: ${dm(land.height(temple.x, temple.y, 1)) / 10}, heading: ${temple.heading.toFixed(3)} }
`)
console.log(rows.length, 'houses', [0, 1, 2].map((d) => rows.filter((r) => r[9] === d).length), stretches.length, 'stretches of wall')
