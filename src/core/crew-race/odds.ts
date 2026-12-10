// The crew race book's odds. Every rider's line is a normal distribution of
// their bike split (a centre and a spread, from their own device), so each
// market has a fair chance: under or over a time, one rider ahead of another,
// the fastest bike split in the crew. The odds are those chances written the
// American way (+135, −140) with no house cut: the bookie expects to break even.
import type { Line } from './types'

/** An outcome less likely than this (or more likely than 1 − this) isn't offered: the odds would be silly. */
export const OFFER_MIN_PROB = 0.03

/** The longest odds the book quotes on a leg, either way (the database refuses longer: supabase/migrations/*_crew_race_fixes.sql). */
export const ODDS_CAP = 5000
/** The longest a parlay pays, as American odds: beyond it the database (and the IPC contract) refuse the bet. */
export const PARLAY_CAP = 100_000

/** Whether these are odds a leg can carry: whole, from 100 to the cap either way. */
export const legOddsOk = (o: number): boolean => Number.isInteger(o) && Math.abs(o) >= 100 && Math.abs(o) <= ODDS_CAP
/** A line with no spread is taken as this sure instead, s, so nothing divides by zero. */
const MIN_SIGMA_S = 0.001
/** Simpson steps across the fastest bike split's integral (even). A few hundred is plenty for a normal curve. */
const FASTEST_STEPS = 400
const SQRT_2PI = Math.sqrt(2 * Math.PI)

// Hart's algorithm 5666 (1968), as Graeme West gives it in "Better approximations to cumulative normal functions"
// (2005): a ratio of polynomials near the middle, a continued fraction out in the tails.
const HART_NUM = [0.0352624965998911, 0.700383064443688, 6.37396220353165, 33.912866078383, 112.079291497871, 221.213596169931, 220.206867912376]
const HART_DEN = [0.0883883476483184, 1.75566716318264, 16.064177579207, 86.7807322029461, 296.564248779674, 637.333633378831, 793.826512519948, 440.413735824752]

const horner = (coeffs: readonly number[], x: number): number => coeffs.reduce((acc, c) => acc * x + c, 0)

/** The standard normal CDF, Φ(z), good to about 1e-14 (Hart via West). */
export function normCdf(z: number): number {
  if (Number.isNaN(z)) return NaN
  const x = Math.abs(z)
  let tail = 0 // Φ(−|z|)
  if (x < 37) {
    const e = Math.exp((-x * x) / 2)
    tail = x < 7.07106781186547 ? (e * horner(HART_NUM, x)) / horner(HART_DEN, x) : e / (x + 1 / (x + 2 / (x + 3 / (x + 4 / (x + 0.65))))) / 2.506628274631
  }
  return z > 0 ? 1 - tail : tail
}

const spread = (line: Line): number => Math.max(line.sigmaS, MIN_SIGMA_S)
const offerable = (p: number): boolean => p >= OFFER_MIN_PROB && p <= 1 - OFFER_MIN_PROB

/** The chance this rider's bike split comes in under `lineS`. */
export function probUnder(line: Line, lineS: number): number {
  return normCdf((lineS - line.centerS) / spread(line))
}

/** The chance a's bike split is faster than b's, the two taken as independent. */
export function probAhead(a: Line, b: Line): number {
  return normCdf((b.centerS - a.centerS) / Math.hypot(spread(a), spread(b)))
}

// Simpson's rule over [lo, hi] in `steps` (even) pieces.
function simpson(f: (x: number) => number, lo: number, hi: number, steps: number): number {
  const h = (hi - lo) / steps
  let sum = f(lo) + f(hi)
  for (let i = 1; i < steps; i++) sum += (i % 2 === 1 ? 4 : 2) * f(lo + i * h)
  return (sum * h) / 3
}

// Each rider's chance of the fastest split: the integral of their density times everyone else being slower, taken
// over their own centre ± 6 sigma, then scaled so the chances add up to exactly 1.
function fastestChances(lines: readonly Line[]): number[] {
  if (lines.length === 1) return [1]
  const raw = lines.map((line, i) => {
    const sd = spread(line)
    const integrand = (x: number): number => {
      const z = (x - line.centerS) / sd
      let othersSlower = 1
      lines.forEach((o, j) => {
        if (j !== i) othersSlower *= normCdf((o.centerS - x) / spread(o))
      })
      return (Math.exp((-z * z) / 2) / (SQRT_2PI * sd)) * othersSlower
    }
    return simpson(integrand, line.centerS - 6 * sd, line.centerS + 6 * sd, FASTEST_STEPS)
  })
  const sum = raw.reduce((a, b) => a + b, 0)
  return raw.map((p) => (sum > 0 ? p / sum : 1 / lines.length))
}

/** The chance this rider has the fastest bike split of all `lines`. A rider alone is sure of it; one not there, 0. */
export function probFastest(lines: readonly Line[], userId: string): number {
  const i = lines.findIndex((l) => l.userId === userId)
  return i < 0 ? 0 : (fastestChances(lines)[i] ?? 0)
}

