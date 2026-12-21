import { describe, expect, it } from 'vitest'
import { cardOf, readBoardRows, sortBoard } from './board'
import { EMPTY_PEN, pickStarter } from './catching'

const rows = readBoardRows([
  { user_id: 'a', rating: 1216, ranked: 1, wins: 1, losses: 1, top_pet: 'pet.dog', badges: 3, caught: 12, kinds: 4 },
  { user_id: 'b', rating: 1201, ranked: 2, wins: 2, losses: 1, top_pet: 'pet.ufo', badges: 0, caught: 0, kinds: 0 },
  { user_id: 'c', rating: 1300, ranked: 0, wins: 0, losses: 0, top_pet: null, badges: 99, caught: 1, kinds: 1 },
  { nope: 1 },
])

describe('pet boards', () => {
  it('reads what it can and ranks each board', () => {
    expect(rows).toHaveLength(3)
    expect(rows[2]!.badges).toBe(8)
    expect(sortBoard(rows, 'rating').map((r) => r.userId)).toEqual(['a', 'b', 'c'])
    expect(sortBoard(rows, 'wins').map((r) => r.userId)).toEqual(['b', 'a', 'c'])
    expect(sortBoard(rows, 'badges').map((r) => r.userId)).toEqual(['c', 'a', 'b'])
    expect(sortBoard(rows, 'caught')[0]!.userId).toBe('a')
  })

  it('counts catches, not the starter, for the card', () => {
    const pen = pickStarter(EMPTY_PEN, 'pet.dog', 0).pen
    const two = { ...pen, pets: [...pen.pets, { ...pen.pets[0]!, uid: 'r1' }, { ...pen.pets[0]!, uid: 'r2', kind: 'pet.crab' }] }
    expect(cardOf(two, 12)).toEqual({ badges: 8, caught: 2, kinds: 2 })
  })
})
