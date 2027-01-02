// Which nature route the rider was on last: it has the large spot on the Routes page (Jackson, December 2026: "Keep the
// most recently ridden route as the large one").
import type { Journey } from '../journeys/progress'

/** The course ridden last of these, or null when none has been: a journey begun and never ridden doesn't count. */
export function lastRidden(courseIds: readonly string[], journeys: readonly (Pick<Journey, 'courseId'> & { rides: readonly { at: number }[] })[]): string | null {
  let best: { id: string; at: number } | null = null
  for (const j of journeys) {
    if (!courseIds.includes(j.courseId)) continue
    for (const r of j.rides) if (!best || r.at > best.at) best = { id: j.courseId, at: r.at }
  }
  return best?.id ?? null
}
