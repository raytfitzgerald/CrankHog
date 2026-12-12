// A rider's predicted bike split on a race course, from what their own device
// knows: FTP, weight, bike, drag, and how they've been training. The model:
//
// 1. How hard: one equation for every race, effort = k × D(hours × (1 +
//    after)) (`raceIntensity`): D the share of FTP the rider can hold for
//    that long, `after` the racing left once off the bike (a triathlon's run),
//    `k` how much of it the kind of race is ridden at, times an FTP checked
//    against their recent power (`raceFtp`). A rider's own races move that
//    effort (`Effort`, calibrate.ts), and a rider can set it themselves.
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
  /** Drag area on race day as the rider gave it, m²: taken as it is, with no aero bars worked in. */
  raceCda?: number | null
  /** Rolling resistance on race day as the rider gave it: taken as it is, whatever the road. */
  crr?: number | null
}

/**
 * How hard the race is ridden: the share of FTP the rider's own races of this kind were ridden at (`races`, their
 * weighted average, and `weight`, how much those races count, calibrate.ts), with the usual effort for a race this
 * long counting as a quarter of a race beside them; with no race of this kind, the usual effort times `factor` (what
 * their races of other kinds say, 1 for none); or a share of FTP the rider set themselves (`share`), whatever the
 * length.
 */
export type Effort = { factor: number } | { share: number } | { races: number; weight: number }

/** How much the usual effort counts beside the rider's own races of the kind they're racing: a quarter of a race. */
export const RACE_PRIOR = 0.25

/**
 * How the power is spread over the course: `usual` harder up the climbs and easing down the descents, `even` the same
 * power everywhere, `climbs` pushing the climbs harder still (and easing more to make up for it).
 */
export type Pacing = 'usual' | 'even' | 'climbs'

/** The usual effort: what the model rides a rider with no races of their own at. */
export const USUAL_EFFORT: Effort = { factor: 1 }

