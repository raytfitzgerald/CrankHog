import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Crew } from '@cloud/community'
import type { CrewRaceState } from './use-crew-race'
import { EMPTY_CREW_HOGBUCKS, type CrewHogbucks } from '@core/hogbucks/crew-pot'

const ME = '00000000-0000-0000-0000-00000000000a'
const DANA = '00000000-0000-0000-0000-00000000000b'
const RACE = '20000000-0000-0000-0000-000000000001'

const h = vi.hoisted(() => ({ book: true, finished: [] as unknown[][], published: [] as unknown[] }))
vi.mock('./use-crew-race', () => ({ bookShown: () => h.book, onScreen: () => true }))
vi.mock('../../../cloud/runtime', () => ({ useCloud: <T,>(pick: (s: { status: { signedIn: boolean } }) => T) => pick({ status: { signedIn: true } }) }))
vi.mock('../../../hogbucks/client', () => ({
  hogbucksCloud: {
    raceFinish: async (...a: unknown[]) => {
      h.finished.push(a)
      return { paid: 500, details: { raceId: RACE, name: 'Big Race', kind: 'road', seconds: 3540, distanceM: 40000, source: 'garmin', device: 'Edge 840' } }
    },
  },
}))
vi.mock('../../../community/client', () => ({ community: { publish: async (a: unknown[]) => void h.published.push(...a) } }))
vi.mock('../../../hogbucks/bets', () => ({ useBets: <T,>(pick: (s: { mine: null }) => T) => pick({ mine: null }), refreshBets: async () => false }))
vi.mock('../../../hogbucks/runtime', () => ({ refreshHogbucks: async () => undefined }))
vi.mock('../../../stores/settings', () => ({
  settingsStore: { getState: () => ({ community: { shareRides: true, shareSyncedRides: true, shareGarminRides: false, sharingPaused: false } }) },
}))
// the figures draw on a canvas happy-dom doesn't have
vi.mock('./LiveFigure', () => ({ LiveFigure: ({ title }: { title?: string }) => <span data-testid="figure">{title}</span> }))

const { CrewHogbucksPanel } = await import('./CrewHogbucks')

const crew = { id: '30000000-0000-0000-0000-000000000001', name: 'Hogs', owner: ME } as unknown as Crew
const people = new Map([
  [ME, 'Ann'],
  [DANA, 'Dana'],
])
const panel = (data: CrewHogbucks, race: CrewRaceState | null = null) =>
  render(<CrewHogbucksPanel crew={crew} me={ME} people={people} avatars={new Map()} data={{ data, reload: async () => undefined }} race={race} onPaid={() => undefined} />)

afterEach(() => {
  cleanup()
  h.book = true
  h.finished = []
  h.published = []
})

describe('a crew’s Hogbucks on Home', () => {
  it('crowns hog of the week, without the number, everywhere', () => {
    panel({ ...EMPTY_CREW_HOGBUCKS, hogWeek: { week: '2026-11-30', winners: [DANA] } })
    const card = screen.getByTestId('hog-of-the-week')
    expect(card.textContent).toContain('Dana had the most zone minutes in the crew')
    expect(card.textContent).not.toMatch(/\d+ zone/)
    expect(screen.getByTestId('crew-pot')).toBeTruthy()
    expect(screen.getByTestId('crew-bounties')).toBeTruthy()
  })

  it('leaves the pot and the bounties out where the book is left out (the iPhone)', () => {
    h.book = false
    panel(EMPTY_CREW_HOGBUCKS)
    expect(screen.getByTestId('hog-of-the-week')).toBeTruthy()
    expect(screen.queryByTestId('crew-pot')).toBeNull()
    expect(screen.queryByTestId('crew-bounties')).toBeNull()
  })

  it('lets only the captain buy from the pot, once it has enough', () => {
    panel({ ...EMPTY_CREW_HOGBUCKS, pot: 9_000, owned: ['crew-banner'] })
    const rows = screen.getAllByTestId('crew-upgrade')
    expect(rows[0]!.textContent).toContain('On the banner')
    expect(rows[1]!.textContent).toContain('Buy for 7,500')
  })

  it('asks the database for a race finish once the rider gave one, and puts the card on the feed', async () => {
    const race = { race: { id: RACE, startsAt: 1_000 }, entries: [{ userId: ME, result: { userId: ME, status: 'finished', seconds: 3540 } }] } as unknown as CrewRaceState
    panel(EMPTY_CREW_HOGBUCKS, race)
    await waitFor(() => expect(h.published).toHaveLength(1))
    // only from where the rider shares rides from: not Garmin here
    expect(h.finished[0]).toEqual([RACE, ['crankhog', 'intervals']])
    expect(h.published[0]).toMatchObject({ rideId: `race-${RACE}`, kind: 'race', movingS: 0, distanceM: 0, startedAt: 1_000 })
  })
})
