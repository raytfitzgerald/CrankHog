import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { beforeAll, describe, expect, it } from 'vitest'
import { courseFromData, type JourneyData } from '../journeys/course'
import { sampleAt } from '../routes/lookup'
import {
  bakeShade, buildTile, chunksNear, FINEST, countryOf, decodeLand, fromCountry, lakeEdge, Land, pathAt, plant, plantColours, PLANT_STRIDE, roadPath, soonest, splitAt, sunAt,
  TILE_CELLS, tileIndex, tileSize, tilesFrom, toCountry, type RoadPath, type Shade,
} from '.'

const RENDERER = join(__dirname, '../../renderer/src')
const country = countryOf('tuskhorn-loop')!
let land: Land
let path: RoadPath
let shade: Shade

beforeAll(() => {
  const course = courseFromData(JSON.parse(readFileSync(join(RENDERER, 'journeys/data/tuskhorn-loop.json'), 'utf8')) as JourneyData)
  path = roadPath(country, course.route.points, course.lengthM, (m) => sampleAt(course.route.profile, m).ele)
  const file = gunzipSync(readFileSync(join(RENDERER, 'features/journeys/nature/tuskhorn-loop.land')))
  land = new Land(country, decodeLand(file, country.cells, country.boxM / country.cells), path)
  shade = bakeShade(land.grid, land.n, land.cellM, country.look.sunAz, country.look.sunEl)
}, 60_000)

describe('the country', () => {
  it('goes to the globe and back', () => {
    const { lat, lon } = fromCountry(country, 7000, -4000)
    const p = toCountry(country, lat, lon)
    expect(p.x).toBeCloseTo(7000, 2)
    expect(p.y).toBeCloseTo(-4000, 2)
  })

  it('has its great mountain in the middle, and nothing lost to the file', () => {
    let top = 0
    let at = 0
    land.grid.forEach((z, k) => {
      if (z > top) [top, at] = [z, k]
    })
    expect(top).toBeGreaterThan(5380)
    expect(top).toBeLessThan(5500)
    const x = ((at % land.n) + 0.5) * land.cellM - country.boxM / 2
    const y = (Math.floor(at / land.n) + 0.5) * land.cellM - country.boxM / 2
    expect(Math.hypot(x, y)).toBeLessThan(1500)
  })
})

describe('the squares', () => {
  it('come as the whole country first, then what is underfoot at every size', () => {
    const p = pathAt(path, 14_600)
    const keys = new Map(tilesFrom(country.boxM, p.x, p.y).flatMap((k) => {
      const up = [k]
      while (up.at(-1)!.level > 0) up.push({ level: up.at(-1)!.level - 1, i: up.at(-1)!.i >> 1, j: up.at(-1)!.j >> 1 })
      return up.map((u) => [`${u.level}/${u.i}/${u.j}`, u] as const)
    }))
    const order = soonest(country.boxM, p.x, p.y, [...keys.values()])
    const shape = order.filter((k) => k.level <= 4).length
    expect(order).toHaveLength(keys.size)
    expect(order.slice(0, shape).every((k) => k.level <= 4)).toBe(true)
    expect(order.slice(shape, shape + 6).map((k) => k.level)).toEqual([5, 6, 7, 8, 9, 10])
  })
})

describe('the road', () => {
  it('runs smoothly all the way round, over the join too', () => {
    for (const m of [0, 1234.5, 14_000, path.lapM - 3, path.lapM + 5]) {
      const a = pathAt(path, m)
      const b = pathAt(path, m + 1)
      expect(Math.abs(Math.hypot(b.x - a.x, b.y - a.y) - 1)).toBeLessThan(0.1)
      expect(Math.abs(Math.atan2(Math.sin(b.heading - a.heading), Math.cos(b.heading - a.heading)))).toBeLessThan(0.15)
      expect(Math.atan2(b.x - a.x, b.y - a.y) - a.heading).toBeCloseTo(0, 0)
    }
  })

  it('lies on the ground, with no hill standing in it', () => {
    let worst = 0
    for (let m = 0; m < path.lapM; m += 37) {
      const p = pathAt(path, m)
      const side = [Math.cos(p.heading), -Math.sin(p.heading)] as const
      for (const off of [-2.7, 0, 2.7]) worst = Math.max(worst, Math.abs(land.height(p.x + side[0] * off, p.y + side[1] * off, 2) - p.z))
    }
    expect(worst).toBeLessThan(0.75)
  })

  it('knows how far off it is, near and far', () => {
    const p = pathAt(path, 30_000)
    for (const off of [4, 40, 120]) {
      const n = land.roadNear(p.x + Math.cos(p.heading) * off, p.y - Math.sin(p.heading) * off)
      expect(n.d).toBeLessThanOrEqual(off + 0.5)
      expect(n.d).toBeGreaterThan(off * 0.6)
    }
    expect(land.roadNear(0, 0).d).toBeGreaterThan(3000)
  })
})

