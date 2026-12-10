import { describe, expect, it } from 'vitest'
import { guessZone, knownZone, pickableZones, raceZone, zonedStart } from './zone'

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

  it('gets the clock right on the days it changes, and doesn’t lose a start in the skipped hour', () => {
    // the clocks go forward at 2:00 on 14 March 2027 in Chicago: a 7:00 start is on daylight time
    expect(new Date(zonedStart('2027-03-14', '07:00', 'America/Chicago')).toISOString()).toBe('2027-03-14T12:00:00.000Z')
    // and back on 7 November
    expect(new Date(zonedStart('2027-11-07', '07:00', 'America/Chicago')).toISOString()).toBe('2027-11-07T13:00:00.000Z')
    // 2:30 never happens on the 14th: the start lands within the hour around it, never a day out
    const skipped = zonedStart('2027-03-14', '02:30', 'America/Chicago')
    expect(Math.abs(skipped - Date.parse('2027-03-14T08:00:00Z'))).toBeLessThanOrEqual(3_600_000)
    // Europe's change, the last Sunday in March
    expect(new Date(zonedStart('2027-03-28', '09:00', 'Europe/Berlin')).toISOString()).toBe('2027-03-28T07:00:00.000Z')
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

  it('gives an owner racing just over a zone line the race’s clock, not their own', () => {
    // owner's zone, the course's first point, the race's clock, a race day
    const cases: [string, number, number, string, string][] = [
      ['Europe/Paris', 38.7, -9.4, 'Europe/Lisbon', '2027-10-16'], // Cascais
      ['Europe/Madrid', 38.72, -9.14, 'Europe/Lisbon', '2027-06-01'],
      ['Europe/Helsinki', 59.33, 18.07, 'Europe/Stockholm', '2027-06-01'],
      ['Europe/Warsaw', 54.69, 25.28, 'Europe/Vilnius', '2027-06-01'],
      ['Europe/London', 50.63, 3.06, 'Europe/Paris', '2027-06-01'], // Lille
      ['America/New_York', 30.18, -85.8, 'America/Chicago', '2027-11-06'], // Panama City Beach
      ['America/Chicago', 35.05, -85.31, 'America/New_York', '2027-09-26'], // Chattanooga
      ['America/Phoenix', 37.1, -113.58, 'America/Denver', '2027-05-01'], // St George
      ['America/Los_Angeles', 37.1, -113.58, 'America/Denver', '2027-05-01'],
      ['America/Denver', 47.68, -116.78, 'America/Los_Angeles', '2027-06-27'], // Coeur d'Alene
      ['Australia/Sydney', -28.0, 153.43, 'Australia/Brisbane', '2027-11-07'], // the Gold Coast in summer
    ]
    for (const [own, lat, lon, want, day] of cases) expect([own, lat, lon, zonedStart(day, '07:00', raceZone(own, { lat, lon }, day))]).toEqual([own, lat, lon, zonedStart(day, '07:00', want)])
    // and keeps the owner's own name when it agrees with the race's
    expect(raceZone('America/Chicago', { lat: 30.42, lon: -87.22 }, '2027-05-01')).toBe('America/Chicago')
  })

  it('knows the towns near zone lines, for an owner far away', () => {
    const towns: [number, number, string][] = [
      [34.73, -86.59, 'America/Chicago'], // Huntsville, Alabama
      [35.95, -85.03, 'America/Chicago'], // Crossville
      [37.97, -87.57, 'America/Chicago'], // Evansville
      [41.12, -100.77, 'America/Chicago'], // North Platte
      [36.8, -114.07, 'America/Los_Angeles'], // Mesquite
      [29.73, -84.98, 'America/New_York'], // Apalachicola
      [-28.18, 153.54, 'Australia/Sydney'], // Tweed Heads
      [35.19, -114.05, 'America/Phoenix'], // Kingman
      [34.48, -114.32, 'America/Phoenix'], // Lake Havasu City
      [36.13, -111.24, 'America/Denver'], // Tuba City, on the Navajo Nation's daylight time
      [39.35, -101.71, 'America/Denver'], // Goodland
    ]
    for (const day of ['2027-01-15', '2027-07-04']) {
      for (const [lat, lon, want] of towns) expect([lat, lon, zonedStart(day, '07:00', raceZone('Asia/Tokyo', { lat, lon }, day))]).toEqual([lat, lon, zonedStart(day, '07:00', want)])
    }
  })

  it('offers every place once: the sub-zones, no aliases, a renamed zone under the name the engine has', () => {
    const picked = pickableZones(['America/Chicago', 'America/Indiana/Knox', 'America/North_Dakota/Beulah', 'America/Argentina/Salta', 'America/Kentucky/Monticello', 'Europe/Guernsey', 'Australia/ACT', 'Etc/GMT+5', 'UTC', 'Asia/Calcutta', 'Europe/Kiev', 'Europe/Kyiv'])
    expect(picked).toEqual(['America/Chicago', 'America/Indiana/Knox', 'America/North_Dakota/Beulah', 'America/Argentina/Salta', 'America/Kentucky/Monticello', 'UTC', 'Asia/Calcutta', 'Europe/Kyiv'])
  })

  it('knows a zone name from anything else', () => {
    expect(knownZone('America/Chicago')).toBe(true)
    expect(knownZone('Mars/Olympus')).toBe(false)
    expect(knownZone('; drop table')).toBe(false)
    expect(knownZone(7)).toBe(false)
  })
})
