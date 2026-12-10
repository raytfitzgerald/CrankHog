import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Art } from '@core/avatar/art'
import type { RacerSpot } from '@core/crew-race/racers'
import { resolveLook } from '@core/wardrobe'
import { CourseRacers, type CourseRacer } from './CourseRacers'

let reduced = false
vi.mock('../../../ui/use-reduced-motion', () => ({ useReducedMotion: () => reduced }))

const look = resolveLook({}, '#1e59cd')
const racers: CourseRacer[] = [
  { id: 'u1', name: 'You', look, lineS: 6 * 3600 },
  { id: 'u2', name: 'Priya', look, lineS: 5.5 * 3600 },
]
// the slower starts a quarter of the way round, the faster three quarters: one by each end of the poster
const place = vi.fn((s: number): RacerSpot => ({ x: s < 0.5 ? 2 : 478, y: 60, leg: 'run' }))

/** The course laid out 480 by 72 px from the page's corner (one CSS px to an art px), and the name 60 px wide. */
function layOut() {
  const course = screen.getByTestId('race-course')
  const canvas = course.querySelector('canvas')!
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 480, height: 72, right: 480, bottom: 72, x: 0, y: 0, toJSON: () => ({}) })
  Object.defineProperty(course, 'clientWidth', { value: 480, configurable: true })
  Object.defineProperty(screen.getByTestId('race-course-name'), 'offsetWidth', { value: 60, configurable: true })
  return course
}
const tag = () => screen.getByTestId('race-course-name')

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance'] })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  reduced = false
  place.mockClear()
})

describe('the crew out on the course', () => {
  it('names whoever the pointer is on, kept inside the poster at both ends, and nobody once it leaves', () => {
    render(<CourseRacers art={new Art(480, 72)} place={place} racers={racers} />)
    const course = layOut()
    expect(tag().hidden).toBe(true)
    // over the faster rider, three quarters round, by the right-hand end
    fireEvent.pointerMove(course, { clientX: 478, clientY: 54, pointerType: 'mouse' })
    expect(tag().hidden).toBe(false)
    expect(tag().textContent).toBe('Priya')
    expect(tag().style.left).toBe(`${480 - 60 - 2}px`)
    fireEvent.pointerMove(course, { clientX: 2, clientY: 54, pointerType: 'mouse' })
    expect(tag().textContent).toBe('You')
    expect(tag().style.left).toBe('2px')
    // between them, out of reach of both
    fireEvent.pointerMove(course, { clientX: 240, clientY: 54, pointerType: 'mouse' })
    expect(tag().hidden).toBe(true)
    fireEvent.pointerMove(course, { clientX: 478, clientY: 54, pointerType: 'mouse' })
    fireEvent.pointerLeave(course)
    expect(tag().hidden).toBe(true)
  })

  it('keeps a tapped name up for two seconds, and two more from a second tap', () => {
    render(<CourseRacers art={new Art(480, 72)} place={place} racers={racers} />)
    const course = layOut()
    fireEvent.click(course, { clientX: 478, clientY: 54 })
    expect(tag().textContent).toBe('Priya')
    vi.advanceTimersByTime(1500)
    fireEvent.click(course, { clientX: 478, clientY: 54 })
    vi.advanceTimersByTime(1500)
    expect(tag().hidden).toBe(false)
    vi.advanceTimersByTime(600)
    expect(tag().hidden).toBe(true)
  })

  it('goes round under way, and stands still under Reduce Motion', () => {
    render(<CourseRacers art={new Art(480, 72)} place={place} racers={racers} />)
    const first = place.mock.calls.length
    vi.advanceTimersByTime(2000)
    expect(place.mock.calls.length).toBeGreaterThan(first)
    cleanup()
    place.mockClear()
    reduced = true
    render(<CourseRacers art={new Art(480, 72)} place={place} racers={racers} />)
    // drawn once, where they start: evenly spaced, the faster further on
    expect(place.mock.calls.map(([s]) => s)).toEqual([0.25, 0.75])
    vi.advanceTimersByTime(2000)
    expect(place.mock.calls).toHaveLength(2)
  })
})
