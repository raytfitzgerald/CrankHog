// Feat pets (Ray, 24 December 2026: "yes please add them all"): 108 pets that aren't on the minutes ladder. Each is
// unlocked by doing something on a ride (dex/text-feats.ts says what, in words), and from then on it can turn up on a
// real ride at its rarity: about once in that many ridden minutes (RARITY). This file is the part worked out from the
// rides: which feats a ride and the rides before it have done. Feats that needed what CrankHog doesn't keep (real
// weather, the bike, the sea) were given ones it can tell, and what a ride doesn't keep itself is marked as it's saved
// (ride-marks.ts).
//
// Everything here comes from saved ride summaries and the rider's own clock, passed in, so it's pure and every device
// of the rider's comes to the same feats from the same rides.

import { FEAT_PETS, RARITY, type FeatPet } from './dex/text-feats'
import { bursts, crossings, hairpins, longestRun, metresAtGrade, stops, type FeatStream } from './feat-streams'
import { seedFromId } from '../pixel-road/noise'
import { weatherTimeline, type WeatherKind } from '../pixel-road/weather'
import { CATALOG } from '../wardrobe/catalog'
import type { LockerLook, RideMarks } from './ride-marks'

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
  /** FTP the ride was ridden at (its snapshot). */
  readonly ftpW: number
  /** Journey climbs it timed (community extras). */
  readonly climbs: readonly { readonly climbId: string; readonly seconds: number }[]
  /** Sent on to Strava or intervals.icu. */
  readonly exported: boolean
  /** Its own seconds: only the ride just saved carries them (feats read from them never come from history). */
  readonly stream?: FeatStream
  /** The rider's clock at the start and the end. */
  readonly start: Clock
  readonly end: Clock
  readonly avgHr?: number | null
  /** The max heart rate the ride was ridden at (its snapshot). */
  readonly hrMax?: number | null
  /** The journey it rode, by course id (a rider's own route is `route:…`). */
  readonly journeyId?: string | null
  /** Sir Loin's race on it. */
  readonly hog?: { readonly lead: 'you' | 'hog' | 'level'; readonly gapM: number } | null
  /** What the ride doesn't keep itself (ride-marks.ts): only rides from the build that marks them have any. */
  readonly marks?: RideMarks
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

/** The Pixel Road's weather on this ride ("your weather"), with the seconds of each kind it had. */
export function weatherOf(r: FeatRide): Map<WeatherKind, number> {
  const tl = weatherTimeline(seedFromId(r.id))
  const out = new Map<WeatherKind, number>()
  for (let t = 0; t < r.movingS; t += 30) {
    const k = tl.at(t).spell.kind
    out.set(k, (out.get(k) ?? 0) + 30)
  }
  return out
}
const hadWeather = (r: FeatRide, k: WeatherKind) => (weatherOf(r).get(k) ?? 0) >= 120

/** Days since a new moon, 0 to 29.5 (a known new moon and the mean synodic month: within a day). */
export const moonAge = (t: number): number => {
  const month = 29.530588853
  const age = ((t - Date.UTC(2000, 0, 6, 18, 14)) / 86_400_000) % month
  return age < 0 ? age + month : age
}

/** The big meteor showers' peak nights, month and day. */
const SHOWERS: readonly (readonly [number, number])[] = [
  [1, 3],
  [1, 4],
  [4, 22],
  [4, 23],
  [5, 6],
  [8, 12],
  [8, 13],
  [10, 21],
  [11, 17],
  [11, 18],
  [12, 13],
  [12, 14],
]

/** The nth weekday (0 Sunday) of a month, or the last with n = -1. */
function nthDay(y: number, mo: number, dow: number, n: number): number {
  if (n > 0) {
    const first = new Date(Date.UTC(y, mo - 1, 1)).getUTCDay()
    return 1 + ((dow - first + 7) % 7) + (n - 1) * 7
  }
  const days = new Date(Date.UTC(y, mo, 0)).getUTCDate()
  const last = new Date(Date.UTC(y, mo - 1, days)).getUTCDay()
  return days - ((last - dow + 7) % 7)
}

