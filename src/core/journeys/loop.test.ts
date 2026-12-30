import { describe, expect, it } from 'vitest'
import { CourseTally } from '../community/ride-extras'
import { ProfileClimb, journeyRise } from '../pixel-road/relief'
import { IDLE_TICK, type PlanInput } from '../ride/plan'
import { sampleAt } from '../routes/lookup'
import { courseFromData, isLoop, type JourneyData } from './course'
import { foldPosition, JourneyLayer } from './layer'
import { encodePolyline } from './polyline'
import { coveredM, journeyRideText, lapsRidden, newJourney, recordRide, stretches } from './progress'
import { lappedCourse, lappedTick, lapStart } from './view-course'

/** A round lap of about 12.6 km, up and down one hill of 200 m, starting partway up it. */
function data(over: Partial<JourneyData> = {}): JourneyData {
  const R = 2000
  const lapM = 2 * Math.PI * R
  const pts: [number, number][] = []
  for (let i = 0; i <= 360; i++) {
    const a = (i / 360) * 2 * Math.PI
    pts.push([-33 + (R * Math.sin(a)) / 111_195, -135 + (R * (1 - Math.cos(a))) / (111_195 * Math.cos((33 * Math.PI) / 180))])
  }
  const m: number[] = []
  for (let d = 0; d <= lapM + 50; d += 50) m.push(1500 + 100 * Math.sin((d / lapM) * 2 * Math.PI))
  return {
    v: 1, id: 'round', name: 'Round Loop', kind: 'nature', loop: true, blurb: '', start: 'the lake', end: 'the lake', lengthM: lapM, gainM: 200,
    line: encodePolyline(pts, 1e6), linePerDeg: 1e6, ele: { stepM: 50, m },
    milestones: [{ m: 3_000, name: 'the pass', kind: 'summit' }, { m: lapM, name: 'the lake', kind: 'finish' }],
    ...over,
  }
}
const course = courseFromData(data())
const L = course.lengthM
const input = (movingS: number): PlanInput => ({ now: movingS * 1000, movingS, dtS: 0.25, power: 250, cadence: 90, hr: 140 })

