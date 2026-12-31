import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { courseFromData, type JourneyData } from '@core/journeys/course'
import { bakeShade, countryOf, decodeLand, Land, PLANT_STRIDE, pathAt, roadPath, type RoadPath, type Shade } from '@core/nature'
import { builtOn, type CoastPlant } from '@core/nature/bristlefern'
import { sampleAt } from '@core/routes/lookup'
import type * as THREE from 'three'
import { beforeAll, expect, it } from 'vitest'
import { fallenGiant, fernClump, heathBush, snag } from '../../src/renderer/src/features/journeys/nature/bristlefern/flora-shapes'

const RENDERER = join(__dirname, '../../src/renderer/src')
/** Half the tarmac (road-surface.ts), m. */
const TARMAC_M = 2.5

const country = countryOf('bristlefern-coast')!
let path: RoadPath
let land: Land
let shade: Shade

beforeAll(() => {
  const course = courseFromData(JSON.parse(readFileSync(join(RENDERER, 'journeys/data/bristlefern-coast.json'), 'utf8')) as JourneyData)
  path = roadPath(country, course.route.points, course.lengthM, (m) => sampleAt(course.route.profile, m).ele)
  land = new Land(country, decodeLand(gunzipSync(readFileSync(join(RENDERER, 'features/journeys/nature/bristlefern-coast.land'))), country.cells, country.boxM / country.cells), path)
  shade = bakeShade(land.grid, land.n, land.cellM, country.look.sunAz, country.look.sunEl)
}, 60_000)

/** Every point of every plant of a kind within reach of the road, all round the lap, as flora.ts puts it there. */
function each(kind: CoastPlant, shapes: THREE.BufferGeometry[], reachM: number, see: (x: number, y: number, at: string) => void): number {
  const { chunkM } = country.grows!.scatter[kind]!
  const squares = new Map<string, number>()
  for (let m = 0; m < path.count * path.stepM; m += 8) {
    const p = pathAt(path, m)
    for (const dx of [-reachM, 0, reachM]) {
      for (const dy of [-reachM, 0, reachM]) {
        const k = `${Math.floor((p.x + dx) / chunkM)},${Math.floor((p.y + dy) / chunkM)}`
        if (!squares.has(k)) squares.set(k, m)
      }
    }
  }
  let count = 0
  for (const [k, m] of squares) {
    const [i, j] = k.split(',').map(Number) as [number, number]
    const got = country.grows!.plant(kind, i, j, land, shade, country.look)
    for (let o = 0; o < got.length; o += PLANT_STRIDE) {
      const [x, y, , size, turn, wide] = Array.from(got.subarray(o, o + 6)) as [number, number, number, number, number, number]
      if (land.roadNear(x, y).d > reachM) continue
      count++
      for (const g of shapes) {
        const at = g.getAttribute('position')
        for (let v = 0; v < at.count; v++) {
          const [px, pz] = [at.getX(v) * wide * size, at.getZ(v) * wide * size]
          see(x + px * Math.cos(turn) + pz * Math.sin(turn), y + px * Math.sin(turn) - pz * Math.cos(turn), `${kind} near ${m} m`)
        }
      }
    }
  }
  return count
}

it('has no fallen trunk or dead tree reaching over the road or into a wall, all round the lap', { timeout: 120_000 }, () => {
  const over = new Set<string>()
  const see = (x: number, y: number, at: string) => {
    if (land.roadNear(x, y).d < TARMAC_M || builtOn(x, y)) over.add(at)
  }
  expect(each('log', [fallenGiant(2)], 18, see)).toBeGreaterThan(200)
  each('snag', [snag(1), snag(4)], 18, see)
  expect([...over]).toEqual([])
})

it('has no bush or big fern leaning over the road, all round the lap', { timeout: 120_000 }, () => {
  const over = new Set<string>()
  const see = (x: number, y: number, at: string) => {
    if (land.roadNear(x, y).d < TARMAC_M) over.add(at)
  }
  expect(each('heath', [heathBush(1)], 5.5, see)).toBeGreaterThan(500)
  expect(each('bigfern', [fernClump(1, 1.25), fernClump(9, 1.35)], 5.5, see)).toBeGreaterThan(500)
  expect([...over]).toEqual([])
})
