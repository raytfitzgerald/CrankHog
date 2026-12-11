import { describe, expect, it } from 'vitest'
import { syntheticRoute } from '../routes/synthetic'
import { applyTuning, findPastRaces, isIndoorRide, mergePastRaces, standInCourse, triKindFor, tuneFromRaces, TUNING, tuningKey, type ActivityForRaces, type PastRace } from './calibrate'
import { predictSplit, type RiderModel } from './predict'

const rider: RiderModel = { ftpW: 250, weightKg: 75, bikeKg: 8.5, cda: 0.35 }
const DAY = 86_400_000
const NOW = new Date(2026, 11, 10, 12).getTime()
const climbOf = (pts: readonly { ele: number }[]) => pts.reduce((s, p, i) => (i === 0 ? s : s + Math.max(0, p.ele - pts[i - 1]!.ele)), 0)

describe('standInCourse', () => {
  it('is as long as the course and climbs as much', () => {
    const c = standInCourse(90_000, 760)
    expect(c.at(-1)!.distM).toBeCloseTo(90_000, -1)
    expect(climbOf(c)).toBeCloseTo(760, -1)
    expect(c.at(-1)!.ele).toBeCloseTo(0, 5)
  })

  it('is flat with no climbing, and never climbs more than half the course can hold', () => {
    expect(climbOf(standInCourse(40_000, 0))).toBe(0)
    expect(climbOf(standInCourse(10_000, 5000))).toBeCloseTo(175, 0)
  })

  it('rides within a few per cent of a real course of its length and climbing', () => {
    const real = syntheticRoute({
      segments: [
        { kind: 'flat', lengthM: 20_000 },
        { kind: 'climb', lengthM: 6_000, gradePct: 5 },
        { kind: 'climb', lengthM: 6_000, gradePct: -5 },
        { kind: 'flat', lengthM: 25_000 },
        { kind: 'climb', lengthM: 4_000, gradePct: 4 },
        { kind: 'climb', lengthM: 4_000, gradePct: -4 },
        { kind: 'flat', lengthM: 25_000 },
      ],
      spacingM: 25,
    }).profile
    const setup = { kind: 'tri-70.3' as const, bunch: false, tempC: null }
    const onReal = predictSplit(real, rider, setup)!.seconds
    const onStandIn = predictSplit(standInCourse(real.at(-1)!.distM, climbOf(real)), rider, setup)!.seconds
    expect(Math.abs(onStandIn / onReal - 1)).toBeLessThan(0.04)
  })
})

const at = (dayOffset: number, hour: number) => new Date(2026, 11, 6 + dayOffset, hour).getTime()
const act = (id: string, group: ActivityForRaces['group'], startedAt: number, extra: Partial<ActivityForRaces> = {}): ActivityForRaces => ({
  id,
  startedAt,
  group,
  indoor: false,
  name: id,
  movingS: 3600,
  distanceM: null,
  ...extra,
})
const triDay = (extra: Partial<ActivityForRaces> = {}) => [
  act('swim', 'swim', at(0, 7)),
  act('bike', 'ride', at(0, 8), { distanceM: 90_100, climbM: 158, movingS: 10_080, elapsedS: 10_186, ...extra }),
  act('run', 'run', at(0, 11)),
]

describe('findPastRaces', () => {
  it('finds a triathlon’s bike between a swim and a run, its kind by length and its split start to finish', () => {
    expect(findPastRaces(triDay())).toEqual([{ id: 'bike', name: 'bike', at: at(0, 8), kind: 'tri-70.3', distanceM: 90_100, climbM: 158, splitS: 10_186, from: 'found' }])
  })

  it('leaves out a ride with no swim before it or no run after, an indoor ride, and one with no climbing on record', () => {
    expect(findPastRaces(triDay().filter((a) => a.group !== 'run'))).toEqual([])
    expect(findPastRaces(triDay().filter((a) => a.group !== 'swim'))).toEqual([])
    expect(findPastRaces(triDay({ indoor: true }))).toEqual([])
    expect(findPastRaces(triDay({ climbM: null }))).toEqual([])
    // a swim the day before and a run the day after aren't a triathlon
    expect(findPastRaces([act('swim', 'swim', at(-1, 18)), act('bike', 'ride', at(0, 8), { distanceM: 90_000, climbM: 100 }), act('run', 'run', at(1, 7))])).toEqual([])
  })

  it('takes the moving time when the stops look like more than a race’s', () => {
    expect(findPastRaces(triDay({ elapsedS: 20_000 }))[0]!.splitS).toBe(10_080)
    expect(findPastRaces(triDay({ elapsedS: null }))[0]!.splitS).toBe(10_080)
  })

  it('names the kind of triathlon from its bike’s length', () => {
    expect([20_000, 40_000, 90_000, 180_000].map(triKindFor)).toEqual(['tri-sprint', 'tri-olympic', 'tri-70.3', 'tri-full'])
  })

  it('knows a ride indoors', () => {
    expect(isIndoorRide('VirtualRide')).toBe(true)
    expect(isIndoorRide('cycling', 'indoor_cycling')).toBe(true)
    expect(isIndoorRide('Ride')).toBe(false)
  })
})

