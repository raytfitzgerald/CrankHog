// A rider's predicted bike split on a race course, from what their own device
// knows: FTP, weight, bike, drag, and how they've been training. The model:
//
// 1. How hard: the power the rider can hold for the race's length, from an
//    FTP checked against their recent power (`raceFtp`). A triathlon's bike
//    is ridden well under that, leaving legs for the run: as hard as a
//    training stress budget allows for the time it takes (about 160 TSS for
//    a 70.3, 270 for a full distance), so a longer split is ridden easier;
//    other races take a power-duration curve from FTP, eased for the kind of
//    race.
// 2. Where: harder up the climbs, easing over the top and coasting down the
//    steep descents, scaled so the time-weighted average is that power.
// 3. How fast: each 100 m at its power, from the road model the trainer's
//    virtual speed uses (core/physics/bike.ts), on race roads rather than
//    the trainer's smooth one, in the race's air (heat and height), drafting
//    in a bunch, on aero bars for a time trial; then a little more for what
//    a road model never rides (turnarounds, corners, aid stations).
//
// The duration and the power depend on each other, so it goes round a few
// times. It's a model: the spread (`predictionSpread`) says how sure it is,
// and a rider's own past races tune it (calibrate.ts).
import { FTP_FROM_20MIN, type FtpEstimate } from '../metrics/cp'
import { airDensity, DEFAULT_BIKE, steadySpeedForPower, type BikeParams } from '../physics/bike'
import type { ProfilePoint } from '../routes/model'
import { isTriathlon, type RaceKind } from './types'

export interface RiderModel {
  ftpW: number
  weightKg: number
  /** Bike and kit, kg (Settings: virtual speed). */
  bikeKg: number
  /** Drag area in the rider's usual position, m² (Settings: virtual speed). */
  cda: number
}

export interface RaceSetup {
  kind: RaceKind
  /** Ridden in a bunch, drafting. */
  bunch: boolean
  /** The day's air temperature, °C, when the race's facts give one. */
  tempC: number | null
}

export interface Prediction {
  /** The bike split, s. */
  seconds: number
  /** Time-weighted average power, W. */
  avgPowerW: number
  /** Average power over FTP. */
  intensity: number
  /** The pacing plan: average power uphill (3 % and steeper), on the flat and gentle rollers, and downhill (−3 % and steeper); null where the course has none. */
  pacing: { upW: number | null; flatW: number | null; downW: number | null }
  /** Average speed, m/s. */
  speedMps: number
  /** Seconds into the race at points along the course (every few hundred metres), for running the race on the page. */
  timeline: { distM: number; s: number }[]
}

/** Pieces of course the model rides at one power and speed, m. */
const PIECE_M = 100
/** Descents are taken at no more than this, m/s (79 km/h): bends and brakes. */
const MAX_SPEED = 22
const MIN_SPEED = 1.5
/** Gravel's tyres roll slower. */
const GRAVEL_CRR = 0.006
/**
 * Race roads roll slower than the smooth road the trainer's virtual speed assumes (0.0033): worn and patched asphalt,
 * chip seal, a course shared with traffic cones.
 */
export const RACE_ROAD_CRR = 0.0045
/** Time a road model never rides, as a share of the split: turnarounds, corners, aid stations, a bottle grab. */
export const COURSE_OVERHEAD = 0.015
/**
 * The training stress a triathlon's bike can take and leave the legs for the run (TSS = IF² × hours × 100): the middle
 * of what coaches give age-groupers, about 160 for a 70.3 and 270 for a full distance. A longer split is ridden easier.
 */
export const TRI_BIKE_TSS = { 'tri-70.3': 160, 'tri-full': 270 } as const

export interface Piece {
  lengthM: number
  gradePct: number
  eleM: number
}

/** The course in 100 m pieces, each with its average grade (from the heights at either end) and height. */
export function coursePieces(profile: readonly ProfilePoint[]): Piece[] {
  const out: Piece[] = []
  if (profile.length < 2) return out
  let from = profile[0]!
  for (let i = 1; i < profile.length; i++) {
    const p = profile[i]!
    const len = p.distM - from.distM
    if (len >= PIECE_M || i === profile.length - 1) {
      if (len > 0) out.push({ lengthM: len, gradePct: Math.max(-25, Math.min(25, ((p.ele - from.ele) / len) * 100)), eleM: (p.ele + from.ele) / 2 })
      from = p
    }
  }
  return out
}

/** Power for a duration from FTP: an hour is FTP, shorter is more, longer falls away faster past the hour. */
export function powerForDuration(ftpW: number, seconds: number): number {
  const h = Math.max(60, seconds) / 3600
  return ftpW * (h <= 1 ? h ** -0.07 : h ** -0.15)
}

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))

