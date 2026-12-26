import { describe, expect, it } from 'vitest'
import type { BoutEvent } from '@core/battles/bout'
import { roundLines, roundSummary } from './bout-lines'

describe('a round in words', () => {
  it('sums each side’s round in one short line, with how much of a move was ridden as asked', () => {
    const round: BoutEvent[] = [
      { k: 'move', side: 'a', pet: 'pet.dog', move: 'push-on', clean: 0.5 },
      { k: 'hit', side: 'a', target: 'pet.crab', damage: 12, eff: 1, blocked: false },
      { k: 'move', side: 'b', pet: 'pet.crab', move: 'push-on', clean: 1 },
      { k: 'hit', side: 'b', target: 'pet.dog', damage: 16, eff: 1, blocked: false },
    ]
    expect(roundSummary(round, 'a')).toBe('You hit 12 (50 %), they hit 16.')
    expect(roundSummary(round, 'b')).toBe('You hit 16, they hit 12 (50 %).')
  })
  it('says both rested, in the log and the line, rather than nothing', () => {
    expect(roundLines([], 'a', 'Sam')).toEqual(['Both rested.'])
    expect(roundSummary([], 'a')).toBe('Both rested.')
  })
})
