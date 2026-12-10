import { describe, expect, it } from 'vitest'
import type { PmcRow } from '../metrics/pmc'
import { boundTake, coachDue, lineOf, nextRaceCard, readRaceCard, trainingStatus, weekChange, type CoachTake } from './card'
import { courseRoute, readCourse, shareCourse } from './course'
import { cleanInfo, infoHasBlockedWords, readInfo } from './info'
import { syntheticPoints } from '../routes/synthetic'

const pmc = (ctls: number[], atl = (c: number) => c, tsb = 0): PmcRow[] => ctls.map((ctl, i) => ({ date: `2026-11-${String(i + 1).padStart(2, '0')}`, tss: 50, ctl, atl: atl(ctl), tsb }))

describe('trainingStatus', () => {
  it('says building when fitness climbs, behind when it falls', () => {
    expect(trainingStatus(pmc(Array.from({ length: 30 }, (_, i) => 40 + i * 0.6)), 60)).toBe('building')
    expect(trainingStatus(pmc(Array.from({ length: 30 }, (_, i) => 60 - i * 0.4)), 60)).toBe('behind')
    expect(trainingStatus(pmc(Array.from({ length: 30 }, () => 55)), 60)).toBe('on-track')
  })

  it('says fresh in race week with positive form, raced after it', () => {
    expect(trainingStatus(pmc(Array.from({ length: 30 }, () => 55), (c) => c, 5), 2)).toBe('fresh')
    expect(trainingStatus(pmc([50]), -1)).toBe('raced')
    expect(trainingStatus([], 30)).toBeNull()
  })
})

describe('nextRaceCard', () => {
  const take: CoachTake = { shiftPct: 2, spread: 1.2, note: 'Long rides fading.', coachName: 'Coach', at: 1 }

  it('moves the model by the coach’s take and keeps a week’s value', () => {
    const c = nextRaceCard(null, { seconds: 10_000, sigmaS: 500 }, 'building', take, '2026-12-09', 100)
    expect(c.line).toEqual({ centerS: 10_200, sigmaS: 600, note: 'Long rides fading.', coachName: 'Coach' })
    expect(c.weeks).toEqual([{ week: '2026-12-07', s: 10_200 }])
  })

  it('replaces this week’s value and says how far it moved since last week', () => {
    const lastWeek = nextRaceCard(null, { seconds: 10_000, sigmaS: 500 }, null, null, '2026-12-02', 1)
    const now = nextRaceCard(lastWeek, { seconds: 9_870, sigmaS: 500 }, null, null, '2026-12-09', 2)
    const again = nextRaceCard(now, { seconds: 9_860, sigmaS: 500 }, null, null, '2026-12-10', 3)
    expect(again.weeks).toHaveLength(2)
    expect(weekChange(again)).toBe(-140)
  })

  it('says nothing about last week across a gap of weeks', () => {
    const old = nextRaceCard(null, { seconds: 10_000, sigmaS: 500 }, null, null, '2026-11-02', 1)
    expect(weekChange(nextRaceCard(old, { seconds: 9_000, sigmaS: 500 }, null, null, '2026-12-09', 2))).toBeNull()
  })

  it('keeps the coach inside their bounds', () => {
    expect(boundTake({ shiftPct: 40, spread: 9 })).toEqual({ shiftPct: 5, spread: 1.5 })
    expect(boundTake({ shiftPct: Number.NaN, spread: 0 })).toEqual({ shiftPct: 0, spread: 0.8 })
  })

  it('reads a card back, and makes a line from it', () => {
    const c = nextRaceCard(null, { seconds: 10_000, sigmaS: 500 }, 'on-track', null, '2026-12-09', 100)
    const back = readRaceCard(JSON.parse(JSON.stringify(c)))
    expect(back).toEqual(c)
    expect(lineOf('u1', back)).toEqual({ userId: 'u1', centerS: 10_000, sigmaS: 500 })
    expect(readRaceCard({ v: 99 })).toBeNull()
    expect(coachDue(back, 100 + 8 * 86_400_000)).toBe(true)
  })
})

describe('the shared course', () => {
  it('thins a long course, keeps its ends, and leaves times behind', () => {
    const points = syntheticPoints({ segments: [{ kind: 'climb', lengthM: 100_000, gradePct: 1 }], spacingM: 5, speedKmh: 30 })
    const c = shareCourse('Big day', points)
    expect(c.pts.length / 3).toBeLessThanOrEqual(4000)
    expect(JSON.stringify(c)).not.toContain('"t"')
    const back = readCourse(JSON.parse(JSON.stringify(c)))!
    const route = courseRoute(back, 'x')
    expect(route.distanceM).toBeGreaterThan(99_000)
    expect(route.elevationGainM).toBeGreaterThan(900)
  })

  it('refuses what isn’t a course', () => {
    expect(readCourse({ v: 1, pts: [1, 2] })).toBeNull()
    expect(readCourse({ v: 1, pts: [100, 0, 0, 1, 1, 1] })).toBeNull()
    expect(readCourse('nope')).toBeNull()
  })
})

describe('race facts', () => {
  it('keeps what’s in shape and drops the rest', () => {
    const i = readInfo({
      location: 'Dallas, TX',
      startTime: '07:00',
      swim: { distanceM: 1931, venue: 'Lake', wetsuit: 'Legal under 76.1 °F' },
      bike: { distanceM: 90_123, terrain: 'Rolling', aidStationsKm: [50, 25, 25, -3, 'x'], cutoff: null },
      weather: { highC: 28.3, lowC: 17.2, waterC: 19, wind: null },
      notes: ['Two transitions', 42],
    })
    expect(i.bike?.aidStationsKm).toEqual([25, 50])
    expect(i.notes).toEqual(['Two transitions'])
    expect(i.startTime).toBe('07:00')
    expect(readInfo({ startTime: '25:00' }).startTime).toBeNull()
  })

  it('checks and masks listed words', () => {
    const i = readInfo({ location: 'Somewhere', notes: ['A fine race'] })
    expect(infoHasBlockedWords(i)).toBe(false)
    expect(cleanInfo(i)).toEqual(i)
  })
})
