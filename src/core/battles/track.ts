// The training track (Ray, 24 December 2026): pick the moves you want charged
// and ride exactly those. The track builds one workout from the moves' asks, a
// rep for each charge a move has room for, and it's ridden as any workout is:
// recorded, saved, on the calendar and the feed, paying Hogbucks. Nothing here
// banks anything: the ride banks itself after it's saved, as every ride does,
// so a rep ridden short of its band just doesn't bank.

import type { Segment, Workout } from '../workout/model'
import { charges, MAX_CHARGES, type Bank } from './bank'
import { askSeconds, moveById, type AskPart, type Move } from './moves'

export const TRACK_MAX_MOVES = 6
export const TRACK_WARMUP_S = 8 * 60
export const TRACK_COOLDOWN_S = 5 * 60
/** Easy spinning between reps and between moves. */
export const TRACK_REST_S = 2 * 60
/** Easy is this share of FTP. */
export const TRACK_EASY = 0.5
/** An open-topped ask this far over FTP is ridden flat out with ERG off, not held by the trainer. */
export const SPRINT_FROM_PCT = 150

/** A move the track can set: one with an effort to ride, not the free one. */
export const onTrack = (m: Move | undefined): m is Move => !!m && !m.free && m.ask.length > 0

/** Reps a move has room for: one for each charge it's missing (none when it's full). */
export const roomFor = (bank: Bank, moveId: string): number => Math.max(0, MAX_CHARGES - charges(bank, moveId))

/**
 * Reps a move gets: as many as the rider asked for (`want`, kept within one and what it has room for), else one for
 * each charge it has room for, and one even when it's full.
 */
export const repsFor = (bank: Bank, moveId: string, want?: number): number => {
  const room = Math.max(1, roomFor(bank, moveId))
  return want === undefined ? room : Math.max(1, Math.min(room, Math.round(want)))
}

/** Where ERG holds a part: the middle of its band, or a little over the floor when it has no top. */
export function targetPct(p: AskPart): number {
  if (p.hi === null) return p.lo + Math.max(3, Math.round(p.lo * 0.05))
  return Math.max(p.lo + 2, Math.round((p.lo + p.hi) / 2))
}

function partSegment(m: Move, p: AskPart, rep: number, reps: number): Segment {
  const label = reps > 1 ? `${m.name} ${rep} of ${reps}` : m.name
  const cadence =
    p.rpmMin !== undefined || p.rpmMax !== undefined
      ? { ...(p.rpmMin !== undefined ? { low: p.rpmMin } : {}), ...(p.rpmMax !== undefined ? { high: p.rpmMax } : {}) }
      : undefined
  if (p.hi === null && p.lo >= SPRINT_FROM_PCT) return { kind: 'maxeffort', durationS: p.s, label, ...(cadence ? { cadence } : {}) }
  return {
    kind: 'steady',
    durationS: p.s,
    label,
    power: { unit: 'ftp', value: targetPct(p) / 100, low: p.lo / 100, ...(p.hi !== null ? { high: p.hi / 100 } : {}) },
    ...(cadence ? { cadence } : {}),
  }
}

const easy = (s: number, label: string): Segment => ({ kind: 'steady', durationS: s, label, power: { unit: 'ftp', value: TRACK_EASY } })

/** What's wrong with a pick, or null: at least one move, at most six, each one the track can set. */
export function trackProblem(moveIds: readonly string[]): string | null {
  if (!moveIds.length) return 'Pick a move to charge.'
  if (moveIds.length > TRACK_MAX_MOVES) return `Six moves at most in one session.`
  if (new Set(moveIds).size !== moveIds.length) return 'A move is picked twice.'
  for (const id of moveIds) if (!onTrack(moveById(id))) return `${moveById(id)?.name ?? id} can’t be ridden on the track.`
  return null
}

/** What the rider can change about a session: the warm-up and cool-down, and how long the easy spin between reps runs. */
export interface TrackOptions {
  readonly warmup: boolean
  readonly cooldown: boolean
  readonly restS: number
  /** How long the warm-up and cool-down run, s (Ray, 25 December 2026: "make the timing editable"); TRACK_WARMUP_S and TRACK_COOLDOWN_S when left out. */
  readonly warmupS?: number
  readonly cooldownS?: number
  /** Reps of each move the rider picked (Ray, 25 December 2026: "choose how many"); a move left out gets repsFor's. */
  readonly reps?: Readonly<Record<string, number>>
}
export const TRACK_DEFAULTS: TrackOptions = { warmup: true, cooldown: true, restS: TRACK_REST_S }
/** The easy spins between reps the rider can pick, s. */
export const TRACK_REST_CHOICES = [60, 120, 180] as const
/** What the picker's minus and plus go between, s: the warm-up and cool-down by the minute (0 is none), the easy spin by half minutes. */
export const TRACK_WARMUP_RANGE = { min: 0, max: 20 * 60, step: 60 } as const
export const TRACK_COOLDOWN_RANGE = { min: 0, max: 15 * 60, step: 60 } as const
export const TRACK_REST_RANGE = { min: 30, max: 5 * 60, step: 30 } as const
const clampTo = (v: number | undefined, r: { min: number; max: number; step: number }, d: number) =>
  Math.min(r.max, Math.max(r.min, Number.isFinite(v) ? Math.round(v! / r.step) * r.step : d))
