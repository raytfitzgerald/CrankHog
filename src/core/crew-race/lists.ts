// The race week list and the packing list for a crew race, made on each
// rider's own device. Race week comes from the race's facts (what the athlete
// guide says to do, and when), the rider's own sessions that week, and lines
// the crew added; the packing list from the kind of race, its water and
// weather, and how long the rider's predicted bike split says they'll be out
// there. Ticks are the rider's alone (settings.community.raceTicks).
import { addDays, type DateKey } from '../workout/schedule'
import type { RaceInfo } from './info'
import { isTriathlon, type RaceKind } from './types'

export type ListName = 'week' | 'pack'
export type PackPart = 'swim' | 'bike' | 'run' | 'morning'
export const PACK_LABEL: Record<PackPart, string> = { swim: 'Swim', bike: 'Bike', run: 'Run', morning: 'Race morning' }
/** The longest line the crew can add (supabase/migrations/*_crew_races.sql). */
export const LIST_LINE_MAX = 120

/** A line the crew added, or asked to add, as the database gives it. */
export interface CrewLine {
  id: string
  list: ListName
  /** A day of race week (YYYY-MM-DD) or a part of the packing list; null for nowhere in particular. */
  slot: string | null
  body: string
  author: string
  authorName: string
  status: 'asked' | 'added'
}

export interface ListLine {
  /** Stable, so a tick stays on it: 'pack:wetsuit', 'guide:2027-03-12:1a2b3c', 'plan:<key>', 'crew:<id>'. */
  key: string
  text: string
  /** Where it came from, or why it's there ("Water 72 °F"). */
  sub: string | null
  from: 'app' | 'guide' | 'plan' | 'crew'
  /** A crew line waiting for whoever runs the crew. */
  asked?: boolean
  /** The crew line behind it. */
  crew?: CrewLine
}

export interface ListGroup {
  key: string
  label: string
  lines: ListLine[]
}

/** A short stable hash of a line's words, for its key. */
function hash(s: string): string {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return (h >>> 0).toString(36)
}

const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const
const weekday = (on: DateKey): number => new Date(`${on}T12:00:00Z`).getUTCDay()

/** The seven days of race week, race day last. */
export const raceWeekDays = (raceOn: DateKey): DateKey[] => Array.from({ length: 7 }, (_, i) => addDays(raceOn, i - 6))

/** A day as race week names it: its weekday, or Race day. */
export const dayLabel = (on: DateKey, raceOn: DateKey): string => (on === raceOn ? 'Race day' : WEEKDAY[weekday(on)]!)

/** A line's sub for a crew line: who added it, or that it's waiting. */
const crewSub = (c: CrewLine, me: string | null): string => (c.status === 'asked' ? (c.author === me ? 'You asked to add this' : `${c.authorName} asked to add this`) : c.author === me ? 'Added by you' : `Added by ${c.authorName}`)

const crewLine = (c: CrewLine, me: string | null): ListLine => ({ key: `crew:${c.id}`, text: c.body, sub: crewSub(c, me), from: 'crew', asked: c.status === 'asked', crew: c })

/**
 * Race week, a group a day from six days out to race day: what the race's facts say to do that day, the rider's own
 * sessions, and the crew's lines. What the guide dates earlier goes first, under "Before race week"; crew lines with
 * no day go last.
 */
export function raceWeekList(
  raceOn: DateKey,
  schedule: RaceInfo['schedule'],
  plan: readonly { on: DateKey; key: string; text: string }[],
  crew: readonly CrewLine[],
  me: string | null,
): ListGroup[] {
  const days = raceWeekDays(raceOn)
  const first = days[0]!
  const groups: ListGroup[] = []
  const before = schedule.filter((e) => e.on < first)
  if (before.length) groups.push({ key: 'before', label: 'Before race week', lines: before.map((e) => ({ key: `guide:${e.on}:${hash(e.text)}`, text: e.text, sub: `${WEEKDAY[weekday(e.on)]} ${e.on}`, from: 'guide' })) })
  for (const on of days) {
    const lines: ListLine[] = [
      ...plan.filter((p) => p.on === on).map((p): ListLine => ({ key: `plan:${p.key}`, text: p.text, sub: 'From your plan', from: 'plan' })),
      ...schedule.filter((e) => e.on === on).map((e): ListLine => ({ key: `guide:${e.on}:${hash(e.text)}`, text: e.text, sub: 'From the athlete guide', from: 'guide' })),
      ...crew.filter((c) => c.list === 'week' && c.slot === on).map((c) => crewLine(c, me)),
    ]
    if (lines.length) groups.push({ key: on, label: dayLabel(on, raceOn), lines })
  }
  const loose = crew.filter((c) => c.list === 'week' && !days.includes(c.slot ?? ''))
  if (loose.length) groups.push({ key: 'any', label: 'Any day', lines: loose.map((c) => crewLine(c, me)) })
  return groups
}

/** The parts of the packing list for a kind of race. */
export const packParts = (kind: RaceKind): PackPart[] => (isTriathlon(kind) ? ['swim', 'bike', 'run', 'morning'] : ['bike', 'morning'])

/** Water warmer than this, °C, and a wetsuit is unlikely to be legal (USA Triathlon's 76.1 °F for age groupers). */
const WETSUIT_MAX_C = 24.5

/**
 * The packing list: the kit a race of this kind needs, worded by its water and weather, with food for the bike sized
 * to the rider's predicted split; then the crew's lines in their parts. `temp` and `time` say a temperature (°C) and
 * a duration (s) in the rider's units.
 */
