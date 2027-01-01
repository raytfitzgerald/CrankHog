// A journey's course: the road (as a Route, so the route lookups work on it),
// how long it is, and its milestones. Built from the shipped journey data, or
// from a route the rider imported.
import { haversineM } from '../routes/geo'
import { sampleAt } from '../routes/lookup'
import type { Route, RoutePoint } from '../routes/model'
import { buildRoute } from '../routes/route'
import { buildProfile, summarize, type ProfileOptions } from '../routes/smooth'
import { decodePolyline } from './polyline'
import { prepCourse, type RoutePrep } from './prep'

/** 'nature' is a road made up for CrankHog, in country made up for it (core/nature). */
export type JourneyKind = 'drop' | 'grand' | 'nature' | 'route'
export type MilestoneKind = 'place' | 'summit' | 'border' | 'halfway' | 'finish'

/** One entry of the shipped catalogue (index.json): enough for the picker. */
export interface JourneyMeta {
  id: string
  name: string
  kind: Exclude<JourneyKind, 'route'>
  blurb: string
  start: string
  end: string
  lengthM: number
  gainM: number
  /** The road ends where it starts: ridden round and round, a lap `lengthM` long. */
  loop?: true
  /**
   * A mountain climbed on foot, up and back down in one ride (expedition.ts): the top, metres along the slope, and how
   * high it is. `gainM` is from the start to there. Every ride starts at the bottom; nothing is carried on.
   */
  summit?: { m: number; ele: number }
}

/** A shipped journey file, as scripts/journeys/build.mjs writes it. */
export interface JourneyData extends JourneyMeta {
  v: 1
  /** The road, as an encoded polyline. */
  line: string
  /** The line's steps to a degree, where it's finer than the usual 1e5. */
  linePerDeg?: number
  /** How far along each of the line's points is, m, where the road is too steep to measure on the map: along the slope. */
  alongM?: number[]
  /** Elevation every `stepM` metres along the road, m. */
  ele: { stepM: number; m: number[] }
  milestones: { m: number; name: string; kind: MilestoneKind }[]
  /**
   * Where the road is a bridge (scripts/journeys/bridges.mjs, from OpenStreetMap), metres along it as `ele`
   * counts them; `ele` is already laid straight across each. Older files have none.
   */
  bridges?: { m: [number, number]; name?: string; structure?: string }[]
}

/** A stretch of the road on a bridge: the 3D view builds the bridge there instead of pressing the ground up to the road. */
export interface Bridge {
  fromM: number
  toM: number
  name?: string
  /** OpenStreetMap's `bridge:structure` (suspension, arch, beam…), or the kind of bridge (viaduct, movable…). */
  structure?: string
}

export interface Milestone {
  atM: number
  name: string
  kind: MilestoneKind
}

export interface JourneyCourse {
  /** "paris-rome", or "route:<route id>" for an imported route. */
  id: string
  name: string
  kind: JourneyKind
  start: string
  end: string
  route: Route
  lengthM: number
  milestones: Milestone[]
  /** In order along the road; on an imported route, the ones its prep found (none before it's prepared). */
  bridges: Bridge[]
  /** An imported route that's a public course (a crew race's, Route.public): the real map may show it (`realMapAllowed`). */
  public?: boolean
  /**
   * Only to look at in 3D, on country made up for it (view-course.ts): a Flat ride's lap or a demo route. It's nowhere
   * on a map, so no view may ask the real one about it.
   */
  madeUp?: boolean
  /**
   * The road repeats every this many metres, and the rider goes back by one as a lap ends: laps laid end to end in
   * view-course.ts, or the whole course itself, a loop to ride (`isLoop`).
   */
  loopM?: number
  /** Climbed on foot, up to here and back down (JourneyMeta.summit). */
  summit?: { atM: number; ele: number }
}

