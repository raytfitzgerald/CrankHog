// A rider's card in a crew race: what their own device puts up for the crew
// after each sync. The predicted bike split as the book's line (the model's,
// moved by their AI coach once a week when they have one, with the coach's
// one-line note), how it moved week to week, and a word on how training's
// going. Nothing else: never their rides, power, FTP or weight.
import type { PmcRow } from '../metrics/pmc'
import { addDays, dateKeyToMs, type DateKey } from '../workout/schedule'
import { mondayOf } from '../plan-import/model'
import type { Line } from './types'

export const RACE_CARD_VERSION = 1
/** How many weeks of predictions the card keeps. */
export const CARD_WEEKS = 16
/** The database takes a card up to this, bytes of jsonb text (supabase/migrations/*_crew_races.sql). */
export const RACE_CARD_DB_BYTES = 16_384
/** The coach looks at the line again after this long, ms. */
export const AI_LINE_EVERY_MS = 7 * 86_400_000
/** The most the coach may move the model's prediction, %, and widen or narrow its spread. */
export const AI_SHIFT_MAX_PCT = 5
export const AI_SPREAD = { min: 0.8, max: 1.5 } as const
export const NOTE_MAX = 160

export type TrainingStatus = 'building' | 'on-track' | 'behind' | 'tapering' | 'fresh' | 'raced'

export const STATUS_LABEL: Record<TrainingStatus, string> = {
  building: 'Building',
  'on-track': 'On track',
  behind: 'Behind',
  tapering: 'Tapering',
  fresh: 'Fresh',
  raced: 'Raced',
}

/** The coach's view of the line, from the last time they looked. */
export interface CoachTake {
  /** How far the coach moved the model's prediction, % (+ slower). */
  shiftPct: number
  /** What the coach did to the spread (×). */
  spread: number
  note: string | null
  coachName: string | null
  at: number
}

export interface RaceCard {
  v: typeof RACE_CARD_VERSION
  at: number
  line: { centerS: number; sigmaS: number; note: string | null; coachName: string | null } | null
  /** The prediction each week, by the week's Monday, oldest first. */
  weeks: { week: DateKey; s: number }[]
  status: TrainingStatus | null
  /** The coach's last look (kept so each sync applies it to the fresh model). */
  coach: CoachTake | null
}

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))

/** How training's going, from the fitness chart (CTL, ATL, TSB) up to today, with the race `days` away. */
export function trainingStatus(pmc: readonly PmcRow[], days: number): TrainingStatus | null {
  if (days < 0) return 'raced'
  const now = pmc.at(-1)
  if (!now) return null
  const then = pmc.at(-29) ?? pmc[0]!
  const week = pmc.at(-8) ?? pmc[0]!
  const rampPerWeek = (now.ctl - then.ctl) / 4
  if (days <= 3 && now.tsb >= 0) return 'fresh'
  // fatigue coming down ahead of the race while fitness holds
  if (days <= 21 && now.atl < week.atl - 3 && now.ctl >= week.ctl - 3) return 'tapering'
  if (rampPerWeek >= 2.5) return 'building'
  if (rampPerWeek >= -1) return 'on-track'
  return 'behind'
}

/** A card read back from the database, or null. */
export function readRaceCard(raw: unknown): RaceCard | null {
  if (!raw || typeof raw !== 'object') return null
  const c = raw as Partial<RaceCard>
  if (c.v !== RACE_CARD_VERSION) return null
  const line = c.line && typeof c.line.centerS === 'number' && typeof c.line.sigmaS === 'number' && c.line.centerS > 0 && c.line.sigmaS > 0 ? c.line : null
  const weeks = Array.isArray(c.weeks) ? c.weeks.filter((w) => w && typeof w.week === 'string' && typeof w.s === 'number').slice(-CARD_WEEKS) : []
  return {
    v: RACE_CARD_VERSION,
    at: typeof c.at === 'number' ? c.at : 0,
    line: line ? { centerS: line.centerS, sigmaS: line.sigmaS, note: typeof line.note === 'string' ? line.note.slice(0, NOTE_MAX) : null, coachName: typeof line.coachName === 'string' ? line.coachName.slice(0, 60) : null } : null,
    weeks,
    status: typeof c.status === 'string' && c.status in STATUS_LABEL ? c.status : null,
    coach: c.coach && typeof c.coach.shiftPct === 'number' && typeof c.coach.spread === 'number' ? c.coach : null,
  }
}

