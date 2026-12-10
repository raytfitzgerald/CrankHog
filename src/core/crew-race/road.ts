// Road to race day: the hours everyone in a crew race rode each week (totals
// from shared rides, as the crew board counts them), week by week or added
// up, beside how each rider's line moved those weeks, so the crew can see
// what the training did to the odds.
import { addDays, type DateKey } from '../workout/schedule'
import { weeksOut } from './card'

/** One rider's hours in one UTC week, as the database gives them (crew_race_hours). */
export interface WeekHours {
  userId: string
  /** The week's Monday. */
  week: DateKey
  movingS: number
}

/** The weeks the chart spans (Mondays, oldest first) and each rider's hours in them. */
export function hoursByWeek(rows: readonly WeekHours[], riders: readonly string[]): { weeks: DateKey[]; hours: Map<string, number[]> } {
  const weeks = [...new Set(rows.map((r) => r.week))].sort()
  const at = new Map(weeks.map((w, i) => [w, i]))
  const hours = new Map(riders.map((id) => [id, weeks.map(() => 0)]))
  for (const r of rows) {
    const row = hours.get(r.userId)
    const i = at.get(r.week)
    if (row && i !== undefined) row[i] = Math.round((r.movingS / 3600) * 10) / 10
  }
  return { weeks, hours }
}

/** A running total. */
export const runningTotal = (xs: readonly number[]): number[] => {
  let s = 0
  return xs.map((x) => Math.round((s += x) * 10) / 10)
}

/**
 * A rider's line in each of the chart's weeks, s, from their card's weekly history: the week's own line, or the one
 * before it held (lines move on Mondays); null before their first.
 */
export function linesByWeek(weeks: readonly DateKey[], history: readonly { week: DateKey; s: number }[]): (number | null)[] {
  const sorted = [...history].sort((a, b) => a.week.localeCompare(b.week))
  return weeks.map((w) => {
    // a line set any day of this week counts for it (a card's week is the rider's own Monday)
    const end = addDays(w, 6)
    let s: number | null = null
    for (const h of sorted) if (h.week <= end) s = h.s
    return s
  })
}

/** How far each week's line has moved since the first one in the chart, s (negative is faster). */
export function movesSinceFirst(lines: readonly (number | null)[]): (number | null)[] {
  const first = lines.find((s) => s !== null) ?? null
  return lines.map((s) => (s === null || first === null ? null : s - first))
}

/** How far the line moved in each week, s: null for the first week, or one with no line either side. */
export const weeklyMoves = (lines: readonly (number | null)[]): (number | null)[] => lines.map((s, i) => (i === 0 || s === null || lines[i - 1] == null ? null : s - lines[i - 1]!))

/** A week's label on the chart: weeks to the race, or race week. */
export const weekLabel = (week: DateKey, raceOn: DateKey): string => {
  const n = weeksOut(week, raceOn)
  return n === 0 ? 'Race wk' : String(n)
}
