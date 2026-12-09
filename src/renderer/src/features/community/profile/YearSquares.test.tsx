import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { SPORT_BIT } from '@core/community/profile-card'
import { YearSquares } from './sections'

// a week from Monday 30 November: a run, a swim, nothing, a run, other, nothing, a run, then a ride on Tuesday 8th
const load = [30, 25, 0, 35, 20, 0, 40, 10, 45, 0]
const sports = [SPORT_BIT.run, SPORT_BIT.swim, 0, SPORT_BIT.run, SPORT_BIT.other, 0, SPORT_BIT.run, SPORT_BIT.run, SPORT_BIT.ride, 0]

describe('YearSquares', () => {
  afterEach(cleanup)

  it('says which days were rides and which were other sports', () => {
    const { container } = render(<YearSquares year={{ from: '2026-11-30', load, sports }} />)
    expect(screen.getByText('1 day with a ride and 6 days of other sports in the last year')).toBeTruthy()
    expect(screen.getByTestId('year-key').textContent).toContain('Other sports')
    const titles = [...container.querySelectorAll('rect title')].map((t) => t.textContent)
    expect(titles[8]).toMatch(/: ride, 45 TSS$/)
    expect(titles[0]).toMatch(/: run, 30 TSS$/)
    expect(titles[2]).toMatch(/: rest$/)
    const fills = [...container.querySelectorAll('rect')].map((r) => (r as SVGRectElement).style.fill)
    expect(fills[8]).toBe('var(--color-power)')
    expect(fills[0]).toBe('var(--color-cadence)')
  })

  it('on a card from 1.8.0, says the squares are every sport', () => {
    render(<YearSquares year={{ from: '2026-11-30', load }} />)
    expect(screen.getByText('7 days with training in the last year, rides and other sports')).toBeTruthy()
    expect(screen.queryByTestId('year-key')).toBeNull()
  })
})
