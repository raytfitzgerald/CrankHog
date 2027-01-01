// Finds every group of animals in Rustback Canyon its place: open ground, out
// of the river and the rock, in sight of the road. Writes
// src/core/nature/rustback/herds.ts. Run it again after a change to the land:
//
//   npx esbuild scripts/nature/rustback-herds.ts --bundle --platform=node --alias:@core=./src/core --outfile=<work folder>/herds.cjs
//   node <work folder>/herds.cjs
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { courseFromData, type JourneyData } from '@core/journeys/course'
import { countryOf, decodeLand, Land, pathAt, roadPath, type CountryHour } from '@core/nature'
import { decodeRock } from '@core/nature/rustback'
import type { Animal, Herd } from '@core/nature/rustback/animals'
import { Places } from '@core/nature/rustback/places'
import { sampleAt } from '@core/routes/lookup'

const PAGE = 'src/renderer/src'
const NATURE = `${PAGE}/features/journeys/nature`
const country = countryOf('rustback-canyon')!
const course = courseFromData(JSON.parse(readFileSync(`${PAGE}/journeys/data/rustback-canyon.json`, 'utf8')) as JourneyData)
const path = roadPath(country, course.route.points, course.lengthM, (m) => sampleAt(course.route.profile, m).ele)
const land = new Land(country, decodeLand(gunzipSync(readFileSync(`${NATURE}/rustback-canyon.land`)), country.cells, country.boxM / country.cells), path)
const rock = decodeRock(gunzipSync(readFileSync(`${NATURE}/rustback-canyon.rock`)))
const places = new Places(rock)

const LOW_SUN: CountryHour[] = ['sunrise', 'sunset']
interface Wish {
  act: Herd['act']
  /** About how far round the lap, m; a place is looked for this much either way. */
  m: number
  within?: number
  who: Animal[]
  /** How far off the road, m, and how far apart they keep. */
  off: [number, number]
  apart: number
  /** `wade`: at the water's edge. `ledge`: on the steep ground under a wall. */
  on?: 'wade' | 'ledge'
  hours?: CountryHour[]
  long?: number
  fast?: number
  up?: number
  round?: number
}
const many = (what: Animal, n: number): Animal[] => Array.from({ length: n }, () => what)

const WISHES: Wish[] = [
  // Cottonwood Bottom
  { act: 'stand', m: 900, who: ['buck', ...many('deer', 4)], off: [14, 34], apart: 5 },
  { act: 'stand', m: 1900, who: many('heron', 2), off: [10, 60], apart: 7, on: 'wade' },
  { act: 'run', m: 2700, who: ['flyingHeron'], off: [0, 0], apart: 0, long: 520, fast: 14, up: 5 },
  { act: 'stand', m: 3700, who: many('deer', 4), off: [12, 30], apart: 5 },
  { act: 'stand', m: 4600, who: many('heron', 3), off: [10, 60], apart: 8, on: 'wade' },
  // Rustback Arch
  { act: 'stand', m: 6000, who: ['ram', ...many('ewe', 4)], off: [9, 60], apart: 3.4, on: 'ledge' },
  { act: 'stand', m: 7500, who: ['ram', 'ram', ...many('ewe', 4)], off: [9, 60], apart: 3.4, on: 'ledge' },
  { act: 'scatter', m: 8500, who: many('hare', 3), off: [5, 12], apart: 4 },
  // Honeycomb Alcove
  { act: 'stand', m: 9300, who: ['buck', ...many('deer', 3)], off: [11, 30], apart: 5 },
  { act: 'soar', m: 10600, who: many('condor', 3), off: [40, 120], apart: 0, up: 45, round: 70 },
  { act: 'stand', m: 12000, who: many('deer', 5), off: [12, 30], apart: 5 },
  // the Narrows
  { act: 'run', m: 13300, who: ['runner'], off: [3.4, 5], apart: 0, long: 120, fast: 8 },
  { act: 'run', m: 15300, within: 900, who: ['runner'], off: [3.4, 5], apart: 0, long: 120, fast: 8 },
  { act: 'stand', m: 17300, within: 800, who: ['ram', ...many('ewe', 3)], off: [9, 60], apart: 3.4, on: 'ledge' },
  // the rim
  { act: 'soar', m: 19100, who: many('condor', 4), off: [60, 200], apart: 0, up: 28, round: 90 },
  { act: 'scatter', m: 20700, who: many('hare', 3), off: [5, 14], apart: 4 },
  { act: 'run', m: 22000, within: 1000, who: ['runner'], off: [3.4, 5], apart: 0, long: 120, fast: 8 },
  // the buttes
  { act: 'run', m: 23900, within: 500, who: many('horse', 7), off: [11, 18], apart: 4.2, long: 620, fast: 14.5 },
  { act: 'scatter', m: 25300, who: many('hare', 4), off: [5, 14], apart: 4 },
  { act: 'stand', m: 26400, who: many('horse', 6), off: [18, 45], apart: 7 },
  { act: 'run', m: 28300, within: 500, who: many('horse', 5), off: [11, 18], apart: 4.2, long: 560, fast: 14.5 },
  { act: 'scatter', m: 29800, who: many('hare', 3), off: [5, 14], apart: 4, hours: ['day'] },
  { act: 'run', m: 30200, who: many('coyote', 2), off: [9, 16], apart: 2.5, long: 260, fast: 6, hours: LOW_SUN },
  // the sands
  { act: 'run', m: 31500, within: 500, who: many('pronghorn', 6), off: [11, 19], apart: 3.6, long: 560, fast: 15 },
  { act: 'scatter', m: 32700, who: many('mouse', 5), off: [3.9, 6], apart: 0.9 },
  { act: 'scatter', m: 33700, who: many('mouse', 6), off: [3.9, 6], apart: 0.9 },
  { act: 'scatter', m: 34600, who: many('mouse', 5), off: [3.9, 6], apart: 0.9 },
  { act: 'stand', m: 35600, who: many('pronghorn', 7), off: [16, 45], apart: 6 },
  // home
  { act: 'stand', m: 37600, who: many('coyote', 3), off: [11, 30], apart: 3.5, hours: LOW_SUN },
  { act: 'scatter', m: 38100, who: many('hare', 5), off: [5, 14], apart: 4 },
  { act: 'stand', m: 38900, who: ['buck', ...many('deer', 4)], off: [13, 36], apart: 5, hours: ['day'] },
]

