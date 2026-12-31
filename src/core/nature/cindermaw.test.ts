import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { beforeAll, describe, expect, it } from 'vitest'
import { courseFromData, type JourneyData } from '../journeys/course'
import { sampleAt } from '../routes/lookup'
import { bakeShade, buildTile, countryOf, decodeLand, FINEST, Land, pathAt, PLANT_STRIDE, roadPath, tileIndex, tileSize, type RoadPath, type Shade } from '.'
import { POOL } from './cindermaw'
import { findPlaces } from './cindermaw-find'
import { PLACES } from './cindermaw-places'
import { LAVA_LAKE, lavaRiver, RIVER_M } from './cindermaw-shape'

const RENDERER = join(__dirname, '../../renderer/src')
const country = countryOf('cindermaw-island')!
let land: Land
let path: RoadPath
let shade: Shade

beforeAll(() => {
  const course = courseFromData(JSON.parse(readFileSync(join(RENDERER, 'journeys/data/cindermaw-island.json'), 'utf8')) as JourneyData)
  path = roadPath(country, course.route.points, course.lengthM, (m) => sampleAt(course.route.profile, m).ele)
  const file = gunzipSync(readFileSync(join(RENDERER, 'features/journeys/nature/cindermaw-island.land')))
  land = new Land(country, decodeLand(file, country.cells, country.boxM / country.cells), path)
  shade = bakeShade(land.grid, land.n, land.cellM, country.look.sunAz, country.look.sunEl)
}, 60_000)

describe('Cindermaw Island', () => {
  it('has the road on dry ground all the way round, over the rim and past the lava lake', () => {
    let top = 0
    let lava = Infinity
    let river = Infinity
    for (let m = 0; m < path.lapM; m += 10) {
      const p = pathAt(path, m)
      expect(p.z).toBeGreaterThan(2.5)
      // the ground is cut to it
      expect(Math.abs(land.height(p.x, p.y, 2) - p.z)).toBeLessThan(0.6)
      expect(land.lakeNear(p.x, p.y).d).toBeGreaterThan(8)
      top = Math.max(top, p.z)
      lava = Math.min(lava, Math.hypot(p.x - LAVA_LAKE.x, p.y - LAVA_LAKE.y) - LAVA_LAKE.r)
      river = Math.min(river, lavaRiver(p.x, p.y) - RIVER_M)
    }
    expect(top).toBeGreaterThan(800)
    expect(lava).toBeGreaterThan(12)
    expect(lava).toBeLessThan(40)
    expect(river).toBeGreaterThan(4)
  })

  it('has everything standing where the land is now', () => {
    const found = findPlaces(land, path)
    if (process.env.CINDERMAW_PLACES === 'write') {
      const text = JSON.stringify(found, null, 1).replace(/\[\s+(-?[\d.]+(?:,\s+-?[\d.]+)*)\s+\]/g, (_, n: string) => `[${n.replace(/\s+/g, ' ')}]`)
      writeFileSync(join(import.meta.dirname, 'cindermaw-places.ts'), `import type { Places } from './cindermaw-find'\n\n// Written by cindermaw.test.ts (CINDERMAW_PLACES=write); never by hand.\n\nexport const PLACES: Places = ${text.replace(/"(\w+)":/g, '$1:').replace(/"/g, "'")}\n`)
      return
    }
    // to within a step of the numbers: another computer's sines may round the other way
    const numbers = (v: unknown) => JSON.stringify(v).match(/-?[\d.]+/g)!.map(Number)
    const [was, is] = [numbers(PLACES), numbers(found)]
    expect(was.length).toBe(is.length)
    expect(Math.max(...was.map((v, i) => Math.abs(v - is[i]!)))).toBeLessThan(0.7)
  })

  it('has open sea to its edges', () => {
    const edge = country.boxM / 2 - 20
    for (let a = -edge; a <= edge; a += 200) for (const [x, y] of [[a, edge], [a, -edge], [edge, a], [-edge, a]] as const) expect(land.height(x, y, 0)).toBeLessThan(-60)
  })

  it('grows nothing on the road, in the lava or in the water', () => {
    const kinds = Object.keys(country.grows!.scatter)
    for (const m of [300, 9_000, 14_000, 20_100, 26_000]) {
      const at = pathAt(path, m)
      for (const kind of kinds) {
        const { chunkM } = country.grows!.scatter[kind]!
        const got = country.grows!.plant(kind, Math.floor(at.x / chunkM), Math.floor(at.y / chunkM), land, shade, country.look)
        expect(got.length % PLANT_STRIDE).toBe(0)
        for (let o = 0; o < got.length; o += PLANT_STRIDE) {
          const [x, y] = [got[o]!, got[o + 1]!]
          expect(land.roadNear(x, y).d).toBeGreaterThan(2.7)
          expect(Math.hypot(x - LAVA_LAKE.x, y - LAVA_LAKE.y)).toBeGreaterThan(LAVA_LAKE.r)
          if (kind !== 'boulder' && kind !== 'stone') expect(Math.hypot(x - POOL.x, y - POOL.y)).toBeGreaterThan(POOL.r)
        }
      }
    }
  })

  it('breaks up the volcano’s own rock, and leaves the road and its verge alone', () => {
    const smooth = new Land({ ...country, rock: undefined }, land.grid, path)
    let most = 0
    let rough = 0
    let n = 0
    for (let m = 18_500; m < 21_000; m += 10) {
      const p = pathAt(path, m)
      const q = pathAt(path, m + 5)
      const l = Math.hypot(q.x - p.x, q.y - p.y)
      for (const d of [-40, -30, -5, -3, 0, 3, 5, 30, 40]) {
        const [x, y] = [p.x + ((q.y - p.y) / l) * d, p.y - ((q.x - p.x) / l) * d]
        const off = Math.abs(land.height(x, y, 2) - smooth.height(x, y, 2))
        if (Math.abs(d) <= 5) most = Math.max(most, off)
        else {
          rough += off
          n++
        }
      }
    }
    expect(most).toBe(0)
    expect(rough / n).toBeGreaterThan(0.4)
  })

  it('cuts its steep squares along the slope, with every point still in use', () => {
    const at = pathAt(path, 19_800)
    const size = tileSize(country.boxM, FINEST)
    const tile = buildTile(land, { level: FINEST, i: Math.floor((at.x + country.boxM / 2) / size), j: Math.floor((at.y + country.boxM / 2) / size) })
    expect(tile.index).toBeDefined()
    expect(tile.index).toHaveLength(tileIndex().length)
    expect(new Set(tile.index)).toEqual(new Set(tileIndex()))
  })

  it('works its ground out quickly enough to keep up with a rider', () => {
    const at = pathAt(path, 26_000)
    const size = tileSize(country.boxM, FINEST)
    const key = { level: FINEST, i: Math.floor((at.x + country.boxM / 2) / size), j: Math.floor((at.y + country.boxM / 2) / size) }
    buildTile(land, key)
    const from = performance.now()
    for (let k = 1; k <= 10; k++) buildTile(land, { ...key, i: key.i + k })
    expect((performance.now() - from) / 10).toBeLessThan(150)
  })
})
