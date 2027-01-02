import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { sampleAt } from '../routes/lookup'
import { climbLog } from './climb-log'
import { courseFromData, type JourneyData } from './course'

const everest = courseFromData(JSON.parse(readFileSync(new URL('../../renderer/src/journeys/data/everest.json', import.meta.url), 'utf8')) as JourneyData)

/** A ride to `toM` at a steady metre a second, rounded as records are. */
function ride(toM: number) {
  const distance = Float32Array.from({ length: Math.ceil(toM) + 1 }, (_, i) => Math.round(Math.min(i, toM) * 10) / 10)
  const altitude = Float32Array.from(distance, (m) => (Math.abs(m - everest.summit!.atM) < 0.5 ? everest.summit!.ele : sampleAt(everest.route.profile, m).ele))
  return climbLog(everest, distance, altitude)
}

describe('climbLog', () => {
  it('has the top, the way back, and every camp both ways', () => {
    const log = ride(everest.lengthM)!
    expect(log.highest.ele).toBeCloseTo(8848.86, 1)
    expect(log.climbedM).toBeCloseTo(3484.9, 0)
    expect(log.summitS).toBe(12_700)
    expect(log.finishS).toBe(25_393)
    expect(Math.max(...log.heights.map((h) => h.ele))).toBe(log.highest.ele)
    expect(log.heights.length).toBeLessThan(450)
    expect(log.marks.filter((m) => m.name === 'Camp 2').map((m) => m.way)).toEqual(['up', 'down'])
    expect(log.marks.find((m) => m.way === 'top')!.ele).toBe(everest.summit!.ele)
    expect(log.marks.at(-1)!.name).toBe('Base Camp')
  })

  it('puts right a ride whose own distance runs behind the climb', () => {
    const at = Array.from({ length: Math.ceil(everest.lengthM) + 1 }, (_, i) => Math.min(i, everest.lengthM))
    const log = climbLog(everest, at.map((m) => Math.max(0, m - 12)), at.map((m) => (Math.abs(m - everest.summit!.atM) < 0.5 ? everest.summit!.ele : sampleAt(everest.route.profile, m).ele)))!
    expect(log.summitS).toBe(12_700)
    expect(log.finishS).not.toBeNull()
    expect(log.finishS! - 25_400).toBeGreaterThan(-10)
    expect(log.marks.at(-1)!.name).toBe('Base Camp')
  })

  it('says how high a ride got that turned in early', () => {
    const log = ride(6100)!
    expect(log.summitS).toBeNull()
    expect(log.finishS).toBeNull()
    expect(log.marks.map((m) => m.name)).toEqual(['Khumbu Icefall', 'Camp 1', 'Western Cwm', 'Camp 2'])
  })

  it('is nothing for a ride that never left, or with no heights', () => {
    expect(ride(0)).toBeNull()
    expect(climbLog(everest, [0, 100, 200], [NaN, NaN, NaN])).toBeNull()
  })
})
