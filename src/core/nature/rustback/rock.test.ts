import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { beforeAll, describe, expect, it } from 'vitest'
import { countryOf, decodeLand, Land, pathAt, roadPath, type Builder, type RoadPath } from '..'
import { courseFromData, type JourneyData } from '../../journeys/course'
import { sampleAt } from '../../routes/lookup'
import { ARCH, decodeRock, partsOf, Places, RIVER_FROM_M, riverPieces, ROCK_LEVELS, type Rock } from '.'

const RENDERER = join(__dirname, '../../../renderer/src')
const read = (f: string) => gunzipSync(readFileSync(join(RENDERER, 'features/journeys/nature', f)))
const country = countryOf('rustback-canyon')!
let path: RoadPath
let land: Land
let rock: Rock
let places: Places
let build: Builder

beforeAll(() => {
  const course = courseFromData(JSON.parse(readFileSync(join(RENDERER, 'journeys/data/rustback-canyon.json'), 'utf8')) as JourneyData)
  path = roadPath(country, course.route.points, course.lengthM, (m) => sampleAt(course.route.profile, m).ele)
  land = new Land(country, decodeLand(read('rustback-canyon.land'), country.cells, country.boxM / country.cells), path)
  rock = decodeRock(read('rustback-canyon.rock'))
  places = new Places(rock)
  build = country.builds!(read('rustback-canyon.rock'), land)
}, 60_000)

describe('the canyon’s road', () => {
  it('lies on the ground, clear of the rock and the river, all the way round', () => {
    let worst = 0
    for (let m = 0; m < path.lapM; m += 9) {
      const p = pathAt(path, m)
      const side = [Math.cos(p.heading), -Math.sin(p.heading)] as const
      for (const off of [-3, 0, 3]) {
        const [x, y] = [p.x + side[0] * off, p.y + side[1] * off]
        worst = Math.max(worst, Math.abs(land.height(x, y, 2) - p.z))
        // up on the rim the road rides on top of the rock
        if (m < 18_700 || m > 19_200) expect(places.inRock(x, y, 0), `rock at ${m} m`).toBe(false)
        expect(places.water(x, y).d, `river at ${m} m`).toBeGreaterThan(3)
      }
    }
    expect(worst).toBeLessThan(0.75)
  })
})

describe('the river', () => {
  it('runs downhill, at heights the picture of the ground can hold', () => {
    const { z, count } = rock.river
    const all = Array.from({ length: count }, (_, i) => z[i]!)
    expect(Math.min(...all)).toBeGreaterThan(RIVER_FROM_M)
    expect(Math.max(...all)).toBeLessThan(RIVER_FROM_M + 255 / 4)
    const down = Math.sign(all.at(-1)! - all[0]!)
    for (let i = 1; i < count; i++) expect((all[i]! - all[i - 1]!) * down).toBeGreaterThan(-0.11)
  })
})

describe('the rock', () => {
  it('comes in whole pieces, at every distance', () => {
    const look = country.look
    const ids = [...rock.walls.keys()].filter((n) => n % 9 === 0).flatMap((n) => ROCK_LEVELS.map((_, level) => `w/${n}/${n % partsOf(rock.walls[n]!)}/${level}`))
    for (const id of [...ids, 'arch/0', 'river/0', `river/${riverPieces(rock.river) - 1}`]) {
      const part = build(id, look)!
      const points = part.pos.length / 3
      expect(points, id).toBeGreaterThan(3)
      expect(part.pos.every(Number.isFinite), id).toBe(true)
      expect(part.index.length % 3).toBe(0)
      expect(part.index.every((i) => i < points), id).toBe(true)
    }
  })

  it('has nothing to give for a name it doesn’t know', () => {
    for (const id of ['w/99999/0/0', 'w/0/999/0', 'w/0/0/9', 'arch/9', 'river/999', 'tower/1']) expect(build(id, country.look), id).toBeNull()
  })

  it('leaves the road open sky under the arch', () => {
    const arch = build('arch/0', country.look)!
    const { x, y, z, hx, hy } = rock.arch
    let lowest = Infinity
    for (let k = 0; k < arch.pos.length; k += 3) {
      const [dx, dy, dz] = [arch.at[0] + arch.pos[k]! - x, arch.at[1] + arch.pos[k + 1]! - y, arch.at[2] + arch.pos[k + 2]! - z]
      if (Math.abs(dx * hy - dy * hx) < 12) lowest = Math.min(lowest, dz)
    }
    expect(lowest).toBeGreaterThan(ARCH.clearM * 0.7)
  })

  it('never comes over the road, at any place along it', () => {
    const cell = (x: number, y: number) => `${Math.floor(x / 8)},${Math.floor(y / 8)}`
    const road = new Map<string, { x: number; y: number; z: number; m: number }[]>()
    for (let m = 0; m < path.lapM; m += 2) {
      const p = { ...pathAt(path, m), m }
      road.set(cell(p.x, p.y), [...(road.get(cell(p.x, p.y)) ?? []), p])
    }
    const at = (x: number, y: number) => [-8, 0, 8].flatMap((a) => [-8, 0, 8].flatMap((b) => road.get(cell(x + a, y + b)) ?? []))
    const over = new Set<number>()
    rock.walls.forEach((w, n) => {
      for (let part = 0; part < partsOf(w); part++) {
        const sheet = build(`w/${n}/${part}/2`, country.look)!
        for (let k = 0; k < sheet.pos.length; k += 3) {
          const [x, y, z] = [sheet.at[0] + sheet.pos[k]!, sheet.at[1] + sheet.pos[k + 1]!, sheet.at[2] + sheet.pos[k + 2]!]
          for (const p of at(x, y)) if (Math.hypot(p.x - x, p.y - y) < 2.8 && z > p.z + 0.1 && z < p.z + 9) over.add(Math.round(p.m / 20) * 20)
        }
      }
    })
    expect([...over]).toEqual([])
  }, 60_000)

  it('stands in walls that differ: in height, depth and make', () => {
    const near = rock.walls.filter((w) => w.lengthM > 150)
    const make = (w: Rock['walls'][number]) => `${w.style}/${Math.round(Math.max(...w.top.map((t, i) => t - w.foot[i]!)) / 15)}/${Math.round(Math.max(...w.run) / 6)}`
    expect(new Set(near.map(make)).size).toBeGreaterThan(near.length * 0.4)
  })
})
