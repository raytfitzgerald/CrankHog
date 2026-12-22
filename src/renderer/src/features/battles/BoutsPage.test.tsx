import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { readBoutRows } from '@core/battles/match'

// The bouts page drawn from a bout list: a challenge waiting, and a bout on with my turn to take.
const base = {
  a: 'me', b: 'sam', ranked: false, turn_s: 60, round: 1, due_at: new Date(Date.now() + 60_000).toISOString(), winner: null, ended: null, rounds: [], mine: null, theirs_in: true,
  a_team: [{ id: 'pet.dragon', level: 50 }, { id: 'pet.ufo', level: 50 }, { id: 'pet.dog', level: 50 }],
  b_team: [{ id: 'pet.ghost', level: 50 }, { id: 'pet.crab', level: 50 }, { id: 'pet.goose', level: 50 }],
}
const rows = readBoutRows([
  { ...base, id: 'on', status: 'on' },
  { ...base, id: 'asked', a: 'sam', b: 'me', b_team: null, status: 'asked' },
])
const turn = vi.fn(async () => undefined)
const resign = vi.fn(async (_id: string) => undefined)
vi.mock('../../cloud/runtime', () => ({ useCloud: <T,>(pick: (s: { status: { signedIn: boolean } }) => T) => pick({ status: { signedIn: true } }) }))
vi.mock('../../community/runtime', () => ({
  useCommunity: <T,>(pick: (s: unknown) => T) => pick({ profile: { userId: 'me' }, friends: [{ userId: 'sam', name: 'Sam', direction: 'friend' }] }),
}))
const team = ['pet.dragon', 'pet.ufo', 'pet.dog'].map((id) => ({ uid: id, id, name: id, kindName: id, type: 'climb', level: 50, tired: false }))
vi.mock('../../battles/team', () => ({ useTeam: () => ({ members: team, team }), setTeam: vi.fn(), picksOf: (t: typeof team) => t.map((m) => ({ id: m.id, level: m.level })) }))
vi.mock('./town/LiveBout', () => ({ LiveBout: () => null }))
vi.mock('./PenCard', () => ({ PenCard: () => null }))
vi.mock('./GymsCard', () => ({ GymsCard: () => null }))
vi.mock('./BoardCard', () => ({ BoardCard: () => null }))
vi.mock('@tanstack/react-router', () => ({ useSearch: () => ({}), Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a> }))
vi.mock('../../battles/bank', () => ({ useCharges: () => ({ root: 1 }) }))
vi.mock('../../battles/bouts', () => ({
  useBouts: () => ({ rows, error: null, refresh: async () => undefined }),
  petBouts: { ask: vi.fn(), answer: vi.fn(), resign: (id: string) => resign(id), cancel: vi.fn() },
  takeTurn: (...a: unknown[]) => turn(...(a as [])),
}))

const { BoutsPage } = await import('./BoutsPage')

afterEach(cleanup)

describe('the pet bouts page', () => {
  it('lists bouts, opens one, and takes a turn with a banked charge', async () => {
    render(<BoutsPage />)
    expect(screen.getByText(/round 1, your turn/)).toBeTruthy()
    expect(screen.getByText(/wants a bout/)).toBeTruthy()
    fireEvent.click(screen.getAllByText('Open')[0]!)
    expect(screen.getByTestId('pet-bout').textContent).toMatch(/Sam has gone/)
    const root = screen.getByRole('button', { name: /^Root/ })
    expect((root as HTMLButtonElement).disabled).toBe(false)
    expect((screen.getByRole('button', { name: /^Dig in/ }) as HTMLButtonElement).disabled).toBe(true)
    await act(async () => {
      fireEvent.click(root)
    })
    expect(turn).toHaveBeenCalledWith(rows[0], { kind: 'move', moveId: 'root' })
    // giving up asks first
    fireEvent.click(screen.getByRole('button', { name: 'Give up' }))
    expect(resign).not.toHaveBeenCalled()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Give up' }))
    })
    expect(resign).toHaveBeenCalledWith('on')
  })
})
