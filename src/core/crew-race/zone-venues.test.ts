import { describe, expect, it } from 'vitest'
import { guessZone, raceZone, zonedStart } from './zone'

/** The race's clock on its day, to compare zones by what they say rather than their names. */
const clock = (tz: string, day: string) => new Date(zonedStart(day, '07:00', tz)).toISOString()

// real race venues: [name, lat, lon, the zone they keep, a day]
const VENUES: [string, number, number, string, string][] = [
  ['Panama City Beach (IRONMAN Florida)', 30.18, -85.8, 'America/Chicago', '2027-11-06'],
  ['Pensacola', 30.42, -87.22, 'America/Chicago', '2027-05-01'],
  ['St George, Utah', 37.1, -113.58, 'America/Denver', '2027-05-01'],
  ['Lanzarote', 29.0, -13.6, 'Atlantic/Canary', '2027-05-22'],
  ['Kona', 19.64, -155.99, 'Pacific/Honolulu', '2027-10-09'],
  ['Little Elm, Texas', 33.17, -96.92, 'America/Chicago', '2027-04-25'],
  ['Chattanooga', 35.05, -85.3, 'America/New_York', '2027-09-26'],
  ['Boulder', 40.0, -105.27, 'America/Denver', '2027-06-12'],
  ['Lake Placid', 44.28, -73.98, 'America/New_York', '2027-07-25'],
  ['Tempe', 33.43, -111.94, 'America/Phoenix', '2027-11-21'],
  ['Cozumel', 20.5, -86.95, 'America/Cancun', '2027-11-21'],
  ['Roth', 49.25, 11.1, 'Europe/Berlin', '2027-07-04'],
  ['Nice', 43.7, 7.27, 'Europe/Paris', '2027-06-27'],
  ['Cairns', -16.9, 145.77, 'Australia/Brisbane', '2027-06-13'],
  ['Taupō', -38.7, 176.1, 'Pacific/Auckland', '2027-03-06'],
  ['Mont-Tremblant', 46.2, -74.6, 'America/Toronto', '2027-08-15'],
  ['Coeur d’Alene', 47.67, -116.78, 'America/Los_Angeles', '2027-06-27'],
  ['Madison', 43.07, -89.4, 'America/Chicago', '2027-09-12'],
  ['Oceanside', 33.2, -117.38, 'America/Los_Angeles', '2027-04-03'],
  ['Cascais', 38.7, -9.4, 'Europe/Lisbon', '2027-10-16'],
]

describe('the race zone a course suggests', () => {
  it.each(VENUES)('%s keeps its own clock for an owner far away', (_name, lat, lon, tz, day) => {
    // an owner on the other side of the world gets the course's zone
    expect(clock(raceZone('Asia/Tokyo', { lat, lon }, day), day)).toBe(clock(tz, day))
  })

  it('keeps a local owner’s zone where the line runs between cities', () => {
    // Chicago to Panama City Beach: the nearest city is on Eastern time, but Central is in reach
    expect(raceZone('America/Chicago', { lat: 30.18, lon: -85.8 }, '2027-11-06')).toBe('America/Chicago')
    // Denver to St George, Utah: Phoenix is nearest, but Mountain is in reach
    expect(raceZone('America/Denver', { lat: 37.1, lon: -113.58 }, '2027-05-01')).toBe('America/Denver')
    expect(guessZone(29.0, -13.6)).not.toBe('Africa/El_Aaiun')
  })
})