/** The coach's numbers kept inside their bounds. */
export function boundTake(t: { shiftPct: number; spread: number }): { shiftPct: number; spread: number } {
  return { shiftPct: clamp(Number.isFinite(t.shiftPct) ? t.shiftPct : 0, -AI_SHIFT_MAX_PCT, AI_SHIFT_MAX_PCT), spread: clamp(Number.isFinite(t.spread) ? t.spread : 1, AI_SPREAD.min, AI_SPREAD.max) }
}

/**
 * The card after this sync: the model's prediction (and spread) with the coach's last take on it, this week's value
 * in the weekly history, and the status. Null prediction (no course yet) keeps the history and drops the line.
 */
export function nextRaceCard(prev: RaceCard | null, model: { seconds: number; sigmaS: number } | null, status: TrainingStatus | null, coach: CoachTake | null, today: DateKey, now: number): RaceCard {
  const take = coach ? boundTake(coach) : { shiftPct: 0, spread: 1 }
  const centerS = model ? Math.round(model.seconds * (1 + take.shiftPct / 100)) : null
  const week = mondayOf(today)
  let weeks = (prev?.weeks ?? []).filter((w) => w.week !== week)
  if (centerS !== null) weeks = [...weeks, { week, s: centerS }]
  weeks = weeks.sort((a, b) => a.week.localeCompare(b.week)).slice(-CARD_WEEKS)
  return {
    v: RACE_CARD_VERSION,
    at: now,
    line: model && centerS !== null ? { centerS, sigmaS: Math.round(model.sigmaS * take.spread), note: coach?.note ?? null, coachName: coach?.coachName ?? null } : null,
    weeks,
    status,
    coach,
  }
}

/** Seconds the prediction moved since the week before (negative is faster), or null without two weeks to compare. */
export function weekChange(card: RaceCard | null): number | null {
  const w = card?.weeks ?? []
  if (w.length < 2) return null
  const last = w.at(-1)!
  const prev = w.at(-2)!
  // only last week's against this week's: a gap of weeks says nothing about "since last week"
  if (dateKeyToMs(last.week) - dateKeyToMs(prev.week) > 8 * 86_400_000) return null
  return last.s - prev.s
}

/** Whether the coach should look at the line again. */
export const coachDue = (card: RaceCard | null, now: number): boolean => !card?.coach || now - card.coach.at >= AI_LINE_EVERY_MS

/** The book's line from a rider's card, or null when they aren't in the book. */
export function lineOf(userId: string, card: RaceCard | null): Line | null {
  return card?.line ? { userId, centerS: card.line.centerS, sigmaS: card.line.sigmaS } : null
}

/** Whole weeks from today to the race, never negative. */
export const weeksOut = (today: DateKey, raceOn: DateKey): number => Math.max(0, Math.floor((dateKeyToMs(raceOn) - dateKeyToMs(today)) / (7 * 86_400_000)))

/** Days from today to the race (negative once it's gone). */
export const daysOut = (today: DateKey, raceOn: DateKey): number => Math.round((dateKeyToMs(raceOn) - dateKeyToMs(today)) / 86_400_000)

/** When results are due: a week after the race. A rider with no result by then counts as not starting. */
export const resultsDueAt = (raceOn: DateKey): number => dateKeyToMs(addDays(raceOn, 8))
