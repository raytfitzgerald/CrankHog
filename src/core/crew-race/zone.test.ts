import { describe, expect, it } from 'vitest'
import { guessZone, knownZone, raceZone, zonedStart } from './zone'

describe('a race’s time zone', () => {
  it('sets the start where the race is, not where the owner lives', () => {
    // Kona, 06:45 local (HST, UTC−10)
    expect(new Date(zonedStart('2027-10-09', '06:45', 'Pacific/Honolulu')).toISOString()).toBe('2027-10-09T16:45:00.000Z')
    // Texas in March, after the clocks go forward (CDT, UTC−5)
    expect(new Date(zonedStart('2027-03-15', '07:00', 'America/Chicago')).toISOString()).toBe('2027-03-15T12:00:00.000Z')
    // and in January (CST, UTC−6)
    expect(new Date(zonedStart('2027-01-15', '07:00', 'America/Chicago')).toISOString()).toBe('2027-01-15T13:00:00.000Z')
    expect(new Date(zonedStart('2027-06-01', '06:30', 'Australia/Sydney')).toISOString()).toBe('2027-05-31T20:30:00.000Z')
  })

  it('guesses the zone from the course', () => {
    expect(guessZone(19.64, -155.99)).toBe('Pacific/Honolulu')
    // north Texas: the nearest main city may be over the border, but the clock is Chicago's
    expect(zonedStart('2027-03-15', '07:00', guessZone(33.17, -96.92)!)).toBe(zonedStart('2027-03-15', '07:00', 'America/Chicago'))
    expect(zonedStart('2027-07-01', '07:00', guessZone(51.5, -0.1)!)).toBe(zonedStart('2027-07-01', '07:00', 'Europe/London'))
  })

  it('keeps the owner’s own zone when its clock agrees with the course’s', () => {
    expect(raceZone('America/Chicago', { lat: 33.17, lon: -96.92 }, '2027-03-15')).toBe('America/Chicago')
    expect(raceZone('Australia/Sydney', { lat: 19.64, lon: -155.99 }, '2027-10-09')).toBe('Pacific/Honolulu')
    expect(raceZone('Europe/London', null, '2027-10-09')).toBe('Europe/London')
  })

  it('knows a zone name from anything else', () => {
    expect(knownZone('America/Chicago')).toBe(true)
    expect(knownZone('Mars/Olympus')).toBe(false)
    expect(knownZone('; drop table')).toBe(false)
    expect(knownZone(7)).toBe(false)
  })
})
