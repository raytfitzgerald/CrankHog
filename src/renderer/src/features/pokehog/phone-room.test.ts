// (Chapter 8 round 8) A ride's picture on a phone held sideways fits the scroller's height, so its cockpit (power, a
// drag's ask, Fury) is never under the tab bar; nothing else changes size.
import { describe, expect, it } from 'vitest'
import { rideFitWidth } from './phone-room'

describe('a ride\u2019s picture on a phone held sideways', () => {
  const fit = (o: Partial<Parameters<typeof rideFitWidth>[0]>) => rideFitWidth({ riding: true, shownW: 480, port: 267, innerH: 375, chipFloats: false, short: 740, strip: 2, gridW: 480, gridH: 270, ...o })
  it('667 x 375: scaled to the scroller\u2019s height, so the cockpit along the foot shows', () => {
    const w = fit({})!
    expect(w).toBeLessThan(480)
    expect(Math.round((w * 270) / 480) + 2).toBeLessThanOrEqual(267)
    expect(w).toBeGreaterThan(440)
  })
  it('as it is off a ride, upright, where the chip floats (844 x 390, a laptop), and where it fits already', () => {
    expect(fit({ riding: false })).toBeNull()
    expect(fit({ shownW: 375, innerH: 667, port: 559 })).toBeNull()
    expect(fit({ shownW: 588, port: 390, innerH: 390, chipFloats: true })).toBeNull()
    expect(fit({ shownW: 960, port: 900, innerH: 900, chipFloats: true })).toBeNull()
    expect(fit({ innerH: 900, port: 800 })).toBeNull()
  })
})

