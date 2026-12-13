import { describe, expect, it } from 'vitest'
import type { GarminFitDetail, GarminStreams } from '../sport/garmin-detail'
import { readFitFile, readStreams } from '../sport/garmin-detail'
import { DEFAULT_SHARE } from './share'
import {
  activityFromGarmin,
  encodeFitFile,
  encodeStreams,
  friendStreams,
  garminShareFile,
  garminShareId,
  garminShareName,
  hideTrackEnds,
  HIDE_ENDS_M,
  readGarminShare,
  shouldShareGarmin,
  sportShareFrom,
  type GarminShareInput,
  type GarminSharePrefs,
} from './garmin-share'

const START = 1_797_058_800
/** Metres north per degree of latitude. */
const M_PER_DEG = 111_195

/** A straight run north, `metres` long at 5 m/s, a sample a second; `still` seconds standing at the door first, wandering. */
function streams(metres: number, still = 0): GarminStreams {
  const moving = Math.round(metres / 5)
  const n = still + moving + 1
  const lat0 = 40.7
  const col = (f: (i: number) => number) => Float64Array.from({ length: n }, (_, i) => f(i))
  // standing still: a few metres of GPS wander each way, never ten from where it started
  const north = (i: number) => (i < still ? (i % 3) * 3 : (i - still) * 5)
  return {
    start: START,
    t: col((i) => i),
    length: n,
    hr: col((i) => 120 + (i % 30)),
    power: null,
    speed: col((i) => (i < still ? 0 : 5)),
    bikeCadence: null,
    runCadence: col(() => 85),
    swimCadence: null,
    elevation: col((i) => 10 + i / 100),
    distance: col((i) => Math.max(0, i - still) * 5),
    temperature: col(() => 18.5),
    lat: col((i) => lat0 + north(i) / M_PER_DEG),
    lon: col((i) => -74 + (i < still ? ((i % 2) * 2) / 84_000 : 0)),
    moving: col((i) => Math.max(0, i - still)),
    laps: [0, 200],
  }
}

const fit = (): GarminFitDetail => ({
  start: START,
  sessions: [{ start: START, sport: 'running', subSport: null, elapsedS: 600, te: 3.1, teAn: 1.2, garminLoad: 88, vo: 82, gct: 240, gctBal: 50.1, vr: 7.5, stride: 1.1, poolM: null, strokes: null, strokeM: null, stroke: null, lrBal: null, avgTemp: 19, maxTemp: 20, minTemp: 18, breaths: 32, sweatMl: 400, rpe: 6, feel: 75 }],
  laps: [
    { start: START, elapsedS: 300, timerS: 300, movingS: 300, distM: 1500, avgHr: 135, maxHr: 150, avgW: null, maxW: null, npW: null, avgSpd: 5, maxSpd: 5.5, avgCad: 85, maxCad: 90, upM: 3, downM: 1, kcal: 80, kind: 'active', trigger: 'distance', sport: 'running', stroke: null, lengths: null, strokes: null, vo: 82, gct: 240, stride: 1.1, vr: 7.5, avgTemp: 19 },
  ],
  lengths: [],
  zones: [{ session: 0, hrS: [10, 100, 200, 250, 40, 0], hrTop: [100, 120, 140, 160, 180], pwS: [5, 6], pwTop: [150, 210] }],
  dynamics: { t: Float64Array.from([START, START + 1, START + 2]), vo: Float64Array.from([81.5, 82, Number.NaN]), gct: Float64Array.from([240, 241, 239]), stride: null, vr: Float64Array.from([7.5, 7.6, 7.4]) },
  streams: null,
})

const activity = (extra: Partial<GarminShareInput> = {}): GarminShareInput => ({
  id: 'garmin-1',
  startedAt: START * 1000,
  sport: 'Run',
  subSport: null,
  group: 'run',
  source: 'garmin',
  device: 'Forerunner 265',
  movingS: 600,
  elapsedS: 620,
  distanceM: 3000,
  climbM: 6,
  avgHr: 135,
  maxHr: 162,
  avgW: null,
  npW: null,
  trainingEffect: { aerobic: 3.1, anaerobic: 1.2 },
  garminLoad: 88,
  garmin: { offsetS: -18_000, kcal: 240, avgRunCad: 85, rpe: 6, feel: 75, hrHist: { lo: 120, s: [100, 200, 300] }, files: { streams: 1, fit: 1 }, vo: 82 },
  ...extra,
})

