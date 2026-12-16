import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import type { Border } from '@core/journeys/countries'
import type { Journey } from '@core/journeys/progress'
import { displayElevation, distanceUnit, elevationUnit, formatLongDistance, type UnitSystem } from '@core/units'
import { journeyDays, journeyRideTotals, localStartOfDay, type JourneyDay, type JourneyRideTotals } from '@core/journeys/totals'
import { routeThumb, type RouteThumb } from '../routes/route-codec'
import { db } from '../db/db'
import { loadCourse } from './catalogue'

// What History's Journeys tab and a journey's page read: each journey with its rides from History, added up.

export interface JourneyStats {
  journey: Journey
  days: JourneyDay[]
  totals: JourneyRideTotals
}

async function statsOf(journeys: Journey[]): Promise<JourneyStats[]> {
  const ids = [...new Set(journeys.flatMap((j) => j.rides.map((r) => r.rideId)))]
  const rides = (await db().rides.bulkGet(ids)).filter((r) => r !== undefined)
  return journeys.map((journey) => {
    const days = journeyDays(journey, rides)
    return { journey, days, totals: journeyRideTotals(days, localStartOfDay) }
  })
}

/** Every saved journey with its totals: finished ones first (newest first), then those under way (latest ridden first). */
export function useJourneyStats(): JourneyStats[] | undefined {
  return useLiveQuery(async () => {
    const all = await db().journeys.toArray()
    const done = all.filter((j) => j.finishedAt !== null).sort((a, b) => b.finishedAt! - a.finishedAt!)
    const going = all.filter((j) => j.finishedAt === null && j.rides.length > 0).sort((a, b) => b.updatedAt - a.updatedAt)
    return statsOf([...done, ...going])
  }, [])
}

/** One journey with its totals; null once it's known not to exist. */
export function useOneJourneyStats(id: string): JourneyStats | null | undefined {
  return useLiveQuery(async () => {
    const j = await db().journeys.get(id)
    return j ? (await statsOf([j]))[0]! : null
  }, [id])
}

/** The whole course's profile, for a card or the page's header. */
export function useCourseThumb(courseId: string, slices: number): RouteThumb | null {
  const [shown, setShown] = useState<{ key: string; thumb: RouteThumb | null } | null>(null)
  const key = `${courseId}:${slices}`
  useEffect(() => {
    let live = true
    loadCourse(courseId)
      .then((c) => (c.route.profile.length > 2 ? routeThumb(c.route.profile, slices) : null))
      .catch(() => null)
      .then((thumb) => live && setShown({ key, thumb }))
    return () => {
      live = false
    }
  }, [courseId, slices, key])
  return shown?.key === key ? shown.thumb : null
}

export const distanceText = (m: number, units: UnitSystem) => `${formatLongDistance(m, units, m < 10_000 ? 1 : 0)} ${distanceUnit(units)}`

export function finishedOn(ms: number): string {
  return new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

export const climbText = (m: number | null, units: UnitSystem) => (m === null ? '—' : `${Math.round(displayElevation(m, units)).toLocaleString()} ${elevationUnit(units)}`)

/** Each shipped course's borders, loaded as the Passport asks for them (null while loading or unknown). */
export function useCourseBorders(courseIds: readonly string[]): ((courseId: string) => Border[] | null) | null {
  const key = [...new Set(courseIds)].sort().join(',')
  const [shown, setShown] = useState<{ key: string; byId: Map<string, Border[]> } | null>(null)
  useEffect(() => {
    let live = true
    const ids = key ? key.split(',') : []
    void Promise.all(
      ids.map((id) =>
        loadCourse(id)
          .then((c) => [id, c.milestones.filter((m) => m.kind === 'border').map((m) => ({ atM: m.atM, name: m.name }))] as const)
          .catch(() => null),
      ),
    ).then((rows) => live && setShown({ key, byId: new Map(rows.filter((r) => r !== null)) }))
    return () => {
      live = false
    }
  }, [key])
  if (shown?.key !== key) return null
  return (id) => shown.byId.get(id) ?? null
}

/** The latest saved journey on each course, for your own Passport's stamps to open. */
export function useJourneyIdsByCourse(on: boolean): Map<string, string> {
  return (
    useLiveQuery(async () => {
      if (!on) return new Map<string, string>()
      const all = (await db().journeys.toArray()).sort((a, b) => a.updatedAt - b.updatedAt)
      return new Map(all.map((j) => [j.courseId, j.id]))
    }, [on]) ?? new Map<string, string>()
  )
}
