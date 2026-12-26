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

describe('rowMeta', () => {
  const team = [{ id: 'pet.dog', level: 10 }, { id: 'pet.goose', level: 10 }, { id: 'pet.dragon', level: 10 }]
  const base = {
    id: 'x', a: 'me', b: 'jo', aTeam: team, bTeam: team, ranked: false, turnS: 86400, status: 'on', round: 2, dueAt: 0,
    winner: null, ended: null, rounds: [], mine: null, theirsIn: false, rules: 5, claim: null,
    aIn: true, bIn: true, missed: { a: 0, b: 0 }, swing: null, size: 3, even: false, night: null,
  } as const
  it('says ranked or friendly, the clock, and the time left while someone owes a turn', async () => {
    const { rowMeta, shortWait } = await import('./bout-rows')
    const now = 1_000_000
    expect(rowMeta({ ...base, dueAt: now + 5 * 3600_000 }, 'me', now)).toBe('Friendly, 5 h left')
    expect(rowMeta({ ...base, ranked: true, turnS: 60, dueAt: now + 40_000 }, 'me', now)).toBe('Ranked, a minute a turn, 40 s left')
    expect(rowMeta({ ...base, status: 'over', winner: 'a', ended: 'won' }, 'me', now)).toBe('Friendly')
    expect(rowMeta({ ...base, dueAt: now - 1 }, 'me', now)).toBe('Friendly, out of time')
    expect(shortWait(3 * 86400_000)).toBe('3 days')
    expect(shortWait(90_000)).toBe('2 min')
  })
})
