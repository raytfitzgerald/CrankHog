// Feat pets (Ray, 24 December 2026: "yes please add them all"): 108 pets that aren't on the minutes ladder. Each is
// unlocked by doing something on a ride (dex/text-feats.ts says what, in words), and from then on it can turn up on a
// real ride at its rarity: about once in that many ridden minutes (RARITY). This file is the part worked out from the
// rides: which feats a ride and the rides before it have done. A feat it can't tell yet (weather, friends, the Locker,
// the road's shape) stays locked; its words still say how, and later batches add the checks.
//
// Everything here comes from saved ride summaries and the rider's own clock, passed in, so it's pure and every device
// of the rider's comes to the same feats from the same rides.

import { FEAT_PETS, RARITY, type FeatPet } from './dex/text-feats'

/** A ride as feats read it: its summary's numbers and its start and end on the rider's clock. */
export interface FeatRide {
  readonly id: string
  readonly startedAt: number
  readonly movingS: number
  readonly elapsedS: number
  readonly distanceM: number
  readonly elevationGainM: number | null
  readonly avgPower: number | null
  readonly maxPower: number | null
  readonly np: number | null
  readonly intensityFactor: number | null
  readonly tss: number | null
  readonly avgCadence: number | null
  /** Metres a second. */
  readonly avgSpeed: number | null
  readonly maxSpeed: number | null
  readonly powerZonesS: readonly number[]
  readonly mmp: readonly { readonly durationS: number; readonly watts: number }[]
  readonly weightKg: number | null
  readonly kind: string
  readonly workout: boolean
  readonly ftpRaised: boolean
  readonly notes: string
  /** The rider's clock at the start and the end. */
  readonly start: Clock
  readonly end: Clock
}

export interface Clock {
  readonly y: number
  /** 1 to 12. */
  readonly mo: number
  readonly d: number
  readonly h: number
  /** 0 Sunday to 6 Saturday. */
  readonly dow: number
}

/** The rider's clock for a time, from the host's local time (the renderer's; tests pass their own). */
export const clockOf = (t: number): Clock => {
  const d = new Date(t)
  return { y: d.getFullYear(), mo: d.getMonth() + 1, d: d.getDate(), h: d.getHours(), dow: d.getDay() }
}

const km = (r: FeatRide) => r.distanceM / 1000
const hours = (r: FeatRide) => r.movingS / 3600
const best = (r: FeatRide, s: number) => r.mmp.find((m) => m.durationS === s)?.watts ?? 0
const dayKey = (c: Clock) => `${c.y}-${c.mo}-${c.d}`
const notes = (r: FeatRide) => r.notes.toLowerCase()
const night = (c: Clock) => c.h >= 20 || c.h < 4

/** A new best at `s` seconds over every ride before it. */
const newBest = (r: FeatRide, before: readonly FeatRide[], s: number, by: (x: FeatRide) => number = (x) => best(x, s)): boolean =>
  before.length > 0 && by(r) > 0 && by(r) > Math.max(...before.map(by))

/** Whole days since 1970 on the rider's clock. */
const dayNumber = (c: Clock) => Math.floor(Date.UTC(c.y, c.mo - 1, c.d) / 86_400_000)

/** `n` days in a row, among these, ending on any of them. */
function runOfDays(days: readonly number[], n: number): boolean {
  const set = new Set(days)
  return [...set].some((d) => Array.from({ length: n }, (_, i) => d - i).every((x) => set.has(x)))
}

function palindrome(m: number): boolean {
  const s = (m / 1000).toFixed(2).replace('.', '')
  return s.length >= 3 && s === [...s].reverse().join('')
}

/** Sum of the gels a rider says they had, in notes like "3 gels". */
const gels = (r: FeatRide) => [...notes(r).matchAll(/(\d+)\s*gels?\b/g)].reduce((a, m) => a + Number(m[1]), 0)

type Check = (r: FeatRide, before: readonly FeatRide[]) => boolean

