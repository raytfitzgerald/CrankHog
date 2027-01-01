import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { courseFromData, type JourneyData } from '@core/journeys/course'
import { countryOf, pathAt, roadPath } from '@core/nature'
import { sandAt } from '@core/nature/rustback/country'
import { SANDWALK_FROM_M, SANDWALK_TO_M } from '@core/nature/rustback/sandwalk'
import { sampleAt } from '@core/routes/lookup'
import { expect, it } from 'vitest'

it('the sandwalk is where the road really is in the dunes', () => {
  const course = courseFromData(JSON.parse(readFileSync(join(__dirname, '../../src/renderer/src/journeys/data/rustback-canyon.json'), 'utf8')) as JourneyData)
  const ele = (m: number) => sampleAt(course.route.profile, m).ele
  const path = roadPath(countryOf('rustback-canyon')!, course.route.points, course.lengthM, ele)
  const sand = (m: number) => sandAt(pathAt(path, m).x, pathAt(path, m).y, ele(m))
  for (let m = SANDWALK_FROM_M; m <= SANDWALK_TO_M; m += 50) expect(sand(m), `${m} m`).toBeGreaterThan(0.9)
  // and far enough on for a worm to set down whoever it took up at the last of it
  expect(sand(SANDWALK_TO_M + 250)).toBeGreaterThan(0.5)
  expect(sand(SANDWALK_FROM_M - 700)).toBe(0)
  expect(sand(SANDWALK_TO_M + 600)).toBe(0)
})