export function packingList(
  race: { kind: RaceKind; info: RaceInfo },
  bikeS: number | null,
  crew: readonly CrewLine[],
  me: string | null,
  say: { temp: (c: number) => string; time: (s: number) => string },
): ListGroup[] {
  const tri = isTriathlon(race.kind)
  const w = race.info.weather
  const app = (key: string, text: string, sub: string | null = null): ListLine => ({ key: `pack:${key}`, text, sub, from: 'app' })
  const lines: Record<PackPart, ListLine[]> = { swim: [], bike: [], run: [], morning: [] }
  if (tri) {
    const water = w?.waterC ?? null
    lines.swim.push(
      water !== null && water > WETSUIT_MAX_C ? app('swimskin', 'Swimskin, if you have one', `Water ${say.temp(water)}: likely too warm for a wetsuit`) : app('wetsuit', 'Wetsuit', water !== null ? `Water ${say.temp(water)}` : (race.info.swim?.wetsuit ?? null)),
      app('goggles', 'Goggles, and a spare pair'),
      app('cap', 'Swim cap', 'Usually in your packet'),
      app('anti-chafe', 'Anti-chafe'),
      app('tri-suit', 'Tri suit'),
    )
  }
  lines.bike.push(app('bike', 'Bike, helmet and shoes'))
  if (race.kind === 'time-trial') lines.bike.push(app('tt-kit', 'Skinsuit and aero helmet'))
  if (!tri) lines.bike.push(app('kit', 'Jersey, shorts and socks'))
  lines.bike.push(
    app('bottles', 'Bottles'),
    bikeS ? app('bike-food', `Food for about ${say.time(bikeS)} on the bike`, 'From your predicted split') : app('bike-food', 'Food for the bike'),
    race.kind === 'gravel' ? app('flat-kit', 'Plugs, a spare tube and CO2') : app('flat-kit', 'Spare tube, levers and CO2'),
    app('sunglasses', 'Sunglasses'),
  )
  if (race.kind === 'road' || race.kind === 'gran-fondo') lines.bike.push(app('pins', 'Safety pins for your number'))
  if (tri) {
    lines.run.push(
      app('run-shoes', 'Run shoes, with elastic laces'),
      app('race-belt', 'Race belt for your number'),
      app('hat', 'Hat or visor', w?.highC != null && w.highC >= 22 ? `High of ${say.temp(w.highC)}` : null),
      app('run-food', 'Gels for the run'),
    )
  }
  lines.morning.push(app('id', 'Photo ID', tri ? 'For packet pickup' : 'For registration'))
  if (tri) lines.morning.push(app('chip', 'Timing chip', 'From your packet'))
  lines.morning.push(app('pump', 'Track pump'))
  if (w?.lowC != null && w.lowC <= 15) lines.morning.push(app('warm', 'Warm clothes for the wait', `Low of ${say.temp(w.lowC)}`))
  if (w?.highC == null || w.highC >= 18) lines.morning.push(app('sunscreen', 'Sunscreen'))
  lines.morning.push(app('breakfast', 'Breakfast and a drink for the morning'))

  const parts = packParts(race.kind)
  for (const c of crew.filter((c) => c.list === 'pack')) {
    const part = (parts as readonly string[]).includes(c.slot ?? '') ? (c.slot as PackPart) : parts.at(-1)!
    lines[part].push(crewLine(c, me))
  }
  return parts.map((p) => ({ key: p, label: PACK_LABEL[p], lines: lines[p] }))
}

/** How many of a list's lines are ticked, leaving out asks still waiting. */
export function listCount(groups: readonly ListGroup[], ticked: ReadonlySet<string>): { done: number; all: number } {
  const lines = groups.flatMap((g) => g.lines).filter((l) => !l.asked)
  return { done: lines.filter((l) => ticked.has(l.key)).length, all: lines.length }
}

/** A schedule line as the race's setup shows it: "Thu: Packet pickup, 12 to 6 pm" in race week, the date otherwise. */
export function scheduleLine(e: { on: DateKey; text: string }, raceOn: DateKey | null): string {
  if (raceOn && raceWeekDays(raceOn).includes(e.on)) return `${e.on === raceOn ? 'Race day' : WEEKDAY[weekday(e.on)]!.slice(0, 3)}: ${e.text}`
  return `${e.on}: ${e.text}`
}

/** A schedule line back from the setup: a date, a weekday of race week or "Race day", a colon, then the words. */
export function readScheduleLine(line: string, raceOn: DateKey | null): { on: DateKey; text: string } | null {
  const m = /^\s*([^:]+?)\s*:\s*(.+?)\s*$/.exec(line)
  if (!m) return null
  const head = m[1]!.toLowerCase()
  const text = m[2]!.slice(0, LIST_LINE_MAX)
  if (/^\d{4}-\d{2}-\d{2}$/.test(head)) return { on: head, text }
  if (!raceOn) return null
  if (head === 'race day') return { on: raceOn, text }
  const day = head.length >= 3 ? WEEKDAY.findIndex((d) => d.toLowerCase().startsWith(head)) : -1
  if (day < 0) return null
  const on = raceWeekDays(raceOn).find((d) => weekday(d) === day && d !== raceOn) ?? raceWeekDays(raceOn).find((d) => weekday(d) === day)
  return on ? { on, text } : null
}