/** The same every time it's run. */
let seed = 1
const random = (): number => {
  seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff
  return seed / 0x7fffffff
}

/** A place `off` metres to the right of the road (left, under 0) at `m`. */
const beside = (m: number, off: number) => {
  const p = pathAt(path, m)
  return { x: p.x + Math.cos(p.heading) * off, y: p.y - Math.sin(p.heading) * off, heading: p.heading }
}
const open = (x: number, y: number, off: number, w: Wish): boolean => {
  if (places.inRock(x, y, w.apart < 1 ? 0.8 : w.on === 'ledge' ? 1.4 : 2.2)) return false
  if (land.roadNear(x, y).d < off - 1) return false
  const water = places.water(x, y)
  const slope = land.slope(x, y)
  if (w.on === 'wade') return water.d < -0.4 && water.d > -3.2
  if (water.d < 1.5) return false
  return w.on === 'ledge' ? slope > 0.14 && slope < 1.1 : slope < (w.act === 'run' && w.apart < 1 ? 0.65 : 0.42)
}
/** How much of the last 150 m of road it can be seen from, 0 to 1. */
const seen = (x: number, y: number, m: number, high: number): number => {
  const z = (places.water(x, y).d < 0 ? places.water(x, y).z : land.height(x, y, 1)) + high
  let clear = 0
  for (let back = 15; back <= 150; back += 15) {
    const p = pathAt(path, m - back)
    let ok = true
    for (let k = 1; k < 16 && ok; k++) {
      const t = k / 16
      const [ax, ay] = [p.x + (x - p.x) * t, p.y + (y - p.y) * t]
      ok = land.height(ax, ay, 1) < p.z + 2.2 + (z - p.z - 2.2) * t && !places.inRock(ax, ay, 0)
    }
    if (ok) clear++
  }
  return clear / 10
}

const tenth = (v: number) => Math.round(v * 10) / 10
const whole = (rad: number) => ((Math.round((rad * 180) / Math.PI) % 360) + 360) % 360

