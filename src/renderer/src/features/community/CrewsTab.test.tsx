import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Crew } from '@cloud/community'

const navigate = vi.fn()
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigate,
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}))
const crews = vi.fn<() => Promise<Crew[]>>()
const answerCrew = vi.fn<(id: string, accept: boolean) => Promise<void>>(async () => undefined)
vi.mock('../../community/client', () => ({ community: { crews: () => crews(), answerCrew: (id: string, accept: boolean) => answerCrew(id, accept) } }))
vi.mock('../../community/runtime', () => ({ refreshCommunity: async () => undefined }))
vi.mock('../../community/crew-join', () => ({ pendingJoinCode: () => null, forgetJoinCode: () => undefined }))
vi.mock('../../community/safety', () => ({ openReport: () => undefined }))

const { CrewsTab } = await import('./CrewsTab')

const crew = (myStatus: Crew['myStatus']): Crew => ({ id: 'c1', name: 'Dallas 70.3 Crankers', owner: 'ray', journeyCourse: null, journeyStartedAt: null, myStatus, members: 2, invitedBy: 'Ray' })

afterEach(() => {
  cleanup()
  navigate.mockClear()
  crews.mockReset()
  answerCrew.mockClear()
})

describe('answering a crew’s ask', () => {
  it('opens the crew’s page once the rider is in, where its race asks them in too', async () => {
    crews.mockResolvedValueOnce([crew('invited')]).mockResolvedValueOnce([crew('member')])
    render(<CrewsTab />)
    fireEvent.click(within(await screen.findByTestId('crew-invite')).getByRole('button', { name: 'Join' }))
    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: '/community/crew/$crewId', params: { crewId: 'c1' } }))
    expect(answerCrew).toHaveBeenCalledWith('c1', true)
  })

  it('says nothing went wrong when the answer went through but the list didn’t reload, and opens the crew', async () => {
    crews.mockResolvedValueOnce([crew('invited')]).mockRejectedValueOnce(new Error('Failed to fetch'))
    render(<CrewsTab />)
    fireEvent.click(within(await screen.findByTestId('crew-invite')).getByRole('button', { name: 'Join' }))
    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: '/community/crew/$crewId', params: { crewId: 'c1' } }))
    expect(screen.queryByText('Failed to fetch')).toBeNull()
  })

  it('says so when the answer itself fails, and stays', async () => {
    crews.mockResolvedValueOnce([crew('invited')])
    answerCrew.mockRejectedValueOnce(new Error('That ask isn’t there any more.'))
    render(<CrewsTab />)
    fireEvent.click(within(await screen.findByTestId('crew-invite')).getByRole('button', { name: 'Join' }))
    expect(await screen.findByText('That ask isn’t there any more.')).toBeTruthy()
    expect(navigate).not.toHaveBeenCalled()
  })

  it('stays on the list when the ask was taken back meanwhile (no error, but not in)', async () => {
    crews.mockResolvedValueOnce([crew('invited')]).mockResolvedValueOnce([])
    render(<CrewsTab />)
    fireEvent.click(within(await screen.findByTestId('crew-invite')).getByRole('button', { name: 'Join' }))
    await waitFor(() => expect(crews).toHaveBeenCalledTimes(2))
    expect(navigate).not.toHaveBeenCalled()
  })
})
