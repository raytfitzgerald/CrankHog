import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { courseFromData, type JourneyData } from './course'
import { climbRate, oxygenPct, summitTimeS, trainerGrade } from './expedition'
import { JourneyLayer, milestoneCue } from './layer'

const everest = courseFromData(JSON.parse(readFileSync(new URL('../../renderer/src/journeys/data/everest.json', import.meta.url), 'utf8')) as JourneyData)
const TOP = everest.summit!.atM

/** Rides at a steady `wkg` for as long as it takes to be `toM` along. */
function climb(wkg: number, toM: number, limitS = 12 * 3600) {
  const layer = new JourneyLayer({ course: everest, journeyId: null, startM: 0, terrain: 'real', rider: { riderKg: 70 }, gps: true })
  let t = 0
  let gain = 0
  let high = 5364
  const cues: string[] = []
  let last = null as ReturnType<JourneyLayer['tick']> | null
  while (layer.riddenM < toM - 0.001 && t < limitS) {
    t++
    last = layer.tick({ now: t * 1000, movingS: t, power: wkg * 70, cadence: 85, speed: 9 } as never, { desired: null, followsRoad: true } as never)
    const ele = last.journey!.ele
    gain += Math.max(0, ele - high)
    high = ele
    if (last.milestone) cues.push(milestoneCue(last.milestone))
  }
  return { t, gain, layer, last: last!, cues }
}

describe('Everest', () => {
  it('is as long and as high as the real one', () => {
    expect(everest.lengthM).toBeCloseTo(25_400.9, 0)
    const eles = everest.route.profile.map((p) => p.ele)
    expect(eles[0]).toBe(5364)
    expect(eles.at(-1)).toBe(5364)
    expect(Math.max(...eles)).toBeCloseTo(8848.86, 1)
    expect(everest.route.elevationGainM).toBeCloseTo(3484.86, 0)
    expect(everest.milestones.some((m) => m.name === 'Halfway')).toBe(false)
  })

  it('gets to the top in three hours at 2 W/kg, in two at 3', () => {
    expect(climb(2, TOP).t / 3600).toBeCloseTo(3, 1)
    expect(climb(3, TOP).t / 3600).toBeCloseTo(2, 1)
    expect(summitTimeS(1.5)).toBe(4 * 3600)
    expect(climbRate(everest)).toBeGreaterThan(0)
  })

  it('goes up, over and down to where it began, and stays there', () => {
    const { t, gain, last, layer, cues } = climb(2.5, everest.lengthM)
    expect(gain).toBeCloseTo(3484.9, 0)
    expect(t / 3600).toBeGreaterThan(3)
    expect(t / 3600).toBeLessThan(4.2)
    expect(last.journey!.finished).toBe(true)
    expect(last.journey!.ele).toBe(5364)
    const on = layer.tick({ now: (t + 9) * 1000, movingS: t + 9, power: 300, cadence: 90, speed: 9 } as never, { desired: null } as never)
    expect(on.journey!.rideM).toBeCloseTo(everest.lengthM, 3)
    expect(on.speed).toBe(0)
    expect(cues).toContain('The top of Everest, 8,849 m (29,032 ft). Halfway: now get back down.')
    expect(cues.at(-1)).toBe('Base Camp: up Everest and back down, in one ride.')
  })

  it('stands still with no power, and asks the trainer for a slope legs can turn', () => {
    const layer = new JourneyLayer({ course: everest, journeyId: null, startM: 0, terrain: 'real', rider: { riderKg: 70 }, gps: true })
    const tick = layer.tick({ now: 1000, movingS: 1, power: 0, cadence: 0, speed: 0 } as never, { desired: null, followsRoad: true } as never)
    expect(tick.speed).toBe(0)
    expect(tick.freewheels).toBe(false)
    expect(trainerGrade(54)).toBeLessThan(8)
    expect(trainerGrade(54)).toBeGreaterThan(trainerGrade(12))
    expect(trainerGrade(-54)).toBe(-1)
  })

  it('has about a third of the oxygen at the top', () => {
    expect(oxygenPct(0)).toBe(100)
    expect(oxygenPct(8849)).toBe(33)
  })
})
