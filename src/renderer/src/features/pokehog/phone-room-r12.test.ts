// (Chapter 8 round 12) Short phones held sideways: the picked move's help keeps one height, so the list under it never
// moves under the finger; and a turned phone puts the picture's top where a fresh load at that size does.
import { describe, expect, it } from 'vitest'
import { HELP_BESIDE, turnScroll } from './phone-room'

describe('the help beside the picture', () => {
  it('a fixed height, never a minimum the longer helps grow past, and a longer one scrolls in its own box', () => {
    expect(HELP_BESIDE).toMatch(/(^| )h-\[4lh\]( |$)/)
    expect(HELP_BESIDE).not.toContain('min-h')
    expect(HELP_BESIDE).toContain('overflow-y-auto')
  })
})

describe('after the phone turns', () => {
  const o = { short: false, padColumn: true, top: 34, height: 270, shortStrip: 2, chipStrip: 48 }
  it('a bigger phone held sideways: the top on the chip\u2019s strip, from above or below it', () => {
    expect(turnScroll(o)).toBe(-14)
    expect(turnScroll({ ...o, top: 60 })).toBe(12)
    expect(turnScroll({ ...o, top: 48.4 })).toBe(0)
  })
  it('a short phone: just under the bar', () => {
    expect(turnScroll({ ...o, short: true, padColumn: false, top: 53 })).toBe(51)
  })
  it('scrolled on down to the panel under the picture, it\u2019s left there', () => {
    expect(turnScroll({ ...o, top: -120 })).toBe(0)
  })
  it('anywhere else the page\u2019s own rest decides (clear of the chip)', () => {
    expect(turnScroll({ ...o, padColumn: false })).toBeNull()
  })
})