/**
 * The FTP a race is ridden from: the rider's own, unless what their power shows (the FTP estimated from their best
 * efforts of the last 90 days) is more than 5 % away from it, then halfway between. A ramp test that read high, or an
 * FTP not touched since a summer of racing, moves the line less than it would.
 */
export function raceFtp(setW: number, estimatedW: number | null | undefined): number {
  if (!(estimatedW && estimatedW > 0) || Math.abs(estimatedW / setW - 1) <= 0.05) return setW
  return (setW + estimatedW) / 2
}

/**
 * The estimate `raceFtp` may weigh against the set FTP: one at least 85 % of it, from a critical power fit, or 95 % of
 * a best 20 minutes. Best efforts from an easy block (a critical power of 206 W, or a best 20 minutes of 200, against an
 * FTP of 285) fit well enough, but say how hard the rider has gone lately, not what they can do: weighed in, they'd
 * make the line slow, and a race ridden after such a block look fast. Null otherwise.
 */
export function usableEstimate(est: FtpEstimate, setW: number): number | null {
  if (!(est.ftpW && est.ftpW > 0)) return null
  const effort = est.method === 'cp' ? est.ftpW : est.ftpW / FTP_FROM_20MIN
  return effort >= 0.85 * setW ? est.ftpW : null
}

/**
 * intervals.icu's eFTP (its power model over all the rider's riding, rides done elsewhere too) as an estimate `raceFtp`
 * may weigh against the set FTP: from 85 % of it, the floor a best 20 minutes is held to (`usableEstimate`); lower says
 * how little hard riding there's been lately. Null otherwise.
 */
export function usableEftp(eftpW: number | null | undefined, setW: number): number | null {
  return eftpW && eftpW > 0 && eftpW >= 0.85 * setW ? eftpW : null
}

/** How hard the bike is ridden, as a share of FTP, for this kind of race lasting `seconds`. */
export function raceIntensity(kind: RaceKind, ftpW: number, seconds: number): number {
  const h = Math.max(seconds, 60) / 3600
  switch (kind) {
    case 'tri-full':
      return clamp(Math.sqrt(TRI_BIKE_TSS['tri-full'] / (100 * h)), 0.6, 0.78)
    case 'tri-70.3':
      return clamp(Math.sqrt(TRI_BIKE_TSS['tri-70.3'] / (100 * h)), 0.68, 0.85)
    case 'tri-olympic':
      return clamp(0.92 - 0.08 * (h - 1), 0.82, 0.95)
    case 'tri-sprint':
      return clamp(0.97 - 0.1 * (h - 0.5), 0.88, 1)
    case 'time-trial':
      return powerForDuration(ftpW, seconds) / ftpW
    case 'gran-fondo':
      return (0.85 * powerForDuration(ftpW, seconds)) / ftpW
    case 'road':
      return (0.9 * powerForDuration(ftpW, seconds)) / ftpW
    default:
      return (0.88 * powerForDuration(ftpW, seconds)) / ftpW
  }
}

/** How much harder (or easier) than average a piece at this grade is ridden: up to +20 % climbing, easing to a coast down steep descents. */
export function gradeFactor(gradePct: number): number {
  if (gradePct >= -2) return clamp(1 + 0.03 * gradePct, 0.8, 1.2)
  return Math.max(0.15, 1 + 0.12 * (gradePct + 2) - 0.06)
}

/** A good position on aero bars, m²: the lowest a road CdA is brought down to for a time trial or triathlon. */
export const AERO_CDA = 0.24

/** The bike and air for this rider in this race. */
export function raceBike(rider: RiderModel, setup: RaceSetup, meanEleM: number): BikeParams {
  // a time trial or a triathlon is ridden on aero bars: a road CdA comes down by up to a fifth, but never below a good
  // aero position (0.24), and never up; smoothly, so 0.29 and 0.30 come out next to each other
  const tt = setup.kind === 'time-trial' || isTriathlon(setup.kind)
  const cda = tt ? Math.min(rider.cda, Math.max(0.8 * rider.cda, AERO_CDA)) : rider.cda
  const draft = setup.bunch && !isTriathlon(setup.kind) ? 0.7 : 1
  return {
    ...DEFAULT_BIKE,
    riderKg: rider.weightKg,
    bikeKg: rider.bikeKg,
    cda: cda * draft,
    crr: setup.kind === 'gravel' ? GRAVEL_CRR : RACE_ROAD_CRR,
    airDensity: airDensity(setup.tempC ?? 20, undefined, Math.max(0, meanEleM)),
  }
}

