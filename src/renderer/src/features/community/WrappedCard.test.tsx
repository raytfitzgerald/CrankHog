import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { WrappedSummary } from '@core/community/wrapped'
import { WrappedCard } from './WrappedCard'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const year = { year: 2026, rides: 0 } as WrappedSummary

describe('the year in review’s heading', () => {
  it('says "Your 2026" on your own profile, not "You’s"', () => {
    render(<WrappedCard summary={year} name="Ray" mine />)
    expect(screen.getByRole('heading').textContent).toBe('Your 2026')
  })

  it('names a friend', () => {
    render(<WrappedCard summary={year} name="Ada" />)
    expect(screen.getByRole('heading').textContent).toBe('Ada’s 2026')
  })
})

describe('the year in review’s rides', () => {
  const full = (rides: number, distanceM: number): WrappedSummary =>
    ({ year: 2026, rides, distanceM, climbM: 0, movingS: 180_000, kj: 0, topMonth: null, longest: null, biggestClimb: null, bestPower: [], ftp: { from: null, to: null }, streakDays: 0, favouriteDay: null, favouriteHour: null, journeysFinished: [], awards: 0, coach: null, otherSports: { run: 0, swim: 0, other: 0 } }) as WrappedSummary

  it('counts every ride, and flips to CrankHog’s only, remembered on this device', () => {
    const r = render(<WrappedCard summary={full(13, 381_000)} own={full(9, 200_000)} name="Ray" mine />)
    expect(screen.getByText('13')).toBeTruthy()
    fireEvent.click(screen.getByRole('radio', { name: /CrankHog only/ }))
    expect(screen.getByText('9')).toBeTruthy()
    r.unmount()
    render(<WrappedCard summary={full(13, 381_000)} own={full(9, 200_000)} name="Ray" mine />)
    expect(screen.getByText('9')).toBeTruthy()
  })

  it('has no switch when every ride was ridden in CrankHog', () => {
    render(<WrappedCard summary={full(13, 381_000)} name="Ada" />)
    expect(screen.queryByRole('radio')).toBeNull()
  })
})
