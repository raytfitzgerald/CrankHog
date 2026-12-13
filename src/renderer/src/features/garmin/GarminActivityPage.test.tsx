import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { gzipSync, strToU8 } from 'fflate'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db, type OtherActivity } from '../../db/db'
import { hogbucksStore } from '../../hogbucks/store'
import { forgetGarminDetail } from '../../plan/garmin-detail'
import { settingsStore } from '../../stores/settings'
import { GarminActivityPage } from './GarminActivityPage'

const blobs = new Map<string, unknown>()
let offline = false
const asked: string[] = []
vi.mock('../../platform/bridge', () => ({
  bridge: () => ({
    invoke: async (channel: string, req: { path: string }) => {
      if (channel !== 'cloud.getBlob') return { ok: false }
      asked.push(req.path)
      if (offline) return { ok: false, code: 'offline' }
      const v = blobs.get(req.path)
      return v === undefined ? { ok: false, code: 'server' } : { ok: true, bytes: gzipSync(strToU8(JSON.stringify(v))) }
    },
  }),
}))
vi.mock('@tanstack/react-router', () => ({
  useParams: () => ({ activityId: 'garmin-77' }),
  Link: ({ children }: { children: unknown }) => <a>{children as string}</a>,
}))
// uPlot needs a canvas; the charts are uPlot's business
vi.mock('../../charts/UPlot', () => ({ UPlot: ({ ariaLabel }: { ariaLabel: string }) => <div role="img" aria-label={ariaLabel} /> }))
vi.mock('../community/crew/CourseMap', () => ({ CourseMap: () => <div data-testid="real-map" /> }))

const T0 = Date.UTC(2026, 11, 12, 7) / 1000
const SETTINGS = settingsStore.getState()

/** An hour's run as the server writes it (handler-detail.ts): a sample a second, laps every 20 minutes, and a track. */
function streamsFile(n = 3600) {
  const d = (xs: number[]) => xs.map((x, i) => (i === 0 ? x : x - xs[i - 1]!))
  return {
    v: 1,
    start: T0,
    t: d(Array.from({ length: n }, (_, i) => i)),
    hr: Array.from({ length: n }, (_, i) => (i < n / 2 ? 130 : 172)),
    spd: Array.from({ length: n }, () => 333),
    runCad: Array.from({ length: n }, () => 86),
    ele: Array.from({ length: n }, (_, i) => 100 + (i % 600)),
    dist: d(Array.from({ length: n }, (_, i) => Math.round(i * 33.3))),
    lat: d(Array.from({ length: n }, (_, i) => 36_850_000 + i * 10)),
    lon: d(Array.from({ length: n }, (_, i) => -76_290_000 - i * 10)),
    mov: d(Array.from({ length: n }, (_, i) => i)),
    laps: [0, 1200, 2400],
  }
}

const fitFile = {
  v: 1,
  start: T0,
  sessions: [{ start: 0, sport: 'running', elapsedS: 3600, te: 3.4, teAn: 0.8, vo: 85.3, gct: 251 }],
  laps: [0, 1200, 2400].map((s, i) => ({ start: s, timerS: 1200, distM: 4000, avgSpd: 3.33, avgHr: 140 + i * 10, avgCad: 86, kind: 'active' })),
  lengths: [],
  zones: [{ session: 0, hrS: [0, 600, 1200, 1200, 600, 0], hrTop: [101, 119, 139, 163, 179, 199] }],
}

const run: OtherActivity = {
  id: 'garmin-77',
  startedAt: T0 * 1000,
  sport: 'Run',
  subSport: null,
  name: 'Norfolk Running',
  movingS: 3600,
  distanceM: 12_000,
  avgHr: 151,
  maxHr: 175,
  hrLoad: 80,
  trainingEffect: { aerobic: 3.4, anaerobic: 0.8 },
  garminLoad: 143,
  device: 'Forerunner 965',
  source: 'garmin',
  group: 'run',
  garminId: '77',
  garmin: { kcal: 812, avgSpeed: 3.333, avgRunCad: 86, steps: 10_320, start: { lat: 36.85, lon: -76.29 }, hrHist: { lo: 130, s: [1800, ...new Array(41).fill(0), 1800] }, files: { streams: 1, fit: 1 } },
}

beforeEach(async () => {
  await db().delete()
  await db().open()
  blobs.clear()
  asked.length = 0
  offline = false
  forgetGarminDetail()
  blobs.set('garmin/detail/77.json.gz', streamsFile())
  blobs.set('garmin/detail/77.fit.json.gz', fitFile)
  hogbucksStore.setState({ payZones: { lthr: 170, maxHr: null, source: 'set', at: 0, loweredAt: null } })
})
afterEach(() => {
  cleanup()
  settingsStore.setState(SETTINGS, true)
})

