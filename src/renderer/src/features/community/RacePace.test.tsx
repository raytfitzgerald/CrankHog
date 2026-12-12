import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TunedRace } from '@core/crew-race/calibrate'
import { buildPaceCurve, predictFromPace, profileFromRecords } from '@core/crew-race/pace'
import { DEFAULT_BIKE } from '@core/physics/bike'
import { syntheticRoute } from '@core/routes/synthetic'
import { DEFAULT_SETTINGS, mergeSettings, type AppSettingsPatch } from '@shared/settings'
import type { MyPrediction } from '../../community/crew-race'
import type * as Settings from '../../stores/settings'
import { settingsStore } from '../../stores/settings'
import { AdvancedPace } from './RacePace'

const h = vi.hoisted(() => ({ read: [] as string[], fail: null as string | null }))

vi.mock('../../stores/settings', async (importOriginal) => {
  const actual = await importOriginal<typeof Settings>()
  return {
    ...actual,
    patchSettings: async (p: AppSettingsPatch) => {
      const s = mergeSettings(actual.settingsStore.getState(), p)
      actual.settingsStore.setState(s, true)
      return s
    },
  }
})
vi.mock('../../community/race-pace', () => ({
  fetchRacePace: async (race: { id: string }) => {
    if (h.fail) throw new Error(h.fail)
    h.read.push(race.id)
  },
}))

const bike = { ...DEFAULT_BIKE, riderKg: 88, bikeKg: 8.5, cda: 0.28, crr: 0.0045 }
// a flat race at 9.5 m/s with a little 3 % climbing
const rideRecs = (() => {
  const out: { distance: number; altitude: number }[] = []
  let d = 0
  let a = 10
  for (let i = 0; i < 9000; i++) {
    const up = i % 900 > 780
    const v = up ? 6 : 9.5
    d += v
    if (up) a += v * 0.03
    out.push({ distance: d, altitude: a })
  }
  return out
})()
const profile = profileFromRecords(rideRecs, 'intervals', 1)!
const curve = buildPaceCurve([{ id: 'icu-lq', profile, weight: 1 }], bike)!
// the coming course: flat, then a 7 % climb the race never rode
const course = syntheticRoute({ segments: [{ kind: 'flat', lengthM: 60_000 }, { kind: 'climb', lengthM: 5000, gradePct: 7 }, { kind: 'flat', lengthM: 25_000 }], spacingM: 25 }).profile
const run = predictFromPace(course, curve)!

const race = (id: string, name: string, extra: Partial<TunedRace> = {}): TunedRace => ({ id, name, at: 1, kind: 'tri-70.3', distanceM: 90_000, climbM: 158, splitS: 10_186, from: 'found', modelS: 10_000, powerW: 177, effort: 0.67, usual: 0.7, ratio: 0.96, weight: 1, notCounted: null, ...extra })

const pred = (chosen: boolean, withRide = true, trusted = true): MyPrediction =>
  ({
    prediction: { seconds: chosen && withRide ? run.seconds : 10_585 },
    tuning: { factor: 1, count: 2, races: [race('icu-lq', 'La Quinta 70.3'), race('icu-oc', 'Oceanside 70.3'), race('added-1', 'Spring 70.3', { from: 'added' })] },
    pace: {
      chosen,
      modelSeconds: 10_585,
      result: withRide ? { seconds: trusted ? run.seconds : 7000, movingS: run.seconds, stops: 0, usedS: trusted ? run.seconds : 8468, coverage: run.coverage, pieces: run.pieces, curve, perRace: [], from: ['icu-lq'], picked: false, trusted, scale: 1, sourceW: 177, targetW: 177 } : null,
      fits: withRide ? [{ id: 'icu-lq', realS: 10_073, fromOthersS: 9_950 }] : [],
    },
  }) as unknown as MyPrediction

beforeEach(() => {
  h.read = []
  h.fail = null
  settingsStore.setState({ ...DEFAULT_SETTINGS, units: 'imperial', speedUnit: 'mph' }, true)
})
afterEach(cleanup)

