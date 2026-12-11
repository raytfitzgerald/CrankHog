import { useEffect, useState } from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { WrappedRides, WrappedSummary } from '@core/community/wrapped'
import { WrappedHomeCard } from './WrappedHomeCard'
import { WrappedPage } from './WrappedPage'

// Dexie's live query wants IndexedDB; here the data is a stub, so a plain effect will do
vi.mock('dexie-react-hooks', () => ({
  useLiveQuery: <T,>(query: () => Promise<T> | T, deps: unknown[]) => {
    const [value, setValue] = useState<T>()
    useEffect(() => {
      let live = true
      void Promise.resolve(query()).then((v) => live && setValue(v))
      return () => {
        live = false
      }
    }, deps) // eslint-disable-line react-hooks/exhaustive-deps
    return value
  },
}))
vi.mock('@tanstack/react-router', () => ({
  useSearch: () => ({ year: 2026 }),
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}))

const year = (rides: number, distanceM: number): WrappedSummary =>
  ({ year: 2026, rides, distanceM, climbM: 0, movingS: 180_000, kj: 0, topMonth: null, longest: null, biggestClimb: null, bestPower: [], ftp: { from: null, to: null }, streakDays: 0, favouriteDay: null, favouriteHour: null, journeysFinished: [], awards: 0, coach: null, otherSports: { run: 0, swim: 0, other: 0 } }) as WrappedSummary

// 13 rides in all (4 of them outdoors, from intervals.icu), 9 ridden in CrankHog
let outdoors = true
const thirteenAndNine = async (_y: number, _a = 0, opts: { rides?: WrappedRides } = {}) => (opts.rides === 'crankhog' || !outdoors ? year(9, 200_000) : year(13, 381_000))
const loadWrapped = vi.fn(thirteenAndNine)
vi.mock('../../community/wrapped-data', () => ({
  loadWrapped: (y: number, a?: number, o?: { rides?: WrappedRides }) => loadWrapped(y, a, o),
  awardsEarnedIn: async () => 0,
  wrappedYear: () => 2026,
}))

afterEach(() => {
  cleanup()
  localStorage.clear()
  outdoors = true
  loadWrapped.mockImplementation(thirteenAndNine)
})

describe('the year in review on Home and its own page', () => {
  it('counts outdoor rides by default, and flips to CrankHog’s only on the page', async () => {
    render(<WrappedPage />)
    await waitFor(() => expect(screen.getByText('Rides')).toBeTruthy())
    expect(screen.getByText('13')).toBeTruthy()
    fireEvent.click(screen.getByRole('radio', { name: /CrankHog only/ }))
    expect(screen.getByText('9')).toBeTruthy()
  })

  it('has Home’s card count what the page was last set to', async () => {
    const card = render(<WrappedHomeCard />)
    await waitFor(() => expect(screen.getByTestId('wrapped-home-card')).toBeTruthy())
    expect(loadWrapped).toHaveBeenLastCalledWith(2026, 0, { rides: 'all' })
    card.unmount()

    const page = render(<WrappedPage />)
    await waitFor(() => expect(screen.getByRole('radio', { name: /CrankHog only/ })).toBeTruthy())
    fireEvent.click(screen.getByRole('radio', { name: /CrankHog only/ }))
    page.unmount()

    render(<WrappedHomeCard />)
    await waitFor(() => expect(screen.getByTestId('wrapped-home-card')).toBeTruthy())
    expect(loadWrapped).toHaveBeenLastCalledWith(2026, 0, { rides: 'crankhog' })
  })

  it('keeps Home’s card, and the way back to the switch, on CrankHog only over a year of rides done elsewhere', async () => {
    localStorage.setItem('freegaz.web.wrapped.rides', 'crankhog')
    loadWrapped.mockImplementation(async (_y: number, _a = 0, opts: { rides?: WrappedRides } = {}) => (opts.rides === 'crankhog' ? year(0, 0) : year(4, 300_000)))
    render(<WrappedHomeCard />)
    await waitFor(() => expect(screen.getByTestId('wrapped-home-card')).toBeTruthy())
    expect(screen.getByTestId('wrapped-home-card').textContent).toMatch(/Distance0\b/)
  })

  it('has no switch when every ride was ridden in CrankHog', async () => {
    outdoors = false
    render(<WrappedPage />)
    await waitFor(() => expect(screen.getByText('9')).toBeTruthy())
    expect(screen.queryByRole('radio')).toBeNull()
  })
})
