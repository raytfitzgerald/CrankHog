import { describe, expect, it } from 'vitest'
import { hoursByWeek, linesByWeek, movesSinceFirst, runningTotal, weekLabel, weeklyMoves } from './road'

describe('road to race day', () => {
  it('lays out each rider’s hours by week, zero where they rode nothing', () => {
    const { weeks, hours } = hoursByWeek(
      [
        { userId: 'a', week: '2026-11-30', movingS: 3600 * 4.25 },
        { userId: 'a', week: '2026-12-07', movingS: 3600 * 6 },
        { userId: 'b', week: '2026-12-07', movingS: 1800 },
        { userId: 'gone', week: '2026-12-07', movingS: 99 },
      ],
      ['a', 'b'],
    )
    expect(weeks).toEqual(['2026-11-30', '2026-12-07'])
    expect(hours.get('a')).toEqual([4.3, 6])
    expect(hours.get('b')).toEqual([0, 0.5])
    expect(hours.has('gone')).toBe(false)
  })

  it('adds the hours up', () => {
    expect(runningTotal([4, 4.5, 0, 3.2])).toEqual([4, 8.5, 8.5, 11.7])
  })

  it('holds a line between Mondays, and has none before the first', () => {
    const weeks = ['2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07']
    // the rider's Monday can be a day off the chart's (time zones): it still counts for that week
    const lines = linesByWeek(weeks, [
      { week: '2026-11-24', s: 9700 },
      { week: '2026-12-07', s: 9640 },
    ])
    expect(lines).toEqual([null, 9700, 9700, 9640])
    expect(movesSinceFirst(lines)).toEqual([null, 0, 0, -60])
    expect(weeklyMoves(lines)).toEqual([null, null, 0, -60])
  })

  it('labels a week by how many weeks it is to the race', () => {
    expect(weekLabel('2027-03-08', '2027-03-13')).toBe('Race wk')
    expect(weekLabel('2027-03-01', '2027-03-13')).toBe('1')
    expect(weekLabel('2026-12-07', '2027-03-13')).toBe('13')
  })
})
