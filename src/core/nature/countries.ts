// The made-up countries nature routes run through, by course id. Each is a
// square of land in metres, x east and y north from its middle, its heights in
// a file of its own (land.ts reads it); a new route adds a line here, its road
// in renderer/src/journeys/data and its land in features/journeys/nature.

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
}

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
  /** The same country at the end of the day, for a rider with the Golden hour pack. */
  golden: CountryLook
}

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
    snowM: 2350,
    grass: ['#6d6a30', '#9a7a3c'],
    shrubs: ['#8e2417', '#b8521c', '#a8622a'],
  },
}

export const COUNTRIES: readonly Country[] = [TUSKHORN]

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
