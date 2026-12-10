import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CrewRace, RaceEntry } from '@cloud/crew-race'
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

describe('the crew out on the course', () => {
  // a 40 km out-and-back over a hill, as a race course's flattened lat, lon, elevation
  const pts = Array.from({ length: 401 }, (_, i) => [45 + i * 0.0009, -73.9, 500 + 100 * Math.sin((i / 400) * Math.PI)]).flat()
  const withCourse = { ...race({}), bikeCourse: { v: 1 as const, name: 'Bike', pts } }
  const entry = (userId: string, name: string): RaceEntry => ({ userId, name, photo: null, avatar: null, shares: true, inBook: false, card: null, result: null, joinedAt: 0, lastLine: null })

  it('puts everyone who’s in on the course, and lets a pointer reach them', () => {
    render(<RacePoster race={withCourse} entries={[entry('u1', 'Priya'), entry('u2', 'Marco')]} me="u1" now={0} />)
    const course = screen.getByTestId('race-course')
    expect(course.className).not.toContain('pointer-events-none')
    // nobody named until someone's pointed at
    expect((screen.getByTestId('race-course-name') as HTMLElement).hidden).toBe(true)
  })

  it('leaves the course to itself with nobody in, and has none without a bike course', () => {
    render(<RacePoster race={withCourse} entries={[]} me={null} now={0} />)
    expect(screen.getByTestId('race-course').className).toContain('pointer-events-none')
    cleanup()
    render(<RacePoster race={race({})} entries={[entry('u1', 'Priya')]} me={null} now={0} />)
    expect(screen.queryByTestId('race-course')).toBeNull()
  })
})

describe('who’s in', () => {
  const entry = (userId: string, name: string): RaceEntry => ({ userId, name, photo: null, avatar: null, shares: true, inBook: false, card: null, result: null, joinedAt: 0, lastLine: null })
  const crew = [
    { userId: 'ray', name: 'Ray' },
    { userId: 'jax', name: 'Jax' },
  ]
  const before = Date.parse('2026-12-10T12:00:00Z')

  it('says who of the crew under the banner hasn’t joined yet, faded beside who has', () => {
    render(<RacePoster race={race({})} entries={[entry('ray', 'Ray')]} me="ray" now={before} crewMates={crew} />)
    expect(screen.getByTestId('race-who-is-in').textContent).toContain('1 of 2 in · Jax isn’t in yet')
    expect(screen.getByTitle('Jax · not in yet')).toBeTruthy()
  })

  it('counts the rider who hasn’t joined as “you”, with their own faded head', () => {
    render(<RacePoster race={race({})} entries={[entry('ray', 'Ray')]} me="jax" now={before} crewMates={crew} />)
    expect(screen.getByTestId('race-who-is-in').textContent).toContain('1 of 2 in · you aren’t in yet')
    expect(screen.getByTitle('You · not in yet')).toBeTruthy()
  })

  it('keeps the rider’s own faded head among the ten, however late they joined the crew', () => {
    const twelve = Array.from({ length: 12 }, (_, i) => ({ userId: `u${i}`, name: `Rider ${i}` }))
    render(<RacePoster race={race({})} entries={[entry('u0', 'Rider 0')]} me="u11" now={before} crewMates={twelve} />)
    expect(screen.getByTitle('You · not in yet')).toBeTruthy()
    expect(screen.getByTestId('race-who-is-in').textContent).toContain('1 of 12 in · 10 others and you aren’t in yet')
  })

  it('lets the words go under the heads rather than be cut off, with a big crew on a phone', () => {
    const twelve = Array.from({ length: 12 }, (_, i) => ({ userId: `u${i}`, name: `Rider ${i}` }))
    render(<RacePoster race={race({})} entries={[entry('u0', 'Rider 0')]} me="u0" now={before} crewMates={twelve} />)
    const row = screen.getByTestId('race-who-is-in')
    expect(row.className).toContain('flex-wrap')
    expect(row.textContent).toContain('1 of 12 in · 11 aren’t in yet')
  })

  it('counts only who’s in while the crew loads, and from the start, when nobody can join', () => {
    render(<RacePoster race={race({})} entries={[entry('ray', 'Ray')]} me="ray" now={before} crewMates={null} />)
    expect(screen.getByTestId('race-who-is-in').textContent).toContain('1 rider in')
    cleanup()
    render(<RacePoster race={race({})} entries={[entry('ray', 'Ray')]} me="ray" now={Date.parse('2027-03-14T13:00:00Z')} crewMates={crew} />)
    expect(screen.getByTestId('race-who-is-in').textContent).toContain('1 rider in')
    expect(screen.queryByTitle('Jax · not in yet')).toBeNull()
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
