// What a climb on foot (expedition.ts) came to, from the ride's own records: the height second by second, and when the
// climber was where. Every climb starts at base camp, so how far the ride has gone is how far along the course it is.
import { sampleAt } from '../routes/lookup'
import type { JourneyCourse } from './course'

export interface ClimbMark {
  name: string
  ele: number
  /** Moving time into the ride, s. */
  atS: number
  /** Said on the way up, at the top, or on the way down. */
  way: 'up' | 'top' | 'down'
}

export interface ClimbLog {
  /** Moving time in all, s, and the height every so often through it, m. */
  lengthS: number
  heights: readonly { atS: number; ele: number }[]
  /** The highest the climber stood, and when. */
  highest: { ele: number; atS: number }
  /** Metres climbed from base camp to there. */
  climbedM: number
  /** When they were at the top and back at base camp, s; null when they didn't get there. */
  summitS: number | null
  finishS: number | null
  marks: ClimbMark[]
}

/** The distance is rounded on its way into the records, m. */
const NEAR_M = 1
/** As high as the top, m, and the most the ride's distance can be out there. */
const AT_TOP_M = 0.3
const BEHIND_M = 60
/** Back at base camp, from this near, m: the ride stops counting as the climber stops. */
const HOME_M = 8
const MOST_POINTS = 400

/** `distance` and `altitude` by the second, a reading that's missing NaN. Null for a ride that never left base camp. */
export function climbLog(course: JourneyCourse, distance: ArrayLike<number>, altitude: ArrayLike<number>): ClimbLog | null {
  const top = course.summit
  const n = Math.min(distance.length, altitude.length)
  if (!top || n < 2) return null
  // the ride's own distance runs a few metres behind the climb's, so the top is known by its height, and how far behind
  // it was there puts the rest right
  let stood: number | null = null
  for (let i = 0; i < n && stood === null; i++) if (altitude[i]! > top.ele - AT_TOP_M && distance[i]! > top.atM - BEHIND_M) stood = i
  const behind = stood === null ? 0 : top.atM - distance[stood]!
  /** The first second they were `m` along the way, or null. */
  const when = (m: number, near = NEAR_M): number | null => {
    for (let i = 0; i < n; i++) if (distance[i]! + behind >= m - near) return i
    return null
  }
  const heights: { atS: number; ele: number }[] = []
  let highest = { ele: -Infinity, atS: 0 }
  const every = Math.max(1, Math.ceil(n / MOST_POINTS))
  for (let i = 0; i < n; i++) {
    const ele = altitude[i]!
    if (!Number.isFinite(ele)) continue
    if (ele > highest.ele) highest = { ele, atS: i }
    if (i % every === 0 || i === n - 1) heights.push({ atS: i, ele })
  }
  const base = course.route.profile[0]!.ele
  if (heights.length < 2 || highest.ele - base < 1) return null
  const summitS = stood ?? when(top.atM)
  // the top itself can fall between two of the points kept
  if (summitS !== null && !heights.some((h) => h.atS === highest.atS)) {
    heights.push(highest)
    heights.sort((a, b) => a.atS - b.atS)
  }
  const marks = course.milestones.flatMap((m): ClimbMark[] => {
    const atS = m.atM <= 0 ? null : m.atM === top.atM ? summitS : when(m.atM, m.atM >= course.lengthM ? HOME_M : NEAR_M)
    return atS === null ? [] : [{ name: m.name, ele: eleAt(course, m.atM), atS, way: Math.abs(m.atM - top.atM) < NEAR_M ? 'top' : m.atM < top.atM ? 'up' : 'down' }]
  })
  return { lengthS: n, heights, highest, climbedM: highest.ele - base, summitS, finishS: when(course.lengthM, HOME_M), marks }
}

const eleAt = (course: JourneyCourse, m: number): number => (course.summit && Math.abs(m - course.summit.atM) < NEAR_M ? course.summit.ele : sampleAt(course.route.profile, m).ele)
