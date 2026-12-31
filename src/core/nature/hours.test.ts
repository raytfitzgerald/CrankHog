import { expect, it } from 'vitest'
import { COUNTRIES, lookAt, type CountryHour } from './countries'
import { hourOfDay } from './hours'

it('is sunrise before seven in the morning and sunset from five in the afternoon', () => {
  const at = (h: number, m = 0) => hourOfDay(new Date(2026, 11, 31, h, m))
  expect([at(0), at(5), at(6, 59)]).toEqual(['sunrise', 'sunrise', 'sunrise'])
  expect([at(7), at(12), at(16, 59)]).toEqual(['day', 'day', 'day'])
  expect([at(17), at(20), at(23, 59)]).toEqual(['sunset', 'sunset', 'sunset'])
})

it('has the sun low in the east at sunrise and low in the west at sunset, in every country', () => {
  for (const c of Object.values(COUNTRIES)) {
    const [rise, set] = [lookAt(c, 'sunrise'), lookAt(c, 'sunset')]
    for (const l of [rise, set]) {
      expect(l.sunEl).toBeGreaterThan(1)
      expect(l.sunEl).toBeLessThan(8)
      expect(l.low).toBeDefined()
    }
    expect(rise.sunAz).toBeLessThan(180)
    expect(set.sunAz).toBeGreaterThan(180)
    // the same country, whatever the light: nothing on the ground moves
    for (const h of ['golden', 'sunrise', 'sunset'] as CountryHour[]) expect(lookAt(c, h)).toMatchObject({ snowM: c.look.snowM, tundra: c.look.tundra, golden: c.look.golden })
  }
})
