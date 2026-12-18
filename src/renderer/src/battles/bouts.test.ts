import { describe, expect, it, vi } from 'vitest'
import { readBoutRows } from '@core/battles/match'

vi.mock('../hogbucks/client', () => ({ call: vi.fn() }))
const { pollMs, settleDue } = await import('./bouts')
const { readTeam, membersOf } = await import('./team')

const base = {
  id: 'x', a: 'me', b: 'sam', ranked: false, turn_s: 86400, status: 'on', round: 1, due_at: '2026-12-18T12:00:00Z', winner: null, ended: null, rounds: [], mine: null, theirs_in: false,
  a_team: [{ id: 'pet.dragon', level: 50 }, { id: 'pet.ufo', level: 50 }, { id: 'pet.dog', level: 50 }],
  b_team: [{ id: 'pet.ghost', level: 50 }, { id: 'pet.crab', level: 50 }, { id: 'pet.goose', level: 50 }],
}
const row = (over: Record<string, unknown> = {}) => readBoutRows([{ ...base, ...over }])[0]!
const due = Date.parse(base.due_at)

describe('pet bouts at runtime', () => {
  it('reads faster while a Quick bout is on', () => {
    expect(pollMs([row()])).toBe(15_000)
    expect(pollMs([row({ turn_s: 60 })])).toBe(3_000)
    expect(pollMs([row({ turn_s: 60, status: 'over' })])).toBe(15_000)
  })
  it('settles a bout past its clock, and tells the database a winner its replay found', () => {
    expect(settleDue(row(), 'me', due - 1000)).toBeNull()
    expect(settleDue(row(), 'me', due + 1000)).toEqual({ k: 'timeout' })
    const push = { kind: 'move', moveId: 'push-on' }
    const rounds = Array.from({ length: 70 }, () => [push, { kind: 'rest' }])
    expect(settleDue(row({ rounds, round: 71 }), 'me', due - 1000)).toEqual({ k: 'result', winner: 'a' })
  })
  it('keeps three of the pen’s pets for the team, and every kind at 50 only in a development build', () => {
    const pen = { pets: [{ uid: 'starter', kind: 'pet.dog', name: 'Rex', look: 'plain', xp: 103, caughtAt: 1 }, { uid: 'r1', kind: 'pet.crab', name: 'Crab', look: 'plain', xp: 0, caughtAt: 2 }], encounters: [], rides: [] }
    const members = membersOf(pen, false)
    expect(members.map((m) => [m.uid, m.name, m.level])).toEqual([['starter', 'Rex', 5], ['r1', 'Crab', 1]])
    expect(readTeam(['r1', 'gone', 'r1', 'starter'], members).map((m) => m.uid)).toEqual(['r1', 'starter'])
    expect(readTeam('x', members)).toEqual([])
    const dev = membersOf(null, true)
    expect(dev).toHaveLength(14)
    expect(dev[0]!.level).toBe(50)
    expect(readTeam(['dev:pet.ufo'], membersOf(null, false))).toEqual([])
  })
})
