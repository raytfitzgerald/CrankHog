import { describe, expect, it } from 'vitest'
import type { BoutEvent } from '@core/battles/bout'
import { endingLines, roundLines, roundSummary } from './bout-lines'

describe('a round in words', () => {
  it('sums each side’s round in one short line, with how much of a move was ridden as asked', () => {
    const round: BoutEvent[] = [
      { k: 'move', side: 'a', pet: 'pet.dog', move: 'push-on', clean: 0.5 },
      { k: 'hit', side: 'a', target: 'pet.crab', damage: 12, eff: 1, blocked: false },
      { k: 'move', side: 'b', pet: 'pet.crab', move: 'push-on', clean: 1 },
      { k: 'hit', side: 'b', target: 'pet.dog', damage: 16, eff: 1, blocked: false },
    ]
    expect(roundSummary(round, 'a')).toBe('You hit 12, weak (50 %), they hit 16.')
    expect(roundSummary(round, 'b')).toBe('You hit 16, they hit 12, weak (50 %).')
    // ridden on the bike, a full-strength move says so too
    expect(roundSummary(round, 'a', true)).toBe('You hit 12, weak (50 %), they hit 16, perfect.')
  })
  it('says who was knocked out, rather than calling the one coming in a swap', () => {
    const round: BoutEvent[] = [
      { k: 'move', side: 'b', pet: 'pet.crab', move: 'push-on', clean: 1 },
      { k: 'hit', side: 'b', target: 'pet.dog', damage: 10, eff: 1, blocked: false },
      { k: 'bonk', side: 'a', pet: 'pet.dog' },
      { k: 'in', side: 'a', pet: 'pet.ufo' },
    ]
    expect(roundSummary(round, 'a')).toBe('You were knocked out, they hit 10.')
    expect(roundSummary(round, 'b')).toBe('You hit 10, they were knocked out.')
    const traded: BoutEvent[] = [
      { k: 'move', side: 'a', pet: 'pet.dog', move: 'push-on', clean: 1 },
      { k: 'hit', side: 'a', target: 'pet.crab', damage: 8, eff: 1, blocked: false },
      { k: 'move', side: 'b', pet: 'pet.crab', move: 'push-on', clean: 1 },
      { k: 'hit', side: 'b', target: 'pet.dog', damage: 10, eff: 1, blocked: false },
      { k: 'bonk', side: 'a', pet: 'pet.dog' },
    ]
    expect(roundSummary(traded, 'a')).toBe('You hit 8 and were knocked out, they hit 10.')
  })
  it('grades a ridden move in a word', async () => {
    const { cleanGrade } = await import('@core/battles/clean')
    expect([1, 0.9, 0.75, 0.6].map(cleanGrade)).toEqual(['perfect', 'solid', 'glancing', 'weak'])
  })
  it('says both rested, in the log and the line, rather than nothing', () => {
    expect(roundLines([], 'a', 'Sam')).toEqual(['Both rested.'])
    expect(roundSummary([], 'a')).toBe('Both rested.')
  })
})

describe('how a friend bout ended', () => {
  const logs: BoutEvent[][] = [
    [
      { k: 'move', side: 'a', pet: 'pet.dog', move: 'push-on', clean: 1 },
      { k: 'hit', side: 'a', target: 'pet.crab', damage: 21, eff: 1, blocked: false, crit: true },
    ],
  ]
  it('names the rating moved, the best hit and the record', () => {
    const lines = endingLines({ ranked: true, swing: 14, won: true }, logs, 'a', 'You lead Sam 2–0.', { 'pet.dog': 'Biscuit' })
    expect(lines[0]).toBe('Your rating went up 14.')
    expect(lines[1]).toMatch(/^Your best hit: Biscuit’s .+ for 21, a critical, in round 1\.$/)
    expect(lines[2]).toBe('You lead Sam 2–0.')
  })
  it('leaves out what a friendly bout with no hits doesn’t have', () => {
    expect(endingLines({ ranked: false, swing: 14, won: false }, [], 'a', null)).toEqual([])
    expect(endingLines({ ranked: true, swing: 9, won: false }, [], 'b', null)).toEqual(['Your rating went down 9.'])
  })
})
