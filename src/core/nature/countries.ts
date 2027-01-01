// The made-up countries nature routes run through, by course id. Each is a
// square of land in metres, x east and y north from its middle, its heights in
// a file of its own (land.ts reads it); a new route adds a line here, its road
// in renderer/src/journeys/data and its land in features/journeys/nature.

import { BRISTLEFERN } from './bristlefern'
import { EVEREST } from './everest'
import { CINDERMAW } from './cindermaw'
import type { Land } from './land'
import type { Grower } from './plants'
import { RUSTBACK } from './rustback/country'

export interface Lake {
  name: string
  /** Its middle, in country metres. */
  x: number
  y: number
  /** Half its length and breadth. */
  a: number
  b: number
  /** How far round it's turned, radians. */
  turn: number
  /** The water's height. */
  z: number
  /** Which ragged edge it has. */
  seed: number
  /** How far its banks are laid by it, m (260); a lake with cliffs of its own has less. */
  bank?: number
}

export interface CountryLook {
  /** Where the sun is: compass degrees and degrees up. */
  sunAz: number
  sunEl: number
  sun: string
  sunPower: number
  /** Light from the sky above and off the ground below. */
  sky: string
  ground: string
  skyPower: number
  /** The sky itself: overhead, halfway and at the horizon. */
  top: string
  mid: string
  horizon: string
  /** Haze: its colour, its colour toward the sun, and how far you see before it's half taken over. */
  haze: string
  hazeSun: string
  hazeM: number
  /** Thin high cloud, 0 to 1. */
  cirrus: number
  exposure: number
  /** Where snow starts to lie. */
  snowM: number
  grass: [string, string]
  shrubs: [string, string, string]
  /** Red and orange low plants on the open ground, 0 to 1. */
  tundra: number
  /** How many of the trees have turned gold, 0 to 1. */
  golden: number
  /** What a sun on the horizon adds, at the start and the end of the day. */
  low?: LowSun
}

export interface LowSun {
  /** The horizon away from the sun, where the sky glows back at it. */
  far: string
  /** High cloud lit from below, and its shaded side. */
  cloud: string
  cloudShade: string
  /** What the last of the light is like low down, next to how it is on the tops (alpenglow: red below, gold above). */
  deep: string
  /** How soft the edge of a mountain's shadow is, in metres of height. */
  softM: number
}

/** A piece of a country's own scenery: metres from `at` (x east, y north, z up), and what its shader wants to know of each point. */
export interface Part {
  at: [number, number, number]
  pos: Float32Array<ArrayBuffer>
  /** Which way it faces, -127 to 127, four to a point. */
  nor: Int8Array<ArrayBuffer>
  along: Float32Array<ArrayBuffer>
  about: Uint8Array<ArrayBuffer>
  index: Uint32Array<ArrayBuffer>
}
/** Builds a piece by name, lit for the hour in `look`; null when there's no such piece. */
export type Builder = (id: string, look: CountryLook) => Part | null

export interface Country {
  courseId: string
  /** Where its middle is put on the globe: open sea, far from any road. */
  lat: number
  lon: number
  /** How wide and high the square is. */
  boxM: number
  /** Its height grid's cells across. */
  cells: number
  lakes: readonly Lake[]
  look: CountryLook
  /** The same country in a low sun, for a rider with the Golden hour pack. */
  golden: CountryLook
  /** Before the day and after it: the sun down on the horizon, the valleys in shade and the tops alight (hours.ts). */
  sunrise: CountryLook
  sunset: CountryLook
  /**
   * The shapes too small for its height file, for a country that isn't crags and meadows: the ground's height given what the
   * file has there. `near` is by the roadside, where the smallest are worked out too; `roadM` is how far off the road is.
   */
  shape?: (x: number, y: number, z: number, near: boolean, land: Land, roadM: number) => number
  /** Broken rock on top of all that, metres, right up to the road's verge. */
  rock?: (x: number, y: number, z: number) => number
  /** What covers the ground, a picture its own shaders read: four numbers to a place, 0 to 255, given its height. */
  cover?: (x: number, y: number, z: number, land: Land) => readonly [number, number, number, number]
  /** What grows there and where, in place of plants.ts's own spruces and shrubs. */
  grows?: Grower
  /** Shapes a height file can't hold (a wall that hangs over), built in the worker from a file of its own (land-client.ts `ROCKS`). */
  builds?: (file: Uint8Array, land: Land) => Builder
  /** How far a cutting or a bank goes up or down beside the road at the most, m (90). */
  vergeM?: number
  /** Within this of the road, no crag stands over it where the height file falls away, so a cliff's edge never hides what's below. */
  lipM?: number
  /** 1 where the road is on a bridge, so the ground goes on down under it. */
  spans?: (x: number, y: number) => number
  /** How far off anything is drawn, m, for one seen from high up (46,000). */
  seenM?: number
  /** How far either side of the middle the ground is laid level with the road, m (4.2): a trodden path has far less. */
  trodM?: number
  /** The way is climbed on foot, clipped to a rope, and not ridden. */
  onFoot?: boolean
  /** 1 where the ground drops away right under the way (a crevasse with a ladder over it), given the land. */
  cuts?: (x: number, y: number, land: Land) => number
  /** Reads what its file has after the heights, kept as `Land.extra`. */
  unpack?: (bytes: Uint8Array) => Uint8Array
  /** 1 where houses crowd the road, easing in and out of it, so a pet flying beside the rider comes in over their shoulder. */
  narrow?: (x: number, y: number) => number
  /** Its haze lies up to here before it thins, m (1400). */
  hazeBaseM?: number
}

