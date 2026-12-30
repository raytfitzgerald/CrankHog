// Saved journeys (Dexie): grand journeys and imported routes in progress.
import { newJourney, type Journey } from '@core/journeys/progress'
import type { JourneyCourse } from '@core/journeys/course'
import { db } from '../db/db'

export async function listJourneys(): Promise<Journey[]> {
  return (await db().journeys.toArray()).sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function getJourney(id: string): Promise<Journey | null> {
  return (await db().journeys.get(id)) ?? null
}

export async function saveJourney(j: Journey): Promise<void> {
  await db().journeys.put(j)
}

export async function deleteJourney(id: string): Promise<void> {
  await db().journeys.delete(id)
}

/** The rider's journey on a loop, which there's only one of (the latest, should two devices each have begun one). */
export async function loopJourney(courseId: string): Promise<Journey | null> {
  return (await listJourneys()).find((j) => j.courseId === courseId && j.loop === true) ?? null
}

export async function startJourney(course: JourneyCourse): Promise<Journey> {
  const j = newJourney(course, `j-${course.id}-${Date.now().toString(36)}`, Date.now())
  await saveJourney(j)
  return j
}
