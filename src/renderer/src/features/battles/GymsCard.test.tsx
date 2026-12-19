import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GYMS, type Gyms } from '@core/battles/gyms'

// The gyms drawn from kept badges: the first open, the next locked, and walking in with the team.
let gyms: Gyms
const walkIn = vi.fn(async () => undefined)
vi.mock('../../battles/gyms', () => ({ useGyms: () => gyms, walkIn: (...a: unknown[]) => walkIn(...(a as [])), walkOut: vi.fn(), gymTurn: vi.fn() }))
const { GymsCard } = await import('./GymsCard')
const team = ['pet.crab', 'pet.dog', 'pet.pigeon'].map((id) => ({ uid: id, id, name: id, kindName: id, type: 'climb' as const, level: 8, tired: false }))

afterEach(cleanup)

describe('the gyms', () => {
  it('opens them in order and walks in with the team', async () => {
    gyms = { badges: { [GYMS[0]!.id]: 1 }, run: null }
    render(<GymsCard team={team} bank={{}} />)
    expect(screen.getByText(/1 of 8 badges/)).toBeTruthy()
    const buttons = screen.getAllByRole('button') as HTMLButtonElement[]
    expect(buttons[0]!.textContent).toBe('Fight again')
    expect(buttons[1]!.disabled).toBe(false)
    expect(buttons[2]!.disabled).toBe(true)
    await act(async () => {
      fireEvent.click(buttons[1]!)
    })
    expect(walkIn).toHaveBeenCalledWith(GYMS[1]!.id, team.map((m) => ({ id: m.id, level: 8 })))
  })

  it('shows the fight with the leader', () => {
    gyms = { badges: {}, run: { gymId: GYMS[0]!.id, team: team.map((m) => ({ id: m.id, level: 8 })), turns: [] } }
    render(<GymsCard team={team} bank={{}} />)
    expect(screen.getByTestId('gym-fight').textContent).toMatch(/Nell, The farm yard\. Round 1/)
    expect(screen.getByText(/Everyone starts here/)).toBeTruthy()
  })
})