/** Public holidays, the US's and the common ones, as [month, day] for a year. */
function holidays(y: number): [number, number][] {
  return [
    [1, 1],
    [1, nthDay(y, 1, 1, 3)],
    [5, nthDay(y, 5, 1, -1)],
    [7, 4],
    [9, nthDay(y, 9, 1, 1)],
    [11, 11],
    [11, nthDay(y, 11, 4, 4)],
    [12, 24],
    [12, 25],
    [12, 26],
    [12, 31],
  ]
}

/** Fitness (42-day load) after each of these rides, oldest first. */
function fitness(rides: readonly FeatRide[]): number[] {
  let ctl = 0
  let at = rides[0]?.startedAt ?? 0
  return rides.map((x) => {
    const days = Math.max(0, (x.startedAt - at) / 86_400_000)
    ctl = ctl * Math.exp(-days / 42) + (x.tss ?? 0) * (1 - Math.exp(-1 / 42))
    at = x.startedAt
    return ctl
  })
}

const stream = (r: FeatRide) => r.stream

/** Seconds over `pct` of FTP while the Pixel Road had weather `k`. */
function secondsOverIn(r: FeatRide, pct: number, k: WeatherKind): number {
  const st = stream(r)
  if (!st || r.ftpW <= 0) return 0
  const tl = weatherTimeline(seedFromId(r.id))
  let n = 0
  for (let i = 0; i < st.power.length; i++) {
    const w = st.power[i]!
    if (Number.isFinite(w) && w > r.ftpW * pct && tl.at(i).spell.kind === k) n++
  }
  return n
}

/** The most metres climbed inside any `windowS` seconds, from the ride's altitude. */
export function mostClimbIn(st: FeatStream, windowS: number): number {
  const up: number[] = [0]
  let prev = NaN
  for (let i = 0; i < st.altitude.length; i++) {
    const a = st.altitude[i]!
    const gain = Number.isFinite(a) && Number.isFinite(prev) && a > prev ? a - prev : 0
    if (Number.isFinite(a)) prev = a
    up.push(up[up.length - 1]! + gain)
  }
  let best = 0
  for (let i = windowS; i < up.length; i++) best = Math.max(best, up[i]! - up[i - windowS]!)
  if (up.length <= windowS) best = up[up.length - 1]!
  return best
}

