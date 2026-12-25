// (Chapter 8 round 8, round 9) The picture on a phone held sideways fits the scroller's height, the whole time (a scene,
// a fight, a ride, the debrief after), so its foot (a line, a menu, a cockpit) is never under the tab bar or its Ride
// button; nothing else changes size.
import { describe, expect, it } from 'vitest'
import { besidePicture, phoneFitWidth, shortPhone } from './phone-room'

describe('the picture on a phone held sideways', () => {
  const fit = (o: Partial<Parameters<typeof phoneFitWidth>[0]>) => phoneFitWidth({ shownW: 480, port: 267, innerH: 375, chipFloats: false, short: 740, strip: 2, gridW: 480, gridH: 270, ...o })
  it('667 x 375: scaled to the scroller\u2019s height, so the foot shows', () => {
    const w = fit({})!
    expect(w).toBeLessThan(480)
    expect(Math.round((w * 270) / 480) + 2).toBeLessThanOrEqual(267)
    expect(w).toBeGreaterThan(440)
  })
  it('clear of the round Ride button rising over the tab bar', () => {
    const w = fit({ rise: 19 })!
    expect(Math.round((w * 270) / 480) + 2).toBeLessThanOrEqual(267 - 19)
    expect(w).toBeGreaterThan(410)
    expect(w).toBeLessThan(fit({})!)
  })
  it('568 x 320 fits too', () => {
    const w = fit({ innerH: 320, port: 210, rise: 19 })!
    expect(Math.round((w * 270) / 480) + 2).toBeLessThanOrEqual(210 - 19)
  })
  it('as it is upright, where the chip floats (844 x 390, a laptop), and on a tall window', () => {
    expect(fit({ shownW: 375, innerH: 667, port: 559 })).toBeNull()
    expect(fit({ shownW: 588, port: 390, innerH: 390, chipFloats: true })).toBeNull()
    expect(fit({ shownW: 960, port: 900, innerH: 900, chipFloats: true })).toBeNull()
    expect(fit({ innerH: 900, port: 800 })).toBeNull()
  })
})

describe('a short phone', () => {
  const short = (o: Partial<Parameters<typeof shortPhone>[0]>) => shortPhone({ innerH: 375, short: 740, chipFloats: false, shownW: 480, gridW: 480, ...o })
  it('667 x 375 held sideways is one, though the picture is the grid\u2019s full 480 (round 9)', () => expect(short({})).toBe(true))
  it('375 x 667 upright and 568 x 320 are', () => {
    expect(short({ innerH: 667, shownW: 327 })).toBe(true)
    expect(short({ innerH: 320 })).toBe(true)
  })
  it('844 x 390 (the chip floats, the picture wider than the grid), a tall phone and a laptop are not', () => {
    expect(short({ innerH: 390, chipFloats: true, shownW: 588 })).toBe(false)
    expect(short({ innerH: 844, shownW: 342 })).toBe(false)
    expect(short({ innerH: 900, chipFloats: true, shownW: 960 })).toBe(false)
  })
})

describe('(Chapter 8 round 10) the column beside the picture', () => {
  const fit = (o: Partial<Parameters<typeof phoneFitWidth>[0]>) => phoneFitWidth({ shownW: 480, port: 267, rise: 19, innerH: 375, chipFloats: false, short: 740, strip: 8, gridW: 480, gridH: 270, ...o })
  it('667 x 375 and 568 x 320 held sideways get it, the copy and the pad beside the fitted picture', () => {
    expect(besidePicture(fit({}))).toBe(true)
    expect(besidePicture(fit({ innerH: 320, port: 210 }))).toBe(true)
  })
  it('upright, 844 x 390 and a laptop keep the picture as it was', () => {
    expect(besidePicture(fit({ shownW: 375, innerH: 667, port: 559 }))).toBe(false)
    expect(besidePicture(fit({ shownW: 588, port: 390, innerH: 390, chipFloats: true }))).toBe(false)
    expect(besidePicture(fit({ shownW: 960, port: 900, innerH: 900, chipFloats: true }))).toBe(false)
  })
})