const race = (id: string, daysAgo: number, ratio: number, extra: Partial<PastRace> = {}): PastRace => {
  const base = { id, name: id, at: NOW - daysAgo * DAY, kind: 'tri-70.3' as const, distanceM: 90_000, climbM: 400, from: 'added' as const, ...extra }
  const modelS = predictSplit(standInCourse(base.distanceM, base.climbM), rider, { kind: base.kind, bunch: false, tempC: null })!.seconds
  return { ...base, splitS: Math.round(modelS * ratio) }
}

describe('tuneFromRaces', () => {
  it('leaves the model alone with no races', () => {
    expect(tuneFromRaces([], () => rider, NOW)).toEqual({ factor: 1, count: 0, races: [] })
  })

  it('moves the line towards what a race says, but not all the way on one race', () => {
    const t = tuneFromRaces([race('a', 4, 1.1)], () => rider, NOW)
    expect(t.count).toBe(1)
    expect(t.races[0]!.ratio).toBeCloseTo(1.1, 3)
    expect(t.factor).toBeGreaterThan(1.05)
    expect(t.factor).toBeLessThan(1.1)
    // three races saying the same come closer
    const three = tuneFromRaces([race('a', 4, 1.1), race('b', 120, 1.1), race('c', 200, 1.1)], () => rider, NOW)
    expect(three.factor).toBeGreaterThan(t.factor)
    expect(three.factor).toBeLessThan(1.1)
  })

  it('weighs a recent race more than an old one', () => {
    const recentSlow = tuneFromRaces([race('new', 10, 1.15), race('old', 700, 0.95)], () => rider, NOW)
    const recentFast = tuneFromRaces([race('new', 10, 0.95), race('old', 700, 1.15)], () => rider, NOW)
    expect(recentSlow.factor).toBeGreaterThan(recentFast.factor)
  })

  it('leaves out a race the rider turned off, one with no FTP then, and one too far off to be a race effort', () => {
    const t = tuneFromRaces([race('off', 10, 1.1), race('early', 30, 1.1), race('wrong', 50, 2), race('ok', 70, 1.05)], (when) => (when < NOW - 20 * DAY && when > NOW - 40 * DAY ? null : rider), NOW, new Set(['off']))
    expect(t.races.map((r) => [r.id, r.notCounted])).toEqual([
      ['off', 'off'],
      ['early', 'no-ftp'],
      ['wrong', 'off-the-scale'],
      ['ok', null],
    ])
    expect(t.count).toBe(1)
    expect(t.races[1]!.modelS).toBeNull()
  })

  it('is never more than its bounds either way', () => {
    const t = tuneFromRaces([1, 2, 3, 4, 5].map((i) => race(`r${i}`, i, 1.45)), () => rider, NOW)
    expect(t.factor).toBe(TUNING.max)
  })
})

describe('mergePastRaces and applyTuning', () => {
  it('lets a race the rider added stand in for one found on the same day', () => {
    const found = race('icu-1', 4, 1.1, { from: 'found' })
    const added = { ...race('added-1', 4, 1.12), at: found.at + 3_600_000 }
    const other = race('icu-2', 90, 1.05, { from: 'found' })
    expect(mergePastRaces([found, other], [added]).map((r) => r.id)).toEqual(['added-1', 'icu-2'])
  })

  it('stretches the split and its timeline and slows the speed, keeping the power', () => {
    const p = predictSplit(standInCourse(40_000, 200), rider, { kind: 'tri-olympic', bunch: false, tempC: null })!
    const t = applyTuning(p, 1.1)
    expect(t.seconds).toBe(Math.round(p.seconds * 1.1))
    expect(t.timeline.at(-1)!.s).toBeCloseTo(p.timeline.at(-1)!.s * 1.1, 0)
    expect(t.speedMps).toBeCloseTo(p.speedMps / 1.1, 6)
    expect(t.avgPowerW).toBe(p.avgPowerW)
    expect(applyTuning(p, 1)).toBe(p)
  })
})

describe('tuningKey', () => {
  it('changes when a race that counts is added, turned off or has its split changed, and not when one that doesn’t count comes or goes', () => {
    const a = race('a', 10, 1.05)
    const b = race('b', 80, 1.08)
    const key = (races: PastRace[], off: string[] = []) => tuningKey(tuneFromRaces(races, () => rider, NOW, new Set(off)))
    expect(key([])).toBe('none')
    const one = key([a])
    expect(one).toMatch(/^1:/)
    expect(key([a, b])).not.toBe(one)
    expect(key([a, b], ['b'])).toBe(one)
    expect(key([{ ...a, splitS: a.splitS + 60 }])).not.toBe(one)
    // a race too far off the model to count leaves the key as it was
    expect(key([a, race('wrong', 30, 2)])).toBe(one)
    // the same races in another order
    expect(key([b, a])).toBe(key([a, b]))
  })
})
