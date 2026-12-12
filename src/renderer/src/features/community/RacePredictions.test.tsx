import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CrewRace, RaceEntry } from '@cloud/crew-race'
import { EMPTY_INFO } from '@core/crew-race/info'
import { DEFAULT_SETTINGS, mergeSettings, type AppSettingsPatch } from '@shared/settings'
import type { MyPrediction } from '../../community/crew-race'
import type * as Settings from '../../stores/settings'
import { settingsStore } from '../../stores/settings'
import { RacePredictions } from './RacePredictions'

const h = vi.hoisted(() => ({
  patches: [] as AppSettingsPatch[],
  races: new Map<string, unknown>(),
  entries: new Map<string, unknown[]>(),
  published: [] as string[][],
  crews: [{ id: 'c1', myStatus: 'member' }] as { id: string; myStatus: string }[],
  outdoor: [] as unknown[],
  pred: null as unknown,
  fail: false,
  book: true,
  loaded: true,
  refreshed: 0,
}))

vi.mock('../../stores/settings', async (importOriginal) => {
  const actual = await importOriginal<typeof Settings>()
  return {
    ...actual,
    patchSettings: async (p: AppSettingsPatch) => {
      h.patches.push(p)
      const s = mergeSettings(actual.settingsStore.getState(), p)
      actual.settingsStore.setState(s, true)
      return s
    },
  }
})
vi.mock('../../community/client', () => ({
  community: {
    crewRace: async (id: string) => h.races.get(id) ?? null,
    raceEntries: async (id: string) => h.entries.get(id) ?? [],
  },
}))
vi.mock('../../community/runtime', () => ({
  useCommunity: <T,>(sel: (s: unknown) => T): T => sel({ loaded: h.loaded, profile: { userId: 'me' }, crews: h.crews }),
  refreshCommunity: async () => {
    h.refreshed++
  },
}))
vi.mock('../../community/crew-race', () => ({
  bookShown: () => h.book,
  myTuning: async () => prediction.tuning,
  myPrediction: async () => {
    if (h.fail) throw new Error('no')
    return h.pred === undefined ? null : (h.pred ?? prediction)
  },
  myOutdoorRides: async () => h.outdoor,
  publishCrewRaces: async (_me: string, ids: string[]) => {
    h.published.push(ids)
  },
}))

const NOW = Date.now()
const race: CrewRace = {
  id: 'r1',
  crewId: 'c1',
  name: 'Made-up 70.3',
  raceOn: '2027-03-14',
  startsAt: NOW + 90 * 86_400_000,
  kind: 'tri-70.3',
  bunch: false,
  info: EMPTY_INFO,
  bikeCourse: { points: [] } as unknown as CrewRace['bikeCourse'],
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
const mine = { userId: 'me', name: 'Me', photo: null, avatar: null, shares: true, inBook: true, result: null, joinedAt: 0, lastLine: null, card: { line: { centerS: 10_485 }, coach: { shiftPct: 2 } } } as unknown as RaceEntry

const prediction: MyPrediction = {
  prediction: { seconds: 10_660, avgPowerW: 179, intensity: 0.68, pacing: { upW: null, flatW: 179, downW: null }, speedMps: 8.5, timeline: [] },
  modelS: 10_571,
  sigmaS: 600,
  tuning: { factor: 0.987, count: 2, races: [] },
  ftp: { setW: 285, estimatedW: 243, estimatedFrom: 'efforts', autoW: 264, usedW: 264 },
  effort: { share: 0.678, modelShare: 0.678, usual: 0.687, from: 'races', races: 2 },
  rider: { weightKg: 88.45, autoWeightKg: 88.45, bikeKg: 8.5, autoBikeKg: 8.5, cda: 0.28, autoCda: 0.28, crr: 0.0045, autoCrr: 0.0045 },
  pace: { chosen: false, modelSeconds: 10_660, result: null, fits: [] },
  math: { k: 0.88, after: 0.7, draft: 0, autoDraft: 0, noDraft: true, hours: 2.96, usual: 0.688, effort: { races: 0.678, weight: 1.61 }, prior: 0.25, rho: 1.188, eta: 0.976, overhead: 0.015 },
}

const ride = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  name: `Ride ${id}`,
  startedAt: NOW - 10 * 86_400_000,
  movingS: 3 * 3600,
  distanceM: 80_000,
  climbM: 900,
  avgHr: 140,
  powerW: 170,
  measured: false,
  hardness: null,
  fromHr: false,
  counts: true,
  ftpW: null,
  ...extra,
})

