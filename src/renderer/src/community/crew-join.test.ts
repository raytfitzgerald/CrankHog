import { afterEach, describe, expect, it } from 'vitest'
import { forgetJoinCode, keepJoinCode, pendingJoinCode } from './crew-join'

afterEach(() => forgetJoinCode())

describe('a crew code kept for after signing in', () => {
  it('waits seven days at most', () => {
    const at = Date.parse('2026-12-10T12:00:00Z')
    keepJoinCode('ABCD2345', at)
    expect(pendingJoinCode(at + 6 * 86_400_000)).toBe('ABCD2345')
    expect(pendingJoinCode(at + 8 * 86_400_000)).toBeNull()
    // and is gone once it's too old
    expect(pendingJoinCode(at)).toBeNull()
  })

  it('goes when it’s used or refused', () => {
    keepJoinCode('ABCD2345')
    forgetJoinCode()
    expect(pendingJoinCode()).toBeNull()
  })

  it('reads nothing it didn’t write', () => {
    localStorage.setItem('freegaz.web.crew.joinCode', 'ABCD2345')
    expect(pendingJoinCode()).toBeNull()
  })
})
