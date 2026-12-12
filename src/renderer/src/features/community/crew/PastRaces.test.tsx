import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Tuning } from '@core/crew-race/calibrate'
import { DEFAULT_SETTINGS, mergeSettings, type AppSettingsPatch } from '@shared/settings'
import type * as Settings from '../../../stores/settings'
import { settingsStore } from '../../../stores/settings'
import { tuningWords } from '@core/crew-race/calibrate'
import { PastRaces } from './PastRaces'

const main = vi.hoisted(() => ({ patches: [] as AppSettingsPatch[] }))

vi.mock('../../../stores/settings', async (importOriginal) => {
  const actual = await importOriginal<typeof Settings>()
  return {
    ...actual,
    patchSettings: async (p: AppSettingsPatch) => {
      main.patches.push(p)
      const s = mergeSettings(actual.settingsStore.getState(), p)
      actual.settingsStore.setState(s, true)
      return s
    },
  }
})

const day = new Date(2026, 11, 6, 8).getTime()
const tuning: Tuning = {
  factor: 1.041,
  count: 1,
  fitError: 0.0134,
  races: [
    { id: 'icu-1', name: 'La Quinta bike', at: day, kind: 'tri-70.3', distanceM: 90_100, climbM: 158, splitS: 10_186, from: 'found', modelS: 9_937, powerW: 177, effort: 0.672, usual: 0.703, ratio: 0.956, weight: 0.99, notCounted: null, fitS: 10_050 },
    { id: 'added-1', name: 'Spring 70.3', at: day - 200 * 86_400_000, kind: 'tri-70.3', distanceM: 90_000, climbM: 760, splitS: 11_254, from: 'added', modelS: null, powerW: null, effort: null, usual: null, ratio: null, weight: null, notCounted: 'no-ftp' },
  ],
}

beforeEach(() => {
  main.patches = []
  settingsStore.setState({ ...DEFAULT_SETTINGS, units: 'imperial', community: { ...DEFAULT_SETTINGS.community, pastRaces: [{ id: 'added-1', name: 'Spring 70.3', on: '2026-05-20', kind: 'tri-70.3', distanceM: 90_000, climbM: 760, splitS: 11_254 }] } }, true)
})
afterEach(cleanup)

describe('the races that set a line’s effort', () => {
  it('says what effort the line is ridden at and where it came from, or that no race sets it yet', () => {
    expect(tuningWords(tuning, 0.68, 0.7)).toBe('Your line is ridden at 68 % of FTP, the effort 1 race of yours shows, where riders in crews usually hold 70 % for a race this long.')
    expect(tuningWords(tuning, 0.7, 0.7)).toBe('Your line is ridden at 70 % of FTP, the usual effort for a race this long: 1 race of yours agrees with it.')
    expect(tuningWords({ factor: 1, count: 0, races: [] }, 0.68, 0.68)).toMatch(/^No race of yours sets your effort yet, so your line is ridden at 68 % of FTP/)
  })

  it('lists each race with its real split, the power and effort it took, and why one doesn’t count', () => {
    render(<PastRaces tuning={tuning} share={0.68} usual={0.7} />)
    const rows = screen.getAllByTestId('past-race')
    expect(rows).toHaveLength(2)
    expect(rows[0]!.textContent).toContain('2:49:46')
    expect(rows[0]!.textContent).toContain('177 W, 67 %')
    expect(rows[0]!.textContent).toContain('Model 2:47:30, 1.3 % fast')
    expect(screen.getByTestId('past-races-fit').textContent).toContain('the model comes within 1.3 % of your races on average, each worked out from your other races')
    expect(rows[0]!.textContent).toContain('56 mi')
    expect(rows[1]!.textContent).toContain('No FTP in CrankHog then')
    expect(rows[1]!.textContent).toContain('added by you')
  })

  it('says when the rider set their own effort, so their races don’t', () => {
    render(<PastRaces tuning={tuning} share={0.72} usual={0.7} own />)
    expect(screen.getByTestId('past-races').textContent).toContain('You set your own effort, so your races don’t set it.')
  })

  it('turns a found race off, and takes an added one away', async () => {
    render(<PastRaces tuning={tuning} share={0.68} usual={0.7} />)
    await act(async () => fireEvent.click(screen.getByRole('switch')))
    expect(settingsStore.getState().community.pastRacesOff).toEqual(['icu-1'])
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Remove Spring 70.3' })))
    expect(settingsStore.getState().community.pastRaces).toEqual([])
  })

  it('adds a race in the rider’s units, and asks again for what doesn’t make sense', async () => {
    render(<PastRaces tuning={{ factor: 1, count: 0, races: [] }} share={0.68} usual={0.68} />)
    fireEvent.click(screen.getByRole('button', { name: /Add a past race/ }))
    fireEvent.change(screen.getByLabelText('Race name'), { target: { value: 'Oceanside' } })
    fireEvent.change(screen.getByLabelText('Race day'), { target: { value: '2026-03-28' } })
    fireEvent.change(screen.getByLabelText('Bike course, mi'), { target: { value: '56' } })
    fireEvent.change(screen.getByLabelText('Climbing, ft'), { target: { value: '2494' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add the race' }))
    expect(screen.getByText('Give your bike split as hours, minutes and seconds.')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Hours'), { target: { value: '3' } })
    fireEvent.change(screen.getByLabelText('Minutes'), { target: { value: '7' } })
    fireEvent.change(screen.getByLabelText('Seconds'), { target: { value: '34' } })
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Add the race' })))
    const added = settingsStore.getState().community.pastRaces.at(-1)!
    expect(added).toMatchObject({ name: 'Oceanside', on: '2026-03-28', kind: 'tri-70.3', distanceM: 90_123, climbM: 760, splitS: 11_254 })
    expect(screen.queryByTestId('add-past-race')).toBeNull()
  })
})
