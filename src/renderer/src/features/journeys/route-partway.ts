import type { JourneyChoice } from '../../journeys/choice'

// Carry on, or from the start (Ray's pick, December 2026: option A, on the route card): a road the rider has part-ridden
// offers both, carrying on by default; anything else (somewhere random, a famous start, no route) has nothing to carry on.

/** Under this far along, there's nothing worth carrying on from. */
export const PARTWAY_MIN_M = 100

export interface PartwayJourney {
  id: string
  courseId: string
  progressM: number
}

/** The course a choice rides, for a journey or a saved road: null for a one-off or none. */
export function courseOf(choice: JourneyChoice, journeys: readonly PartwayJourney[]): string | null {
  if (choice.kind === 'start') return choice.courseId
  if (choice.kind === 'continue') return journeys.find((j) => j.id === choice.journeyId)?.courseId ?? null
  return null
}

/**
 * The unfinished journey on the chosen road that the rider is partway along, or null. `journeys` are the unfinished
 * ones, newest first: carrying on means the latest. Choosing a journey always offers that journey itself.
 */
export function partwayJourney<J extends PartwayJourney>(choice: JourneyChoice, journeys: readonly J[]): J | null {
  if (choice.kind === 'continue') {
    const j = journeys.find((x) => x.id === choice.journeyId)
    return j && j.progressM >= PARTWAY_MIN_M ? j : null
  }
  if (choice.kind !== 'start') return null
  return journeys.find((j) => j.courseId === choice.courseId && j.progressM >= PARTWAY_MIN_M) ?? null
}

/** Picking a road in the chooser: one the rider is partway along carries on, unless they say otherwise on the card. */
export function carryOnByDefault(choice: JourneyChoice, journeys: readonly PartwayJourney[]): JourneyChoice {
  if (choice.kind !== 'start') return choice
  const j = partwayJourney(choice, journeys)
  return j ? { kind: 'continue', journeyId: j.id } : choice
}