describe('Race predictions → Advanced', () => {
  it('shows the model’s split beside the past race pace one, and switches the line between them', async () => {
    render(<AdvancedPace races={[{ id: 'r1', name: 'Dallas 70.3', p: pred(false) }]} onRead={() => undefined} />)
    expect(screen.getByTestId('tile-model').textContent).toContain('2:56:25')
    expect(screen.getByTestId('tile-pace').textContent).toMatch(/\d:\d\d:\d\d/)
    expect(screen.getByTestId('tile-coverage').textContent).toContain(`${Math.round(run.coverage * 100)} %`)
    await act(async () => fireEvent.click(screen.getByRole('radio', { name: /Your past race pace/ })))
    expect(settingsStore.getState().community.prediction.basis).toBe('pace')
  })

  it('draws the speed by grade, solid from the races and dashed where extrapolated, and the course by what’s covered', () => {
    render(<AdvancedPace races={[{ id: 'r1', name: 'Dallas 70.3', p: pred(true) }]} onRead={() => undefined} />)
    const chart = screen.getByTestId('pace-chart')
    expect(chart.querySelectorAll('path[stroke-dasharray]').length).toBeGreaterThan(0)
    expect(chart.querySelectorAll('path:not([stroke-dasharray])').length).toBeGreaterThan(0)
    expect(chart.textContent).toContain('Extrapolated')
    const box = screen.getByTestId('advanced-pace').textContent!
    expect(box).toContain('From your races')
    expect(box).toContain('Speed, mph, by gradient')
    expect(run.coverage).toBeLessThan(1)
    expect(box).toContain(`${Math.round(run.coverage * 100)} % of this course is on gradients your races rode`)
    expect(screen.getByTestId('course-strip').querySelectorAll('polygon[fill="url(#course-hatch)"]').length).toBeGreaterThan(0)
  })

  it('marks the one the line rides on, and picks the race from a dropdown', () => {
    const other = { ...pred(false), pace: { ...pred(false).pace, modelSeconds: 27_000 } } as MyPrediction
    render(
      <AdvancedPace
        races={[
          { id: 'r1', name: 'Dallas 70.3', p: pred(true) },
          { id: 'r2', name: 'Lake Placid', p: other },
        ]}
        onRead={() => undefined}
      />,
    )
    expect(screen.getByTestId('tile-pace').textContent).toContain('Your line')
    expect(screen.getByTestId('tile-model').textContent).not.toContain('Your line')
    fireEvent.change(screen.getByLabelText('Race'), { target: { value: 'r2' } })
    expect(screen.getByTestId('tile-model').textContent).toContain('7:30:00')
  })

  it('rides at all the races’ pace or one picked from a dropdown', async () => {
    const two = { ...pred(true), pace: { ...pred(true).pace, fits: [{ id: 'icu-lq', realS: 10_073, fromOthersS: 9_950 }, { id: 'icu-oc', realS: 11_200, fromOthersS: 11_500 }] } } as MyPrediction
    render(<AdvancedPace races={[{ id: 'r1', name: 'Dallas 70.3', p: two }]} onRead={() => undefined} />)
    const from = screen.getByLabelText('Race pace from') as HTMLSelectElement
    expect(from.value).toBe('')
    expect([...from.options].map((o) => o.textContent)).toEqual(['All your races, recent ones counting more', expect.stringContaining('La Quinta 70.3'), expect.stringContaining('Oceanside 70.3')])
    await act(async () => fireEvent.change(from, { target: { value: 'icu-oc' } }))
    expect(settingsStore.getState().community.prediction.paceFrom).toBe('icu-oc')
    await act(async () => fireEvent.change(screen.getByLabelText('Race pace from'), { target: { value: '' } }))
    expect(settingsStore.getState().community.prediction.paceFrom).toBeNull()
  })

  it('nudges every gradient faster or slower', async () => {
    render(<AdvancedPace races={[{ id: 'r1', name: 'Dallas 70.3', p: pred(true) }]} onRead={() => undefined} />)
    await act(async () => fireEvent.change(screen.getByLabelText('Faster or slower than your past races'), { target: { value: '1.5' } }))
    expect(settingsStore.getState().community.prediction.pacePct).toBe(1.5)
  })

  it('lists each past race’s ride, reads one, and says why one can’t be read', async () => {
    const onRead = vi.fn()
    render(<AdvancedPace races={[{ id: 'r1', name: 'Dallas 70.3', p: pred(true) }]} onRead={onRead} />)
    const rows = screen.getAllByTestId('pace-ride')
    expect(rows[0]!.textContent).toContain('Ride read')
    expect(rows[0]!.textContent).toContain('from your other races 2:45:50, 1.2 % fast')
    expect(rows[1]!.textContent).toContain('Not read yet.')
    expect(rows[2]!.textContent).toContain('Added by hand')
    await act(async () => fireEvent.click(rows[1]!.querySelector('button')!))
    expect(h.read).toEqual(['icu-oc'])
    expect(onRead).toHaveBeenCalledTimes(1)
    // as Electron wraps main's words: the rider sees only main's
    h.fail = "Error invoking remote method 'intervals.activityFit': Error: intervals.icu won’t pass this ride’s file on."
    await act(async () => fireEvent.click(rows[1]!.querySelector('button')!))
    await waitFor(() => expect(rows[1]!.textContent).toContain('won’t pass this ride’s file on'))
    expect(rows[1]!.textContent).not.toContain('Error invoking')
    expect(rows[1]!.textContent).not.toContain('Error:')
  })

  it('holds the line near the model’s, and says why, when the race pace is too far off to trust', () => {
    render(<AdvancedPace races={[{ id: 'r1', name: 'Dallas 70.3', p: pred(true, true, false) }]} onRead={() => undefined} />)
    expect(screen.getByTestId('tile-pace').textContent).toContain('Your line')
    expect(screen.getByTestId('tile-pace').textContent).toContain('2:21:08')
    expect(screen.getByTestId('tile-pace').textContent).toContain('Held from 1:56:40')
    expect(screen.getByTestId('pace-untrusted').textContent).toContain('more than a fifth faster than the model’s 2:56:25, so your line is held at 2:21:08')
  })

  it('reads the chart a gradient at a time with the arrow keys', async () => {
    render(<AdvancedPace races={[{ id: 'r1', name: 'Dallas 70.3', p: pred(true) }]} onRead={() => undefined} />)
    const chart = screen.getByRole('slider', { name: /Your speed at every gradient/ })
    expect(chart.textContent).toContain('2 %')
    await act(async () => chart.focus())
    expect(screen.getByTestId('pace-hover').textContent).toContain('0.00 %')
    await act(async () => fireEvent.keyDown(chart, { key: 'ArrowRight' }))
    expect(chart.getAttribute('aria-valuenow')).toBe('0.25')
    expect(chart.getAttribute('aria-valuetext')).toMatch(/^0\.25 %: [\d.]+ mph, from your races$/)
    expect(screen.getByTestId('pace-hover').textContent).toMatch(/^0\.25 % · [\d.]+ mph · from your races$/)
    await act(async () => fireEvent.keyDown(chart, { key: 'Escape' }))
    expect(screen.queryByTestId('pace-hover')).toBeNull()
  })

  it('says the slider’s setting in words', async () => {
    settingsStore.setState((s) => ({ community: { ...s.community, prediction: { ...s.community.prediction, pacePct: -2.5 } } }))
    render(<AdvancedPace races={[{ id: 'r1', name: 'Dallas 70.3', p: pred(true) }]} onRead={() => undefined} />)
    expect(screen.getByLabelText('Faster or slower than your past races').getAttribute('aria-valuetext')).toBe('2.5 % slower')
  })

  it('keeps the line on the model, and says so, until a ride is read', () => {
    render(<AdvancedPace races={[{ id: 'r1', name: 'Dallas 70.3', p: pred(true, false) }]} onRead={() => undefined} />)
    expect(screen.getByTestId('advanced-pace').textContent).toContain('Your line stays on the model until a past race’s ride is read below.')
    expect(screen.queryByTestId('pace-chart')).toBeNull()
  })
})
