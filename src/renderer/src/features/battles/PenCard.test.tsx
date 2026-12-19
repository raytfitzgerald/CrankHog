import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Pen } from '@core/battles/catching'

// The pen drawn from a kept pen: the starter pick, a wild pet waiting, and one beaten waiting for a Hog ball.
const DAY = 86_400_000
let pen: Pen
const startFight = vi.fn(async () => null)
const keepPet = vi.fn(async (_id: string, _name: string, spendBall: (key: string) => Promise<boolean>) => spendBall('ball-x0000000'))
const chooseStarter = vi.fn(async () => undefined)
const buyItem = vi.fn(async () => undefined)
const useItem = vi.fn(async () => true)
vi.mock('../../battles/pen', () => ({
  HOG_BALL: 'hog-ball',
  usePen: () => pen,
  startFight: (...a: unknown[]) => startFight(...(a as [])),
  keepPet: (...a: [string, string, (k: string) => Promise<boolean>]) => keepPet(...a),
  chooseStarter: (...a: unknown[]) => chooseStarter(...(a as [])),
  letPetGo: vi.fn(),
  wildTurn: vi.fn(),
}))
vi.mock('../../hogbucks/shop', () => ({ buyItem: (...a: unknown[]) => buyItem(...(a as [])), useItem: (...a: unknown[]) => useItem(...(a as [])), tapKey: () => 'k' }))
vi.mock('../../hogbucks/store', () => ({ useHogbucks: <T,>(pick: (s: unknown) => T) => pick({ owned: [] }) }))

const { PenCard } = await import('./PenCard')
const team = ['pet.dragon', 'pet.ufo', 'pet.dog'].map((id) => ({ uid: id, id, name: id, kindName: id, type: 'climb' as const, level: 10, tired: false }))
const wild = (state: 'open' | 'won') => ({ rideId: `r-${state}`, kind: 'pet.goose', level: 14, atKm: 21.4, endsAt: Date.now() + DAY / 2, turns: [], team: [], state })

afterEach(cleanup)

describe('the pen', () => {
  it('offers the starter, then shows who followed you home', async () => {
    pen = { pets: [], encounters: [wild('open')], rides: [] }
    render(<PenCard team={team} bank={{}} />)
    expect(screen.getByText(/Pick your starter/)).toBeTruthy()
    await act(async () => {
      fireEvent.click(screen.getByText('Choose'))
    })
    expect(chooseStarter).toHaveBeenCalledWith('pet.pigeon', '')
    expect(screen.getByText('A wild The goose')).toBeTruthy()
    expect(screen.getByText(/came out at 21.4 km/)).toBeTruthy()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Fight' }))
    })
    expect(startFight).toHaveBeenCalledWith('r-open', team.map((m) => ({ id: m.id, level: 10 })))
  })

  it('keeps a beaten pet, buying a Hog ball when there is none', async () => {
    pen = { pets: [{ uid: 'starter', kind: 'pet.dog', name: 'Rex', look: 'plain', xp: 103, caughtAt: 1 }], encounters: [wild('won')], rides: [] }
    render(<PenCard team={team} bank={{}} />)
    expect(screen.queryByText(/Pick your starter/)).toBeNull()
    expect(screen.getByText('Rex')).toBeTruthy()
    await act(async () => {
      fireEvent.click(screen.getByTestId('keep-pet'))
    })
    expect(buyItem).toHaveBeenCalledWith('hog-ball', 'k')
    expect(useItem).toHaveBeenCalledWith('hog-ball', 'ball-x0000000')
  })
})
