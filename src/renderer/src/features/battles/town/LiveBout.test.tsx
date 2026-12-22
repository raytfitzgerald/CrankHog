import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { readBoutRows } from '@core/battles/match'
import { moveById } from '@core/battles/moves'

// A live bout on the bike, round 1: pick a move, ride it, and the turn goes with how it was ridden.
const row = readBoutRows([
  {
    id: 'live',
    status: 'on',
    a: 'me',
    b: 'sam',
    ranked: false,
    turn_s: 210,
    round: 1,
    due_at: new Date(Date.now() + 210_000).toISOString(),
    winner: null,
    ended: null,
    rounds: [],
    mine: null,
    theirs_in: false,
    a_team: [{ id: 'pet.dog', level: 30 }, { id: 'pet.crab', level: 30 }, { id: 'pet.pigeon', level: 30 }],
    b_team: [{ id: 'pet.crab', level: 30 }, { id: 'pet.dog', level: 30 }, { id: 'pet.pigeon', level: 30 }],
  },
])[0]!
const turn = vi.fn(async (..._a: unknown[]) => undefined)
const watts = 400
vi.mock('../../../db/athlete-repo', () => ({ athleteSnapshot: async () => ({ ftpW: 250, weightKg: 75, maxHr: 190 }) }))
const targets: unknown[] = []
vi.mock('../../../battles/live-ride', () => ({
  holdBoutRide: (_n: string, started: (d: boolean) => void) => {
    started(true)
    return () => undefined
  },
  setBoutTarget: (t: unknown) => targets.push(t),
  finishBoutRide: async () => undefined,
}))
vi.mock('../../../battles/bouts', () => ({ petBouts: { turn: (...a: unknown[]) => turn(...a) } }))
vi.mock('../../../stores/live', () => ({
  liveStore: { getState: () => ({ power: watts, cadence: 95, hr: 150, trainer: { mode: 'resistance' } }) },
  useLive: <T,>(pick: (f: { power: number }) => T) => pick({ power: watts }),
}))
vi.mock('./../arena/BattleArena', () => ({ BattleArena: () => null }))

const { LiveBout } = await import('./LiveBout')
afterEach(cleanup)

describe('a live bout on the bike', () => {
  it('picks, rides, and sends the move with its Clean', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
    const run = async (f: () => Promise<unknown>) => void (await f())
    render(<LiveBout row={row} me="me" them="Sam" onClose={() => undefined} run={run} />)
    await act(async () => {
      await Promise.resolve()
    })
    expect(screen.getByText(/Pick a move/)).toBeTruthy()
    const snap = moveById('snap')!
    fireEvent.click(screen.getByText(snap.name))
    await act(async () => {
      vi.advanceTimersByTime(500)
    })
    expect(screen.getByText(/s left/)).toBeTruthy()
    for (let i = 0; i < 40; i++) {
      await act(async () => {
        vi.advanceTimersByTime(250)
      })
    }
    vi.useRealTimers()
    expect(turn).toHaveBeenCalledTimes(1)
    const sent = turn.mock.calls[0]![2] as { kind: string; moveId: string; clean: number }
    expect(sent).toMatchObject({ kind: 'move', moveId: 'snap' })
    expect(sent.clean).toBeGreaterThan(1)
    // the trainer was told to hold the move's watts, and easy after
    expect(targets.some((t) => (t as { mode?: string } | null)?.mode === 'erg')).toBe(true)
  })
})
