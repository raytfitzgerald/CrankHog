import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { PREP_VERSION, type RoutePrep } from '@core/journeys/prep'
import { wantsPrep } from './course-prep'

const prep = (v: number): RoutePrep => ({ v, at: 0, bridges: [], towns: [], heights: [] })

describe('wantsPrep', () => {
  it('prepares an imported route only where the real map may show it', () => {
    const row = { id: 'gpx-1', source: 'gpx' as const }
    expect(wantsPrep(row, 'all')).toBe(true)
    // the rider's own routes stay offline under the default, and with the map off
    expect(wantsPrep(row, 'famous')).toBe(false)
    expect(wantsPrep(row, 'off')).toBe(false)
  })

  it("prepares a crew race's course, which is public, under the default setting too, but not with the map off", () => {
    const race = { id: 'gpx-2', source: 'gpx' as const, public: true as const }
    expect(wantsPrep(race, 'famous')).toBe(true)
    expect(wantsPrep(race, 'all')).toBe(true)
    expect(wantsPrep(race, 'off')).toBe(false)
  })

  it('leaves a route prepared by this version alone, and prepares one from an older version again', () => {
    expect(wantsPrep({ id: 'gpx-1', source: 'gpx', prep: prep(PREP_VERSION) }, 'all')).toBe(false)
    expect(wantsPrep({ id: 'gpx-1', source: 'gpx', prep: prep(PREP_VERSION - 1) }, 'all')).toBe(true)
  })

  it('never prepares a made-up demo road', () => {
    expect(wantsPrep({ id: 'synthetic-1', source: 'synthetic' }, 'all')).toBe(false)
  })
})