/** The warm-up, cool-down and easy spin a session runs, s, kept inside the picker's ranges. */
export function trackTimes(opts: TrackOptions): { warmupS: number; cooldownS: number; restS: number } {
  return {
    warmupS: opts.warmup ? clampTo(opts.warmupS, TRACK_WARMUP_RANGE, TRACK_WARMUP_S) : 0,
    cooldownS: opts.cooldown ? clampTo(opts.cooldownS, TRACK_COOLDOWN_RANGE, TRACK_COOLDOWN_S) : 0,
    restS: clampTo(opts.restS, TRACK_REST_RANGE, TRACK_REST_S),
  }
}

/** What a step of the session is for: the warm-up, easy spinning, the cool-down, or one part of one rep of a move. */
export type TrackStep =
  | { readonly kind: 'warmup' | 'easy' | 'cooldown' }
  | { readonly kind: 'move'; readonly moveId: string; readonly rep: number; readonly reps: number; readonly part: number }

/** The session's steps and what each is for, side by side (one TrackStep a segment). Null for a bad pick. */
export function trackLayout(
  moveIds: readonly string[],
  bank: Bank,
  opts: TrackOptions = TRACK_DEFAULTS,
): { segments: Segment[]; steps: TrackStep[] } | null {
  if (trackProblem(moveIds)) return null
  const segments: Segment[] = []
  const steps: TrackStep[] = []
  const times = trackTimes(opts)
  if (times.warmupS > 0) {
    segments.push({ kind: 'ramp', role: 'warmup', durationS: times.warmupS, label: 'Warm up', from: { unit: 'ftp', value: 0.45 }, to: { unit: 'ftp', value: 0.7 } })
    steps.push({ kind: 'warmup' })
  }
  moveIds.forEach((id, i) => {
    const m = moveById(id)!
    const reps = repsFor(bank, id, opts.reps?.[id])
    for (let r = 1; r <= reps; r++) {
      m.ask.forEach((p, j) => {
        segments.push(partSegment(m, p, r, reps))
        steps.push({ kind: 'move', moveId: id, rep: r, reps, part: j })
        if (p.restS && j < m.ask.length - 1) {
          segments.push(easy(p.restS, 'Easy'))
          steps.push({ kind: 'easy' })
        }
      })
      const last = i === moveIds.length - 1 && r === reps
      if (!last) {
        segments.push(easy(times.restS, 'Easy'))
        steps.push({ kind: 'easy' })
      }
    }
  })
  if (times.cooldownS > 0) {
    segments.push({
      kind: 'ramp',
      role: 'cooldown',
      durationS: times.cooldownS,
      label: 'Cool down',
      from: { unit: 'ftp', value: 0.6 },
      to: { unit: 'ftp', value: 0.4 },
    })
    steps.push({ kind: 'cooldown' })
  }
  return { segments, steps }
}

/** The id every training track session's workout starts with. */
export const TRACK_ID_PREFIX = 'track-'

/** The session for these moves: warm up, each move's reps with easy spinning between, cool down. Null for a bad pick. */
export function trackWorkout(moveIds: readonly string[], bank: Bank, opts: TrackOptions = TRACK_DEFAULTS): Workout | null {
  const layout = trackLayout(moveIds, bank, opts)
  if (!layout) return null
  const names = moveIds.map((id) => moveById(id)!.name)
  return {
    id: `${TRACK_ID_PREFIX}${moveIds.join('.')}`.slice(0, 120),
    name: `Training track: ${names.length > 2 ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} more` : names.join(' and ')}`,
    description: `Ride each effort in its band and the move banks a charge for Hoggeymon fights. ${names.join(', ')}.`,
    tags: ['pet-battles'],
    sportType: 'bike',
    segments: layout.segments,
    source: 'builtin',
  }
}

/** How long the session runs, in seconds. */
export function trackSeconds(moveIds: readonly string[], bank: Bank, opts: TrackOptions = TRACK_DEFAULTS): number {
  const w = trackWorkout(moveIds, bank, opts)
  if (!w) return 0
  return w.segments.reduce((s, x) => s + (x.kind === 'intervals' ? x.repeat * (x.on.durationS + x.off.durationS) : x.durationS), 0)
}

/** Seconds of effort a move's reps take, for the list. */
export const repSeconds = (m: Move): number => askSeconds(m)
