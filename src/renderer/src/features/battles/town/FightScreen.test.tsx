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
})