const prefs = (extra: Partial<GarminSharePrefs> = {}, share: Partial<typeof DEFAULT_SHARE> = {}): GarminSharePrefs => ({ share: { ...DEFAULT_SHARE, ...share }, routes: true, hideEnds: false, ...extra })

/** The copy as a friend reads it back. */
const roundTrip = (a: GarminShareInput, g: GarminStreams | null, f: GarminFitDetail | null, p: GarminSharePrefs, zones: number[] | null = [93, 111, 130, 148, 167]) => {
  const built = garminShareFile(a, { streams: g, fit: f }, zones, p)
  return built ? readGarminShare(JSON.parse(JSON.stringify(built.file))) : null
}

const validPoints = (c: Float64Array | null) => (c ? Array.from(c).filter((x) => !Number.isNaN(x)).length : 0)

describe('a Garmin activity for friends', () => {
  it('goes up under its totals’ id, named with its kind and credited to Garmin and the device', () => {
    expect(garminShareId(activity())).toBe(`garmin-${START * 1000}`)
    expect(garminShareName(activity())).toBe('Run · Garmin Forerunner 265')
    expect(garminShareName(activity({ device: null, sport: 'OpenWaterSwim' }))).toBe('Open water swim · Garmin')
    const now = START * 1000 + 86_400_000
    expect(shouldShareGarmin(activity(), now)).toBe(true)
    expect(shouldShareGarmin(activity({ source: 'intervals' }), now)).toBe(false)
    expect(shouldShareGarmin(activity({ movingS: 30 }), now)).toBe(false)
    expect(shouldShareGarmin(activity(), now + 40 * 86_400_000)).toBe(false)
  })

  it('a ride is a feed card whose totals count as before, a run a profile entry', () => {
    const ride = activityFromGarmin(activity({ sport: 'Ride', group: 'ride', avgW: 201.26, npW: 220 }), prefs(), { powerTrace: [200, 210], streamsPath: 'community/garmin-1.json.gz' })
    expect(ride).toEqual(expect.objectContaining({ kind: 'garmin', name: 'Ride · Garmin Forerunner 265', movingS: 600, distanceM: 3000, climbM: 6, kj: 0, tss: null, avgPower: 201.3, np: 220, avgHr: 135, ftpW: null, weightKg: null, detail: null, streamsPath: 'community/garmin-1.json.gz' }))
    expect(activityFromGarmin(activity(), prefs({}, { heartRate: false }), { powerTrace: null, streamsPath: null }).avgHr).toBeNull()
    expect(sportShareFrom(activity(), null)).toEqual({ shareId: `garmin-${START * 1000}`, startedAt: START * 1000, name: 'Run · Garmin Forerunner 265', sport: 'run', movingS: 600, distanceM: 3000, climbM: 6, path: null })
  })

  it('by default sends the page in full: every number, the samples, the route, the FIT file’s laps, zones and running dynamics', () => {
    const s = roundTrip(activity(), streams(3000), fit(), prefs())!
    expect(s.a).toEqual(expect.objectContaining({ sport: 'Run', group: 'run', device: 'Forerunner 265', avgHr: 135, maxHr: 162, trainingEffect: { aerobic: 3.1, anaerobic: 1.2 }, garminLoad: 88 }))
    expect(s.a.garmin).toEqual({ kcal: 240, avgRunCad: 85, rpe: 6, feel: 75, hrHist: { lo: 120, s: [100, 200, 300] }, vo: 82 })
    expect(s.zones).toEqual([93, 111, 130, 148, 167])
    expect(s.streams!.length).toBe(601)
    expect(s.streams!.hr![10]).toBe(130)
    expect(s.streams!.speed![10]).toBe(5)
    expect(validPoints(s.streams!.lat)).toBe(601)
    expect(s.fit!.laps[0]!.avgHr).toBe(135)
    expect(s.fit!.zones[0]).toEqual({ session: 0, hrS: [10, 100, 200, 250, 40, 0], hrTop: [100, 120, 140, 160, 180], pwS: [5, 6], pwTop: [150, 210] })
    expect(Array.from(s.fit!.dynamics!.gct!)).toEqual([240, 241, 239])
    expect(s.fit!.sessions[0]).toEqual(expect.objectContaining({ te: 3.1, rpe: 6, feel: 75 }))
    expect(s.hidden).toBeNull()
  })

  it('never sends the device clock’s offset or which files the server keeps', () => {
    const built = garminShareFile(activity(), null, null, prefs())!
    const text = JSON.stringify(built.file)
    expect(text).not.toContain('offsetS')
    expect(text).not.toContain('files')
  })

  it('heart rate off: none anywhere', () => {
    const p = prefs({}, { heartRate: false })
    const s = roundTrip(activity(), streams(3000), fit(), p)!
    expect(s.a.avgHr).toBeNull()
    expect(s.a.maxHr).toBeNull()
    expect(s.a.garmin.hrHist).toBeUndefined()
    expect(s.zones).toBeNull()
    expect(s.streams!.hr).toBeNull()
    expect(s.fit!.laps[0]).toEqual(expect.objectContaining({ avgHr: null, maxHr: null }))
    expect(s.fit!.zones[0]).toEqual(expect.objectContaining({ hrS: null, hrTop: null, pwS: [5, 6] }))
  })

  it('FTP and weight off: Garmin’s power zones lose their edges; notes off: the watch’s questions go', () => {
    expect(roundTrip(activity(), null, fit(), prefs({}, { ftpWeight: false }))!.fit!.zones[0]).toEqual(expect.objectContaining({ pwS: [5, 6], pwTop: null }))
    const s = roundTrip(activity(), null, fit(), prefs({}, { notes: false }))!
    expect(s.a.garmin.rpe).toBeUndefined()
    expect(s.a.garmin.feel).toBeUndefined()
    expect(s.fit!.sessions[0]).toEqual(expect.objectContaining({ rpe: null, feel: null, te: 3.1 }))
  })

  it('charts off: the route alone; the route off too: no samples at all', () => {
    const s = roundTrip(activity(), streams(3000), fit(), prefs({}, { charts: false }))!
    expect(s.streams).not.toBeNull()
    expect(s.streams!.hr).toBeNull()
    expect(s.streams!.speed).toBeNull()
    expect(s.streams!.elevation).toBeNull()
    expect(validPoints(s.streams!.lat)).toBe(601)
    expect(s.fit!.dynamics).toBeNull()
    expect(roundTrip(activity(), streams(3000), fit(), prefs({ routes: false }, { charts: false }))!.streams).toBeNull()
  })

  it('Show my routes to friends off: the charts go, the track doesn’t', () => {
    const s = roundTrip(activity(), streams(3000), fit(), prefs({ routes: false }))!
    expect(s.streams!.lat).toBeNull()
    expect(s.streams!.lon).toBeNull()
    expect(s.streams!.hr).not.toBeNull()
    expect(s.hidden).toBeNull()
  })

  it('the whole page off: no copy at all', () => {
    expect(garminShareFile(activity(), { streams: streams(3000), fit: fit() }, null, prefs({}, { details: false }))).toBeNull()
  })
})

