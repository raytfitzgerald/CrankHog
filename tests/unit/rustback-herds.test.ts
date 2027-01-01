import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { courseFromData, type JourneyData } from '@core/journeys/course'
import { countryOf, decodeLand, Land, pathAt, roadPath, type RoadPath } from '@core/nature'
import { decodeRock, HERDS, herdsAt, Places } from '@core/nature/rustback'
import { sampleAt } from '@core/routes/lookup'
import { beforeAll, describe, expect, it } from 'vitest'
import { HerdMoves } from '../../src/renderer/src/features/journeys/nature/rustback/herd-moves'

const country = countryOf('rustback-canyon')!
let path: RoadPath
let land: Land
let places: Places

beforeAll(() => {
  const course = courseFromData(JSON.parse(readFileSync(join(__dirname, '../../src/renderer/src/journeys/data/rustback-canyon.json'), 'utf8')) as JourneyData)
  path = roadPath(country, course.route.points, course.lengthM, (m) => sampleAt(course.route.profile, m).ele)
  land = new Land(country, decodeLand(gunzipSync(readFileSync(join(__dirname, '../../src/renderer/src/features/journeys/nature/rustback-canyon.land'))), country.cells, country.boxM / country.cells), path)
  places = new Places(decodeRock(gunzipSync(readFileSync(join(__dirname, '../../src/renderer/src/features/journeys/nature/rustback-canyon.rock')))))
}, 60_000)

/** Rides past a group at `v` m/s, `step` seconds at a time, from 150 m before it. */
function rideBy(h: HerdMoves, v: number, seconds: number, each: (t: number, m: number) => void): void {
  const step = 1 / 15
  const from = h.herd.m - 150
  for (let t = 0; t < seconds; t += step) {
    const p = pathAt(path, from + v * t)
    h.update({ x: p.x, y: p.y, speed: v }, step, t)
    each(t, from + v * t)
  }
}

describe("the canyon's animals", () => {
  it('stand on open ground: never on the road, in the rock, or in the river unless they wade', () => {
    for (const h of HERDS) {
      if (h.act === 'soar') continue
      const spots = h.way ? h.way.flatMap((v, i) => (i % 2 ? [] : [[v, h.way![i + 1]!] as const])) : h.each.map((e) => [e[1], e[2]] as const)
      if (h.z !== undefined) continue
      for (const [x, y] of spots) {
        expect(land.roadNear(x, y).d, `${h.each[0]![0]} at ${h.m}`).toBeGreaterThan(2.2)
        expect(places.inRock(x, y, 0.5), `${h.each[0]![0]} at ${h.m}`).toBe(false)
        expect(places.water(x, y).d > 0).toBe(h.each[0]![0] !== 'heron')
      }
    }
  })

  it('are never far apart: something new at least every 3 km, at any hour', () => {
    for (const hour of ['day', 'sunrise', 'sunset'] as const) {
      const at = herdsAt(hour).map((h) => h.m).sort((a, b) => a - b)
      at.forEach((m, i) => expect((at[i + 1] ?? at[0]! + path.lapM) - m).toBeLessThan(3100))
    }
  })

  it.each([6, 9.5, 13])('a running band keeps just ahead of a rider at %d m/s, then turns away', (v) => {
    for (const herd of HERDS.filter((h) => h.act === 'run' && h.each[0]![0] === 'horse')) {
      const h = new HerdMoves(herd)
      const near: number[] = []
      rideBy(h, v, 700 / v, (t, m) => {
        const p = pathAt(path, m)
        near.push(Math.hypot(h.x - p.x, h.y - p.y))
      })
      expect(near.filter((d) => d < 60).length).toBeGreaterThan(near.length * 0.4)
      expect(Math.min(...near)).toBeGreaterThan(9)
    }
  })

  it('hold still under Reduce Motion, and where no time passes', () => {
    for (const herd of HERDS) {
      const h = new HerdMoves(herd)
      const p = pathAt(path, herd.m - 5)
      h.update({ x: p.x, y: p.y, speed: 0 }, 0, 3)
      const was = JSON.stringify(h.beasts)
      const q = pathAt(path, herd.m + 5)
      h.update({ x: q.x, y: q.y, speed: 0 }, 0, 3)
      expect(JSON.stringify(h.beasts)).toBe(was)
    }
  })
})