describe('a Garmin activity’s page', () => {
  it('shows its numbers credited to Garmin and the device, its charts, laps and route, and never where it started in words', async () => {
    await db().activities.put(run)
    render(<GarminActivityPage />)
    await screen.findByTestId('garmin-activity')
    expect(screen.getByText(/Garmin Forerunner 965/)).toBeTruthy()
    const tiles = screen.getByTestId('garmin-tiles').textContent!
    expect(tiles).toMatch(/Training Effect3\.4aerobic, 0\.8 anaerobic/)
    expect(tiles).toMatch(/Cadence172 spm/)
    expect(tiles).toMatch(/Calories812 kcal/)
    expect(tiles).not.toMatch(/36\.85/)
    await screen.findByTestId('garmin-charts')
    for (const label of ['Heart rate', 'Pace', 'Cadence', 'Elevation']) expect(screen.getByRole('img', { name: `${label} over the activity` })).toBeTruthy()
    expect(screen.getAllByRole('row', { name: /^\d/ }).length).toBeGreaterThan(0)
    expect(within(screen.getByTestId('garmin-laps')).getAllByRole('row')).toHaveLength(4)
    expect(asked.sort()).toEqual(['garmin/detail/77.fit.json.gz', 'garmin/detail/77.json.gz'])
  })

  // the rider's own routes stay off the real map unless they chose All (realMapAllowed): it can start at their door
  it('draws the route offline under the default Real map, and on the real map only under All', async () => {
    await db().activities.put(run)
    const { unmount } = render(<GarminActivityPage />)
    await screen.findByTestId('garmin-outline')
    expect(screen.queryByTestId('real-map')).toBeNull()
    unmount()
    settingsStore.setState({ ...SETTINGS, journeys: { ...SETTINGS.journeys, realMap: 'all' } })
    render(<GarminActivityPage />)
    await screen.findByTestId('real-map')
    expect(screen.queryByTestId('garmin-outline')).toBeNull()
  })

  it('shows the time in heart-rate zones to the second, in the zones Hogbucks pays by, and Garmin’s own beside them', async () => {
    await db().activities.put(run)
    render(<GarminActivityPage />)
    const zones = await screen.findByTestId('garmin-zones')
    expect(screen.getByText(/zones Hogbucks pays by \(threshold 175 bpm\)/)).toBeTruthy()
    // a run pays by the threshold lifted 5 bpm: 130 is Zone 1 and 172 Zone 4
    expect(zones.textContent).toMatch(/Z1 <142.*30:00 50%/)
    expect(zones.textContent).toMatch(/Z4 165–174.*30:00 50%/)
    // once the FIT file's read, Garmin's own zones are a tap away
    fireEvent.click(await screen.findByRole('radio', { name: 'Garmin’s' }))
    await waitFor(() => expect(screen.getByTestId('garmin-zones').textContent).toMatch(/Z3 140–16320:00 33%/))
  })

  it('says so when it’s offline, and still shows the numbers', async () => {
    offline = true
    await db().activities.put(run)
    render(<GarminActivityPage />)
    expect((await screen.findByTestId('garmin-detail-problem')).textContent).toMatch(/once you’re online/)
    expect(screen.getByTestId('garmin-tiles').textContent).toMatch(/Steps10,320/)
    expect(screen.queryByTestId('garmin-charts')).toBeNull()
  })

  it('shows an activity from before with only its summary, asking for nothing', async () => {
    await db().activities.put({ ...run, trainingEffect: null, garminLoad: null, garmin: undefined })
    render(<GarminActivityPage />)
    await screen.findByTestId('garmin-activity')
    expect(screen.getByText(/without its second-by-second detail/)).toBeTruthy()
    expect(asked).toEqual([])
  })

  it('reads a multisport leg’s laps from its parent’s file', async () => {
    blobs.set('garmin/detail/70.fit.json.gz', { ...fitFile, sessions: [{ start: -4000, sport: 'swimming', elapsedS: 1800 }, ...fitFile.sessions], laps: [{ start: -4000, timerS: 1800, distM: 1900 }, ...fitFile.laps] })
    await db().activities.put({ ...run, garminParentId: '70', garmin: { ...run.garmin, files: { streams: 1, fitParent: 1 } } })
    render(<GarminActivityPage />)
    const laps = await screen.findByTestId('garmin-laps')
    await waitFor(() => expect(within(laps).getAllByRole('row')).toHaveLength(4))
    expect(asked).toContain('garmin/detail/70.fit.json.gz')
  })

  it('asks for a threshold heart rate when there’s nothing to hang the zones on', async () => {
    hogbucksStore.setState({ payZones: null })
    blobs.set('garmin/detail/77.fit.json.gz', { ...fitFile, zones: [] })
    await db().activities.put(run)
    render(<GarminActivityPage />)
    expect((await screen.findByTestId('garmin-zones-need')).textContent).toMatch(/Settings → Athlete & FTP/)
  })
})