/**
 * Fair American odds for a chance: a favourite (p ≥ 0.5) is −100p/(1−p), what you stake to win $100; an underdog
 * +100(1−p)/p, what $100 wins. Rounded to the nearest 5, never strictly between −100 and +100 (even money is +100),
 * and no longer than ±5000.
 */
export function americanFromProb(p: number): number {
  if (!(p > 0)) return ODDS_CAP
  if (p >= 1) return -ODDS_CAP
  const raw = p >= 0.5 ? (-100 * p) / (1 - p) : (100 * (1 - p)) / p
  // round the size, not the signed value, so −137.5 and +137.5 both go outwards
  const o = Math.sign(raw) * Math.round(Math.abs(raw) / 5) * 5
  return Math.min(ODDS_CAP, Math.max(-ODDS_CAP, o === -100 ? 100 : o))
}

/** Decimal odds (what a $1 stake returns, stake included): +135 is 2.35, −140 is 1.714… */
export function decimalFromAmerican(o: number): number {
  return o > 0 ? 1 + o / 100 : 1 + 100 / Math.abs(o)
}

/** The chance American odds stand for, fair with no house cut. */
export function probFromAmerican(o: number): number {
  return 1 / decimalFromAmerican(o)
}

/** American odds from decimal odds (over 1), rounded to whole numbers rather than 5s so a parlay keeps its price. */
export function americanFromDecimal(d: number): number {
  return d >= 2 ? Math.round((d - 1) * 100) : -Math.round(100 / (d - 1))
}

/** What a winning stake earns on top of getting the stake back, to the cent; nothing for odds that can't be (under 100 either way). */
export function profit(stake: number, odds: number): number {
  if (!Number.isFinite(odds) || Math.abs(odds) < 100) return 0
  const won = odds > 0 ? (stake * odds) / 100 : (stake * 100) / Math.abs(odds)
  return Math.round(won * 100) / 100
}

/** A parlay's odds: its legs' decimal odds multiplied, back to American. Needs one leg or more. */
export function parlayOdds(legOdds: readonly number[]): number {
  return americanFromDecimal(legOdds.reduce((d, o) => d * decimalFromAmerican(o), 1))
}

/** The spacing between a rider's lines, s: a minute under an hour, two under two hours, five beyond. */
export function lineStepS(centerS: number): number {
  return centerS < 3600 ? 60 : centerS < 7200 ? 120 : 300
}

/** One over/under line and the American odds on each side. */
export interface Offer {
  lineS: number
  under: number
  over: number
}

/** A rider's over/under lines: the main one nearest their prediction, and the others either side. */
export interface LineMenu {
  main: Offer | null
  more: Offer[]
}

function offerAt(line: Line, lineS: number): Offer | null {
  const p = probUnder(line, lineS)
  return offerable(p) ? { lineS, under: americanFromProb(p), over: americanFromProb(1 - p) } : null
}

/**
 * A rider's over/under lines. The main line is the prediction rounded to the nearest step (a 3:02 prediction gives a
 * 3:00 line); `more` is every other step mark within three sigma of the centre, ascending, leaving out any where
 * either side is too long a shot. The main line is null when it's a long shot itself (a very sure prediction just
 * off a step mark).
 */
export function lineMenu(line: Line): LineMenu {
  const step = lineStepS(line.centerS)
  const mainS = Math.round(line.centerS / step) * step
  const reach = 3 * spread(line)
  const more: Offer[] = []
  for (let s = Math.ceil((line.centerS - reach) / step) * step; s <= line.centerS + reach; s += step) {
    if (s === mainS || s <= 0) continue
    const offer = offerAt(line, s)
    if (offer) more.push(offer)
  }
  return { main: mainS > 0 ? offerAt(line, mainS) : null, more }
}

/** Head-to-head odds on a beating b and the other way round, or null when either side is too long a shot. */
export function h2hOdds(a: Line, b: Line): { a: number; b: number } | null {
  const p = probAhead(a, b)
  return offerable(p) ? { a: americanFromProb(p), b: americanFromProb(1 - p) } : null
}

/** Odds on each rider having the fastest bike split, favourite first, leaving out the long shots (and a rider alone). */
export function fastestOdds(lines: readonly Line[]): { userId: string; odds: number }[] {
  const chances = fastestChances(lines)
  return lines
    .map((l, i) => ({ userId: l.userId, p: chances[i] ?? 0 }))
    .filter((r) => offerable(r.p))
    .sort((x, y) => y.p - x.p)
    .map((r) => ({ userId: r.userId, odds: americanFromProb(r.p) }))
}

/** '+135', '−140' (a real minus sign), '+100' for even money. */
export function formatOdds(o: number): string {
  if (Math.abs(o) === 100) return '+100'
  return o < 0 ? `−${Math.abs(o)}` : `+${o}`
}