const FREE_ITEMS = new Set(CATALOG.filter((i) => i.unlock.kind === 'free').map((i) => i.id))
/** Bought or earned: anything but the Locker's free kit. */
const notFree = (id: string) => !FREE_ITEMS.has(id)
const lookKey = (l: LockerLook) => `${l.helmet}|${l.jersey}|${l.pants}|${l.bike}`
const builtInJourney = (id: string | null | undefined): id is string => !!id && !id.startsWith('route:')
/** Rides that count with this one: the ones before and the ride itself. */
const withRide = (r: FeatRide, b: readonly FeatRide[]) => [...b, r]
const along = (r: FeatRide, minS: number) => (r.marks?.friends ?? []).filter((f) => f.s >= minS)
const sprintW = (r: FeatRide) => r.ftpW * 1.5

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
  'pet.cosmiccyclops': (r) => {
    const st = stream(r)
    return !!st && longestRun(st.cadence.length, (i) => Math.abs(st.cadence[i]! - 100) <= 1) >= 600
  },
  // the Pixel Road's weather on the ride
  'pet.drizzlenewt': (r) => hadWeather(r, 'rain'),
  'pet.fogmoth': (r) => hadWeather(r, 'fog'),
  'pet.snowangel': (r) => hadWeather(r, 'snow'),
  'pet.gustgull': (r) => hadWeather(r, 'dust'),
  'pet.rainbowcarp': (r) => hadWeather(r, 'rain') && hadWeather(r, 'clear'),
  // the sky and the calendar
  'pet.nightjar': (r) => night(r.start) && Math.abs(moonAge(r.startedAt) - 14.77) < 1,
  'pet.meteorite': (r) => night(r.start) && SHOWERS.some(([mo, d]) => mo === r.start.mo && d === r.start.d),
  'pet.turkeytrot': (r) => r.start.h < 12 && holidays(r.start.y).some(([mo, d]) => mo === r.start.mo && d === r.start.d),
  // the history
  'pet.kommole': (r, b) =>
    r.climbs.some((c) => {
      const prior = b.flatMap((x) => x.climbs.filter((y) => y.climbId === c.climbId).map((y) => y.seconds))
      return prior.length > 0 && c.seconds < Math.min(...prior)
    }),
  'pet.ctlcrocodile': (r, b) => {
    if (b.length < 20) return false
    const f = fitness([...b, r])
    return f[f.length - 1]! > Math.max(...f.slice(0, -1))
  },
  'pet.spreadsheetspider': (r, b) => r.exported && [...b, r].filter((x) => x.exported).length >= 10,
  // the ride's own seconds
  'pet.gradientgnome': (r) => {
    const st = stream(r)
    return !!st && longestRun(st.grade.length, (i) => st.grade[i]! > 15) >= 10
  },
  'pet.summitpuffin': (r) => {
    const st = stream(r)
    return !!st && longestRun(st.altitude.length, (i) => st.altitude[i]! > 2000) >= 10
  },
  'pet.kidneyslug': (r) => {
    const st = stream(r)
    return !!st && longestRun(st.cadence.length, (i) => st.grade[i]! >= 4 && st.cadence[i]! > 0 && st.cadence[i]! < 60) >= 600
  },
  'pet.crestcrest': (r) => {
    const st = stream(r)
    return !!st && metresAtGrade(st, 1, 3) >= 20_000
  },
  'pet.rocketroo': (r) => {
    const st = stream(r)
    return !!st && r.ftpW > 0 && bursts(st, sprintW(r)).length >= 5
  },
  'pet.velocisloth': (r) => {
    const st = stream(r)
    return !!st && r.movingS >= 4 * 3600 && r.ftpW > 0 && bursts(st, sprintW(r)).some((i) => i >= st.power.length - 600)
  },
  'pet.spareboxbat': (r) => {
    const st = stream(r)
    return !!st && stops(st, 300).length > 0
  },
  'pet.traffictortoise': (r) => {
    const st = stream(r)
    return !!st && stops(st, 5).length >= 20
  },
  'pet.pickleturtle': (r) => {
    const st = stream(r)
    return !!st && r.movingS >= 4 * 3600 && stops(st, 60).some((x) => x.at >= st.ts.length - 3600)
  },
  'pet.bonkbagel': (r) => {
    // ten minutes in a row under half the FTP, after the first hour and a half, the heart well under the first hour's
    const st = stream(r)
    if (!st || r.movingS < 2 * 3600 || r.ftpW <= 0) return false
    let hrSum = 0
    let hrN = 0
    for (let i = 600; i < 3600; i++)
      if (Number.isFinite(st.hr[i]!) && st.hr[i]! > 0) {
        hrSum += st.hr[i]!
        hrN++
      }
    if (hrN < 600) return false
    const early = hrSum / hrN
    return longestRun(st.power.length, (i) => i > 5400 && st.power[i]! < r.ftpW * 0.5 && st.hr[i]! < early - 10) >= 600
  },
  'pet.switchgoat': (r) => {
    const st = stream(r)
    return !!st && hairpins(st) >= 10
  },
  'pet.spaghettisnake': (r) => {
    const st = stream(r)
    return !!st && crossings(st) >= 10
  },
  'pet.tinytiger': (r) => r.movingS > 30 && r.movingS < 300,
  'pet.lostcomet': (r) => km(r) > 300,
  // the replacements for feats that needed data CrankHog doesn't keep (Ray, 24 December 2026)
  'pet.heatlizard': (r) => r.movingS >= 3600 && (r.avgHr ?? 0) > 0.85 * (r.hrMax || 185),
  'pet.frostbiteferret': (r) => r.start.h < 6 && (r.start.mo === 12 || r.start.mo <= 2),
  // hail: rain and snow on one ride, a quarter of an hour of each (about one hour's ride in 60 has it)
  'pet.hailhog': (r) => (weatherOf(r).get('rain') ?? 0) >= 900 && (weatherOf(r).get('snow') ?? 0) >= 900,
  'pet.thunderyak': (r) => secondsOverIn(r, 1.2, 'rain') >= 300,
  'pet.mistralmink': (r) => (weatherOf(r).get('dust') ?? 0) >= 1200,
  'pet.headlampcrab': (r, b) => night(r.end) && withRide(r, b).filter((x) => night(x.end)).length >= 5,
  'pet.ghostrider2': (r, b) => {
    const commute = (x: FeatRide) => x.start.dow >= 1 && x.start.dow <= 5 && x.start.h >= 6 && x.start.h < 9
    return commute(r) && withRide(r, b).filter(commute).length >= 20
  },
  'pet.cablecarcat': (r) => {
    const st = stream(r)
    return !!st && (r.elevationGainM ?? 0) >= 1000 && mostClimbIn(st, 3600) >= 1000
  },
  'pet.gravelgator': (r) => km(r) >= 50 && !!r.np && !!r.avgPower && r.np / r.avgPower > 1.15,
  'pet.bigfootcleat': (r) => km(r) >= 50 && night(r.start),
  'pet.seagullofdoom': (r) => r.marks?.flat === 'coast-road' && r.movingS >= 20 * 60,
  'pet.mochimole': (r, b) => builtInJourney(r.journeyId) && new Set(withRide(r, b).map((x) => x.journeyId).filter(builtInJourney)).size >= 3,
  'pet.drafthedgehog': (r) => along(r, 3600).length > 0,
  'pet.ducklingdrafter': (r) => (r.marks?.groupS ?? 0) >= 3600,
  'pet.groupridegnu': (r) => (r.marks?.atOnce ?? 0) >= 3,
  'pet.wingmanwombat': (r, b) =>
    along(r, 300).some((f) => withRide(r, b).filter((x) => along(x, 300).some((g) => g.id === f.id)).length >= 10),
  'pet.valentinevulture': (r) => r.start.mo === 2 && r.start.d === 14 && along(r, 300).length > 0,
  'pet.ghostpacer': (r) => r.hog?.lead === 'you',
  'pet.sprintshrimp': (r) => r.hog?.lead === 'you' && r.hog.gapM < -100,
  'pet.chainlube': (r, b) => withRide(r, b).reduce((a, x) => a + km(x), 0) >= 1000,
  'pet.powermeterpanda': (r) => r.marks?.power === true,
  'pet.aerohelmetibis': (r, b) => {
    const kitted = (x: FeatRide) => !!x.marks?.look && notFree(x.marks.look.helmet)
    return kitted(r) && withRide(r, b).filter(kitted).length >= 20
  },
  'pet.sockheightheron': (r, b) => !!r.marks?.look && new Set(withRide(r, b).flatMap((x) => (x.marks?.look ? [lookKey(x.marks.look)] : []))).size >= 10,
  'pet.oddsock': (r) => {
    const l = r.marks?.look
    return !!l && notFree(l.helmet) && notFree(l.jersey) && notFree(l.pants) && notFree(l.bike)
  },
  'pet.catchwords': (r, b) => r.marks?.coach === true && withRide(r, b).filter((x) => x.marks?.coach).length >= 25,
  'pet.quantumquokka': (r, b) => {
    const d = r.marks?.device
    if (!d) return false
    const day = dayKey(r.start)
    return withRide(r, b).some((x) => x.marks?.device && x.marks.device !== d && dayKey(x.start) === day)
  },
  'pet.mimicbottle': (r, b) => /empty (bottle )?cage/.test(notes(r)) && [...b, r].filter((x) => /empty (bottle )?cage/.test(notes(x))).length >= 10,
}

