// A line ridden at the rider's own past race pace (Race predictions →
// Advanced, "Your past race pace"). Every moving second of a past race's bike
// leg goes in the bucket of the grade it was ridden on (the grade measured
// over 150 m of road, so a watch's noisy height doesn't make a flat road a
// climb), adding its time and distance: a grade's pace is its time over its
// distance, time-weighted, so a headwind and a tailwind on the same grade
// count as the road really went. A smooth curve runs through the buckets,
// each grade drawing mostly on the buckets near it. Where the rider's races
// rode enough of a grade, the curve is their own; past the grades they rode
// it carries on from the edge with the road's physics, the power they held at
// the edge pushed up the steeper climbs or down the steeper descents, and it
// says so (`observed`). The coming course is then ridden 100 m at a time at
// the curve's pace for each piece's grade (no overhead on top: their pace
// already slowed for their races' turnarounds). Only a small summary of each race is kept (`PaceProfile`):
// never the ride itself.
import { powerForSpeed, steadySpeedForPower, type BikeParams } from '../physics/bike'
import type { ProfilePoint } from '../routes/model'
import { coursePieces, gradeFactor, type Pacing } from './predict'

/** How wide each grade's bucket is, %. */
export const BIN_PCT = 0.25
/** How much road a point's grade is measured over, m. */
export const GRADE_SPAN_M = 150
/** Slower than this (m/s) is a stop, an aid station or a turnaround, not riding: left out of the pace. */
export const STOPPED_MPS = 1.5
/** Faster than this (m/s, 90 km/h) is a GPS jump, not riding: left out too. */
export const MAX_SAMPLE_MPS = 25
/** How far a grade's neighbours count towards it, % of grade (a Gaussian's spread). */
export const KERNEL_PCT = 0.6
/** How much road near a grade (counted by that spread) its pace needs to be taken as the rider's own rather than extrapolated, m. */
export const SUPPORT_M = 300
/** The grades the curve covers, %: as steep as a course's 100 m pieces can be. */
export const CURVE_MIN_PCT = -25
export const CURVE_MAX_PCT = 25

const MIN_SPEED = 1.5
const MAX_SPEED = 22
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))

/** One past race's bike leg, summed by grade: `[bucket, seconds, metres]`, the bucket × BIN_PCT its grade. */
export interface PaceProfile {
  v: 1
  /** Where the ride came from: intervals.icu's FIT file, or one imported into the history. */
  source: 'intervals' | 'fit'
  /** When it was summed, ms. */
  at: number
  movingS: number
  distanceM: number
  bins: [number, number, number][]
}

/**
 * A moving second of a ride, as the FIT import makes them (core/ride/recorder.ts `RideRecord`): one record a moving
 * second, a gap a device left (Garmin's smart recording, a sample every few seconds) filled by holding the last
 * sample, so its distance stands still until the next real one.
 */
export interface PaceRecord {
  distance: number
  altitude: number | null
}

/** The height at `d` metres along, from points sorted by distance (linear between them, held at the ends). */
function heightAt(ds: readonly number[], hs: readonly number[], d: number): number {
  if (d <= ds[0]!) return hs[0]!
  const last = ds.length - 1
  if (d >= ds[last]!) return hs[last]!
  let lo = 0
  let hi = last
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (ds[mid]! <= d) lo = mid
    else hi = mid
  }
  const span = ds[hi]! - ds[lo]!
  return span > 0 ? hs[lo]! + ((hs[hi]! - hs[lo]!) * (d - ds[lo]!)) / span : hs[lo]!
}

/**
 * A ride's moving seconds summed by grade (`PaceProfile`), or null when it has no heights or under 5 km. Each move (a
 * record whose distance went on from the last that did) counts the road since that one and every second since it, so
 * the seconds a held sample stood still go with the road they were ridden over, however often the device recorded;
 * its grade is the one over the 150 m around it. A move slower than a walk (a stop) or faster than 90 km/h (a GPS
 * jump) is left out.
 */