describe('a loop to ride', () => {
  it('is a lap with no halfway, made up, one road where its ends join', () => {
    expect(isLoop(course)).toBe(true)
    expect(course).toMatchObject({ kind: 'nature', madeUp: true, loopM: L })
    expect(course.milestones.map((m) => m.name)).toEqual(['the pass', 'the lake'])
    const p = course.route.profile
    expect(Math.abs(p[0]!.ele - p.at(-1)!.ele)).toBeLessThan(0.1)
    expect(Math.abs(p[0]!.gradePct - p.at(-1)!.gradePct)).toBeLessThan(0.15)
    // the hill as drawn, not flattened out at the ends: 2π·100 m over the lap at its steepest, which is at the start
    expect(p[0]!.gradePct).toBeCloseTo(((2 * Math.PI * 100) / L) * 100, 0)
    for (let i = 1; i < p.length; i++) expect(Math.abs(p[i]!.ele - (1500 + 100 * Math.sin((p[i]!.distM / L) * 2 * Math.PI)))).toBeLessThan(2)
  })

  it('leaves a road that ends alone', () => {
    const there = courseFromData(data({ loop: undefined, kind: 'grand' }))
    expect(isLoop(there)).toBe(false)
    expect(lappedCourse(there)).toBe(there)
    expect(foldPosition(L + 100, L)).toEqual({ positionM: L - 100, reversed: true })
  })

  it('goes round and round, always forwards', () => {
    expect(foldPosition(L + 100, L, true)).toEqual({ positionM: 100, reversed: false })
    expect(foldPosition(3 * L + 5, L, true).positionM).toBeCloseTo(5, 6)
  })

  it('passes its milestones each lap and never finishes', () => {
    const layer = new JourneyLayer({ course, journeyId: 'j', startM: L - 200, terrain: 'real', rider: {}, gps: true })
    const said: string[] = []
    let last = layer.tick(input(0), IDLE_TICK)
    let t = 0
    // round from 200 m before the lap's end, to past it again
    while (last.journey!.rideM < L + 400 && t < 20_000) {
      t += 0.25
      last = layer.tick(input(t), IDLE_TICK)
      if (last.milestone) said.push(`${last.milestone.name} ${last.milestone.loop}`)
      expect(last.journey!.reversed).toBe(false)
      expect(last.journey!.finished).toBe(false)
    }
    expect(said).toEqual(['the lake true', 'the pass true', 'the lake true'])
    expect(last.journey!.positionM).toBeCloseTo(200, -1)
    expect(last.journey!.next).toMatchObject({ name: 'the pass' })
    expect(last.journey!.next!.inM).toBeLessThan(3_000)
  })

  it('carries on where the last ride stopped, and counts all of what was ridden', () => {
    let j = newJourney(course, 'j', 0)
    expect(j.loop).toBe(true)
    j = recordRide(j, { rideId: 'a', at: 1, fromM: 0, toM: 5_000 })
    expect(coveredM(j)).toBe(5_000)
    j = recordRide(j, { rideId: 'b', at: 2, fromM: 5_000, toM: L + 1_000 })
    expect(j.progressM).toBeCloseTo(1_000, 6)
    expect(j.finishedAt).toBeNull()
    expect(coveredM(j)).toBe(L)
    expect(lapsRidden(j)).toBeCloseTo((L + 1_000) / L, 6)
    expect(stretches(j.rides[1]!, L, true)).toEqual([[5_000, L], [0, expect.closeTo(1_000, 6)]])
    expect(stretches({ fromM: 5_000, toM: 5_000 + 2 * L }, L, true)).toEqual([[0, L]])
    expect(journeyRideText({ course, day: 2, fromM: 5_000, toM: 15_000, passed: ['the pass'] })).toEqual({ title: 'Round Loop', description: '10.0 km round the Round Loop, 12.6 km a lap. Passed the pass.' })
  })

  it('keeps the whole stretch ridden on the ride itself, laps and all, and times a climb over the lap’s end', () => {
    const tally = new CourseTally({ id: course.id, lengthM: L, bridges: [], climbs: [{ id: 'c', fromM: 500, toM: 3_000 }], loop: true }, L - 1_000)
    let s = 0
    for (let d = L - 1_000; d < 2 * L + 4_000; d += 10) tally.update(d % L, false, d - (L - 1_000), s++)
    const r = tally.result()
    expect(r.journey!.toM - r.journey!.fromM).toBeCloseTo(L + 4_990, -1)
    expect(r.climbs).toMatchObject([{ courseId: 'round', climbId: 'c', seconds: 250 }])
  })

  it('shows the road over the lap’s end on the Pixel Road, up and down as it goes', () => {
    const rise = journeyRise(new ProfileClimb(course.route.profile), { travelM: L - 300, lengthM: L, loop: true })
    expect(rise(0)).toBeCloseTo(0, 6)
    expect(rise(600)).toBeCloseTo(sampleAt(course.route.profile, 300).ele - sampleAt(course.route.profile, L - 300).ele, 0)
  })

  it('has road ahead and behind in 3D at both ends of the lap', () => {
    const lapped = lappedCourse(course)
    expect(lapped.lengthM).toBeCloseTo(L + 3_000, 6)
    expect(lapped.loopM).toBe(L)
    expect(isLoop(lapped)).toBe(false)
    expect(lappedCourse(lapped)).toBe(lapped)
    const p = lapped.route.profile
    expect(p.every((q, i) => i === 0 || q.distM > p[i - 1]!.distM)).toBe(true)
    for (let i = 1; i < p.length; i++) expect(Math.abs(p[i]!.ele - p[i - 1]!.ele)).toBeLessThan(1.5)
    const layer = new JourneyLayer({ course, journeyId: 'j', startM: 40, terrain: 'real', rider: {}, gps: true })
    const tick = layer.tick(input(0), IDLE_TICK).journey!
    const at = lappedTick(tick, lapped)
    expect(at.positionM).toBeCloseTo(1_540, 6)
    // where the lap itself starts on it, which the country's own road is measured from
    expect(lapStart(lapped)).toBeCloseTo(1_500, 6)
    expect(lappedTick(at, lapped)).toBe(at)
    const spot = sampleAt(p, at.positionM)
    expect(spot.lat).toBeCloseTo(tick.lat, 6)
    expect(spot.lon).toBeCloseTo(tick.lon, 6)
  })
})
