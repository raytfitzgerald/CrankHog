import { describe, expect, it } from 'vitest'
import { addedUnderOldStatusBar } from './old-install'

describe('addedUnderOldStatusBar', () => {
  it('is an upright Home Screen app with a top inset', () => {
    expect(addedUnderOldStatusBar({ standalone: true, insetTop: 62, upright: true })).toBe(true)
  })
  it('is never Safari, a new install or a phone held sideways', () => {
    expect(addedUnderOldStatusBar({ standalone: false, insetTop: 62, upright: true })).toBe(false)
    expect(addedUnderOldStatusBar({ standalone: true, insetTop: 0, upright: true })).toBe(false)
    expect(addedUnderOldStatusBar({ standalone: true, insetTop: 62, upright: false })).toBe(false)
  })
})