/** The feats a ride can be checked for now, by the pet each unlocks. */
const CHECKS: Readonly<Record<string, Check>> = {
  'pet.moonmoth': (r) => r.start.h >= 22,
  'pet.insomniowl': (r) => (r.start.h >= 1 && r.start.h < 4) || (r.end.h >= 1 && r.end.h < 4),
  'pet.dawnlark': (r) => r.end.h < 6 && r.start.h < 6,
  'pet.vampirebat': (r) => r.start.mo === 10 && r.start.d === 31,
  'pet.starsnail': (r) => night(r.start) && r.movingS >= 2 * 3600,
  'pet.everestbear': (r) => (r.elevationGainM ?? 0) >= 8848,
  'pet.granfondogolem': (r) => (r.elevationGainM ?? 0) >= 3000,
  'pet.descendingdove': (r) => (r.maxSpeed ?? 0) * 3.6 > 70,
  'pet.jetjerboa': (r) => (r.maxPower ?? 0) >= 1000,
  'pet.peakpowerpika': (r, b) => newBest(r, b, 5),
  'pet.nitronewt': (r, b) => newBest(r, b, 60),
  'pet.wkgweevil': (r, b) => newBest(r, b, 1200, (x) => (x.weightKg ? best(x, 1200) / x.weightKg : 0)),
  'pet.sonicsnail': (r) => km(r) >= 10 && (r.avgSpeed ?? 0) * 3.6 > 40,
  'pet.tttapir': (r) => km(r) >= 40 && (r.intensityFactor ?? 0) >= 0.85,
  'pet.powercurvepython': (r, b) => {
    // three of the curve's durations at a new best, among this week's rides
    const week = b.filter((x) => x.startedAt > r.startedAt - 7 * 86_400_000)
    const older = b.filter((x) => x.startedAt <= r.startedAt - 7 * 86_400_000)
    if (!older.length) return false
    const mine = [...week, r]
    const ds = [...new Set(r.mmp.map((m) => m.durationS))]
    return ds.filter((s) => Math.max(...mine.map((x) => best(x, s))) > Math.max(...older.map((x) => best(x, s)))).length >= 3
  },
  'pet.ftpfalcon': (r) => r.ftpRaised,
  'pet.tsstoad': (r) => (r.tss ?? 0) > 300,
  'pet.zone2zebra': (r) => {
    const z = r.powerZonesS
    const all = z.reduce((a, s) => a + s, 0)
    return r.movingS >= 2 * 3600 && all > 0 && (z[1] ?? 0) / all >= 0.85 && ((z[0] ?? 0) + (z[1] ?? 0)) / all >= 0.97
  },
  'pet.cadencecuckoo': (r) => r.movingS >= 30 * 60 && (r.avgCadence ?? 0) >= 95,
  'pet.npnarwhal': (r) => r.movingS >= 3600 && !!r.np && !!r.avgPower && r.np <= r.avgPower * 1.02,
  'pet.smarttrainersquid': (r, b) => r.workout && [...b, r].filter((x) => x.workout).length >= 100,
  'pet.cleatcockroach': (_, b) => b.length + 1 >= 500,
  'pet.crankcroc': (_, b) => b.length + 1 >= 1000,
  'pet.fanfrog': (_, b) => b.length + 1 >= 30,
  'pet.espressoeel': (r) => /\b(coffee|caf[eé]|espresso|latte)\b/.test(notes(r)),
  'pet.croissantcrab': (r) => r.start.dow === 0 && km(r) > 80,
  'pet.gelgoblin': (r, b) => gels(r) > 0 && [...b, r].reduce((a, x) => a + gels(x), 0) >= 100,
  'pet.bananabat': (r) => /\bbanana/.test(notes(r)),
  'pet.ricecakeroo': (r) => hours(r) >= 5,
  'pet.cakestopcat': (r) => km(r) >= 100 && /\bcake/.test(notes(r)),
  'pet.porridgepug': (r, b) => r.start.h < 8 && [...b, r].filter((x) => x.start.h < 8).length >= 10,
  'pet.newyearnewt': (r) => r.start.mo === 1 && r.start.d === 1,
  'pet.solsticesun': (r) => r.start.mo === 6 && r.start.d === 21,
  'pet.springlamb': (r, b) => r.start.mo === 4 && [...b, r].filter((x) => x.start.y === r.start.y && x.start.mo === 4).length >= 10,
  'pet.tourtoad': (r, b) =>
    r.start.mo === 7 &&
    runOfDays(
      [...b, r].filter((x) => x.start.y === r.start.y && x.start.mo === 7).map((x) => dayNumber(x.start)),
      7,
    ),
  'pet.leafpeeper': (r, b) => r.start.mo === 10 && [...b, r].filter((x) => x.start.y === r.start.y && x.start.mo === 10).length >= 10,
  'pet.pumpkinpig': (r) => r.start.mo === 10 && r.start.d === 31,
  'pet.festivefir': (r) => r.start.mo === 12 && r.start.d === 25,
  'pet.rudolf': (r, b) =>
    r.start.mo === 12 &&
    new Set([...b, r].filter((x) => x.start.y === r.start.y && x.start.mo === 12 && (x.start.h >= 17 || x.start.h < 4)).map((x) => dayKey(x.start))).size >= 7,
  'pet.toastertoucan': (r) => Math.abs(r.distanceM - 42_000) < 50,
  'pet.palindromepig': (r) => r.distanceM >= 1000 && palindrome(r.distanceM),
  'pet.mondaymole': (r, b) => {
    if (r.start.dow !== 1) return false
    const mondays = new Set([...b, r].filter((x) => x.start.dow === 1).map((x) => dayNumber(x.start)))
    const d = dayNumber(r.start)
    return [0, 7, 14, 21].every((i) => mondays.has(d - i))
  },
  'pet.pothaha': (r, b) => {
    // 100 km or more in each of the four weeks up to this ride
    const all = [...b, r]
    return [0, 1, 2, 3].every((w) => {
      const to = r.startedAt - w * 7 * 86_400_000
      return all.filter((x) => x.startedAt <= to && x.startedAt > to - 7 * 86_400_000).reduce((a, x) => a + km(x), 0) >= 100
    })
  },
  'pet.cosmiccyclops': (r) => r.movingS >= 600 && (r.avgCadence ?? 0) >= 99.5 && (r.avgCadence ?? 0) < 100.5,
  'pet.tinytiger': (r) => r.movingS > 30 && r.movingS < 300,
  'pet.lostcomet': (r) => km(r) > 300,
  'pet.mimicbottle': (r, b) => /empty (bottle )?cage/.test(notes(r)) && [...b, r].filter((x) => /empty (bottle )?cage/.test(notes(x))).length >= 10,
}