/** Rides the pieces at average power `avgW`, shaped by grade; returns the time and each piece's power and time. */
function ride(pieces: readonly Piece[], avgW: number, bike: BikeParams) {
  let scale = 1
  let t = 0
  let watts: number[] = []
  let times: number[] = []
  for (let round = 0; round < 4; round++) {
    watts = pieces.map((p) => avgW * scale * gradeFactor(p.gradePct))
    times = pieces.map((p, i) => p.lengthM / clamp(steadySpeedForPower(watts[i]!, p.gradePct, bike), MIN_SPEED, MAX_SPEED))
    t = times.reduce((s, x) => s + x, 0)
    const mean = watts.reduce((s, w, i) => s + w * times[i]!, 0) / t
    scale *= avgW / mean
  }
  return { t, watts, times }
}

/** The predicted bike split on the course, or null when there's no course to ride. */
export function predictSplit(profile: readonly ProfilePoint[], rider: RiderModel, setup: RaceSetup): Prediction | null {
  const pieces = coursePieces(profile)
  const distance = pieces.reduce((s, p) => s + p.lengthM, 0)
  if (pieces.length === 0 || distance < 500 || !(rider.ftpW > 0) || !(rider.weightKg > 0)) return null
  const meanEle = pieces.reduce((s, p) => s + p.eleM * p.lengthM, 0) / distance
  const bike = raceBike(rider, setup, meanEle)
  // what the road model never rides (turnarounds, corners, aid stations), spread along the course with the time it
  // takes; the whole split, that included, is what the intensity is set for
  const slow = 1 + COURSE_OVERHEAD
  // a first guess at 30 km/h, then round: the power for that long, the time at that power
  let seconds = distance / 8.33
  let result = ride(pieces, rider.ftpW * raceIntensity(setup.kind, rider.ftpW, seconds), bike)
  for (let i = 0; i < 8; i++) {
    const avgW = rider.ftpW * raceIntensity(setup.kind, rider.ftpW, result.t * slow)
    result = ride(pieces, avgW, bike)
    if (Math.abs(result.t * slow - seconds) < 1) break
    seconds = result.t * slow
  }
  const { watts, times } = result
  const t = result.t * slow
  const band = (keep: (g: number) => boolean) => {
    let w = 0
    let s = 0
    pieces.forEach((p, i) => {
      if (keep(p.gradePct)) {
        w += watts[i]! * times[i]!
        s += times[i]!
      }
    })
    return s > 60 ? Math.round(w / s) : null
  }
  const avgPowerW = watts.reduce((s, w, i) => s + w * times[i]!, 0) / result.t
  // the time at each piece's end, kept to about 300 points
  const every = Math.max(1, Math.ceil(pieces.length / 300))
  const timeline: { distM: number; s: number }[] = [{ distM: 0, s: 0 }]
  let at = 0
  let d = 0
  pieces.forEach((p, i) => {
    at += times[i]! * slow
    d += p.lengthM
    if ((i + 1) % every === 0 || i === pieces.length - 1) timeline.push({ distM: Math.round(d), s: Math.round(at * 10) / 10 })
  })
  return {
    seconds: Math.round(t),
    avgPowerW: Math.round(avgPowerW),
    intensity: Math.round((avgPowerW / rider.ftpW) * 100) / 100,
    pacing: { upW: band((g) => g >= 3), flatW: band((g) => g > -3 && g < 3), downW: band((g) => g <= -3) },
    speedMps: distance / t,
    timeline,
  }
}

/**
 * How sure the prediction is, as one standard deviation in seconds: 4 % to start, more the further off the race is
 * (fitness changes), when the FTP is old (not tested or set for ten weeks), for a triathlon (pacing for the run), in a
 * bunch (the race decides the speed), and when no race of the rider's own has tuned the model (2 % with none, 1 % with
 * one); 3 % to 12 % in all.
 */
export function predictionSpread(seconds: number, f: { weeksOut: number; ftpAgeWeeks: number; kind: RaceKind; bunch: boolean; tunedBy?: number }): number {
  let share = 0.04
  share += Math.min(0.03, 0.0025 * Math.max(0, f.weeksOut))
  if (f.ftpAgeWeeks > 10) share += 0.01
  if (isTriathlon(f.kind)) share += 0.01
  else if (f.bunch) share += 0.02
  const tuned = f.tunedBy ?? 0
  share += tuned >= 2 ? 0 : tuned === 1 ? 0.01 : 0.02
  return Math.round(seconds * clamp(share, 0.03, 0.12))
}