describe('Hide where I start and finish', () => {
  it('cuts the first and last 500 m off the track before it goes up', () => {
    const g = streams(3000)
    const s = roundTrip(activity(), g, null, prefs({ hideEnds: true }))!
    expect(s.hidden).toBe(HIDE_ENDS_M)
    const lat = s.streams!.lat!
    // 5 m a second: the first 100 samples and the last 100 are gone (give or take one at the edge), the middle stays,
    // and the samples' other columns too
    expect(Number.isNaN(lat[0]!)).toBe(true)
    expect(Number.isNaN(lat[98]!)).toBe(true)
    expect(lat[102]).toBeCloseTo(g.lat![102]!, 6)
    expect(lat[498]).toBeCloseTo(g.lat![498]!, 6)
    expect(Number.isNaN(lat[502]!)).toBe(true)
    expect(Number.isNaN(lat[600]!)).toBe(true)
    expect(validPoints(lat)).toBeGreaterThanOrEqual(397)
    expect(validPoints(lat)).toBeLessThanOrEqual(401)
    expect(s.streams!.hr!.length).toBe(601)
    // nothing of the ends is in what goes up, whatever reads it
    const built = garminShareFile(activity(), { streams: g, fit: null }, null, prefs({ hideEnds: true }))!
    const sent = readStreams((built.file as { streams: unknown }).streams)!
    const north = (i: number) => (sent.lat![i]! - 40.7) * 111_195
    const shown = Array.from({ length: sent.length }, (_, i) => i).filter((i) => !Number.isNaN(sent.lat![i]!))
    expect(Math.min(...shown.map(north))).toBeGreaterThan(499)
    expect(Math.max(...shown.map(north))).toBeLessThan(2501)
  })

  it('a track under a kilometre goes altogether, exactly 1 km too', () => {
    for (const m of [400, 999, 1000]) {
      const t = hideTrackEnds(streams(m))
      expect([m, t.lat, t.lon]).toEqual([m, null, null])
      const s = roundTrip(activity(), streams(m), null, prefs({ hideEnds: true }))!
      expect(s.streams!.lat).toBeNull()
      expect(s.hidden).toBe(HIDE_ENDS_M)
    }
    expect(validPoints(hideTrackEnds(streams(1100)).lat)).toBeGreaterThan(1)
  })

  it('counts no distance while the watch stands at the door wandering', () => {
    // two minutes standing still with GPS wander before setting off: the wander mustn't use up the 500 m
    const g = streams(3000, 120)
    const t = hideTrackEnds(g)
    const first = Array.from(t.lat!).findIndex((x) => !Number.isNaN(x))
    expect((g.lat![first]! - 40.7) * M_PER_DEG).toBeGreaterThanOrEqual(499)
  })

  it('with no track, nothing to cut', () => {
    expect(hideTrackEnds({ ...streams(3000), lat: null })).toEqual({ lat: null, lon: null })
    expect(friendStreams({ ...streams(3000), lat: null, lon: null }, prefs({ hideEnds: true })).streams!.lat).toBeNull()
  })
})

