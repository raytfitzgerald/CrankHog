import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CrewRace } from '@cloud/crew-race'
import { EMPTY_INFO } from '@core/crew-race/info'
import { JoinRaceNudge } from './JoinRaceNudge'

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

afterEach(cleanup)

describe('the call-out into the race', () => {
  it('names the race and takes them to the join box', () => {
    const onJoin = vi.fn()
    render(<JoinRaceNudge race={race} onJoin={onJoin} />)
    const nudge = screen.getByTestId('race-join-nudge')
    expect(nudge.textContent).toContain('You’re in the crew, not the race yet')
    expect(nudge.textContent).toContain('Athletic Brewing IRONMAN Lake Placid')
    fireEvent.click(screen.getByTestId('race-join-nudge-button'))
    expect(onJoin).toHaveBeenCalledTimes(1)
  })
})
