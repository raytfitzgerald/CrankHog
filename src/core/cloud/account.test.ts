import { describe, expect, it } from 'vitest'
import { sameEmail, switchesAccount } from './account'

describe('which account a device belongs to', () => {
  it('takes an address in any case, with stray spaces, as the same account', () => {
    expect(sameEmail('Ana@Example.test ', 'ana@example.test')).toBe(true)
    expect(sameEmail('ana@example.test', 'an@example.test')).toBe(false)
  })

  it('lets a device that never synced go to whichever account signs in first', () => {
    expect(switchesAccount(null, 'friend@example.test')).toBe(false)
    expect(switchesAccount(undefined, 'friend@example.test')).toBe(false)
    expect(switchesAccount('', 'friend@example.test')).toBe(false)
  })

  it('knows the same rider signing in again', () => {
    expect(switchesAccount('ana@example.test', 'ANA@example.test')).toBe(false)
  })

  it('catches another account signing in on a device that synced with someone else', () => {
    expect(switchesAccount('ana@example.test', 'friend@example.test')).toBe(true)
  })
})