export function profileFromRecords(records: readonly PaceRecord[], source: PaceProfile['source'], at: number): PaceProfile | null {
  const ds: number[] = []
  const hs: number[] = []
  for (const r of records) {
    if (r.altitude === null || !Number.isFinite(r.altitude) || !Number.isFinite(r.distance)) continue
    if (ds.length && r.distance <= ds[ds.length - 1]!) continue
    ds.push(r.distance)
    hs.push(r.altitude)
  }
  if (ds.length < 2 || ds[ds.length - 1]! - ds[0]! < 5000) return null
  const half = GRADE_SPAN_M / 2
  const lo = ds[0]! + half
  const hi = ds[ds.length - 1]! - half
  const acc = new Map<number, [number, number]>()
  let movingS = 0
  let distanceM = 0
  let lastI = -1
  let lastD = 0
  for (let i = 0; i < records.length; i++) {
    const d = records[i]!.distance
    if (!Number.isFinite(d)) continue
    if (lastI < 0) {
      lastI = i
      lastD = d
      continue
    }
    // a held sample: its second goes with the next move
    if (!(d > lastD)) continue
    const dt = i - lastI
    const dd = d - lastD
    lastI = i
    lastD = d
    const v = dd / dt
    if (v < STOPPED_MPS || v > MAX_SAMPLE_MPS) continue
    const mid = clamp(d - dd / 2, lo, hi)
    const grade = clamp(((heightAt(ds, hs, mid + half) - heightAt(ds, hs, mid - half)) / GRADE_SPAN_M) * 100, -25, 25)
    const bucket = Math.round(grade / BIN_PCT)
    const b = acc.get(bucket) ?? [0, 0]
    b[0] += dt
    b[1] += dd
    acc.set(bucket, b)
    movingS += dt
    distanceM += dd
  }
  if (movingS === 0) return null
  const bins = [...acc].sort((a, b) => a[0] - b[0]).map(([k, [s, m]]): [number, number, number] => [k, s, Math.round(m * 10) / 10])
  return { v: 1, source, at, movingS, distanceM: Math.round(distanceM), bins }
}

/**
 * Whether a summary matches the race it was read for: its distance within a tenth of the race's, and its moving time
 * too when that's known. One that doesn't (a ride file of something else, a device that mis-recorded) isn't kept.
 */
export function matchesRace(p: PaceProfile, race: { distanceM: number; movingS?: number | null }): boolean {
  const near = (a: number, b: number) => b > 0 && Math.abs(a / b - 1) <= 0.1
  return near(p.distanceM, race.distanceM) && (race.movingS == null || near(p.movingS, race.movingS))
}

/** A summary's content as a short hash: the same ride read on two devices signs the same, whenever it was read. */
export function paceHash(p: PaceProfile): string {
  let h = 2166136261
  const text = p.bins.map((b) => b.join(',')).join(';')
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return (h >>> 0).toString(36)
}

/** How far a pace split may be from the model's before it isn't trusted (the model's line instead): a ride misread, say. */
export const PACE_TRUST = { min: 0.8, max: 1.25 } as const

/** A past race's summary and how much it counts (half as much a year on, as the effort's tuning has it). */
export interface PaceSource {
  id: string
  profile: PaceProfile
  weight: number
}

/** The curve at one grade: the pace (s per m), how much of the rider's road sits near it, and whether it's theirs or extrapolated. */
export interface PacePoint {
  gradePct: number
  paceSPerM: number
  supportM: number
  observed: boolean
}

export interface PaceCurve {
  points: PacePoint[]
  /** The grades the rider's races cover, %: the lowest and highest observed. */
  observedFrom: number
  observedTo: number
}

/** The curve's point for a grade (the nearest on its grid, held at its ends). */
export function paceAt(curve: PaceCurve, gradePct: number): PacePoint {
  const i = clamp(Math.round((gradePct - CURVE_MIN_PCT) / BIN_PCT), 0, curve.points.length - 1)
  return curve.points[i]!
}

/**
 * The rider's pace by grade from their past races (`sources`), on a grid every BIN_PCT from −25 % to 25 %: each grade
 * the time over the distance of the buckets near it (each counted by a Gaussian of KERNEL_PCT and its race's weight),
 * observed where SUPPORT_M of road backs it. Elsewhere it carries on from the nearest observed grades with the road's
 * physics on `bike` (`pacing` shaping the power by grade as the model does): the power the rider held at the edge of
 * what they rode, pushed up the steeper climbs or down the steeper descents, or between two edges where they rode
 * nothing in the middle. `scale` multiplies that power everywhere, observed grades too (a full ridden from 70.3s);
 * `faster` makes every grade that much quicker (0.01 is 1 %). Null with no observed grade.
 */