function find(w: Wish): Herd | null {
  let best: { score: number; herd: Herd } | null = null
  const within = w.within ?? 300
  for (let go = 0; go < 900; go++) {
    const m = w.m + (random() * 2 - 1) * within
    const side = random() < 0.5 ? -1 : 1
    const off = (w.off[0] + random() * (w.off[1] - w.off[0])) * side
    const at = beside(m, off)
    const herd: Herd = { act: w.act, m: Math.round(m), ...(w.hours && { hours: w.hours }), each: [] }
    let score: number
    if (w.act === 'soar') {
      let top = 0
      for (let a = 0; a < 6.28; a += 0.4) for (const r of [0, 0.5, 1]) top = Math.max(top, land.height(at.x + Math.cos(a) * w.round! * r, at.y + Math.sin(a) * w.round! * r, 0))
      const z = Math.max(top, pathAt(path, m).z) + w.up!
      herd.z = Math.round(z)
      herd.round = w.round
      herd.each = w.who.map((who, i) => [who, tenth(at.x + i * 12), tenth(at.y - i * 9), Math.round((i * 360) / w.who.length)])
      // low enough over the road to be in the picture
      score = 1 - Math.abs((z - pathAt(path, m).z) / 60 - 1)
    } else if (w.act === 'run') {
      const way: number[] = []
      const step = 10
      let ok = true
      for (let s = -30; s <= w.long! && ok; s += step) {
        // away from the road at the end
        const t = Math.max(0, (s - w.long! + 130) / 130)
        const p = beside(m + s, off + side * t * t * (w.long! > 200 ? 60 : 12) + Math.sin(s / 47 + go) * Math.min(2.5, Math.abs(off) * 0.08))
        ok = open(p.x, p.y, Math.min(Math.abs(off), 14), w) && [-w.apart, w.apart].every((e) => !places.inRock(p.x + e, p.y + e, 1.5))
        way.push(tenth(p.x), tenth(p.y))
      }
      if (!ok) continue
      herd.way = way
      herd.fast = w.fast
      // one behind another, two or three abreast
      herd.each = w.who.map((who, i) => [who, tenth(-Math.floor(i / 2) * w.apart * 1.25 - random() * w.apart * 0.8 - (i % 2) * w.apart * 0.5), i ? tenth(((i % 2) * 2 - 1) * w.apart * (0.35 + random() * 0.4)) : 0, 0])
      score = seen(way[0]!, way[1]!, m, 1) + seen(way[40] ?? way[0]!, way[41] ?? way[1]!, m + 200, 1) - Math.abs(off) * 0.004
    } else {
      const each: [Animal, number, number, number][] = []
      for (let tries = 0; tries < 40 && each.length < w.who.length; tries++) {
        const wide = w.apart * (0.6 + Math.sqrt(w.who.length))
        const x = at.x + (random() * 2 - 1) * wide
        const y = at.y + (random() * 2 - 1) * wide
        if (!open(x, y, w.off[0], w) || each.some((e) => Math.hypot(e[1] - x, e[2] - y) < w.apart * 0.7)) continue
        // side on to the road, more often than not
        each.push([w.who[each.length]!, tenth(x), tenth(y), whole(at.heading + (random() < 0.5 ? 0 : Math.PI) + (random() - 0.5) * 2)])
      }
      if (each.length < w.who.length) continue
      herd.each = each
      if (w.on === 'wade') herd.wade = tenth(Math.min(...each.map((e) => places.water(e[1], e[2]).z)) - 0.3)
      score = each.reduce((s, e) => s + seen(e[1], e[2], m, w.apart < 1 ? 0.05 : 0.8), 0) / each.length - Math.abs(off) * 0.004
    }
    if (!best || score > best.score) best = { score, herd }
  }
  if (!best) return null
  console.log(w.who[0], w.act, best.herd.m, best.score.toFixed(2))
  return best.herd
}

/** Down the middle of the river, the way the road goes. */
function flight(w: Wish): Herd {
  const { x, y, z, count } = rock.river
  const from = pathAt(path, w.m)
  const nearest = (px: number, py: number) => {
    let at = 0
    for (let i = 1; i < count; i++) if (Math.hypot(x[i]! - px, y[i]! - py) < Math.hypot(x[at]! - px, y[at]! - py)) at = i
    return at
  }
  const later = pathAt(path, w.m + 200)
  const start = nearest(from.x, from.y)
  const way = nearest(later.x, later.y) > start ? 1 : -1
  const out: number[] = []
  let gone = 0
  let high = 0
  for (let i = start; gone < w.long! && i >= 0 && i < count; i += way) {
    const n = out.length
    const d = n ? Math.hypot(x[i]! - out[n - 2]!, y[i]! - out[n - 1]!) : 10
    if (d < 10) continue
    gone += d
    high = Math.max(high, z[i]!)
    out.push(tenth(x[i]!), tenth(y[i]!))
  }
  return { act: 'run', m: w.m, each: [[w.who[0]!, 0, 0, 0]], way: out, fast: w.fast, z: Math.round(high + w.up!) }
}

const herds: Herd[] = []
for (const w of WISHES) {
  const h = w.who[0] === 'flyingHeron' ? flight(w) : find(w)
  if (h) herds.push(h)
  else console.log(`NOWHERE for ${w.who[0]} at ${w.m}`)
}
const lines = herds.map((h) => `  ${JSON.stringify(h).replace(/"(\w+)":/g, '$1: ').replace(/"/g, "'").replace(/,(?=\S)/g, ', ')},`)
writeFileSync(
  'src/core/nature/rustback/herds.ts',
  `import type { Herd } from './animals'\n\n// Written by scripts/nature/rustback-herds.ts: change the wishes there, not the places here.\n\n// prettier-ignore\nexport const HERDS: readonly Herd[] = [\n${lines.join('\n')}\n]\n`,
)
