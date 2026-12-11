import { describe, expect, it } from 'vitest'
import { syntheticRoute } from '../routes/synthetic'
import { addedRaceAt, applyTuning, findPastRaces, importedRidesForRaces, isIndoorRide, mergePastRaces, onRaceDay, standInCourse, triKindFor, tuneFromRaces, TUNING, tuningKey, type ActivityForRaces, type PastRace, type Tuning } from './calibrate'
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
    // a long stop: the run starts after the ride really ended
    const long = triDay({ elapsedS: 20_000 }).map((a) => (a.group === 'run' ? { ...a, startedAt: at(0, 8) + 20_000_000 + 10 * 60_000 } : a))
    expect(findPastRaces(long)[0]!.splitS).toBe(10_080)
    expect(findPastRaces(triDay({ elapsedS: null }))[0]!.splitS).toBe(10_080)
  })

  it('finds a race by its transitions, not by the day on this device’s clock', () => {
    // a swim ending at midnight here, the ride straight after: a race abroad, seen from another time zone
    const night = [act('swim', 'swim', at(0, 23), { movingS: 3600 }), act('bike', 'ride', at(1, 0) + 5 * 60_000, { distanceM: 90_000, climbM: 300, movingS: 9000 }), act('run', 'run', at(1, 0) + 5 * 60_000 + 9_000_000 + 4 * 60_000)]
    expect(findPastRaces(night).map((r) => r.kind)).toEqual(['tri-70.3'])
  })

  it('finds a full distance bike, measuring the run from the ride’s end', () => {
    const full = [act('swim', 'swim', at(0, 7), { movingS: 4800 }), act('bike', 'ride', at(0, 8) + 30 * 60_000, { distanceM: 180_000, climbM: 2000, movingS: 25_000, elapsedS: 25_600 }), act('run', 'run', at(0, 8) + 30 * 60_000 + 25_600_000 + 8 * 60_000)]
    expect(findPastRaces(full)).toEqual([expect.objectContaining({ kind: 'tri-full', splitS: 25_600 })])
  })

  it('leaves out a training day: a morning swim, a ride later with a café stop, and a run at noon', () => {
    const training = [act('swim', 'swim', at(0, 6), { movingS: 3000 }), act('bike', 'ride', at(0, 9), { distanceM: 70_000, climbM: 400, movingS: 9000, elapsedS: 10_800 }), act('run', 'run', at(0, 13))]
    expect(findPastRaces(training)).toEqual([])
  })

  it('finds a race bike imported into the history from its FIT file, unless an activity stands for the same ride', () => {
    const legs = triDay().filter((a) => a.group !== 'ride')
    const fit = { id: 'ride-fit', name: 'Race bike', startedAt: at(0, 8), movingS: 10_080, elapsedS: 10_186, distanceM: 90_100, elevationGainM: 158 }
    const asBikes = importedRidesForRaces([fit], legs)
    expect(findPastRaces([...legs, ...asBikes])).toEqual([expect.objectContaining({ id: 'ride-fit', kind: 'tri-70.3', climbM: 158, splitS: 10_186 })])
    // the same ride synced from intervals.icu too: that one stands, the import isn't added again
    expect(importedRidesForRaces([fit], triDay())).toEqual([])
  })

  it('counts two uploads of one ride once, the longer', () => {
    const twice = [...triDay(), act('bike-2', 'ride', at(0, 8) + 30_000, { distanceM: 89_500, climbM: 150, movingS: 10_050, elapsedS: 10_150 })]
    expect(findPastRaces(twice).map((r) => r.id)).toEqual(['bike'])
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
    // a day and a half away is another race
    expect(mergePastRaces([found], [{ ...added, at: found.at + 36 * 3_600_000 }]).map((r) => r.id)).toEqual(['added-1', 'icu-1'])
  })

  it('keeps a different race found the day before an added one: a Saturday sprint isn’t the Sunday Olympic', () => {
    const sprint = { ...race('icu-sat', 30, 1.05, { from: 'found', kind: 'tri-sprint', distanceM: 20_000 }), at: Date.UTC(2027, 5, 12, 15) }
    const olympic = { ...race('added-sun', 30, 1.05, { kind: 'tri-olympic', distanceM: 40_000 }), day: '2027-06-13', at: addedRaceAt('2027-06-13') }
    expect(mergePastRaces([sprint], [olympic]).map((r) => r.id)).toEqual(['added-sun', 'icu-sat'])
    // the same Olympic found that weekend is the one added
    const found = { ...race('icu-sun', 30, 1.05, { from: 'found', kind: 'tri-olympic', distanceM: 41_500 }), at: Date.UTC(2027, 5, 13, 14) }
    expect(mergePastRaces([found], [olympic]).map((r) => r.id)).toEqual(['added-sun'])
  })

  it('matches an added race to the one found on its day wherever the race was and wherever this device is', () => {
    // a 70.3 in Australia: the bike at 07:30 AEST on 21 March, which is 20 March in UTC
    const found = { ...race('icu-au', 30, 1.05, { from: 'found' }), at: Date.UTC(2027, 2, 20, 21, 30) }
    const added = { ...race('added-au', 30, 1.07), day: '2027-03-21', at: addedRaceAt('2027-03-21') }
    expect(added.at).toBe(Date.UTC(2027, 2, 21, 12))
    expect(mergePastRaces([found], [added]).map((r) => r.id)).toEqual(['added-au'])
    // and one in Hawaii, 06:45 HST on 21 March: 16:45 UTC that day
    expect(onRaceDay('2027-03-21', Date.UTC(2027, 2, 21, 16, 45))).toBe(true)
    // the day either side anywhere on Earth is another day
    expect(onRaceDay('2027-03-21', Date.UTC(2027, 2, 20, 9, 59))).toBe(false)
    expect(onRaceDay('2027-03-21', Date.UTC(2027, 2, 23, 0, 0))).toBe(false)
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
    // a hash and nothing more: the card the crew reads says nothing of how many races there are
    expect(one).toMatch(/^[0-9a-z]+$/)
    expect(key([a, b])).not.toBe(one)
    expect(key([a, b], ['b'])).toBe(one)
    expect(key([{ ...a, splitS: a.splitS + 60 }])).not.toBe(one)
    // a race too far off the model to count leaves the key as it was
    expect(key([a, race('wrong', 30, 2)])).toBe(one)
    // the same races in another order
    expect(key([b, a])).toBe(key([a, b]))
  })

  it('is pinned for a fixed set of races: changing it (or findPastRaces) means bumping LINE_MODEL', () => {
    // Two versions that fingerprint the same races differently would each take the other's card for a change of races
    // and retune it, at any distance, on every sync. If this changes, bump LINE_MODEL in card.ts so the older version's
    // cards are refused (crew_card_model) rather than fought over.
    const fixed: PastRace[] = [
      { id: 'icu-1', name: 'One', at: Date.UTC(2026, 11, 6, 16, 4, 54), kind: 'tri-70.3', distanceM: 90_134.7, climbM: 158, splitS: 10_186, from: 'found' },
      { id: 'added-1', name: 'Two', at: addedRaceAt('2026-03-28'), day: '2026-03-28', kind: 'tri-70.3', distanceM: 90_075, climbM: 760, splitS: 11_254, from: 'added' },
    ]
    const counted: Tuning = { factor: 1.04, count: 2, races: fixed.map((r) => ({ ...r, modelS: 10_000, ratio: 1.04, notCounted: null })) }
    expect(tuningKey(counted)).toBe('18meqzz')
    expect(tuningKey({ factor: 1, count: 0, races: [] })).toBe('none')
  })

  it('is the same on every device: an added race goes by the day the rider gave, wherever its noon falls here', () => {
    const added = { ...race('added-1', 10, 1.05), day: '2026-11-30' }
    const elsewhere = { ...added, at: added.at + 9 * 3_600_000 }
    const key = (r: PastRace) => tuningKey(tuneFromRaces([r], () => rider, NOW))
    expect(key(elsewhere)).toBe(key(added))
  })
})