/** The feat pets a ride can unlock in this build. */
export const CHECKED_FEATS: ReadonlySet<string> = new Set(Object.keys(CHECKS))

/** The feats this ride does that aren't unlocked yet: `before` is every real ride before it, oldest first. */
export function featsOfRide(r: FeatRide, before: readonly FeatRide[], unlocked: ReadonlySet<string>): string[] {
  return Object.entries(CHECKS)
    .filter(([id, check]) => !unlocked.has(id) && check(r, before))
    .map(([id]) => id)
}

/** Every feat these rides have done, oldest first, as a rider's history would have unlocked them. */
export function featsOfHistory(rides: readonly FeatRide[]): string[] {
  const out = new Set<string>()
  const sorted = [...rides].sort((a, b) => a.startedAt - b.startedAt)
  sorted.forEach((r, i) => featsOfRide(r, sorted.slice(0, i), out).forEach((id) => out.add(id)))
  return [...out]
}

export const featPet = (id: string): FeatPet | undefined => FEAT_PETS.find((p) => p.id === id)

/** The chance an unlocked feat pet shows itself on a ride this long: about once in its rarity's minutes. */
export const sightingChance = (id: string, movingMin: number): number => {
  const p = featPet(id)
  if (!p) return 0
  return Math.min(0.9, 1 - Math.exp(-movingMin / RARITY[p.rarity][1]))
}
