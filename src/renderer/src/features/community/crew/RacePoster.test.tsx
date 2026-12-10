import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CrewRace } from '@cloud/crew-race'
import { EMPTY_INFO } from '@core/crew-race/info'
import { Briefing, RacePoster } from './RacePoster'

const openUrl = vi.fn<(url: string) => Promise<void>>(async () => undefined)
let native = false
vi.mock('../../../platform/native', () => ({ isNative: () => native, openUrl: (url: string) => openUrl(url) }))

const race = (info: Partial<CrewRace['info']>): CrewRace => ({
  id: 'r1',
  crewId: 'c1',
  name: 'Hogback 70.3',
  raceOn: '2027-03-14',
  startsAt: Date.parse('2027-03-14T12:30:00Z'),
  kind: 'road',
  bunch: false,
  info: { ...EMPTY_INFO, ...info },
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
})

afterEach(() => {
  cleanup()
  native = false
  openUrl.mockClear()
  localStorage.clear()
})

describe('the race poster', () => {
  it('links to the race’s own homepage beside its day, out in the browser', () => {
    render(<RacePoster race={race({ website: 'https://www.ironman.com/im703-dallas' })} entries={[]} me={null} now={Date.parse('2026-12-10T12:00:00Z')} />)
    const link = screen.getByTestId('race-homepage')
    expect(link.getAttribute('href')).toBe('https://www.ironman.com/im703-dallas')
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toContain('noopener')
    expect(link.getAttribute('title')).toBe('ironman.com')
    expect(link.textContent).toContain('Race homepage')
    // where it goes, in view on a phone with no hover
    expect(link.textContent).toContain('ironman.com')
  })

  it('opens it in a Safari sheet on the iPhone', () => {
    native = true
    render(<RacePoster race={race({ website: 'https://ironman.com/' })} entries={[]} me={null} now={0} />)
    fireEvent.click(screen.getByTestId('race-homepage'))
    expect(openUrl).toHaveBeenCalledWith('https://ironman.com/')
  })

  it('shows no link without a website', () => {
    render(<RacePoster race={race({})} entries={[]} me={null} now={0} />)
    expect(screen.queryByTestId('race-homepage')).toBeNull()
  })
})

describe('the race info', () => {
  it('folds away and stays folded', () => {
    const r = race({ notes: ['Two transitions', 'Draft-legal'] })
    render(<Briefing race={r} />)
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    fireEvent.click(screen.getByTestId('race-briefing-toggle'))
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
    cleanup()
    render(<Briefing race={r} />)
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
    expect(screen.getByTestId('race-briefing-toggle').getAttribute('aria-expanded')).toBe('false')
  })
})
