// The rider's own numbers for their crew race line, over the model's (Race
// predictions, at the top of Community). Each is null (or missing) until they
// set it, and the model's own is used: their FTP checked against their power,
// their weight, the bike and drag from Settings → Virtual speed with aero bars
// worked in, race roads' rolling resistance, and the effort their past races
// show. Never shared: only the line is.
import type { Tuning } from './calibrate'
import type { Effort, Pacing, RiderModel } from './predict'
import type { RaceKind } from './types'

export interface PredictionInputs {
  /** The FTP the race is ridden from, W. */
  ftpW: number | null
  /** Race-day weight, kg. */
  weightKg: number | null
  /** Bike and kit, kg. */
  bikeKg: number | null
  /** Drag area on race day, m², taken as it is (no aero bars worked in). */
  cda: number | null
  /** Rolling resistance on race day. */
  crr: number | null
  /** How much of the air's drag drafting saves, % (never in a triathlon; predict.ts `raceDraft`). */
  draftPct: number | null
  /** The share of FTP each kind of race is ridden at, %. */
  effortPct: Partial<Record<RaceKind, number>>
  /** Whether the coach's weekly take moves the line (it always gives the note). */
  coachMoves: boolean
  /** How the power is spread over the course (predict.ts `Pacing`). */
  pacing: Pacing
  /** What the rider said about their outdoor rides, by activity id (rides.ts): how hard each was, and the ones that don't count. */
  rides: Record<string, RideSay>
  /**
   * What the line is ridden from: the rider's own past race pace by grade (pace.ts), the default, which rides on the
   * model until a past race's ride is read; or the model.
   */
  basis: 'model' | 'pace'
  /** How much faster (or slower, below 0) than their past race pace, %. */
  pacePct: number
  /** The past race whose pace the line rides at, or null for all of them (recent ones counting more). */
  paceFrom: string | null
}

/** How hard an outdoor ride was, as the rider felt it (rides.ts). */
export type Hardness = 'easy' | 'steady' | 'hard' | 'all-out'
export const HARDNESS: readonly Hardness[] = ['easy', 'steady', 'hard', 'all-out']

/** What the rider said about one outdoor ride: how hard it was, and whether it counts (on unless they turned it off). */
export interface RideSay {
  hardness?: Hardness
  off?: boolean
}

export const NO_INPUTS: PredictionInputs = { ftpW: null, weightKg: null, bikeKg: null, cda: null, crr: null, draftPct: null, effortPct: {}, coachMoves: true, pacing: 'usual', rides: {}, basis: 'pace', pacePct: 0, paceFrom: null }

/** What each number may be set to, inclusive. */
export const INPUT_LIMITS = {
  ftpW: [50, 600],
  weightKg: [30, 250],
  bikeKg: [3, 40],
  cda: [0.15, 0.6],
  crr: [0.002, 0.012],
  draftPct: [0, 50],
  effortPct: [40, 110],
  pacePct: [-10, 10],
} as const

/** Whether `v` is a number the rider may set for `key`. */
export function inputOk(key: keyof typeof INPUT_LIMITS, v: number): boolean {
  const [lo, hi] = INPUT_LIMITS[key]
  return Number.isFinite(v) && v >= lo && v <= hi
}

/** The rider's bike, drag and tyres as they gave them: for every race the model rides, their past ones too. */
export function withEquipment(rider: RiderModel, inputs: PredictionInputs): RiderModel {
  return {
    ...rider,
    bikeKg: inputs.bikeKg ?? rider.bikeKg,
    ...(inputs.cda !== null ? { raceCda: inputs.cda } : {}),
    ...(inputs.crr !== null ? { crr: inputs.crr } : {}),
  }
}

/** The drafting a race is ridden with: the share the rider gave, else the race's own (predict.ts `raceDraft`). */
export const draftFor = (inputs: PredictionInputs): number | undefined => (inputs.draftPct !== null && inputOk('draftPct', inputs.draftPct) ? inputs.draftPct / 100 : undefined)

/** The rider on the coming race's day: their own FTP and weight when they gave them. Past races keep theirs as they were. */
export function withRaceDay(rider: RiderModel, inputs: PredictionInputs): RiderModel {
  return { ...rider, ftpW: inputs.ftpW ?? rider.ftpW, weightKg: inputs.weightKg ?? rider.weightKg }
}

/**
 * The effort a race of `kind` is ridden at: the share the rider set for it; else the share their races of that kind
 * were ridden at; else the usual one times what their other races say.
 */
export function effortFor(kind: RaceKind, inputs: PredictionInputs, tuning: Pick<Tuning, 'factor' | 'byKind'>): Effort {
  const own = inputs.effortPct[kind]
  if (own !== undefined && inputOk('effortPct', own)) return { share: own / 100 }
  const races = tuning.byKind?.[kind]
  return races ? { races: races.share, weight: races.weight } : { factor: tuning.factor }
}

/** Whether the rider set any number of their own. */
export const anyOwn = (inputs: PredictionInputs): boolean => inputsKey(inputs) !== ''

/**
 * What the rider set, as a short stable string for the line's fingerprint (calibrate.ts `tuningKey`), '' when they set
 * nothing: setting or clearing a number sets the line again at once.
 */
export function inputsKey(inputs: PredictionInputs): string {
  const parts: string[] = []
  for (const k of ['ftpW', 'weightKg', 'bikeKg', 'cda', 'crr', 'draftPct'] as const) if (inputs[k] !== null) parts.push(`${k}=${inputs[k]}`)
  for (const [kind, pct] of Object.entries(inputs.effortPct).sort(([a], [b]) => a.localeCompare(b))) if (pct !== undefined) parts.push(`effort.${kind}=${pct}`)
  if (!inputs.coachMoves) parts.push('coach=off')
  if (inputs.pacing !== 'usual') parts.push(`pacing=${inputs.pacing}`)
  const said = Object.entries(inputs.rides)
    .filter(([, r]) => r.off || r.hardness)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, r]) => `${id}:${r.off ? 'off' : (r.hardness ?? '')}`)
  if (said.length) parts.push(`rides=${said.join(',')}`)
  // past race pace is the default: only the model, a knob turned or one race picked says anything
  if (inputs.basis === 'model') parts.push('basis=model')
  else {
    if (inputs.pacePct !== 0) parts.push(`pace=${inputs.pacePct}`)
    if (inputs.paceFrom) parts.push(`paceFrom=${inputs.paceFrom}`)
  }
  return parts.join(';')
}
