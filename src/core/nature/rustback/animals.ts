import type { CountryHour } from '../countries'
import { HERDS } from './herds'

// The animals beside Rustback Canyon's road: which, where, and what they do.
// scripts/nature/rustback-herds.ts finds each group a place that's on open
// ground and in sight of the road, and writes herds.ts.

export type Animal = 'deer' | 'buck' | 'ram' | 'ewe' | 'horse' | 'pronghorn' | 'coyote' | 'hare' | 'mouse' | 'runner' | 'heron' | 'flyingHeron' | 'condor'

/**
 * `stand`: grazing or looking about, a head up as the rider comes by.
 * `run`: along a line of its own beside the road, keeping ahead of the rider, then away.
 * `scatter`: sitting until the rider's near, then off in hops.
 * `soar`: round and round overhead.
 */
export type Act = 'stand' | 'run' | 'scatter' | 'soar'

export interface Herd {
  act: Act
  /** How far round the lap it is, m. */
  m: number
  /** When it's out; always, if it doesn't say. */
  hours?: readonly CountryHour[]
  /** Each one: what it is, metres east and north, and which way it faces, degrees clockwise from north. */
  each: readonly (readonly [Animal, number, number, number])[]
  /** The line it runs, or flies: metres east and north by turns. */
  way?: readonly number[]
  /** How high it flies above the sea, and for `soar` how wide its rounds are, m. */
  z?: number
  round?: number
  /** For birds in the river: the height their feet are at, as the water's too deep for them to reach the bottom. */
  wade?: number
  /** The fastest it goes, m/s. */
  fast?: number
}

export { HERDS }

/** Who's out at an hour of the day. */
export const herdsAt = (hour: CountryHour): Herd[] => HERDS.filter((h) => !h.hours || h.hours.includes(hour))
