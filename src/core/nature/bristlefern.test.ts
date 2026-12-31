import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { beforeAll, describe, expect, it } from 'vitest'
import { courseFromData, type JourneyData } from '../journeys/course'
import { sampleAt } from '../routes/lookup'
import { bakeShade, buildTile, countryOf, decodeLand, FINEST, Land, PLANT_STRIDE, pathAt, roadPath, soonest, tilesFrom, type RoadPath, type Shade } from '.'
import { builtOn, type CoastPlant } from './bristlefern'
import { CASTLE, gorgeAt, riverNear } from './bristlefern-shape'

const RENDERER = join(__dirname, '../../renderer/src')
const country = countryOf('bristlefern-coast')!
let land: Land
let path: RoadPath
let shade: Shade

beforeAll(() => {
  const course = courseFromData(JSON.parse(readFileSync(join(RENDERER, 'journeys/data/bristlefern-coast.json'), 'utf8')) as JourneyData)
  path = roadPath(country, course.route.points, course.lengthM, (m) => sampleAt(course.route.profile, m).ele)
  const file = gunzipSync(readFileSync(join(RENDERER, 'features/journeys/nature/bristlefern-coast.land')))
  land = new Land(country, decodeLand(file, country.cells, country.boxM / country.cells), path)
  shade = bakeShade(land.grid, land.n, land.cellM, country.look.sunAz, country.look.sunEl)
}, 60_000)

describe('Bristlefern Coast', () => {
  it('has its road dry, over the river nowhere and level with the ground beside it but on the bridge', () => {
    for (let m = 0; m < path.count * path.stepM; m += 25) {
      const p = pathAt(path, m)
      expect(p.z, `road at ${m}`).toBeGreaterThan(1.5)
      expect(riverNear(p.x, p.y)?.d ?? 99, `river at ${m}`).toBeGreaterThan(14)
      if (gorgeAt(p.x, p.y) > 0) continue
      const side = 3.2
      for (const s of [-side, 0, side]) {
        const x = p.x + Math.cos(p.heading) * s
        const y = p.y - Math.sin(p.heading) * s
        expect(Math.abs(land.height(x, y, 2) - p.z), `ground at ${m} ${s}`).toBeLessThan(0.7)
      }
    }
  })

  it('goes down into the gorge under the castle bridge', () => {
    expect(land.height(CASTLE.x, CASTLE.y + 355, 2)).toBeLessThan(40)
  })

  it('has level courts in the castle, and the sea under its cliffs', () => {
    for (const [x, y] of [[20, 0], [-20, 60], [0, 250], [30, 180]] as const) expect(Math.abs(land.height(CASTLE.x + x, CASTLE.y + y, 2) - CASTLE.z)).toBeLessThan(0.6)
    expect(land.height(CASTLE.x - 160, CASTLE.y + 240, 1)).toBeLessThan(0)
  })

  it('grows nothing on the road, in the river, in the sea or where people live', () => {
    const kinds = Object.keys(country.grows!.scatter) as CoastPlant[]
    for (const m of [3000, 11_000, 24_500, 28_600, 31_200, 31_900]) {
      const p = pathAt(path, m)
      for (const kind of kinds) {
        const { chunkM } = country.grows!.scatter[kind]!
        const got = country.grows!.plant(kind, Math.floor(p.x / chunkM), Math.floor(p.y / chunkM), land, shade, country.look)
        for (let k = 0; k < got.length; k += PLANT_STRIDE) {
          const x = got[k]!
          const y = got[k + 1]!
          expect(land.roadNear(x, y).d).toBeGreaterThan(2.7)
          expect(builtOn(x, y)).toBe(false)
          expect(riverNear(x, y)?.d ?? 99).toBeGreaterThan(4.9)
          expect(land.fileHeight(x, y)).toBeGreaterThan(-1.6)
        }
      }
    }
  })

  it('is thick with trees in the forest and open on the cliffs', () => {
    const count = (m: number) => {
      const p = pathAt(path, m)
      let n = 0
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) n += country.grows!.plant('tree', Math.floor(p.x / 128) + i, Math.floor(p.y / 128) + j, land, shade, country.look).length / PLANT_STRIDE
      return n
    }
    expect(count(4000)).toBeGreaterThan(1200)
    expect(count(26_200)).toBeLessThan(count(4000) / 2)
  })

  it('makes a square of ground in good time', () => {
    const p = pathAt(path, 24_500)
    const [near] = soonest(country.boxM, p.x, p.y, tilesFrom(country.boxM, p.x, p.y)).filter((k) => k.level === FINEST)
    const from = performance.now()
    buildTile(land, near!)
    expect(performance.now() - from).toBeLessThan(400)
  })
})
