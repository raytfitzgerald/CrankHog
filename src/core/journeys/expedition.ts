// A mountain climbed on foot, Everest the first (core/nature): up from base
// camp, over the top and back down, in one ride. Distance and height are the
// mountain's own, metre for metre; only the time is made up. Jackson's call
// (January 2027): about three hours at 2 W/kg to the top, and as much quicker
// as the rider is stronger. What the trainer is asked for is a small share of
// the slope, since no trainer holds a 50 % grade and no legs would turn one.
import { sampleAt } from '../routes/lookup'
import type { JourneyCourse } from './course'

/** To the top in this long, at this many watts a kilogram. */
export const SUMMIT_HOURS = 3
export const SUMMIT_WKG = 2

/** What a metre along the slope costs beside the height won, and the least it ever costs: nobody runs up the easy parts. */
const STEP_COST = 0.05
const LEAST_COST = 0.16
/** Steeper down than this is the way down; anything else on the way back is climbed. */
const DOWN_PCT = -2
/** Metres a second down the mountain at 1 W/kg, how much of any more power goes into it, and the most there is: a strong climber comes down quicker, but nobody runs. */
const DOWN_MPS = 2.2
const DOWN_POWER = 0.6
const DOWN_MOST_MPS = 5.5
/** The climber gathers and loses speed over about this long, s: power comes in bursts, steps don't. */
const EASE_S = 3
/** How finely the way left to the top is added up, m. */
const TOP_STEP_M = 50
/** Slower than this is standing still. */
const STILL_MPS = 0.02
/** The stop at the top, s of riding: time to look round before the way down. */
export const SUMMIT_REST_S = 24

/** The trainer's grade for the mountain's: gentler the steeper it gets, and no more than this. */
const TRAINER_MOST_PCT = 8
const TRAINER_DOWN_PCT = -1

/** Is it one to climb on foot? */
export const isExpedition = (c: Pick<JourneyCourse, 'summit'>): boolean => c.summit !== undefined

/** What a metre along the slope costs there, `slope` metres up for each. */
const cost = (slope: number): number => Math.max(LEAST_COST, slope + STEP_COST)

const slopeOf = (gradePct: number): number => gradePct / Math.hypot(100, gradePct)

/** Metres of cost in a second for each watt a kilogram: what makes it SUMMIT_HOURS at SUMMIT_WKG. */
export function climbRate(course: JourneyCourse): number {
  const top = course.summit?.atM ?? course.lengthM
  let all = 0
  const pts = course.route.profile
  for (let i = 1; i < pts.length && pts[i - 1]!.distM < top; i++) {
    const a = pts[i - 1]!
    const to = Math.min(top, pts[i]!.distM)
    all += cost(slopeOf(sampleAt(pts, (a.distM + to) / 2).gradePct)) * (to - a.distM)
  }
  return all / (SUMMIT_HOURS * 3600 * SUMMIT_WKG)
}

/** How fast the climber goes at `atM` on `wkg`, m/s, once they're going. */
export function climbSpeed(course: JourneyCourse, rate: number, atM: number, wkg: number): number {
  const { gradePct } = sampleAt(course.route.profile, atM)
  const down = atM > (course.summit?.atM ?? Infinity) && gradePct < DOWN_PCT
  return down ? Math.min(DOWN_MOST_MPS, DOWN_MPS * Math.min(wkg, wkg ** DOWN_POWER)) : (rate * wkg) / cost(slopeOf(gradePct))
}

/** How long from `atM` to the top at a steady `wkg`, s. Null past the top, or standing still. */
export function timeToTopS(course: JourneyCourse, rate: number, atM: number, wkg: number): number | null {
  const top = course.summit?.atM ?? 0
  if (atM >= top || !(wkg > 0)) return null
  const pts = course.route.profile
  let all = 0
  for (let m = atM; m < top; m += TOP_STEP_M) {
    const to = Math.min(top, m + TOP_STEP_M)
    all += cost(slopeOf(sampleAt(pts, (m + to) / 2).gradePct)) * (to - m)
  }
  return all / (rate * wkg)
}

export function stepClimb(was: number, to: number, dtS: number): number {
  const v = to + (was - to) * Math.exp(-dtS / EASE_S)
  return to === 0 && v < STILL_MPS ? 0 : v
}

/** What the trainer is asked for on a slope of `gradePct`. */
export const trainerGrade = (gradePct: number): number =>
  gradePct <= 0 ? Math.max(TRAINER_DOWN_PCT, gradePct / 10) : Math.round(TRAINER_MOST_PCT * (1 - Math.exp(-gradePct / 25)) * 100) / 100

/** How much oxygen there is in a breath up there, as a share of what there is by the sea: the standard atmosphere, set to the pressures measured on Everest. */
export const oxygenPct = (eleM: number): number => Math.round(100 * (1 - 2.25577e-5 * eleM * 0.955) ** 5.25588)

/** About how long to the top at a steady `wkg`, s. */
export const summitTimeS = (wkg: number): number => (SUMMIT_HOURS * 3600 * SUMMIT_WKG) / wkg
