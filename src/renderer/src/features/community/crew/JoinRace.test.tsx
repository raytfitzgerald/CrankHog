import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CrewRace } from '@cloud/crew-race'
import { EMPTY_INFO } from '@core/crew-race/info'
import { JoinRace } from './RaceTab'

const race: CrewRace = {
  id: 'r1',
  crewId: 'c1',
  name: 'Athletic Brewing IRONMAN Lake Placid',
  raceOn: '2027-07-25',
  startsAt: Date.parse('2027-07-25T10:18:00Z'),
  kind: 'tri-full',
  bunch: false,
  info: EMPTY_INFO,
  bikeCourse: null,
  runCourse: null,
  swimCourse: null,
  bookie: null,
  bookieStatus: null,
  bookieName: null,
  setBy: null,
  updatedAt: 0,
  basisAt: null,
  betsTaken: false,
}

const scroll = vi.fn()
beforeEach(() => {
  scroll.mockClear()
  Element.prototype.scrollIntoView = scroll
})
afterEach(() => {
  cleanup()
  delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView
})

describe('the join box, asked for from the call-out', () => {
  it('comes into view with the focus on it straight after the press, once', () => {
    const onAsked = vi.fn()
    render(<JoinRace race={race} me="jax" onJoined={() => {}} askedAt={Date.now()} onAsked={onAsked} />)
    expect(scroll).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(screen.getByTestId('race-join'))
    expect(onAsked).toHaveBeenCalledTimes(1)
  })

  it('never jumps the page for a press long gone (the box turned up later), but clears it', () => {
    const onAsked = vi.fn()
    render(<JoinRace race={race} me="jax" onJoined={() => {}} askedAt={Date.now() - 60_000} onAsked={onAsked} />)
    expect(scroll).not.toHaveBeenCalled()
    expect(document.activeElement).not.toBe(screen.getByTestId('race-join'))
    expect(onAsked).toHaveBeenCalledTimes(1)
  })

  it('stays put when nobody asked, and is a named group for a screen reader', () => {
    const onAsked = vi.fn()
    render(<JoinRace race={race} me="jax" onJoined={() => {}} onAsked={onAsked} />)
    expect(scroll).not.toHaveBeenCalled()
    expect(onAsked).not.toHaveBeenCalled()
    expect(screen.getByRole('group', { name: 'Join the race' })).toBeTruthy()
  })

  it('doesn’t throw where the browser has no scrollIntoView (jsdom)', () => {
    delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView
    expect(() => render(<JoinRace race={race} me="jax" onJoined={() => {}} askedAt={Date.now()} />)).not.toThrow()
  })
})