/**
 * The feats CrankHog can't check yet, and why: what they need isn't kept (real weather, the bike ridden, who rode
 * along, where the road was) or lives in the cloud. Their pets stay locked; Ray decides what to do with them.
 */
export const UNCHECKED_FEATS: Readonly<Record<string, string>> = {}

/** What the cloud and the rider's watch already know, for the feats that aren't about one ride. */
export interface FeatCounts {
  readonly kudosGiven?: number
  readonly duelsWon?: number
  /** Nights from Garmin or WHOOP, one source per list (they measure sleep differently, so never mixed). */
  readonly nights?: readonly (readonly { readonly day: string; readonly sleepS?: number | null; readonly sleepScore?: number | null }[])[]
  /** The rider's own posts on their crews' smack boards, of the ones read. */
  readonly postsByMe?: number
  /** Their crews' races as they stand: whether the rider runs the book, and the field's results. */
  /** Different friends who watched the rider's rides ("Who watched", kept on the device). */
  readonly watchedBy?: number
  /** Cheers the rider sent on the Watch page. */
  readonly cheersSent?: number
  /** Boars escaped in chases (the database's count). */
  readonly boarsEscaped?: number
  /** Bikes owned in the Locker beyond the free ones. */
  readonly bikesOwned?: number
  readonly races?: readonly {
    readonly myBook: boolean
    readonly results: readonly { readonly me: boolean; readonly status: string; readonly seconds: number | null }[]
  }[]
}