describe('the layout friends read', () => {
  it('samples go in the server’s layout and read back as they were', () => {
    const g = streams(3000)
    const back = readStreams(JSON.parse(JSON.stringify(encodeStreams(g))))!
    expect(back.length).toBe(g.length)
    expect(back.start).toBe(START)
    expect(Array.from(back.t)).toEqual(Array.from(g.t))
    for (const k of ['hr', 'speed', 'runCadence', 'elevation', 'distance', 'temperature', 'moving'] as const) {
      // whole numbers at the server's scales: a tenth of a metre, of a degree, a centimetre a second
      Array.from(g[k]!).forEach((v, i) => expect(Math.abs(back[k]![i]! - v)).toBeLessThanOrEqual(0.05 + 1e-9))
    }
    Array.from(g.lat!).forEach((v, i) => expect(back.lat![i]).toBeCloseTo(v, 6))
    expect(back.power).toBeNull()
    expect(back.laps).toEqual([0, 200])
  })

  it('what’s read from the FIT file reads back as it was', () => {
    const f = fit()
    const back = readFitFile(JSON.parse(JSON.stringify(encodeFitFile(f))))!
    expect(back.sessions).toEqual(f.sessions)
    expect(back.laps).toEqual(f.laps)
    expect(back.zones).toEqual(f.zones)
    expect(Array.from(back.dynamics!.t)).toEqual(Array.from(f.dynamics!.t))
    expect(Array.from(back.dynamics!.vr!)).toEqual([7.5, 7.6, 7.4])
    expect(Number.isNaN(back.dynamics!.vo![2]!)).toBe(true)
  })

  it('a copy this build doesn’t read, or a friend’s made-up one, is refused field by field', () => {
    expect(readGarminShare(null)).toBeNull()
    expect(readGarminShare({ v: 2, a: {} })).toBeNull()
    expect(readGarminShare({ v: 1, a: { startedAt: 1, sport: '<script>', movingS: 1 } })).toBeNull()
    const s = readGarminShare({ v: 1, a: { startedAt: 1, sport: 'Run', movingS: 60, device: 'x'.repeat(200), garmin: { kcal: 'lots', vo: 80, offsetS: 3600, files: { streams: 1 } } }, zones: [200, 100, 1, 2, 3], hidden: -5 })!
    expect(s.a.device).toBeNull()
    expect(s.a.garmin).toEqual({ vo: 80 })
    expect(s.zones).toBeNull()
    expect(s.hidden).toBeNull()
    expect(s.streams).toBeNull()
  })
})
