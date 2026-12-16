import { describe, expect, it } from 'vitest'
import { NO_RIDE_TEXTS, phoneE164, readRideTexts } from './ride-texts'

describe('phoneE164', () => {
  it('reads US and Canadian numbers however they’re typed', () => {
    expect(phoneE164('(555) 234-5678')).toBe('+15552345678')
    expect(phoneE164('555.234.5678')).toBe('+15552345678')
    expect(phoneE164('1 555 234 5678')).toBe('+15552345678')
    expect(phoneE164('+1 555 234 5678')).toBe('+15552345678')
  })

  it('takes other countries with their code', () => {
    expect(phoneE164('+44 7700 900123')).toBe('+447700900123')
    expect(phoneE164('0044 7700 900123')).toBe('+447700900123')
  })

  it('refuses what can’t be a number', () => {
    expect(phoneE164('')).toBeNull()
    expect(phoneE164('234-5678')).toBeNull()
    expect(phoneE164('call me')).toBeNull()
    expect(phoneE164('+1 055 234 5678')).toBeNull()
    expect(phoneE164('+1 555 134 5678')).toBeNull()
    expect(phoneE164('+0 555 234 5678')).toBeNull()
  })
})

describe('readRideTexts', () => {
  it('reads the row, and nothing as nothing', () => {
    expect(readRideTexts(null)).toEqual(NO_RIDE_TEXTS)
    expect(readRideTexts([])).toEqual(NO_RIDE_TEXTS)
    expect(readRideTexts([{ phone_end: '4567', verified: true, texts_on: true, tell_friends: false, code_waiting: false, stopped: false }])).toEqual({
      phoneEnd: '4567',
      verified: true,
      on: true,
      tellFriends: false,
      codeWaiting: false,
      stopped: false,
    })
  })

  it('never calls a number proven without its digits', () => {
    expect(readRideTexts([{ phone_end: null, verified: true }]).verified).toBe(false)
  })
})
