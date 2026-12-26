import { describe, expect, it, vi } from 'vitest'
import { BATTLE_RULES, readBoutRows } from '@core/battles/match'

const pay = vi.fn(async () => undefined)
vi.mock('../hogbucks/client', () => ({ call: vi.fn(async () => undefined) }))
vi.mock('../cloud/runtime', () => ({ cloudStore: {}, afterEachSync: vi.fn() }))
vi.mock('../community/runtime', () => ({ communityStore: {} }))
vi.mock('./bank', () => ({ payForTurn: (...a: unknown[]) => pay(...(a as [])) }))
const { takeTurn } = await import('./bouts')
const { borrowedIn, borrowStore } = await import('./borrow')

const row = readBoutRows([
  {
    id: 'b1', a: 'me', b: 'sam', ranked: false, turn_s: 86400, rules: BATTLE_RULES, status: 'on', round: 2, due_at: '2026-12-18T12:00:00Z', winner: null,
    ended: null, rounds: [], mine: null, theirs_in: false,
    a_team: [{ id: 'pet.dragon', level: 50 }, { id: 'pet.ufo', level: 50 }, { id: 'pet.dog', level: 50 }],
    b_team: [{ id: 'pet.ghost', level: 50 }, { id: 'pet.crab', level: 50 }, { id: 'pet.goose', level: 50 }],
  },
])[0]!

describe('a borrowed move', () => {
  it('is noted for the round and never paid for from the bank; a banked one is paid', async () => {
    await takeTurn(row, { kind: 'move', moveId: 'root' }, true)
    expect(pay).not.toHaveBeenCalled()
    expect(borrowedIn('b1', 2)).toBe(true)
    expect(borrowStore.getState().borrows.b1).toEqual([2])
    await takeTurn({ ...row, round: 3 }, { kind: 'move', moveId: 'root' })
    expect(pay).toHaveBeenCalledWith('root', 'b1:3')
    expect(borrowedIn('b1', 3)).toBe(false)
  })
})