// Shipped elevation is sparse (every 50 or 250 m), and on a road cut into a
// steep hillside it carries the slope above and below the road: heights wobble
// several metres from one sample to the next. So it's smoothed over a good few
// samples, not the 50 m the importers use on dense GPX tracks, and the grade is
// let change only as fast as a real road's does (4 % per 100 m). Measured on the
// Stelvio, Alpe d'Huez, Ventoux, Big Sur and London to Box Hill: each kilometre's
// average is unchanged, while the steepest moment went from 18-20 % (the real
// roads top out at 12-14 %) to 10-13 %, and the grade on screen no longer jumps
// 15 points in 100 m.
const PROFILE: Record<JourneyMeta['kind'], ProfileOptions> = {
  drop: { spacingM: 10, spikeWindowM: 0, smoothWindowM: 600, gradeBaselineM: 300, maxGradeChangePer10mPct: 0.4 },
  grand: { spacingM: 50, spikeWindowM: 0, smoothWindowM: 1000, gradeBaselineM: 500 },
  // drawn as a road, not read off a hillside: its heights are smooth already
  nature: { spacingM: 10, spikeWindowM: 0, smoothWindowM: 120, gradeBaselineM: 100, maxGradeChangePer10mPct: 0.4 },
}

/**
 * A mountain's heights are the real ones, so nothing is smoothed away and no slope is too steep: a point for each height
 * in the file, and the grade over this far.
 */
const MOUNTAIN_GRADE_M = 40
const mountainProfile = (stepM: number): ProfileOptions => ({
  spacingM: stepM, spikeWindowM: 0, smoothWindowM: 0, gradeBaselineM: MOUNTAIN_GRADE_M, maxGradePct: 99, maxGradeChangePer10mPct: Infinity, gainThresholdM: 0,
})

/** Metres up for a hundred along the slope, as metres up for a hundred across the map, which is what a grade is. */
const acrossMap = (slopePct: number): number => {
  const s = slopePct / 100
  return (s / Math.sqrt(Math.max(0.02, 1 - s * s))) * 100
}

/** Elevation at `distM` from the evenly spaced samples, linearly interpolated. */
function eleAt(ele: JourneyData['ele'], distM: number): number {
  const m = ele.m
  if (m.length === 0) return 0
  const x = Math.max(0, distM / ele.stepM)
  const i = Math.min(m.length - 1, Math.floor(x))
  const j = Math.min(m.length - 1, i + 1)
  return m[i]! + (m[j]! - m[i]!) * (x - i)
}

/** Road vertices plus points every `stepM` in between, each with its elevation. */
function densePoints(data: JourneyData): RoutePoint[] {
  const pts = decodePolyline(data.line, data.linePerDeg)
  const { alongM } = data
  if (alongM) return pts.map(([lat, lon], i) => ({ lat, lon, ele: eleAt(data.ele, alongM[i]!), distM: alongM[i]! }))
  const out: RoutePoint[] = []
  let dist = 0
  for (let i = 0; i < pts.length; i++) {
    const [lat, lon] = pts[i]!
    if (i > 0) {
      const [pLat, pLon] = pts[i - 1]!
      const seg = haversineM(pLat, pLon, lat, lon)
      if (seg < 0.5) continue
      const extra = Math.floor(seg / data.ele.stepM)
      for (let k = 1; k <= extra; k++) {
        const f = (k * data.ele.stepM) / seg
        if (f >= 1) break
        const d = dist + f * seg
        out.push({ lat: pLat + (lat - pLat) * f, lon: pLon + (lon - pLon) * f, ele: eleAt(data.ele, d), distM: d })
      }
      dist += seg
    }
    out.push({ lat, lon, ele: eleAt(data.ele, dist), distM: dist })
  }
  return out
}

/** Halfway (on anything long enough to have one) and the milestones in order. */
function withHalfway(lengthM: number, ms: Milestone[]): Milestone[] {
  const out = [...ms]
  if (lengthM >= 10_000) out.push({ atM: lengthM / 2, name: 'Halfway', kind: 'halfway' })
  return out.sort((a, b) => a.atM - b.atM)
}

/** This much of the lap is laid past each end of a loop while its heights are smoothed, so it's one road where it joins. */
const LOOP_LAP_M = 1000

/** A loop's points with the end of the lap before it and the start of the lap after, distances from the lap's own start. */
function lapped(points: readonly RoutePoint[], lengthM: number): RoutePoint[] {
  const shift = (p: RoutePoint, by: number): RoutePoint => ({ ...p, distM: p.distM + by })
  return [
    ...points.filter((p) => p.distM >= lengthM - LOOP_LAP_M && p.distM < lengthM - 0.5).map((p) => shift(p, -lengthM)),
    ...points,
    ...points.filter((p) => p.distM > 0.5 && p.distM <= LOOP_LAP_M).map((p) => shift(p, lengthM)),
  ]
}

