import type { CountryHour, CountryLook } from './countries'

// The sun going over while a ride's under way, for a country that wants it: its
// look at any place along the way is worked out between a few it's been given,
// so the light a rider climbs in is never the light they set out in.

/** A country's look this far along, m. */
export type LightAt = readonly [m: number, look: CountryLook]
export type MovingLight = Partial<Record<CountryHour, readonly LightAt[]>>

/** The sun's shadows over the land are worked out again once it's gone this far, degrees. */
export const SUN_STEP_DEG = 3

const hex = (c: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number]
const mixHex = (a: string, b: string, t: number): string =>
  `#${hex(a).map((v, i) => Math.round(v + (hex(b)[i]! - v) * t).toString(16).padStart(2, '0')).join('')}`

/** Between two looks. Where only one has the sun on the horizon, that comes and goes by `lowness`. */
export function mixLook(a: CountryLook, b: CountryLook, t: number): CountryLook {
  if (t <= 0) return a
  if (t >= 1) return b
  const n = (p: number, q: number) => p + (q - p) * t
  const c = (p: string, q: string) => mixHex(p, q, t)
  const [la, lb] = [a.low ?? b.low, b.low ?? a.low]
  return {
    ...a,
    sunAz: n(a.sunAz, b.sunAz),
    sunEl: n(a.sunEl, b.sunEl),
    sun: c(a.sun, b.sun),
    sunPower: n(a.sunPower, b.sunPower),
    sky: c(a.sky, b.sky),
    ground: c(a.ground, b.ground),
    skyPower: n(a.skyPower, b.skyPower),
    top: c(a.top, b.top),
    mid: c(a.mid, b.mid),
    horizon: c(a.horizon, b.horizon),
    haze: c(a.haze, b.haze),
    hazeSun: c(a.hazeSun, b.hazeSun),
    hazeM: n(a.hazeM, b.hazeM),
    cirrus: n(a.cirrus, b.cirrus),
    exposure: n(a.exposure, b.exposure),
    low: la && lb && { far: c(la.far, lb.far), cloud: c(la.cloud, lb.cloud), cloudShade: c(la.cloudShade, lb.cloudShade), deep: c(la.deep, lb.deep), softM: n(la.softM, lb.softM) },
    lowness: n(lownessOf(a), lownessOf(b)),
  }
}

/** How much of the horizon's own light a look has, 0 to 1. */
export const lownessOf = (l: CountryLook): number => l.lowness ?? (l.low ? 1 : 0)

/** The look `m` along, or null where this hour's light stays as it is. */
export function lightOn(moving: MovingLight | undefined, hour: CountryHour, m: number): CountryLook | null {
  const all = moving?.[hour]
  if (!all?.length) return null
  const k = all.findIndex(([at]) => at > m)
  if (k === 0) return all[0]![1]
  if (k < 0) return all.at(-1)![1]
  const [[from, a], [to, b]] = [all[k - 1]!, all[k]!]
  return mixLook(a, b, (m - from) / (to - from))
}
