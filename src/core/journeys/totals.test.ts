import { describe, expect, it } from 'vitest'
import { journeyHighlights, journeyStats, stretchName, type JourneyRideNumbers } from './totals'

const DAY = 86_400_000
const ride = (id: string, o: Partial<JourneyRideNumbers> = {}): JourneyRideNumbers => ({ id, movingS: 3600, elevationGainM: 500, kj: 650, tss: 60, avgPower: 180, avgHr: 140, ...o })
const journey = {
  rides: [
    { rideId: 'a', at: 10 * DAY + 1000, fromM: 0, toM: 40_000 },
    { rideId: 'b', at: 12 * DAY + 5000, fromM: 40_000, toM: 100_000 },
    { rideId: 'c', at: 13 * DAY, fromM: 100_000, toM: 130_000 },
  ],
}

describe('journeyStats', () => {
  it('adds up the rides that moved the journey', () => {
    const s = journeyStats(journey, [ride('a'), ride('b', { movingS: 7200, kj: 1300, tss: 110, avgPower: 200, avgHr: 150, elevationGainM: 900 }), ride('c'), ride('other')])
    expect(s).toMatchObject({ rides: 3, ridesFound: 3, distanceM: 130_000, movingS: 14_400, climbM: 1900, kj: 2600, tss: 230, days: 4 })
    // time-weighted: an hour at 180, two at 200, an hour at 180
    expect(s.avgPower).toBe(190)
    expect(s.avgHr).toBe(145)
  })

  it('counts a deleted ride for its road only', () => {
    const s = journeyStats(journey, [ride('a'), ride('c')])
    expect(s).toMatchObject({ rides: 3, ridesFound: 2, distanceM: 130_000, movingS: 7200, kj: 1300 })
  })

  it('leaves out what no ride knows', () => {
    const s = journeyStats(journey, [ride('a', { elevationGainM: null, tss: null, avgPower: null, avgHr: null })])
    expect(s).toMatchObject({ climbM: null, tss: null, avgPower: null, avgHr: null })
  })

  it('has nothing for a journey not yet ridden', () => {
    expect(journeyStats({ rides: [] }, [])).toMatchObject({ rides: 0, movingS: 0, days: 0, firstAt: null, avgPower: null })
  })
})

describe('journeyHighlights and stretchName', () => {
  const course = {
    start: 'Paris',
    end: 'Rome',
    lengthM: 200_000,
    milestones: [
      { atM: 30_000, name: 'Fontainebleau', kind: 'place' },
      { atM: 90_000, name: 'Italy', kind: 'border' },
      { atM: 95_000, name: 'Mont Cenis', kind: 'summit' },
      { atM: 150_000, name: 'Florence', kind: 'place' },
    ],
  }

  it('names a point by the place it last passed', () => {
    expect(stretchName(course, 0)).toBe('Paris')
    expect(stretchName(course, 40_000)).toBe('Fontainebleau')
    expect(stretchName(course, 92_000)).toBe('Fontainebleau')
    expect(stretchName(course, 100_000)).toBe('Mont Cenis')
    expect(stretchName(course, 200_000)).toBe('Rome')
  })

  it('finds the longest, hilliest and fastest days and what was reached', () => {
    const h = journeyHighlights({ ...journey, progressM: 130_000 }, [ride('a', { elevationGainM: 1200 }), ride('b', { movingS: 7200 }), ride('c', { movingS: 900 })], course.milestones)
    expect(h.longest).toEqual({ day: 2, m: 60_000 })
    expect(h.climbiest).toEqual({ day: 1, m: 1200 })
    // 30 km in 15 minutes
    expect(h.fastest?.day).toBe(3)
    expect(h).toMatchObject({ places: 1, summits: 1, borders: ['Italy'] })
  })
})