/** The lights a country can be seen in. */
export type CountryHour = 'day' | 'golden' | 'sunrise' | 'sunset'

export const lookAt = (c: Country, hour: CountryHour): CountryLook => (hour === 'day' ? c.look : c[hour])

const AUTUMN: CountryLook = {
  sunAz: 116,
  sunEl: 29,
  sun: '#ffe9c8',
  sunPower: 4.3,
  sky: '#93b8ea',
  ground: '#7d6a48',
  skyPower: 2.05,
  top: '#1c56a6',
  mid: '#5a95d6',
  horizon: '#d3e1ec',
  haze: '#7fa6d6',
  hazeSun: '#e8e2d4',
  hazeM: 8_600,
  cirrus: 0.75,
  exposure: 0.98,
  snowM: 2260,
  grass: ['#7a6b30', '#a8853f'],
  shrubs: ['#8e2417', '#b8521c', '#c98a2a'],
  tundra: 1,
  golden: 0.3,
}

const TUSKHORN: Country = {
  courseId: 'tuskhorn-loop',
  lat: -33.25,
  lon: -135,
  boxM: 30_000,
  cells: 4096,
  lakes: [
    { name: 'Glacier lake', x: -6092.8, y: -2560, a: 560, b: 1050, turn: 0.15, z: 1398, seed: -4.76 },
    { name: 'Mirror tarn', x: 2880, y: 7104, a: 520, b: 300, turn: -0.3, z: 2208, seed: 2.25 },
    { name: 'Slab lake', x: 4288, y: -3916.8, a: 900, b: 470, turn: 0.1, z: 1508, seed: 3.35 },
  ],
  look: AUTUMN,
  golden: {
    ...AUTUMN,
    sunAz: 112,
    sunEl: 9,
    sun: '#ffb070',
    sunPower: 4.2,
    sky: '#8fa5da',
    ground: '#6b5548',
    skyPower: 1.6,
    top: '#2d4f92',
    mid: '#8c93bb',
    horizon: '#ffc98c',
    haze: '#8f96bd',
    hazeSun: '#ffbf86',
    cirrus: 1,
    grass: ['#6d6a30', '#9a7a3c'],
    shrubs: ['#8e2417', '#b8521c', '#a8622a'],
  },
  sunrise: {
    ...AUTUMN,
    sunAz: 97,
    sunEl: 5,
    sun: '#ffa044',
    sunPower: 8,
    sky: '#b0bde8',
    ground: '#94806c',
    skyPower: 2.8,
    top: '#1f55b8',
    mid: '#7fa6e0',
    horizon: '#ffc06a',
    haze: '#8a9ccb',
    hazeSun: '#ffb570',
    hazeM: 13_000,
    cirrus: 1,
    low: { far: '#f0b684', cloud: '#ff9a50', cloudShade: '#7f86c0', deep: '#ff8036', softM: 70 },
  },
  sunset: {
    ...AUTUMN,
    sunAz: 262,
    sunEl: 4,
    sun: '#ff8c30',
    sunPower: 8.4,
    sky: '#abaedb',
    ground: '#8c7064',
    skyPower: 2.6,
    top: '#152c78',
    mid: '#4f66b4',
    horizon: '#ff8424',
    haze: '#767cb4',
    hazeSun: '#ff8c44',
    hazeM: 13_000,
    cirrus: 1,
    low: { far: '#e09a78', cloud: '#ff7424', cloudShade: '#4e5190', deep: '#ff6c22', softM: 80 },
  },
}

export const COUNTRIES: readonly Country[] = [TUSKHORN, BRISTLEFERN, RUSTBACK, CINDERMAW, EVEREST]

export const countryOf = (courseId: string): Country | null => COUNTRIES.find((c) => c.courseId === courseId) ?? null

const EARTH_M = 6_378_137
const RAD = Math.PI / 180

/** A place on the globe in the country's own metres (the road was laid out the other way round, scripts/nature). */
export function toCountry(c: Pick<Country, 'lat' | 'lon'>, lat: number, lon: number): { x: number; y: number } {
  const k = 1 / Math.cos(c.lat * RAD)
  return {
    x: ((lon - c.lon) * RAD * EARTH_M) / k,
    y: ((Math.asinh(Math.tan(lat * RAD)) - Math.asinh(Math.tan(c.lat * RAD))) * EARTH_M) / k,
  }
}

export function fromCountry(c: Pick<Country, 'lat' | 'lon'>, x: number, y: number): { lat: number; lon: number } {
  const k = 1 / Math.cos(c.lat * RAD)
  return {
    lat: Math.atan(Math.sinh(Math.asinh(Math.tan(c.lat * RAD)) + (y * k) / EARTH_M)) / RAD,
    lon: c.lon + (x * k) / EARTH_M / RAD,
  }
}
