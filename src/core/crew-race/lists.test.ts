import { describe, expect, it } from 'vitest'
import { EMPTY_INFO, readInfo, type RaceInfo } from './info'
import { dayLabel, listCount, packingList, raceWeekDays, raceWeekList, readScheduleLine, scheduleLine, type CrewLine } from './lists'

// Saturday 13 March 2027
const RACE = '2027-03-13'
const say = { temp: (c: number) => `${Math.round(c)} °C`, time: (s: number) => `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}` }
const crew = (over: Partial<CrewLine>): CrewLine => ({ id: 'c1', list: 'pack', slot: null, body: 'Spare cleats', author: 'sam', authorName: 'Sam', status: 'added', ...over })

describe('race week', () => {
  it('runs from six days out to race day', () => {
    expect(raceWeekDays(RACE)).toEqual(['2027-03-07', '2027-03-08', '2027-03-09', '2027-03-10', '2027-03-11', '2027-03-12', '2027-03-13'])
    expect(dayLabel('2027-03-11', RACE)).toBe('Thursday')
    expect(dayLabel(RACE, RACE)).toBe('Race day')
  })

  it('puts the guide, the plan and the crew on their days, earlier dates first and loose lines last', () => {
    const groups = raceWeekList(
      RACE,
      [
        { on: '2027-02-20', text: 'Register by today' },
        { on: '2027-03-11', text: 'Packet pickup, 12 to 6 pm' },
        { on: RACE, text: 'Transition closes 6:45 am' },
      ],
      [{ on: '2027-03-08', key: 'w1', text: 'Last key session' }],
      [crew({ id: 'd', list: 'week', slot: '2027-03-12', body: 'Crew dinner, 7 pm', status: 'asked' }), crew({ id: 'e', list: 'week', slot: null, body: 'Book the hotel' }), crew({ id: 'p' })],
      'ray',
    )
    expect(groups.map((g) => g.label)).toEqual(['Before race week', 'Monday', 'Thursday', 'Friday', 'Race day', 'Any day'])
    expect(groups[1]!.lines[0]).toMatchObject({ key: 'plan:w1', from: 'plan', sub: 'From your plan' })
    expect(groups[3]!.lines[0]).toMatchObject({ key: 'crew:d', asked: true, sub: 'Sam asked to add this' })
    expect(groups[5]!.lines.map((l) => l.text)).toEqual(['Book the hotel'])
    // the same words on the same day keep the same key, so a tick stays on them
    const again = raceWeekList(RACE, [{ on: '2027-03-11', text: 'Packet pickup, 12 to 6 pm' }], [], [], null)
    expect(again[0]!.lines[0]!.key).toBe(groups[2]!.lines[0]!.key)
  })
})

describe('the packing list', () => {
  const tri = (weather: RaceInfo['weather']) => ({ kind: 'tri-70.3' as const, info: { ...EMPTY_INFO, weather } })

  it('has a part for each leg of a triathlon, and food sized to the predicted split', () => {
    const g = packingList(tri(null), 3 * 3600 + 21 * 60, [], null, say)
    expect(g.map((x) => x.label)).toEqual(['Swim', 'Bike', 'Run', 'Race morning'])
    expect(g[1]!.lines.find((l) => l.key === 'pack:bike-food')!.text).toBe('Food for about 3:21 on the bike')
    expect(g[0]!.lines[0]!.text).toBe('Wetsuit')
  })

  it('reads the water and the weather', () => {
    const warm = packingList(tri({ highC: 31, lowC: 12, waterC: 27, wind: null }), null, [], null, say)
    expect(warm[0]!.lines[0]).toMatchObject({ key: 'pack:swimskin', sub: 'Water 27 °C: likely too warm for a wetsuit' })
    expect(warm[2]!.lines.find((l) => l.key === 'pack:hat')!.sub).toBe('High of 31 °C')
    expect(warm[3]!.lines.find((l) => l.key === 'pack:warm')!.sub).toBe('Low of 12 °C')
    const mild = packingList(tri({ highC: 20, lowC: 16, waterC: 19, wind: null }), null, [], null, say)
    expect(mild[0]!.lines[0]).toMatchObject({ key: 'pack:wetsuit', sub: 'Water 19 °C' })
    expect(mild[3]!.lines.some((l) => l.key === 'pack:warm')).toBe(false)
  })

  it('has only the bike and the morning for a road race, and the crew’s lines in their parts', () => {
    const g = packingList({ kind: 'road', info: EMPTY_INFO }, null, [crew({ slot: 'bike' }), crew({ id: 'x', slot: 'swim', body: 'Earplugs' })], 'sam', say)
    expect(g.map((x) => x.key)).toEqual(['bike', 'morning'])
    expect(g[0]!.lines.at(-1)).toMatchObject({ key: 'crew:c1', sub: 'Added by you' })
    // a part this race doesn't have: the last part
    expect(g[1]!.lines.at(-1)!.text).toBe('Earplugs')
    expect(g[0]!.lines.some((l) => l.key === 'pack:pins')).toBe(true)
  })

  it('counts ticks, leaving out asks still waiting', () => {
    const g = packingList({ kind: 'road', info: EMPTY_INFO }, null, [crew({ status: 'asked', slot: 'bike' })], null, say)
    const all = g.flatMap((x) => x.lines).length
    expect(listCount(g, new Set(['pack:bike', 'crew:c1']))).toEqual({ done: 1, all: all - 1 })
  })
})

describe('the schedule in the race setup', () => {
  it('names race week by weekday and goes back to the same dates', () => {
    expect(scheduleLine({ on: '2027-03-11', text: 'Packet pickup' }, RACE)).toBe('Thu: Packet pickup')
    expect(scheduleLine({ on: RACE, text: 'Transition opens' }, RACE)).toBe('Race day: Transition opens')
    expect(scheduleLine({ on: '2027-02-20', text: 'Register' }, RACE)).toBe('2027-02-20: Register')
    expect(readScheduleLine('Thu: Packet pickup', RACE)).toEqual({ on: '2027-03-11', text: 'Packet pickup' })
    expect(readScheduleLine('thursday : Packet pickup, 12 to 6 pm', RACE)).toEqual({ on: '2027-03-11', text: 'Packet pickup, 12 to 6 pm' })
    expect(readScheduleLine('Race day: Transition opens 5:15 am', RACE)).toEqual({ on: RACE, text: 'Transition opens 5:15 am' })
    // race day is a Saturday: "Sat" is race day, the only Saturday in race week
    expect(readScheduleLine('Sat: Start', RACE)!.on).toBe(RACE)
    expect(readScheduleLine('2027-02-20: Register', RACE)).toEqual({ on: '2027-02-20', text: 'Register' })
    expect(readScheduleLine('Packet pickup', RACE)).toBeNull()
    expect(readScheduleLine('Th: Packet pickup', RACE)).toBeNull()
    expect(readScheduleLine('Thu: Packet pickup', null)).toBeNull()
  })

  it('is read with the facts, dated and sorted, and anything without a date left out', () => {
    const i = readInfo({ schedule: [{ on: '2027-03-12', text: 'Bike check-in' }, { date: '2027-03-11', text: 'Packet pickup' }, { on: 'Friday', text: 'Briefing' }, { on: '2027-03-12' }] })
    expect(i.schedule).toEqual([
      { on: '2027-03-11', text: 'Packet pickup' },
      { on: '2027-03-12', text: 'Bike check-in' },
    ])
    expect(readInfo({}).schedule).toEqual([])
  })
})
