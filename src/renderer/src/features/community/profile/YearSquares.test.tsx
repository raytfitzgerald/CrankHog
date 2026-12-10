import { cleanup, fireEvent, render, screen } from '@testing-library/react'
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
    const fills = [...container.querySelectorAll('rect')].map((r) => (r as SVGRectElement).style.fill)
    expect(fills[8]).toBe('var(--color-power)')
    expect(fills[0]).toBe('var(--color-cadence)')
  })

  it('says on hover what a day was, for how long and how hard', () => {
    const minutes = [30, 40, 0, 35, 25, 0, 45, 20, 95, 0]
    const { container } = render(<YearSquares year={{ from: '2026-11-30', load, sports, minutes }} />)
    const hover = (i: number) => {
      fireEvent.pointerEnter(container.querySelector(`rect[data-day="${i}"]`)!, { pointerType: 'mouse' })
      return screen.getByTestId('year-day').textContent
    }
    expect(hover(8)).toBe('Tue, Dec 8Ride · 1h 35m · 45 TSS')
    expect(hover(0)).toBe('Mon, Nov 30Run · 30m · 30 TSS')
    expect(hover(2)).toBe('Wed, Dec 2Rest day')
    // a card from before the minutes says the rest
    cleanup()
    const older = render(<YearSquares year={{ from: '2026-11-30', load, sports }} />)
    fireEvent.pointerEnter(older.container.querySelector('rect[data-day="8"]')!, { pointerType: 'mouse' })
    expect(screen.getByTestId('year-day').textContent).toBe('Tue, Dec 8Ride · 45 TSS')
  })

  it('on a touch screen, a tap says what the nearest day was, until a tap elsewhere', () => {
    const { container } = render(
      <div>
        <YearSquares year={{ from: '2026-11-30', load, sports }} />
        <button type="button">elsewhere</button>
      </div>,
    )
    const svg = container.querySelector('svg')!
    // two columns of 7 days (10 days), 13 px a step: the svg's box in jsdom is set by hand
    svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 26, height: 91, right: 26, bottom: 91, x: 0, y: 0, toJSON: () => ({}) })
    // a finger a little off Tuesday 8th's square (the second column, second row)
    fireEvent.pointerUp(svg, { pointerType: 'touch', clientX: 20, clientY: 18 })
    expect(screen.getByTestId('year-day').textContent).toBe('Tue, Dec 8Ride · 45 TSS')
    // the finger lifting off the card doesn't clear it; a tap elsewhere does
    fireEvent.pointerLeave(container.querySelector('.relative')!, { pointerType: 'touch' })
    expect(screen.queryByTestId('year-day')).not.toBeNull()
    fireEvent.pointerDown(screen.getByText('elsewhere'))
    expect(screen.queryByTestId('year-day')).toBeNull()
  })

  it('on a card from 1.8.0, says the squares are every sport', () => {
    render(<YearSquares year={{ from: '2026-11-30', load }} />)
    expect(screen.getByText('7 days with training in the last year, rides and other sports')).toBeTruthy()
    expect(screen.queryByTestId('year-key')).toBeNull()
  })
})
