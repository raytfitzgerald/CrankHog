import { describe, expect, it } from 'vitest'
import { EVEREST } from './everest'
import { lightOn, lownessOf } from './moving-light'

const LAP = 25_400
describe('the light on Everest', () => {
  it('starts as the hour has it', () => {
    expect(lightOn(EVEREST.moving, 'sunrise', 0)).toMatchObject({ sunEl: EVEREST.sunrise.sunEl, sun: EVEREST.sunrise.sun })
    expect(lightOn(EVEREST.moving, 'golden', 5_000)).toBeNull()
  })

  it.each(['day', 'sunrise', 'sunset'] as const)('moves the whole way in %s, a little at a time', (hour) => {
    let was = lightOn(EVEREST.moving, hour, 0)!
    for (let m = 50; m <= LAP; m += 50) {
      const now = lightOn(EVEREST.moving, hour, m)!
      expect(Math.abs(now.sunAz - was.sunAz)).toBeLessThan(1.5)
      expect(Math.abs(now.sunEl - was.sunEl)).toBeLessThan(1)
      expect(Math.abs(lownessOf(now) - lownessOf(was))).toBeLessThan(0.05)
      // never so low that the whole mountain is in shade
      expect(now.sunEl).toBeGreaterThan(4.5)
      for (const c of [now.sun, now.sky, now.horizon, now.top]) expect(c).toMatch(/^#[0-9a-f]{6}$/)
      was = now
    }
    expect(Math.abs(lightOn(EVEREST.moving, hour, LAP)!.sunAz - lightOn(EVEREST.moving, hour, 0)!.sunAz)).toBeGreaterThan(12)
  })
})
