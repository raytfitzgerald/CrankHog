import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { courseFromData, type JourneyData } from '../journeys/course'
import { sampleAt } from '../routes/lookup'
import { countryOf, pathAt, roadPath } from './index'
import { TURNS_BACK } from './road-path'

const ROADS = join(import.meta.dirname, '../../renderer/src/journeys/data')

/** Where the road is at a tenth, a half and nine tenths of a lap: x, y and z, as they were when each route shipped. */
const SPOTS: Record<string, readonly (readonly [number, number, number])[]> = {
  'tuskhorn-loop': [[-5469.27, -507.06, 1442.7], [4856.77, 4925.66, 2153.28], [-1471.08, -4984.32, 1505.06]],
  'bristlefern-coast': [[2527.39, -4776.5, 44.91], [266.31, 5115.99, 351.25], [-3380.29, -4324.92, 68.92]],
  'rustback-canyon': [[-3354.01, -465.58, 1248.09], [5748.13, 3155.45, 1481.34], [-2511.17, -4888.29, 1473.6]],
  'cindermaw-island': [[-2929.06, -4116.02, 11.9], [-339.45, 816.35, 766.1], [2966.88, -3022.98, 12.52]],
}

// riders' places, and their Strava segments, are on these roads: nothing done for another route may move them
describe('the roads that have shipped', () => {
  it.each(Object.keys(SPOTS))('%s stays where it is, and never turns back on itself', (id) => {
    const course = courseFromData(JSON.parse(readFileSync(join(ROADS, `${id}.json`), 'utf8')) as JourneyData)
    const path = roadPath(countryOf(id)!, course.route.points, course.lengthM, (m) => sampleAt(course.route.profile, m).ele)
    // a turn straight back is the one thing that has pathAt leave its curve for a straight line
    const v = (j: number, axis: number) => path.at[((j + path.count) % path.count) * 3 + axis]!
    let tightest = Infinity
    for (let j = 0; j < path.count; j++) tightest = Math.min(tightest, Math.hypot(v(j - 1, 0) - v(j + 1, 0), v(j - 1, 1) - v(j + 1, 1)))
    expect(tightest).toBeGreaterThan(path.stepM * TURNS_BACK)
    const now = [0.1, 0.5, 0.9].map((t) => pathAt(path, path.lapM * t + 2))
    SPOTS[id]!.forEach(([x, y, z], i) => {
      expect(now[i]!.x).toBeCloseTo(x, 1)
      expect(now[i]!.y).toBeCloseTo(y, 1)
      expect(now[i]!.z).toBeCloseTo(z, 1)
    })
  })
})
