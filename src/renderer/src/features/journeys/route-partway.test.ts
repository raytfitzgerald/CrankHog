import { describe, expect, it } from 'vitest'
import { carryOnByDefault, courseOf, partwayJourney } from './route-partway'

const race = { id: 'j-race', courseId: 'route:race', progressM: 36_000 }
const fresh = { id: 'j-fresh', courseId: 'route:loop', progressM: 40 }
const grand = { id: 'j-grand', courseId: 'grand-alps', progressM: 120_000 }
const journeys = [race, fresh, grand]

describe('carry on or from the start', () => {
  it('offers the journey partway along the chosen road', () => {
    expect(partwayJourney({ kind: 'start', courseId: 'route:race' }, journeys)).toBe(race)
    expect(partwayJourney({ kind: 'continue', journeyId: 'j-grand' }, journeys)).toBe(grand)
  })

  it('offers nothing for a road barely started, a new road, or a one-off', () => {
    expect(partwayJourney({ kind: 'start', courseId: 'route:loop' }, journeys)).toBeNull()
    expect(partwayJourney({ kind: 'continue', journeyId: 'j-fresh' }, journeys)).toBeNull()
    expect(partwayJourney({ kind: 'start', courseId: 'route:new' }, journeys)).toBeNull()
    expect(partwayJourney({ kind: 'drop', courseId: null }, journeys)).toBeNull()
    expect(partwayJourney({ kind: 'none' }, journeys)).toBeNull()
  })

  it('takes the newest journey on a road ridden more than once', () => {
    const newer = { id: 'j-race-2', courseId: 'route:race', progressM: 5_000 }
    expect(partwayJourney({ kind: 'start', courseId: 'route:race' }, [newer, race])).toBe(newer)
  })

  it('carries on by default when a road is picked', () => {
    expect(carryOnByDefault({ kind: 'start', courseId: 'route:race' }, journeys)).toEqual({ kind: 'continue', journeyId: 'j-race' })
    expect(carryOnByDefault({ kind: 'start', courseId: 'route:new' }, journeys)).toEqual({ kind: 'start', courseId: 'route:new' })
    expect(carryOnByDefault({ kind: 'drop', courseId: 'golden-gate' }, journeys)).toEqual({ kind: 'drop', courseId: 'golden-gate' })
  })

  it('knows the road either way', () => {
    expect(courseOf({ kind: 'continue', journeyId: 'j-race' }, journeys)).toBe('route:race')
    expect(courseOf({ kind: 'start', courseId: 'route:race' }, journeys)).toBe('route:race')
    expect(courseOf({ kind: 'drop', courseId: null }, journeys)).toBeNull()
  })
})