export function buildPaceCurve(sources: readonly PaceSource[], bike: BikeParams, opts: { pacing?: Pacing; scale?: number; faster?: number } = {}): PaceCurve | null {
  const steps = Math.round((CURVE_MAX_PCT - CURVE_MIN_PCT) / BIN_PCT)
  const two = 2 * KERNEL_PCT * KERNEL_PCT
  const raw = Array.from({ length: steps + 1 }, (_, i) => {
    const g = CURVE_MIN_PCT + i * BIN_PCT
    let t = 0
    let m = 0
    for (const src of sources)
      for (const [k, s, d] of src.profile.bins) {
        const off = k * BIN_PCT - g
        if (Math.abs(off) > 4 * KERNEL_PCT) continue
        const w = src.weight * Math.exp(-(off * off) / two)
        t += w * s
        m += w * d
      }
    return { g, pace: m > 0 ? t / m : null, support: m }
  })
  const observed = raw.map((p) => p.pace !== null && p.support >= SUPPORT_M)
  if (!observed.some(Boolean)) return null
  // the power each observed grade took, before the grade shaped it: what carries over to the grades not ridden
  const base = raw.map((p, i) => (observed[i] ? powerForSpeed(1 / p.pace!, p.g, bike) / gradeFactor(p.g, opts.pacing) : null))
  const firstObs = observed.indexOf(true)
  const lastObs = observed.lastIndexOf(true)
  // the edges, steadied over the nearest grades the rider rode (a percent of grade)
  const edge = (from: number, dir: 1 | -1) => {
    const got: number[] = []
    for (let i = from; i >= 0 && i < base.length && got.length < 4; i += dir) if (base[i] !== null) got.push(base[i]!)
    return got.reduce((a, b) => a + b, 0) / got.length
  }
  const lowBase = edge(firstObs, 1)
  const highBase = edge(lastObs, -1)
  const baseAt = (i: number): number => Math.max(0, rawBaseAt(i))
  const rawBaseAt = (i: number): number => {
    if (base[i] !== null) return base[i]!
    if (i < firstObs) return lowBase
    if (i > lastObs) return highBase
    // a gap between grades the rider rode: between the powers either side
    let a = i
    let b = i
    while (base[a] === null) a--
    while (base[b] === null) b++
    return base[a]! + ((base[b]! - base[a]!) * (i - a)) / (b - a)
  }
  const scale = opts.scale ?? 1
  const faster = 1 + (opts.faster ?? 0)
  // riders brake down a steep descent: one steeper than they rode is never faster than the fastest they went downhill,
  // when they rode real descents (−3 % or steeper); from a flat race, the road's physics alone
  const topDownhill = raw.some((p, i) => observed[i] && p.g <= -3) ? Math.max(...raw.flatMap((p, i) => (observed[i] && p.g <= 0 ? [1 / p.pace!] : []))) : 0
  const phys = (w: number, g: number) => clamp(steadySpeedForPower(w * gradeFactor(g, opts.pacing), g, bike), MIN_SPEED, MAX_SPEED)
  const points = raw.map((p, i): PacePoint => {
    const physics = phys(baseAt(i), p.g)
    const asRidden = observed[i] ? 1 / p.pace! : i < firstObs && topDownhill > 0 ? Math.min(physics, topDownhill) : physics
    // another kind of race: each grade's speed moved by what the road's physics says that change of power does there,
    // so the rider's own braking and pacing carry over
    const own = scale === 1 ? asRidden : asRidden * (phys(baseAt(i) * scale, p.g) / physics)
    return { gradePct: p.g, paceSPerM: 1 / (own * faster), supportM: p.support, observed: observed[i]! }
  })
  return { points, observedFrom: raw[firstObs]!.g, observedTo: raw[lastObs]!.g }
}

/** A piece of the coming course as ridden at the rider's pace: where it starts, how long, its height and grade, and whether its pace is their own. */
export interface PacedPiece {
  fromM: number
  lengthM: number
  eleM: number
  gradePct: number
  observed: boolean
}

export interface PacePrediction {
  /** The split, s. */
  seconds: number
  /** The share of the course's distance ridden at the rider's own pace rather than extrapolated. */
  coverage: number
  pieces: PacedPiece[]
}

/**
 * The coming course ridden 100 m at a time at the curve's pace for each piece's grade. No overhead on top: the rider's
 * own pace already slowed for the turnarounds and corners of their races. Null without a course.
 */
export function predictFromPace(profile: readonly ProfilePoint[], curve: PaceCurve): PacePrediction | null {
  const pieces = coursePieces(profile)
  if (pieces.length === 0) return null
  let t = 0
  let d = 0
  let own = 0
  const out: PacedPiece[] = []
  for (const p of pieces) {
    const at = paceAt(curve, p.gradePct)
    t += p.lengthM * at.paceSPerM
    if (at.observed) own += p.lengthM
    out.push({ fromM: d, lengthM: p.lengthM, eleM: p.eleM, gradePct: p.gradePct, observed: at.observed })
    d += p.lengthM
  }
  if (d < 500) return null
  return { seconds: Math.round(t), coverage: own / d, pieces: out }
}

/** A past race's moving time as the curve would ride its own grades, s: how close another race's pace comes to it. */
export function movingTimeFromPace(profile: PaceProfile, curve: PaceCurve): number {
  return Math.round(profile.bins.reduce((t, [k, , m]) => t + m * paceAt(curve, k * BIN_PCT).paceSPerM, 0))
}

/** Whether a stored summary is one this version reads. */
export function isPaceProfile(v: unknown): v is PaceProfile {
  if (!v || typeof v !== 'object') return false
  const p = v as Partial<PaceProfile>
  return p.v === 1 && (p.source === 'intervals' || p.source === 'fit') && Array.isArray(p.bins) && p.bins.every((b) => Array.isArray(b) && b.length === 3 && b.every((x) => typeof x === 'number' && Number.isFinite(x)))
}
