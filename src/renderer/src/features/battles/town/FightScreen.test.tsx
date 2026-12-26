import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { startMatch, playTurns } from '@core/battles/match'

// A fight that just ended holds still until its last round has played out in the arena (Ray, 25 December 2026: a wild
// win used to jump off the fight before the winning move showed), then says how it ended with the way on.
let played: ((rounds: number) => void) | undefined
vi.mock('../arena/BattleArena', () => ({
  BattleArena: (p: { onPlayed?: (rounds: number) => void }) => {
    played = p.onPlayed
    return <div data-testid="arena" />
  },
}))
const { FightScreen } = await import('./FightScreen')

afterEach(cleanup)

const team = [
  { id: 'pet.dragon', level: 50 },
  { id: 'pet.ufo', level: 50 },
  { id: 'pet.dog', level: 50 },
]
const start = startMatch({ a: team, b: team, ranked: false })
const r = playTurns(start, { kind: 'rest' }, { kind: 'rest' })

describe('the end of a fight', () => {
  it('waits for the last round to play before saying it is over', () => {
    const next = vi.fn()
    render(
      <FightScreen bout={r.bout} logs={[r.log]} side="a" them="The wild" bank={{}} over="The wild Dragon is worn out." run={[{ label: 'Next', run: next }]} />,
    )
    expect(screen.queryByText('The wild Dragon is worn out.')).toBeNull()
    expect(screen.queryByText('Next')).toBeNull()
    act(() => played?.(1))
    expect(screen.getByText('The wild Dragon is worn out.')).toBeTruthy()
    act(() => screen.getByText('Next').click())
    expect(next).toHaveBeenCalled()
  })

  it('throws a Hog ball with the chance shown, holds the fight while it wobbles, then says how it went', async () => {
    vi.useFakeTimers()
    const after = vi.fn()
    const fresh = startMatch({ a: team, b: team, ranked: false })
    render(
      <FightScreen
        bout={fresh}
        logs={[]}
        side="a"
        them="The wild"
        bank={{}}
        onTurn={() => undefined}
        run={[{ label: 'Run away', run: () => undefined }]}
        ball={{ have: 2, chance: 0.64, words: 'About even', throw: async () => true, after }}
      />,
    )
    act(() => screen.getByText('BALL').click())
    expect(screen.getByRole('meter', { name: 'Chance it holds' }).getAttribute('aria-valuenow')).toBe('64')
    await act(async () => screen.getByText('Throw it').click())
    expect(screen.getByText('You throw a Hog ball…')).toBeTruthy()
    await act(async () => vi.advanceTimersByTimeAsync(450 + 3 * 650))
    expect(screen.getByText(/Gotcha/)).toBeTruthy()
    expect(after).not.toHaveBeenCalled()
    await act(async () => vi.advanceTimersByTimeAsync(1300))
    expect(after).toHaveBeenCalledWith(true)
    vi.useRealTimers()
  })

  it('calls the rider’s own Hoggeymon by their names', () => {
    const fresh = startMatch({ a: team, b: team, ranked: false })
    render(
      <FightScreen
        bout={fresh}
        logs={[]}
        side="a"
        them="The wild"
        bank={{}}
        names={[{ id: 'pet.dragon', name: 'Zippy' }, { id: 'pet.ufo' }, { id: 'pet.dog' }]}
        onTurn={() => undefined}
        run={[{ label: 'Run away', run: () => undefined }]}
      />,
    )
    expect(screen.getByText('What will Zippy do?')).toBeTruthy()
  })

  it('names by place: two of a kind keep their own names, and a name from another kind is never lent', () => {
    const crabs = [
      { id: 'pet.crab', level: 20 },
      { id: 'pet.crab', level: 20 },
      { id: 'pet.dog', level: 20 },
    ]
    const fresh = startMatch({ a: crabs, b: team, ranked: false })
    const { unmount } = render(
      <FightScreen
        bout={fresh}
        logs={[]}
        side="a"
        them="The wild"
        bank={{}}
        names={[{ id: 'pet.crab' }, { id: 'pet.crab', name: 'Zap' }, { id: 'pet.dog' }]}
        onTurn={() => undefined}
        run={[{ label: 'Run away', run: () => undefined }]}
      />,
    )
    expect(screen.queryByText('What will Zap do?')).toBeNull()
    unmount()
    // the team changed since: the name in that place is a dog's, and the crab there keeps its kind's name
    render(
      <FightScreen
        bout={fresh}
        logs={[]}
        side="a"
        them="The wild"
        bank={{}}
        names={[{ id: 'pet.dog', name: 'Rex' }]}
        onTurn={() => undefined}
        run={[{ label: 'Run away', run: () => undefined }]}
      />,
    )
    expect(screen.queryByText('What will Rex do?')).toBeNull()
  })
})

describe('a fight against another rider', () => {
  const fresh = startMatch({ a: team, b: team, ranked: false })
  const run = [{ label: 'Back to town', run: () => undefined }]

  it('shows the time left on the turn, and warns near the end that a missed turn loses the bout', () => {
    const { unmount } = render(<FightScreen bout={fresh} logs={[]} side="a" them="Sam" bank={{}} onTurn={() => undefined} dueAt={Date.now() + 42_000} run={run} />)
    expect(screen.getByTestId('turn-clock').textContent).toMatch(/^0:4[12] to pick$/)
    unmount()
    render(<FightScreen bout={fresh} logs={[]} side="a" them="Sam" bank={{}} onTurn={() => undefined} dueAt={Date.now() + 12_000} run={run} />)
    expect(screen.getByTestId('turn-clock').textContent).toContain('or the bout is lost')
    cleanup()
    render(<FightScreen bout={fresh} logs={[]} side="a" them="Sam" bank={{}} status="Waiting on Sam." dueAt={Date.now() + 42_000} run={run} />)
    expect(screen.getByTestId('turn-clock').textContent).toMatch(/^Sam has 0:4[12] to pick$/)
  })

  it('closes the moves once a move is picked, and over the end of the fight', () => {
    const { rerender } = render(<FightScreen bout={fresh} logs={[]} side="a" them="Sam" bank={{}} onTurn={() => undefined} run={run} />)
    act(() => screen.getByText('FIGHT').click())
    expect(screen.getByRole('menu', { name: 'Moves' })).toBeTruthy()
    rerender(<FightScreen bout={fresh} logs={[]} side="a" them="Sam" bank={{}} status="Waiting on Sam." run={run} />)
    expect(screen.queryByRole('menu', { name: 'Moves' })).toBeNull()
  })
})

describe('the rider’s own names when the team has changed', () => {
  it('falls back on the name of the one Hoggeymon of that kind the rider has', () => {
    const fresh = startMatch({ a: team, b: team, ranked: false })
    render(
      <FightScreen
        bout={fresh}
        logs={[]}
        side="a"
        them="Sam"
        bank={{}}
        names={[{ id: 'pet.goose' }, { id: 'pet.ufo' }, { id: 'pet.dog' }]}
        byKind={{ 'pet.dragon': 'Zippy' }}
        onTurn={() => undefined}
        run={[{ label: 'Back to town', run: () => undefined }]}
      />,
    )
    expect(screen.getByText('What will Zippy do?')).toBeTruthy()
  })
})
