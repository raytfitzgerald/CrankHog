// A saved journey: which course, how far along it the rider is, and the rides
// that got them there. Grand journeys and imported routes are saved; a drop
// is a one-off and isn't.
import { isLoop, type JourneyCourse, type JourneyKind } from './course'

export interface JourneyRide {
  rideId: string
  /** Epoch ms the ride ended. */
  at: number
  fromM: number
  /** On a loop this runs on past the lap's end, so `toM - fromM` is always what was ridden. */
  toM: number
}

export interface Journey {
  id: string
  courseId: string
  name: string
  kind: JourneyKind
  lengthM: number
  /** The furthest point reached, m. On a loop, where on the lap the next ride starts. */
  progressM: number
  createdAt: number
  updatedAt: number
  finishedAt: number | null
  rides: JourneyRide[]
  /** Ridden for laps: never finished, and there's one of it for each loop, which every ride of it goes on. */
  loop?: true
}

export function newJourney(course: JourneyCourse, id: string, now: number): Journey {
  return { id, courseId: course.id, name: course.name, kind: course.kind, lengthM: course.lengthM, progressM: 0, createdAt: now, updatedAt: now, finishedAt: null, rides: [], ...(isLoop(course) ? { loop: true as const } : {}) }
}

/** The journey after a ride that went from `fromM` to `toM`. A ride that doesn't move it leaves it alone. */
export function recordRide(j: Journey, ride: JourneyRide): Journey {
  if (j.rides.some((r) => r.rideId === ride.rideId)) return j
  if (j.loop) {
    if (ride.toM - ride.fromM < 1) return j
    return { ...j, progressM: ride.toM % j.lengthM, updatedAt: ride.at, rides: [...j.rides, ride] }
  }
  const toM = Math.min(j.lengthM, Math.max(ride.fromM, ride.toM))
  if (toM - ride.fromM < 1) return j
  const progressM = Math.max(j.progressM, toM)
  const finishedAt = j.finishedAt ?? (progressM >= j.lengthM - 1 ? ride.at : null)
  return { ...j, progressM, finishedAt, updatedAt: ride.at, rides: [...j.rides, { ...ride, toM }] }
}

/** How much of the road has been ridden so far, from its start: on a loop, the furthest round a lap, all of it once one is done. */
export function coveredM(j: Pick<Journey, 'progressM' | 'lengthM' | 'rides' | 'loop'>): number {
  return j.loop ? Math.min(j.lengthM, Math.max(0, ...j.rides.map((r) => r.toM))) : j.progressM
}

/** A ride's stretch of the road, in pieces that each run forward along it: on a loop, one more each time it passes the lap's end (a whole lap at most). */
export function stretches(r: Pick<JourneyRide, 'fromM' | 'toM'>, lengthM: number, loop = false): [number, number][] {
  if (!loop || lengthM <= 0) return [[r.fromM, r.toM]]
  const m = r.toM - r.fromM
  if (m >= lengthM) return [[0, lengthM]]
  const from = r.fromM % lengthM
  const to = from + m
  return to <= lengthM ? [[from, to]] : [[from, lengthM], [0, to - lengthM]]
}

/** Laps of a loop ridden in all, by the distance. */
export function lapsRidden(j: Pick<Journey, 'lengthM' | 'rides'>): number {
  return j.lengthM > 0 ? j.rides.reduce((a, r) => a + Math.max(0, r.toM - r.fromM), 0) / j.lengthM : 0
}

/** The day number the next ride would be (day 1 is the first ride). */
export function nextDay(j: Journey): number {
  return j.rides.length + 1
}

export interface JourneyTotals {
  rides: number
  distanceM: number
  /** Calendar days from the first ride to the last (1 for a single ride). */
  days: number
}

/** A moment's calendar day on the device's own clock, as a whole number (days since 1970 by the local date). */
export const localDay = (t: number): number => {
  const d = new Date(t)
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000)
}

/**
 * Calendar days from the first moment to the last, both counted: a ride at 18:00 and one at 08:00 the next morning
 * are 2 days, two rides on one day are 1. The finish card, Settings and the journey page all count with this.
 */
export function calendarDays(times: readonly number[], dayOf: (t: number) => number = localDay): number {
  if (times.length === 0) return 0
  const days = times.map(dayOf)
  return Math.max(...days) - Math.min(...days) + 1
}

export function journeyTotals(j: Journey, dayOf?: (t: number) => number): JourneyTotals {
  return { rides: j.rides.length, distanceM: j.rides.reduce((a, r) => a + (r.toM - r.fromM), 0), days: calendarDays(j.rides.map((r) => r.at), dayOf) }
}

/** The Strava title suffix and description lines for a ride on a journey. */
export function journeyRideText(o: { course: Pick<JourneyCourse, 'name' | 'lengthM' | 'kind' | 'start' | 'loopM' | 'summit'>; day: number | null; fromM: number; toM: number; passed: readonly string[] }): { title: string; description: string } {
  const km = (m: number) => (m / 1000).toFixed(m < 100_000 ? 1 : 0)
  const rodeKm = km(Math.max(0, o.toM - o.fromM))
  if (o.course.kind === 'drop') {
    return {
      title: o.course.name,
      description: [`Dropped at ${o.course.start} and rode ${rodeKm} km.`, ...(o.passed.length > 0 ? [`Passed ${o.passed.join(', ')}.`] : [])].join(' '),
    }
  }
  if (o.course.summit) {
    const { atM } = o.course.summit
    const went = o.toM >= o.course.lengthM - 5 ? 'to the summit and back to' : o.toM >= atM - 5 ? 'to the summit from' : 'up from'
    return { title: o.course.name, description: `Climbed ${o.course.name} ${went} ${o.course.start}, ${rodeKm} km.` }
  }
  const passed = o.passed.length > 0 ? [`Passed ${o.passed.join(', ')}.`] : []
  if (isLoop(o.course)) {
    return { title: o.course.name, description: [`${rodeKm} km round the ${o.course.name}, ${km(o.course.lengthM)} km a lap.`, ...passed].join(' ') }
  }
  const day = o.day !== null ? `day ${o.day}` : null
  const progress = `${km(Math.min(o.toM, o.course.lengthM))} of ${km(o.course.lengthM)} km`
  return {
    title: [o.course.name, day].filter(Boolean).join(', '),
    description: [`${o.course.name}${day ? `, ${day}` : ''}: ${rodeKm} km today, ${progress}.`, ...passed].join(' '),
  }
}
