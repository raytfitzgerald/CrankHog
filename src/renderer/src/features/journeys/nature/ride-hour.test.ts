import { expect, it } from 'vitest'
import { rideHour } from './ride-hour'

const at = (h: number, m = 0) => new Date(2026, 11, 31, h, m)

it('keeps a ride in the light it was first seen in, past the hour and in every view', () => {
  expect(rideHour(null, at(16))).toBe('day')
  expect(rideHour('a', at(16, 58))).toBe('day')
  expect(rideHour('a', at(17, 5))).toBe('day')
  expect(rideHour(null, at(17, 5))).toBe('sunset')
  expect(rideHour('b', at(17, 6))).toBe('sunset')
})