beforeEach(() => {
  h.pred = null
  h.fail = false
  h.book = true
  h.loaded = true
  h.refreshed = 0
  h.outdoor = [ride('icu-1', { hardness: 'steady', ftpW: 251 }), ride('icu-2', { hardness: 'hard', fromHr: true, ftpW: 240 }), ride('icu-3')]
  h.patches = []
  h.published = []
  h.races = new Map([['c1', race]])
  h.entries = new Map([['r1', [mine]]])
  settingsStore.setState({ ...DEFAULT_SETTINGS, units: 'imperial', weightUnit: 'lb' }, true)
  localStorage.clear()
})
afterEach(cleanup)

/** The model's numbers live under Advanced; the front tab is the race pace. */
async function toAdvanced() {
  const tab = await screen.findByRole('tab', { name: /Advanced/ })
  await act(async () => fireEvent.mouseDown(tab, { button: 0 }))
}

describe('Race predictions', () => {
  it('says where predictions come from with no crew race to predict', async () => {
    h.entries = new Map([['r1', []]])
    render(<RacePredictions />)
    expect((await screen.findByTestId('race-predictions-none')).textContent).toContain('Join a race on your crew’s page')
    expect(screen.queryByTestId('race-predictions')).toBeNull()
    expect(h.refreshed).toBe(0)
  })

  it('waits for Community to be read before saying there’s no race, and reads it if nothing has yet', async () => {
    h.loaded = false
    render(<RacePredictions />)
    await act(async () => undefined)
    expect(screen.getByTestId('race-predictions-none').textContent).toBe('Loading…')
    expect(h.refreshed).toBe(1)
  })

  it('lists each race with the prediction now, its effort and the line the crew sees', async () => {
    render(<RacePredictions />)
    const row = await screen.findByTestId('race-prediction')
    await waitFor(() => expect(row.textContent).toContain('2:57:40'))
    expect(row.textContent).toContain('Made-up 70.3')
    expect(row.textContent).toContain('179 W, 68 % of FTP')
    expect(row.textContent).toContain('Your line 2:54:45')
  })

  it('shows the working: each step’s equation with the rider’s numbers in it', async () => {
    render(<RacePredictions />)
    const row = await screen.findByTestId('race-prediction')
    await waitFor(() => expect(row.textContent).toContain('How it’s worked out'))
    await act(async () => fireEvent.click(screen.getByText('How it’s worked out')))
    const whole = screen.getByTestId('race-equation').textContent!
    expect(whole).toContain('line = (1 + take) × 1.015 × Σᵢ (100 m ÷ vᵢ)')
    expect(whole).toContain('η × FTP × effort × pacingᵢ = (m × g × (sin θᵢ + Crr × cos θᵢ) + ½ × ρ × CdA × (1 − draft) × vᵢ²) × vᵢ')
    expect(whole).toContain('3:01:13 = 1.02 × 1.015 × Σᵢ (100 m ÷ vᵢ)')
    expect(whole).toContain('0.976 × 264 W × 67.8 % × pacingᵢ = (97.0 kg × 9.81 × (sin θᵢ + 0.0045 × cos θᵢ) + ½ × 1.188 × 0.280 × 1.00 × vᵢ²) × vᵢ')
    expect(whole).toContain('effort = k × D(hours × (1 + after))')
    const w = screen.getByTestId('race-working').textContent!
    expect(w).toContain('FTP = (285 W + 243 W) ÷ 2 = 264 W')
    expect(w).toContain('usual = 0.88 × D(2.96 × 1.7) = 0.88 × 5.03^−0.15 = 68.8 %')
    expect(w).toContain('effort = (1.61 × 67.8 % + 0.25 × 68.8 %) ÷ 1.86 = 67.8 %')
    expect(w).toContain('P = 264 W × 67.8 % = 179 W')
    // in the rider's own unit, and in kilograms for the equation
    expect(w).toContain('m = 195.0 + 18.7 lb = 213.7 lb = 97.0 kg')
    expect(w).toContain('split = 2:57:40')
    expect(w).toContain('line = 2:57:40 × 1.02 = 3:01:13')
    fireEvent.click(screen.getByText('Hide the working'))
    expect(screen.queryByTestId('race-working')).toBeNull()
  })

  it('shows CrankHog’s numbers beside the rider’s, and keeps the rider’s in their units', async () => {
    render(<RacePredictions startOpen />)
    await toAdvanced()
    const ftp = await screen.findByTestId('own-ftp')
    expect(ftp.textContent).toContain('264 W, halfway between your FTP (285 W) and the 243 W your best efforts of the last 90 days show.')
    expect(screen.getByTestId('own-effort-tri-70.3').textContent).toContain('68 % of FTP, what your 2 races of this kind show.')
    expect(screen.getByTestId('own-cda').textContent).toContain('0.280 m², from Settings → Virtual speed, on aero bars.')

    const ftpBox = screen.getByLabelText('FTP for racing, W')
    fireEvent.change(ftpBox, { target: { value: '285' } })
    await act(async () => fireEvent.blur(ftpBox))
    expect(settingsStore.getState().community.prediction.ftpW).toBe(285)

    const weight = screen.getByLabelText('Weight on race day, lb')
    fireEvent.change(weight, { target: { value: '190' } })
    await act(async () => fireEvent.keyDown(weight, { key: 'Enter' }))
    expect(settingsStore.getState().community.prediction.weightKg).toBeCloseTo(86.18, 2)
    // everything set before stays set: a patch carries the whole of the rider's numbers
    expect(settingsStore.getState().community.prediction.ftpW).toBe(285)

    const effort = screen.getByLabelText('Race-day effort, 70.3, %')
    fireEvent.change(effort, { target: { value: '72' } })
    await act(async () => fireEvent.blur(effort))
    expect(settingsStore.getState().community.prediction.effortPct).toEqual({ 'tri-70.3': 72 })
  })

  it('asks again for a number that makes no sense, and puts CrankHog’s back', async () => {
    settingsStore.setState({ community: { ...settingsStore.getState().community, prediction: { ...settingsStore.getState().community.prediction, ftpW: 285 } } })
    render(<RacePredictions startOpen />)
    await toAdvanced()
    const ftpBox = await screen.findByLabelText('FTP for racing, W')
    fireEvent.change(ftpBox, { target: { value: '9' } })
    await act(async () => fireEvent.blur(ftpBox))
    expect(screen.getByTestId('own-ftp').textContent).toContain('Between 50 and 600 W.')
    expect(settingsStore.getState().community.prediction.ftpW).toBe(285)
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Use CrankHog’s' })))
    expect(settingsStore.getState().community.prediction.ftpW).toBeNull()
  })

  it('lets the rider keep the coach from moving their line, and puts the lines up again after a change', async () => {
    render(<RacePredictions startOpen />)
    await toAdvanced()
    const coach = await screen.findByTestId('own-coach')
    await act(async () => fireEvent.click(coach.querySelector('[role="switch"]')!))
    expect(settingsStore.getState().community.prediction.coachMoves).toBe(false)
    await waitFor(() => expect(h.published).toEqual([['c1']]), { timeout: 4000 })
  })

  it('lists the outdoor rides with what they show, and takes how hard one was and which don’t count', async () => {
    render(<RacePredictions startOpen />)
    await toAdvanced()
    const box = await screen.findByTestId('outdoor-rides')
    await waitFor(() => expect(screen.getAllByTestId('outdoor-ride')).toHaveLength(3))
    expect(box.textContent).toContain('2 rides say your FTP is about 246 W.')
    const rows = screen.getAllByTestId('outdoor-ride')
    expect(rows[0]!.textContent).toContain('about 170 W, from its speed')
    expect(rows[0]!.textContent).toContain('Shows an FTP of about 251 W')
    expect(rows[1]!.textContent).toContain('Hard (heart rate)')
    await act(async () => fireEvent.change(screen.getByLabelText('How hard Ride icu-3 was'), { target: { value: 'all-out' } }))
    expect(settingsStore.getState().community.prediction.rides).toEqual({ 'icu-3': { hardness: 'all-out' } })
    await act(async () => fireEvent.click(rows[0]!.querySelector('[role="switch"]')!))
    expect(settingsStore.getState().community.prediction.rides).toEqual({ 'icu-3': { hardness: 'all-out' }, 'icu-1': { off: true } })
    // saying nothing again takes the ride back out of what was said
    await act(async () => fireEvent.change(screen.getByLabelText('How hard Ride icu-3 was'), { target: { value: '' } }))
    expect(settingsStore.getState().community.prediction.rides).toEqual({ 'icu-1': { off: true } })
  })

  it('lets the rider choose how their power is spread over the course', async () => {
    render(<RacePredictions startOpen />)
    await toAdvanced()
    const pacing = await screen.findByTestId('own-pacing')
    await act(async () => fireEvent.click(pacing.querySelector('[aria-label="Pacing"] button:nth-child(2)') ?? screen.getByRole('radio', { name: /Even/ })))
    expect(settingsStore.getState().community.prediction.pacing).toBe('even')
  })

  it('offers drafting, off unless set, only where a race can draft, and puts it in the equation', async () => {
    render(<RacePredictions startOpen />)
    await toAdvanced()
    await screen.findByTestId('own-ftp')
    // a triathlon never drafts: no row
    expect(screen.queryByTestId('own-draft')).toBeNull()
    cleanup()
    h.pred = { ...prediction, math: { ...prediction.math, k: 0.85, after: 0, noDraft: false, draft: 0, autoDraft: 0 } }
    h.races = new Map([['c1', { ...race, kind: 'gran-fondo' }]])
    render(<RacePredictions startOpen />)
    await toAdvanced()
    const row = await screen.findByTestId('own-draft')
    expect(row.textContent).toContain('0 %: off, riding on your own.')
    const box = screen.getByLabelText('Drafting, %')
    fireEvent.change(box, { target: { value: '30' } })
    await act(async () => fireEvent.blur(box))
    expect(settingsStore.getState().community.prediction.draftPct).toBe(30)
  })

  it('keeps what goes into the lines folded away under them, in two tabs', async () => {
    render(<RacePredictions />)
    const adjust = await screen.findByTestId('adjust-predictions')
    // under the races, not beside them
    const list = screen.getByTestId('race-prediction')
    expect(list.compareDocumentPosition(adjust) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    await act(async () => fireEvent.click(adjust))
    // the race pace first; the model's numbers under Advanced
    const shown = (id: string) => screen.getByTestId(id).closest('[role="tabpanel"]')!.getAttribute('data-state')
    expect(screen.getByRole('tab', { name: /Your race pace/ }).getAttribute('aria-selected')).toBe('true')
    expect(shown('advanced-pace')).toBe('active')
    expect(shown('own-ftp')).toBe('inactive')
    // a number half typed under Advanced is still there after a look at the race pace
    await toAdvanced()
    expect(screen.getByRole('tab', { name: /Advanced/ }).getAttribute('aria-selected')).toBe('true')
    expect(shown('own-ftp')).toBe('active')
    expect(shown('advanced-pace')).toBe('inactive')
    fireEvent.change(screen.getByLabelText('FTP for racing, W'), { target: { value: '29' } })
    await act(async () => fireEvent.mouseDown(screen.getByRole('tab', { name: /Your race pace/ }), { button: 0 }))
    await toAdvanced()
    expect((screen.getByLabelText('FTP for racing, W') as HTMLInputElement).value).toBe('29')
  })

  it('starts with the numbers and the working folded away, every time', async () => {
    const { unmount } = render(<RacePredictions />)
    await screen.findByTestId('race-prediction')
    expect(screen.queryByTestId('own-ftp')).toBeNull()
    expect(screen.queryByTestId('race-working')).toBeNull()
    const adjust = await screen.findByTestId('adjust-predictions')
    await act(async () => fireEvent.click(adjust))
    await toAdvanced()
    expect(await screen.findByTestId('own-ftp')).toBeTruthy()
    // opened once, it still starts folded next time
    unmount()
    render(<RacePredictions />)
    await screen.findByTestId('race-prediction')
    expect(screen.queryByTestId('own-ftp')).toBeNull()
  })

  it('says why a race has no prediction: no bike course yet, no FTP and weight, or it went wrong', async () => {
    h.races = new Map([['c1', { ...race, bikeCourse: null }]])
    render(<RacePredictions />)
    expect((await screen.findByTestId('prediction-missing')).textContent).toBe('Your prediction comes once the crew adds the bike course.')
    expect(screen.queryByTestId('adjust-predictions')).toBeNull()
    cleanup()
    h.races = new Map([['c1', race]])
    h.pred = undefined
    render(<RacePredictions />)
    expect((await screen.findByTestId('prediction-missing')).textContent).toContain('needs your FTP and weight')
    cleanup()
    h.pred = null
    h.fail = true
    render(<RacePredictions />)
    expect((await screen.findByTestId('prediction-missing')).textContent).toContain('couldn’t be worked out just now')
  })

  it('never speaks of bets where the book isn’t shown', async () => {
    render(<RacePredictions />)
    expect((await screen.findByTestId('race-predictions')).textContent).toContain('Your crews bet on these lines.')
    cleanup()
    h.book = false
    render(<RacePredictions />)
    const box = await screen.findByTestId('race-predictions')
    expect(box.textContent).toContain('Your crews see these lines.')
    expect(box.textContent).not.toMatch(/\bbet/)
  })

  it('shows the race pace working when the line rides on the rider’s past race pace', async () => {
    const result = { seconds: 10_400, movingS: 10_140, stops: 10_400 / 10_140 - 1, usedS: 10_400, coverage: 0.82, pieces: [], curve: { points: [], observedFrom: -3, observedTo: 4 }, perRace: [], from: ['icu-lq'], picked: false, trusted: true, scale: 1.04, sourceW: 172, targetW: 179 }
    const lq = { id: 'icu-lq', name: 'La Quinta 70.3' }
    h.pred = { ...prediction, prediction: { ...prediction.prediction, seconds: 10_400 }, tuning: { ...prediction.tuning, races: [lq] }, pace: { chosen: true, modelSeconds: 10_660, result, fits: [] } }
    settingsStore.setState((s) => ({ community: { ...s.community, prediction: { ...s.community.prediction, pacePct: 1.5 } } }))
    render(<RacePredictions />)
    await waitFor(() => expect(screen.getByTestId('race-prediction').textContent).toContain('2:53:20'))
    await act(async () => fireEvent.click(screen.getByText('How it’s worked out')))
    const whole = screen.getByTestId('race-equation').textContent!
    expect(whole).toContain('line = (1 + take) × (1 + stops) × Σᵢ 100 m × pace(gradeᵢ)')
    expect(whole).toContain('2:56:48 = 1.02 × 1.026 × Σᵢ 100 m × pace(gradeᵢ)')
    expect(whole).not.toContain('1.015')
    const w = screen.getByTestId('race-working').textContent!
    expect(w).toContain('From La Quinta 70.3')
    expect(w).toContain('raced = 82 % of this course')
    expect(w).toContain('scale = 179 W ÷ 172 W = 1.040')
    expect(w).toContain('yours = +1.5 %')
    expect(w).toContain('moving = 2:49:00')
    expect(w).toContain('stops = 2.6 %')
    expect(w).toContain('Turnarounds are in your race pace already.')
    expect(w).toContain('split = 2:49:00 × 1.026 = 2:53:20')
    expect(w).toContain('The model’s own split, 2:57:40, is in Advanced')
    // equations in monospace, words not
    const notes = [...screen.getByTestId('race-working').querySelectorAll('.font-mono')].map((e) => e.textContent!)
    expect(notes.some((t) => t.startsWith('From '))).toBe(false)
  })

  it('shows the race pace held near the model’s split when it’s too far off to trust', async () => {
    const result = { seconds: 6_000, movingS: 6_000, stops: 0, usedS: 8_528, coverage: 1, pieces: [], curve: { points: [], observedFrom: -3, observedTo: 4 }, perRace: [], from: ['icu-lq'], picked: false, trusted: false, scale: 1, sourceW: 179, targetW: 179 }
    h.pred = { ...prediction, prediction: { ...prediction.prediction, seconds: 8_528 }, pace: { chosen: true, modelSeconds: 10_660, result, fits: [] } }
    render(<RacePredictions />)
    const how = await screen.findByText('How it’s worked out')
    await act(async () => fireEvent.click(how))
    const whole = screen.getByTestId('race-equation').textContent!
    expect(whole).toContain('2:22:08, held from 1:40:00')
    expect(whole).not.toContain('1.015')
    expect(screen.getByTestId('race-working').textContent).toContain('split = 0.8 × 2:57:40 = 2:22:08')
  })
})