export interface RaceSetup {
  kind: RaceKind
  /** Ridden in a bunch, drafting. */
  bunch: boolean
  /** The day's air temperature, °C, when the race's facts give one. */
  tempC: number | null
  /** How the power is spread over the course: the usual unless the rider chose (inputs.ts). */
  pacing?: Pacing
  /** How much of the air's drag drafting saves, 0 to 0.5, as the rider gave it (`raceDraft`). */
  draft?: number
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
 * The two numbers of the effort equation for each kind of race (`raceIntensity`): `after`, how much racing is left once
 * off the bike as a share of the bike's time (a triathlon's run, about 0.7; none for a bike race), and `k`, how much of
 * what the rider can hold for the whole of it they ride the bike at (1 for a time trial, lower where the race surges,
 * a bunch sets the pace or the run waits). Fitted so a 70.3 and a full come out where crews really ride, about 68 % and
 * 61 % of FTP for three and seven hours on the bike (Ray's decision, December 2026), and the other kinds where the
 * earlier rules had them.
 */
export const RACE_EFFORT: Readonly<Record<RaceKind, { k: number; after: number }>> = {
  // a short triathlon's bike just under what the rider can hold for the bike and run together (a sprint about 96 % of
  // FTP, an Olympic about 87 %); a long one further under, for eating, drinking and a half or a marathon still to come
  // (crews' real 70.3s)
  'tri-sprint': { k: 0.96, after: 0.7 },
  'tri-olympic': { k: 0.96, after: 0.7 },
  'tri-70.3': { k: 0.88, after: 0.7 },
  'tri-full': { k: 0.88, after: 0.7 },
  'time-trial': { k: 1, after: 0 },
  road: { k: 0.9, after: 0 },
  'gran-fondo': { k: 0.85, after: 0 },
  gravel: { k: 0.88, after: 0 },
  other: { k: 0.88, after: 0 },
}

/** How much of the air's drag riding in a bunch saves: a race the crew set as ridden in a bunch drafts this much unless the rider says otherwise. */
export const BUNCH_DRAFT = 0.3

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

/** D(t): the share of FTP a rider can hold for `hours` (the power-duration curve, `powerForDuration`). */
export const stamina = (hours: number): number => powerForDuration(1, hours * 3600)

/**
 * How hard the bike is ridden, as a share of FTP, for this kind of race with a bike split of `seconds`: the one effort
 * equation, k × D(hours × (1 + after)), with the kind's numbers (`RACE_EFFORT`).
 */
export function raceIntensity(kind: RaceKind, seconds: number): number {
  const { k, after } = RACE_EFFORT[kind]
  return k * stamina((Math.max(seconds, 60) / 3600) * (1 + after))
}

/**
 * How much harder (or easier) than average a piece at this grade is ridden: up to +20 % climbing, easing to a coast
 * down steep descents (`usual`); the same everywhere (`even`); or up to +35 % climbing (`climbs`). The average stays
 * what it was either way (`ride` scales it back).
 */
export function gradeFactor(gradePct: number, pacing: Pacing = 'usual'): number {
  if (pacing === 'even') return 1
  const push = pacing === 'climbs' ? 0.05 : 0.03
  const most = pacing === 'climbs' ? 1.35 : 1.2
  if (gradePct >= -2) return clamp(1 + push * gradePct, 0.8, most)
  return Math.max(0.15, 1 + 0.12 * (gradePct + 2) - 0.06)
}

/** A good position on aero bars, m²: the lowest a road CdA is brought down to for a time trial or triathlon. */
export const AERO_CDA = 0.24

/**
 * The drag area the model rides this race with, m²: the rider's own race-day figure when they gave one, otherwise a
 * time trial or a triathlon is ridden on aero bars, a road CdA coming down by up to a fifth, but never below a good
 * aero position (0.24), and never up; smoothly, so 0.29 and 0.30 come out next to each other.
 */
export function raceCda(rider: RiderModel, kind: RaceKind): number {
  if (rider.raceCda && rider.raceCda > 0) return rider.raceCda
  const tt = kind === 'time-trial' || isTriathlon(kind)
  return tt ? Math.min(rider.cda, Math.max(0.8 * rider.cda, AERO_CDA)) : rider.cda
}

/** The rolling resistance the model rides this race with: the rider's own when they gave one, else the road's. */
export const raceCrr = (rider: RiderModel, kind: RaceKind): number => (rider.crr && rider.crr > 0 ? rider.crr : kind === 'gravel' ? GRAVEL_CRR : RACE_ROAD_CRR)

/**
 * How much of the air's drag drafting saves in this race: none in a triathlon (age-groupers may not draft); else the
 * rider's own share when they gave one, else a bunch's when the race is ridden in one (`BUNCH_DRAFT`), else none: off
 * unless something says otherwise.
 */
export function raceDraft(setup: Pick<RaceSetup, 'kind' | 'bunch' | 'draft'>): number {
  if (isTriathlon(setup.kind)) return 0
  if (setup.draft !== undefined && Number.isFinite(setup.draft)) return clamp(setup.draft, 0, 0.5)
  return setup.bunch ? BUNCH_DRAFT : 0
}

/** The bike and air for this rider in this race: the drag area times (1 − draft). */
export function raceBike(rider: RiderModel, setup: RaceSetup, meanEleM: number): BikeParams {
  return {
    ...DEFAULT_BIKE,
    riderKg: rider.weightKg,
    bikeKg: rider.bikeKg,
    cda: raceCda(rider, setup.kind) * (1 - raceDraft(setup)),
    crr: raceCrr(rider, setup.kind),
    airDensity: airDensity(setup.tempC ?? 20, undefined, Math.max(0, meanEleM)),
  }
}

/** The share of FTP a race lasting `seconds` is ridden at with `effort`. */
export function effortShare(kind: RaceKind, seconds: number, effort: Effort): number {
  const share =
    'share' in effort
      ? effort.share
      : 'races' in effort
        ? (effort.races * effort.weight + raceIntensity(kind, seconds) * RACE_PRIOR) / (effort.weight + RACE_PRIOR)
        : raceIntensity(kind, seconds) * effort.factor
  return clamp(share, 0.3, 1.2)
}

/** Rides the pieces at average power `avgW`, shaped by grade; returns the time and each piece's power and time. */
function ride(pieces: readonly Piece[], avgW: number, bike: BikeParams, pacing: Pacing = 'usual') {
  let scale = 1
  let t = 0
  let watts: number[] = []
  let times: number[] = []
  for (let round = 0; round < 4; round++) {
    watts = pieces.map((p) => avgW * scale * gradeFactor(p.gradePct, pacing))
    times = pieces.map((p, i) => p.lengthM / clamp(steadySpeedForPower(watts[i]!, p.gradePct, bike), MIN_SPEED, MAX_SPEED))
    t = times.reduce((s, x) => s + x, 0)
    const mean = watts.reduce((s, w, i) => s + w * times[i]!, 0) / t
    scale *= avgW / mean
  }
  return { t, watts, times }
}

/** The course in pieces with the bike and air the model rides it with, or null when there's no course to ride. */
function setUp(profile: readonly ProfilePoint[], rider: RiderModel, setup: RaceSetup) {
  const pieces = coursePieces(profile)
  const distance = pieces.reduce((s, p) => s + p.lengthM, 0)
  if (pieces.length === 0 || distance < 500 || !(rider.ftpW > 0) || !(rider.weightKg > 0)) return null
  const meanEle = pieces.reduce((s, p) => s + p.eleM * p.lengthM, 0) / distance
  return { pieces, distance, bike: raceBike(rider, setup, meanEle) }
}

/**
 * The average power that rides the course in `seconds` (a real split, turnarounds and aid stations and all), W, shaped
 * by grade as the model rides it; null when no sane power does (under 20 W or over 1,500). `overhead` is what the
 * road model never rides that `seconds` has in it (0 for moving time alone).
 */
export function powerForSplit(profile: readonly ProfilePoint[], rider: RiderModel, setup: RaceSetup, seconds: number, overhead = COURSE_OVERHEAD): number | null {
  const c = setUp(profile, rider, setup)
  if (!c || !(seconds > 0)) return null
  const slow = 1 + overhead
  const timeAt = (w: number) => ride(c.pieces, w, c.bike, setup.pacing).t * slow
  let lo = 20
  let hi = 1500
  if (timeAt(lo) < seconds || timeAt(hi) > seconds) return null
  // more power, less time: halve the gap until it's within a tenth of a watt
  while (hi - lo > 0.1) {
    const mid = (lo + hi) / 2
    if (timeAt(mid) > seconds) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

/** The predicted bike split on the course at `effort` (the usual one unless given), or null when there's no course to ride. */
export function predictSplit(profile: readonly ProfilePoint[], rider: RiderModel, setup: RaceSetup, effort: Effort = USUAL_EFFORT): Prediction | null {
  const c = setUp(profile, rider, setup)
  if (!c) return null
  const { pieces, distance, bike } = c
  // what the road model never rides (turnarounds, corners, aid stations), spread along the course with the time it
  // takes; the whole split, that included, is what the intensity is set for
  const slow = 1 + COURSE_OVERHEAD
  // a first guess at 30 km/h, then round: the power for that long, the time at that power
  let seconds = distance / 8.33
  let result = ride(pieces, rider.ftpW * effortShare(setup.kind, seconds, effort), bike, setup.pacing)
  for (let i = 0; i < 8; i++) {
    const avgW = rider.ftpW * effortShare(setup.kind, result.t * slow, effort)
    result = ride(pieces, avgW, bike, setup.pacing)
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
