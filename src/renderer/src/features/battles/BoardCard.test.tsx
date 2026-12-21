import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EMPTY_PEN } from '@core/battles/catching'
import { NO_GYMS } from '@core/battles/gyms'

// The boards drawn from the database's rows, after this rider's card goes up.
const saveCard = vi.fn(async () => undefined)
const rows = [
  { userId: 'me', rating: 1216, ranked: 1, wins: 1, losses: 1, topPet: 'pet.dog', badges: 3, caught: 2, kinds: 2 },
  { userId: 'sam', rating: 1184, ranked: 1, wins: 4, losses: 1, topPet: 'pet.ufo', badges: 1, caught: 9, kinds: 5 },
]
vi.mock('../../battles/bouts', () => ({ petBouts: { saveCard: (...a: unknown[]) => saveCard(...(a as [])), board: async () => rows } }))
vi.mock('../../battles/pen', () => ({ usePen: () => EMPTY_PEN }))
vi.mock('../../battles/gyms', () => ({ useGyms: () => NO_GYMS }))
const { BoardCard } = await import('./BoardCard')

afterEach(cleanup)

describe('the boards', () => {
  it('puts the card up, then ranks you and your friends', async () => {
    await act(async () => {
      render(<BoardCard me="me" nameOf={(id) => (id === 'sam' ? 'Sam' : 'A friend')} />)
    })
    expect(saveCard).toHaveBeenCalledWith({ badges: 0, caught: 0, kinds: 0 })
    const lines = () => screen.getAllByRole('listitem').map((l) => l.textContent)
    expect(lines()[0]).toMatch(/You.*1216/)
    fireEvent.click(screen.getByRole('radio', { name: 'Wins' }))
    expect(lines()[0]).toMatch(/Sam · brings UFO.*4 won/)
  })
})
