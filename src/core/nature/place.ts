import type { Country } from './countries'

// Places on the globe and in a country's own metres. On its own, as countries
// import what a country's made of, and that needs its way through.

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
