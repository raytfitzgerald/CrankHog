import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { courseFromData, type JourneyData } from '../../journeys/course'
import { sampleAt } from '../../routes/lookup'
import { EVEREST } from '.'
import { Land } from '../land'
import { pathAt, roadPath } from '../road-path'
import { BLACK, blocksFrom, GREY, ICE, inView, LIMESTONE, offWay, TENTS } from './blocks'
import { COL_M, ICEFALL, SPUR, STEP_M, YELLOW_BAND } from './sites'

const course = courseFromData(JSON.parse(readFileSync(join(__dirname, '../../../renderer/src/journeys/data/everest.json'), 'utf8')) as JourneyData)
const path = roadPath(EVEREST, course.route.points, course.lengthM, (m) => sampleAt(course.route.profile, m).ele)

describe('what’s broken off the mountain', () => {
  it('is what each landmark is made of', () => {
    const made = (m: number) => new Set(blocksFrom(path, m, m + 100).map((b) => b.of))
    expect([...made(ICEFALL[0] + 400)]).toEqual([ICE])
    expect([...made(YELLOW_BAND[0] + 100)]).toEqual([LIMESTONE])
    expect([...made(SPUR[0] + 100)]).toEqual([BLACK])
    expect([...made(COL_M)]).toEqual([BLACK])
    expect([...made(Math.floor(STEP_M / 100) * 100)]).toEqual([GREY])
  })

  it('is the same on every climb', () => {
    expect(blocksFrom(path, 1000, 1100)).toEqual(blocksFrom(path, 1000, 1100))
  })

  it('never stands in the way', () => {
    for (let m = 0; m < course.summit!.atM; m += 300) {
      for (const b of blocksFrom(path, m, m + 100)) {
        if (b.from !== undefined) continue
        expect(offWay(path, b.x, b.y, m + 50, 320), `a block of ${b.size} at ${m}`).toBeGreaterThan(b.size * 0.5)
      }
    }
    for (const [from, to] of [ICEFALL, YELLOW_BAND, SPUR]) {
      for (const b of blocksFrom(path, from, to)) {
        if (b.size * b.high * b.out < 1.3) continue
        const near = Array.from({ length: Math.ceil((to - from) / 50) + 1 }, (_, k) => from + k * 50).filter((m) => Math.hypot(pathAt(path, m).x - b.x, pathAt(path, m).y - b.y) < 45)
        for (const m of near) expect(inView(path, b, m), `a block of ${b.size} in the view at ${m}`).toBe(false)
      }
    }
    for (const t of TENTS) {
      const p = pathAt(path, t.m)
      expect(offWay(path, p.x + Math.cos(p.heading) * t.off, p.y - Math.sin(p.heading) * t.off, t.m, 60), `tent at ${t.m}`).toBeGreaterThan(t.size * 0.5)
    }
  })
})

describe('the way over the summit', () => {
  it('keeps to the snow where it turns back, as everywhere', () => {
    const land = new Land(EVEREST, new Float32Array(EVEREST.cells ** 2).fill(8800), path)
    for (let m = 12_640; m <= 12_760; m += 1) {
      const p = pathAt(path, m)
      expect(Math.abs(p.z - land.roadNear(p.x, p.y).z), `at ${m}`).toBeLessThan(0.08)
    }
    expect(pathAt(path, course.summit!.atM).z).toBeCloseTo(8848.86, 1)
  })
  it('goes somewhere even right where it turns, at the top and at Base Camp', () => {
    for (const m of [0, (path.count / 2) * path.stepM]) {
      const p = pathAt(path, m)
      expect(Number.isFinite(p.gradePct), `at ${m}`).toBe(true)
      const on = pathAt(path, m + 3)
      expect(Math.cos(p.heading - Math.atan2(on.x - p.x, on.y - p.y)), `at ${m}`).toBeGreaterThan(0.99)
    }
  })
})
