import { describe, expect, it } from 'vitest'
import { noProfileWords } from './bout-rows'

describe('where friends are needed and the Community profile isn’t here', () => {
  it('tells only a rider who isn’t signed in to sign in', () => {
    expect(noProfileWords(false, false, 'to fight your friends.')).toBe('Sign in to CrankHog in Settings, Account, to fight your friends.')
    expect(noProfileWords(true, false, 'to fight your friends.')).toBe('Loading your friends…')
    expect(noProfileWords(true, true, 'to fight your friends.')).toBe('Can’t reach CrankHog right now. Trying again…')
  })
})

describe('errorWords', () => {
  it('never shows a browser’s raw words for a lost connection', async () => {
    const { errorWords } = await import('./bout-rows')
    expect(errorWords(new TypeError('Failed to fetch'))).toBe('Can’t reach CrankHog right now. Try again in a moment.')
    expect(errorWords(new Error('Load failed'))).toBe('Can’t reach CrankHog right now. Try again in a moment.')
    expect(errorWords(new Error('That friend is in a bout already.'))).toBe('That friend is in a bout already.')
    expect(errorWords(null, 'Nothing was spent.')).toBe('Nothing was spent.')
  })
})