/** In a race with two finishers or more, where the rider's bike split ranks: 'first', 'last' or null. */
function placed(results: readonly { readonly me: boolean; readonly status: string; readonly seconds: number | null }[], at: 'first' | 'last'): boolean {
  const done = results.filter((r) => r.status === 'finished' && r.seconds != null && r.seconds > 0)
  const mine = done.find((r) => r.me)
  if (done.length < 2 || !mine) return false
  const times = done.map((r) => r.seconds!)
  return mine.seconds === (at === 'first' ? Math.min(...times) : Math.max(...times))
}

/** A good night: seven hours or more, and a sleep score of 70 or more where the watch gives one. */
const goodNight = (n: { sleepS?: number | null; sleepScore?: number | null }) => (n.sleepS ?? 0) >= 7 * 3600 && (n.sleepScore == null || n.sleepScore >= 70)

const COUNTED: Readonly<Record<string, (c: FeatCounts) => boolean>> = {
  'pet.kudoskangaroo': (c) => (c.kudosGiven ?? 0) >= 100,
  'pet.duelduck': (c) => (c.duelsWon ?? 0) >= 5,
  'pet.highfivehyena': (c) => (c.watchedBy ?? 0) >= 10,
  'pet.cheerchinchilla': (c) => (c.cheersSent ?? 0) >= 10,
  'pet.legendaryhog': (c) => (c.boarsEscaped ?? 0) >= 25,
  'pet.tyrelevertick': (c) => (c.bikesOwned ?? 0) >= 3,
  'pet.nbp1': (c) => (c.bikesOwned ?? 0) >= 5,
  'pet.crewcrow': (c) => (c.postsByMe ?? 0) >= 50,
  'pet.bettingbeaver': (c) => (c.races ?? []).some((r) => r.myBook),
  'pet.podiumpeacock': (c) => (c.races ?? []).some((r) => placed(r.results, 'first')),
  'pet.beardedvulture': (c) => (c.races ?? []).some((r) => placed(r.results, 'last')),
  'pet.hrvhamster': (c) =>
    (c.nights ?? []).some((list) =>
      runOfDays(
        list.filter(goodNight).map((n) => Math.floor(Date.parse(`${n.day}T12:00:00Z`) / 86_400_000)),
        7,
      ),
    ),
}

/** The feats these counts have done that aren't unlocked yet. */
export function featsOfCounts(c: FeatCounts, unlocked: ReadonlySet<string>): string[] {
  return Object.entries(COUNTED)
    .filter(([id, check]) => !unlocked.has(id) && check(c))
    .map(([id]) => id)
}

/** The feat pets this build can unlock: from rides, and from the counts. */
export const CHECKED_FEATS: ReadonlySet<string> = new Set([...Object.keys(CHECKS), ...Object.keys(COUNTED)])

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
