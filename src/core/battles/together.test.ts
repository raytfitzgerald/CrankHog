import { describe, expect, it } from 'vitest'
import type { BoutEvent } from './bout'
import { bestHit, clockOf, rivalWords } from './together'

describe('a finished bout', () => {
  const logs: BoutEvent[][] = [
    [
      { k: 'move', side: 'a', pet: 'pet.dog', move: 'push-on', clean: 1 },
      { k: 'hit', side: 'a', target: 'pet.crab', damage: 12, eff: 1, blocked: false },
      { k: 'move', side: 'b', pet: 'pet.crab', move: 'push-on', clean: 1 },
      { k: 'hit', side: 'b', target: 'pet.dog', damage: 40, eff: 1, blocked: false },
    ],
    [
      { k: 'missed', side: 'b' },
      { k: 'move', side: 'a', pet: 'pet.goose', move: 'push-on', clean: 1 },
      { k: 'hit', side: 'a', target: 'pet.crab', damage: 30, eff: 1, blocked: false, crit: true },
      { k: 'extra', side: 'a', name: 'Beast', target: 'pet.crab', damage: 90, eff: 1 },
    ],
  ]

  it('finds each side’s hardest hit, never a strike from outside the ring', () => {
    expect(bestHit(logs, 'a')).toEqual({ pet: 'pet.goose', move: 'push-on', damage: 30, crit: true, round: 2 })
    expect(bestHit(logs, 'b')).toEqual({ pet: 'pet.crab', move: 'push-on', damage: 40, crit: false, round: 1 })
    expect(bestHit([[{ k: 'rest', side: 'a', pet: 'pet.dog', why: 'grit' }]], 'a')).toBeNull()
  })

  it('rematches on the same clock', () => {
    expect(clockOf(60)).toBe('quick')
    expect(clockOf(210)).toBe('live')
    expect(clockOf(86400)).toBe('relaxed')
    expect(clockOf(5)).toBe('relaxed')
  })

  it('says where you stand with a friend', () => {
    expect(rivalWords(null, 'Sam')).toBe('Your first bout with Sam.')
    expect(rivalWords({ friend: 'x', wins: 3, losses: 1, koWins: 2, koLosses: 0, lastAt: 0 }, 'Sam')).toBe('You lead Sam 3–1, 2 of your wins by knockout.')
    expect(rivalWords({ friend: 'x', wins: 1, losses: 2, koWins: 0, koLosses: 0, lastAt: 0 }, 'Sam')).toBe('Sam leads you 2–1.')
  })
})
