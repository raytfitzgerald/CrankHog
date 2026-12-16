import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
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