describe('the lakes', () => {
  it('are under water in the middle and dry at the edge', () => {
    for (const l of country.lakes) {
      expect(land.height(l.x, l.y, 1)).toBeLessThan(l.z - 5)
      expect(land.lakeNear(l.x, l.y).d).toBeLessThan(0)
    }
    // nowhere along the road is it wet
    for (let m = 0; m < path.lapM; m += 25) {
      const p = pathAt(path, m)
      expect(land.lakeNear(p.x, p.y).d).toBeGreaterThan(3)
    }
  })

  it('meet the land round them without a step', () => {
    for (const l of country.lakes) {
      for (let a = 0; a < 360; a += 3) {
        const [dx, dy] = [Math.sin((a * Math.PI) / 180), Math.cos((a * Math.PI) / 180)]
        let last: number | null = null
        for (let r = 100; r < 2_200; r += 2) {
          const [x, y] = [l.x + dx * r, l.y + dy * r]
          const e = lakeEdge(l, x, y)
          if (e < 255 || e > 266) {
            last = null
            continue
          }
          const h = land.height(x, y, 0)
          if (last !== null) expect(Math.abs(h - last), `${l.name}, ${a} degrees`).toBeLessThan(6)
          last = h
        }
      }
    }
  })
})

describe('the squares of ground', () => {
  it('cover the country once each, finest about the rider', () => {
    const p = pathAt(path, 5000)
    const keys = tilesFrom(country.boxM, p.x, p.y)
    const area = keys.reduce((s, k) => s + tileSize(country.boxM, k.level) ** 2, 0)
    expect(area).toBeCloseTo(country.boxM ** 2, -2)
    expect(keys.length).toBeLessThan(600)
  })

  it('are fewer for the picture in a lake, and still the whole country', () => {
    const p = pathAt(path, 12_000)
    const area = (l: { level: number }[]) => l.reduce((sum, k) => sum + 1 / 4 ** k.level, 0)
    const [all, few] = [tilesFrom(country.boxM, p.x, p.y), tilesFrom(country.boxM, p.x, p.y, undefined, 0.5)]
    expect(area(few)).toBeCloseTo(area(all), 9)
    expect(few.length).toBeLessThan(all.length * 0.7)
  })

  it('slide to exactly what the coarser square has', () => {
    const p = pathAt(path, 21_000)
    const level = 7
    const size = tileSize(country.boxM, level)
    const key = { level, i: Math.floor((p.x + country.boxM / 2) / size), j: Math.floor((p.y + country.boxM / 2) / size) }
    const fine = buildTile(land, key)
    const wide = buildTile(land, { level: level - 1, i: key.i >> 1, j: key.j >> 1 })
    const m = TILE_CELLS + 1
    const ox = (key.i & 1) * (TILE_CELLS / 2)
    const oy = (key.j & 1) * (TILE_CELLS / 2)
    for (const [a, b] of [[0, 0], [10, 6], [48, 48], [24, 2]] as const) {
      const f = b * m + a
      const w = (b / 2 + oy) * m + a / 2 + ox
      expect(fine.position[f * 3 + 1]! + fine.about[f * 4 + 2]!).toBeCloseTo(wide.position[w * 3 + 1]!, 1)
    }
  })

  it('uses every triangle of its own points', () => {
    const idx = tileIndex()
    expect(Math.max(...idx)).toBeLessThan((TILE_CELLS + 1) ** 2 + 4 * (TILE_CELLS + 1))
    expect(idx.length / 3).toBe(TILE_CELLS * TILE_CELLS * 2 + 4 * TILE_CELLS * 2)
    for (let l = 0; l < FINEST; l++) expect(splitAt(l)).toBeGreaterThan(1)
  })
})

describe('the light', () => {
  it('leaves the far side of the mountain in its shadow', () => {
    // the sun is in the south-east, so the north-west face has none
    const lit = (x: number, y: number) => sunAt(shade, country.boxM, x, y)
    let front = 0
    let back = 0
    for (let k = 0; k < 40; k++) {
      const off = 300 + k * 30
      front += lit(off * 0.9, -off * 0.44)
      back += lit(-off * 0.9, off * 0.44)
    }
    expect(front).toBeGreaterThan(back + 10)
  })
})

describe('what grows there', () => {
  it('keeps off the road and out of the water, the same every time', () => {
    const colours = plantColours(country.look)
    const p = pathAt(path, 6500)
    for (const kind of ['tree', 'boulder', 'stone', 'shrub', 'grass'] as const) {
      let count = 0
      for (const c of chunksNear(kind, p.x, p.y, 40)) {
        const got = plant(kind, c.i, c.j, land, shade, country.look, colours)
        expect(got.length % PLANT_STRIDE).toBe(0)
        count += got.length / PLANT_STRIDE
        for (let k = 0; k < got.length; k += PLANT_STRIDE) expect(land.roadNear(got[k]!, got[k + 1]!).d).toBeGreaterThan(2.7)
      }
      expect(count, kind).toBeGreaterThan(3)
      const { i, j } = chunksNear(kind, p.x, p.y, 1)[0]!
      expect(plant(kind, i, j, land, shade, country.look, colours)).toEqual(plant(kind, i, j, land, shade, country.look, colours))
    }
  })

  it('stands no trees on the snow, which lies lower far from the road', () => {
    const colours = plantColours(country.look)
    let trees = 0
    let onSnow = 0
    for (const at of [14_200, 25_000]) {
      const p = pathAt(path, at)
      for (const c of chunksNear('tree', p.x, p.y, 1_750)) {
        const got = plant('tree', c.i, c.j, land, shade, country.look, colours)
        for (let k = 0; k < got.length; k += PLANT_STRIDE) {
          const [x, y, z] = [got[k]!, got[k + 1]!, got[k + 2]!]
          trees++
          if (land.roadNear(x, y).d > 1_300 && land.lakeNear(x, y).d > 600 && land.slope(x, y) > 0.6 && z > country.look.snowM - 430) onSnow++
        }
      }
    }
    expect(trees).toBeGreaterThan(10_000)
    expect(onSnow).toBe(0)
  })
})
