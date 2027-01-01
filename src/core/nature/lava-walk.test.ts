import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { beforeAll, describe, expect, it } from 'vitest'
import { courseFromData, type JourneyData } from '../journeys/course'
import { sampleAt } from '../routes/lookup'
import { countryOf, decodeLand, Land, pathAt, roadPath, type RoadPath } from '.'
import { CONE } from './cindermaw-shape'
import { holdOf, LAVA_ROUTE, ON_ROAD, stepWalk, TURN_BY_M, TURN_FROM_M, WALK_BACK_M, WALK_FROM_M, WALK_HOLD_S, LavaWay, overLava, type Walk } from './lava-walk'

let path: RoadPath
let land: Land

beforeAll(() => {
  const R = join(__dirname, '../../renderer/src')
  const country = countryOf(LAVA_ROUTE)!
  const course = courseFromData(JSON.parse(readFileSync(join(R, 'journeys/data/cindermaw-island.json'), 'utf8')) as JourneyData)
  path = roadPath(country, course.route.points, course.lengthM, (m) => sampleAt(course.route.profile, m).ele)
  land = new Land(country, decodeLand(gunzipSync(readFileSync(join(R, 'features/journeys/nature/cindermaw-island.land'))), country.cells, country.boxM / country.cells), path)
})

const ground = (x: number, y: number) => land.height(x, y, 2)

describe('the way over the lava', () => {
  it.each([TURN_FROM_M, 20_400, TURN_BY_M])('leaves the road and joins it again without a jump, turning off at %i m', (turn) => {
    const way = new LavaWay(path, turn, ground)
    for (const m of [turn + 0.5, WALK_BACK_M - 0.5]) {
      const w = way.at(m)!
      const r = pathAt(path, m)
      expect(Math.hypot(w.x - r.x, w.y - r.y)).toBeLessThan(0.5)
      expect(Math.abs(w.z - r.z)).toBeLessThan(0.5)
      expect(Math.cos(w.heading - r.heading)).toBeGreaterThan(0.7)
    }
    expect(way.at(turn)).toBeNull()
    expect(way.at(WALK_BACK_M)).toBeNull()
  })

  it.each([TURN_FROM_M, 20_400, TURN_BY_M])('is most of it on the lava, at about the speed of the ride, with no sharp bend or step, from %i m', (turn) => {
    const way = new LavaWay(path, turn, ground)
    const sum = { lava: 0, far: 0, fast: 0, bend: 0, steep: 0, under: 0 }
    let was = way.at(turn + 1)!
    for (let m = turn + 2; m < WALK_BACK_M; m++) {
      const w = way.at(m)!
      const step = Math.hypot(w.x - was.x, w.y - was.y)
      sum.far += step
      if (overLava(w.x, w.y)) sum.lava += step
      sum.fast = Math.max(sum.fast, step)
      sum.bend = Math.max(sum.bend, Math.abs(Math.atan2(Math.sin(w.heading - was.heading), Math.cos(w.heading - was.heading))) / step)
      sum.steep = Math.max(sum.steep, Math.abs(w.z - was.z) / step)
      sum.under = Math.max(sum.under, ground(w.x, w.y) - w.z)
      was = w
    }
    expect(sum.lava / sum.far, 'on the lava').toBeGreaterThan(0.5)
    expect(sum.fast, 'metres for each one ridden').toBeLessThan(1.4)
    expect(1 / sum.bend, 'the tightest bend, m').toBeGreaterThan(10)
    expect(sum.steep, 'the steepest drop').toBeLessThan(1)
    expect(sum.under, 'under the ground, m').toBeLessThan(1.4)
  })

  it('goes round again on the next lap', () => {
    const way = new LavaWay(path, 20_400, ground)
    const a = way.at(20_700)!
    const b = way.at(20_700 + path.lapM)!
    expect(b.x).toBeCloseTo(a.x, 6)
    expect(Math.hypot(a.x - CONE.x, a.y - CONE.y)).toBeGreaterThan(200)
  })
})

describe('holding FTP by the lava', () => {
  /** Rides on from `m` at `speed`, the share of FTP by the second. */
  const ride = (m: number, share: (s: number) => number | null, seconds: number, speed = 9): Walk[] => {
    let w = ON_ROAD
    return Array.from({ length: seconds }, (_, s) => (w = stepWalk(w, { m: m + s * speed, lapM: path.lapM, dtS: 1, share: share(s) })))
  }

  it('turns the bike off after the hold, and brings it back by itself', () => {
    const w = ride(TURN_FROM_M + 10, () => 1, 100)
    expect(w[WALK_HOLD_S - 2]!.turnM).toBeNull()
    expect(w[WALK_HOLD_S - 1]!.turnM).toBeCloseTo(TURN_FROM_M + 10 + (WALK_HOLD_S - 1) * 9)
    expect(w.at(-1)).toEqual(ON_ROAD)
  })

  it('waits for the place to turn off when it was held on the way down', () => {
    const w = ride(WALK_FROM_M, () => 1.2, 60)
    expect(w.find((x) => x.turnM !== null)!.turnM).toBeGreaterThanOrEqual(TURN_FROM_M)
  })

  it('forgives a breath, but not a rest, and needs a reading', () => {
    expect(holdOf(ride(WALK_FROM_M, (s) => (s === 5 || s === 6 ? 0.8 : 1), 12).at(-1)!)).toBeCloseTo(10 / WALK_HOLD_S)
    expect(holdOf(ride(WALK_FROM_M, (s) => (s < 8 ? 1 : 0.9), 13).at(-1)!)).toBe(0)
    expect(holdOf(ride(WALK_FROM_M, () => null, 20).at(-1)!)).toBe(0)
  })

  it('counts nowhere else on the lap, and never turns off too late', () => {
    expect(ride(5000, () => 2, 40).every((w) => w.turnM === null && w.heldS === 0)).toBe(true)
    expect(ride(TURN_BY_M - 60, () => 2, 40).every((w) => w.turnM === null)).toBe(true)
  })
})