function dataRoute(data: JourneyData): Route {
  const points = densePoints(data)
  const meta = { id: `journey:${data.id}`, name: data.name, source: 'journey' } as const
  if (data.summit) {
    const route = buildRoute(points, meta, mountainProfile(data.ele.stepM))
    const profile = route.profile.map((p) => ({ ...p, gradePct: acrossMap(p.gradePct) }))
    return { ...route, ...summarize(profile, mountainProfile(data.ele.stepM)), profile }
  }
  const route = buildRoute(points, meta, PROFILE[data.kind])
  if (!data.loop) return route
  // a lap's ends are one place, so they're smoothed as one stretch of road
  const around = lapped(points, route.distanceM)
  const smooth = buildProfile(around, PROFILE[data.kind])
  const lapStartM = -around[0]!.distM
  const profile = route.profile.map((p) => {
    const { ele, gradePct } = sampleAt(smooth, lapStartM + p.distM)
    return { ...p, ele, gradePct }
  })
  return { ...route, ...summarize(profile, PROFILE[data.kind]), profile, loop: true }
}

/** Whether a course is a loop to ride: the end of a lap is the start of the next. */
export const isLoop = (c: Pick<JourneyCourse, 'loopM' | 'lengthM'>): boolean => c.loopM !== undefined && c.loopM === c.lengthM

export function courseFromData(data: JourneyData): JourneyCourse {
  const route = dataRoute(data)
  const lengthM = route.distanceM
  const scale = data.lengthM > 0 ? lengthM / data.lengthM : 1
  const milestones = data.milestones.map((m) => ({ atM: Math.min(lengthM, m.m * scale), name: m.name, kind: m.kind }))
  const bridges = (data.bridges ?? [])
    .map(({ m: [from, to], name, structure }) => ({ fromM: from * scale, toM: Math.min(lengthM, to * scale), ...(name ? { name } : {}), ...(structure ? { structure } : {}) }))
    .filter((b) => b.toM > b.fromM)
    .sort((a, b) => a.fromM - b.fromM)
  return {
    id: data.id,
    name: data.name,
    kind: data.kind,
    start: data.start,
    end: data.end,
    route,
    lengthM,
    // a lap picked up partway has no halfway, and a mountain's is its top
    milestones: data.loop || data.summit ? milestones : withHalfway(lengthM, milestones),
    bridges,
    ...(data.loop ? { loopM: lengthM } : {}),
    ...(data.summit ? { summit: { atM: data.summit.m * scale, ele: data.summit.ele } } : {}),
    // its country is made up with it: there's nothing there on a real map
    ...(data.kind === 'nature' ? { madeUp: true } : {}),
  }
}

/**
 * An imported route as a journey: distance from watts along its road, no slope control. With its prep
 * (prep.ts: `route` already built with its heights), its bridges and towns, and where it starts and finishes.
 */
export function courseFromRoute(route: Route, prep?: RoutePrep): JourneyCourse {
  const p = prep ? prepCourse(prep) : null
  const lengthM = route.distanceM
  const end = p?.end ?? 'the finish'
  return {
    id: `route:${route.id}`,
    name: route.name,
    kind: 'route',
    start: p?.start ?? 'the start',
    end,
    route,
    lengthM,
    milestones: withHalfway(lengthM, [...(p?.places ?? []).filter((m) => m.atM < lengthM), { atM: lengthM, name: end, kind: 'finish' }]),
    bridges: (p?.bridges ?? []).filter((b) => b.fromM < lengthM).map((b) => ({ ...b, toM: Math.min(lengthM, b.toM) })),
    ...(route.public ? { public: true } : {}),
  }
}

/** The bridge the road is on at `atM`, if any (`bridges` in order). */
export function bridgeAt(bridges: readonly Bridge[], atM: number): Bridge | null {
  let lo = 0
  let hi = bridges.length - 1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    const b = bridges[mid]!
    if (atM < b.fromM) hi = mid - 1
    else if (atM > b.toM) lo = mid + 1
    else return b
  }
  return null
}
