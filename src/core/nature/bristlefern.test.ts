import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { beforeAll, describe, expect, it } from 'vitest'
import { courseFromData, type JourneyData } from '../journeys/course'
import { sampleAt } from '../routes/lookup'
import { bakeShade, buildTile, countryOf, decodeLand, FINEST, Land, PLANT_STRIDE, pathAt, roadPath, soonest, tilesFrom, type RoadPath, type Shade } from '.'
import { builtOn, type CoastPlant } from './bristlefern'
import { houseAt, HOUSE_COUNT, MARKET, streetAt, townsfolk, walkers } from './bristlefern-city'
import { FLIGHTS, HERDS, PODS, standsAt } from './bristlefern-herds'
import { BEACON, HARBOR, OLD_GATE, RING, SEA_ARCH, SPIRE_BRIDGE } from './bristlefern-places'
import { CASTLE, CITY, gorgeAt, riverNear } from './bristlefern-shape'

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

  it('has its sights beside the road, on their ground', () => {
    for (const [place, near, far] of [[RING, 18, 30], [BEACON, 12, 45], [OLD_GATE, 0, 1.5], [HARBOR, 0, 1.5]] as const) {
      const { d } = land.roadNear(place.x, place.y)
      expect(d).toBeGreaterThanOrEqual(near)
      expect(d).toBeLessThan(far)
      expect(Math.abs(land.height(place.x, place.y, 2) - place.z)).toBeLessThan(1.6)
    }
    expect(land.fileHeight(SEA_ARCH.x, SEA_ARCH.y)).toBeLessThan(0)
    expect(Math.abs(land.height(SPIRE_BRIDGE.from[0], SPIRE_BRIDGE.from[1], 2) - SPIRE_BRIDGE.from[2])).toBeLessThan(4)
  })

  it('keeps its animals off the road, each where its kind lives', () => {
    const swims = new Set(['otter', 'orca'])
    for (const herd of HERDS) {
      expect(land.roadNear(herd.at.x, herd.at.y).d, herd.kind).toBeLessThan(1.5)
      for (const one of herd.stand) {
        const at = standsAt(herd, one)
        expect(land.roadNear(at.x, at.y).d, `${herd.kind} at ${herd.m}`).toBeGreaterThan(3.5)
        if (swims.has(herd.kind)) expect(land.fileHeight(at.x, at.y), herd.kind).toBeLessThan(0)
        else if (herd.kind !== 'sealion') expect(land.height(at.x, at.y, 2), herd.kind).toBeGreaterThan(0.5)
      }
    }
    for (const f of FLIGHTS) expect(f.z - f.deep).toBeGreaterThan(land.height(f.x, f.y, 1))
    for (const pod of PODS) expect(land.fileHeight(pod.x, pod.y)).toBeLessThan(-2)
  })

  it('has its street on the road, and nobody or nothing standing in it', () => {
    for (let m = CITY.from; m <= CITY.to; m += 10) {
      const [road, street] = [pathAt(path, m), streetAt(m)]
      expect(Math.hypot(road.x - street.x, road.y - street.y, road.z - street.z), `street at ${m}`).toBeLessThan(0.5)
    }
    expect(HOUSE_COUNT).toBeGreaterThan(1000)
    for (let i = 0; i < HOUSE_COUNT; i++) {
      const h = houseAt(i)
      const [s, c] = [Math.sin(h.turn), Math.cos(h.turn)]
      for (const along of [-0.5, 0, 0.5]) {
        for (const back of [0, 0.5, 1]) {
          // its front faces south turned to the left, so the house goes back from there
          const [x, y] = [h.x + c * h.wide * along - s * h.deep * back, h.y + s * h.wide * along + c * h.deep * back]
          expect(land.roadNear(x, y).d, `house ${i}`).toBeGreaterThan(3)
        }
      }
    }
    for (const p of townsfolk()) expect(land.roadNear(p.x, p.y).d).toBeGreaterThan(2.6)
    for (const w of walkers()) expect(Math.abs(w.right)).toBeGreaterThan(2)
    expect(MARKET.from).toBeGreaterThan(CITY.from)
  })
})
