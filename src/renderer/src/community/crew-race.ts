// A crew race on this device: after each sync, for every crew race this rider
// is in, their card goes up (core/crew-race/card.ts): the predicted bike split
// from their own FTP, weight and bike on the race's course, how sure it is,
// a word on their training; their line moves on Mondays, with their AI coach's take.
// Their rides, power, FTP and weight never leave the device. The race is kept
// on their calendar too, so Home counts it down and a plan can build to it.
import type { CrewRace, RaceEntry } from '@cloud/crew-race'
import { RaceOddsSchema } from '@core/ai/schemas'
import { boundTake, clipNote, daysOut, lineDue, nextRaceCard, NOTE_MAX, sameWeek, takeDue, trainingStatus, weeksOut, type CoachTake, type RaceCard } from '@core/crew-race/card'
import { courseRoute } from '@core/crew-race/course'
import { predictionSpread, predictSplit, type Prediction, type RiderModel } from '@core/crew-race/predict'
import { RACE_KIND_LABEL } from '@core/crew-race/types'
import { cleanShoutOut } from '@core/community/shoutout'
import { hasBlockedWords } from '@core/community/filter'
import type { Route } from '@core/routes/model'
import type { DayMark } from '@core/workout/plan'
import { dateKey } from '@core/workout/schedule'
import { coachContext, coachVoiceForFriends } from '../ai/client'
import { coachPack } from '../coach/custom'
import { aiReady } from '../coach/quips'
import { currentFtp, currentProfile, ftpHistory } from '../db/athlete-repo'
import { db } from '../db/db'
import { pmcSeries } from '../db/fitness'
import { removeMarks, restoreMark } from '../plan/day-marks-repo'
import { bridge } from '../platform/bridge'
import { isNative } from '../platform/native'
import { settingsStore } from '../stores/settings'
import { community } from './client'

const DAY = 86_400_000

/** The book is play money settled between riders: App Review could take it for gambling, so the iPhone build leaves it out. */
export const bookShown = (): boolean => !isNative()
/** The calendar mark a crew race keeps on this rider's calendar. */
export const raceMarkId = (raceId: string) => `crew-race-${raceId}`

/**
 * This rider's numbers for the model: never sent anywhere. Null without a real FTP and weight: a line from the app's
 * defaults would be a guess the crew bets on.
 */
export async function myRiderModel(now = Date.now()): Promise<RiderModel | null> {
  const [ftp, profile] = await Promise.all([currentFtp(now), currentProfile(now)])
  if (!ftp?.ftpW || !profile?.weightKg) return null
  const trainer = settingsStore.getState().trainer
  return { ftpW: ftp.ftpW, weightKg: profile.weightKg, bikeKg: trainer.bikeKg, cda: trainer.cda }
}

const routes = new Map<string, Route>()
/** The race's bike course as a Route (cached per race and change). */
export function bikeRoute(race: CrewRace): Route | null {
  if (!race.bikeCourse) return null
  const key = `${race.id}|${race.updatedAt}|bike`
  let r = routes.get(key)
  if (!r) {
    r = courseRoute(race.bikeCourse, `crew-race-${race.id}-bike`)
    routes.set(key, r)
  }
  return r
}

/** The race's swim course as a Route (cached per race and change): no heights, just where it goes. */
export function swimRoute(race: CrewRace): Route | null {
  if (!race.swimCourse) return null
  const key = `${race.id}|${race.updatedAt}|swim`
  let r = routes.get(key)
  if (!r) {
    r = courseRoute(race.swimCourse, `crew-race-${race.id}-swim`)
    routes.set(key, r)
  }
  return r
}

export function runRoute(race: CrewRace): Route | null {
  if (!race.runCourse) return null
  const key = `${race.id}|${race.updatedAt}|run`
  let r = routes.get(key)
  if (!r) {
    r = courseRoute(race.runCourse, `crew-race-${race.id}-run`)
    routes.set(key, r)
  }
  return r
}

/** This rider's prediction on the race's bike course, with its spread; null without a course. */
export async function myPrediction(race: CrewRace, now = Date.now()): Promise<{ prediction: Prediction; sigmaS: number } | null> {
  const route = bikeRoute(race)
  if (!route) return null
  const rider = await myRiderModel(now)
  if (!rider) return null
  const prediction = predictSplit(route.profile, rider, { kind: race.kind, bunch: race.bunch, tempC: race.info.weather?.highC ?? null })
  if (!prediction) return null
  const ftps = await ftpHistory()
  const lastFtp = [...ftps].reverse().find((f) => f.date <= now)
  const ftpAgeWeeks = lastFtp ? (now - lastFtp.date) / (7 * DAY) : 99
  const sigmaS = predictionSpread(prediction.seconds, { weeksOut: weeksOut(dateKey(now), race.raceOn), ftpAgeWeeks, kind: race.kind, bunch: race.bunch })
  return { prediction, sigmaS }
}

/** Whether this device can give the coach's take: AI set up and the coach on. */
async function canTake(): Promise<boolean> {
  return settingsStore.getState().coach.enabled && (await aiReady())
}

/**
 * Whether a coach's note is fit for crew-mates who aren't friends: no figures at all (no watts, kilos, FTP, dates or
 * times), whatever the prompt said, and no listed word.
 */
export function noteFit(note: string | null): note is string {
  return !!note && !/\d/.test(note) && !hasBlockedWords(note)
}

/** When each race's take last failed: tried again a day later, not every sync. */
const takeFailedAt = new Map<string, number>()
/** This week's take for each race: one AI call a week, whatever happens to the card it went on. */
const takes = new Map<string, CoachTake>()

/** The coach's take on the line (AI), or null without AI or when it fails. The rider's name never goes. */
async function coachTake(race: CrewRace, model: { seconds: number; sigmaS: number }, now: number): Promise<CoachTake | null> {
  const prefs = settingsStore.getState()
  if (!(await canTake())) return null
  const had = takes.get(race.id)
  // (a new coach chosen since gets their own say)
  if (had && sameWeek(had.at, now) && (!had.note || had.coachId === prefs.coach.personaId)) return had
  if (now - (takeFailedAt.get(race.id) ?? -Infinity) < DAY) return null
  const failed = (): null => (takeFailedAt.set(race.id, now), null)
  const route = bikeRoute(race)
  const h = (s: number) => {
    const m = Math.round(s / 60)
    return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`
  }
  const input = [
    coachVoiceForFriends(),
    `The race: ${RACE_KIND_LABEL[race.kind]}, on ${race.raceOn} (${daysOut(dateKey(now), race.raceOn)} days away)${race.bunch ? ', ridden in a bunch' : ''}.`,
    route ? `The bike course: ${(route.distanceM / 1000).toFixed(1)} km with ${Math.round(route.elevationGainM)} m of climbing.` : '',
    race.info.weather?.highC != null ? `Usual high: ${race.info.weather.highC} °C.` : '',
    `CrankHog's model predicts a bike split of ${h(model.seconds)}, give or take ${Math.round(model.sigmaS / 60)} minutes.`,
    '',
    'The rider’s training:',
    await coachContext(now, undefined, 6000),
  ]
    .filter(Boolean)
    .join('\n')
  try {
    const r = await bridge().invoke('ai.structured', { purpose: 'race-odds', input: input.slice(0, 38_000) })
    const parsed = r.ok ? RaceOddsSchema.safeParse(r.value) : null
    if (!parsed?.success) return failed()
    const bounded = boundTake(parsed.data)
    const tidy = cleanShoutOut(parsed.data.note)
    const note = noteFit(tidy) ? clipNote(tidy, NOTE_MAX) : null
    const take: CoachTake = { ...bounded, note, coachName: note ? coachPack(prefs.coach.personaId).meta.name : null, coachId: note ? prefs.coach.personaId : null, at: now }
    takes.set(race.id, take)
    return take
  } catch {
    return failed()
  }
}

/** Whether a fresh card says anything the one up doesn't. */
const changed = (a: RaceCard | null, b: RaceCard) =>
  !a || a.line?.centerS !== b.line?.centerS || a.line?.sigmaS !== b.line?.sigmaS || a.line?.note !== b.line?.note || a.status !== b.status || a.weeks.length !== b.weeks.length || b.at - a.at > DAY

/** A short fingerprint of a whole course: any change to any point changes it. */
function courseHash(pts: readonly (number | null)[]): string {
  let h = 2166136261
  for (const p of pts) {
    const s = String(p)
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
    h = Math.imul(h ^ 44, 16777619)
  }
  return (h >>> 0).toString(36)
}

/**
 * What a rider's line is set against: the parts of the race the prediction rides on, as the database counts them
 * (day, kind, bunch, the bike course's points), and when it last saw one change (`basisAt`, which makes older lines
 * stale). Changing any sets a fresh line at once; the heat moves the model but waits for Monday, as the database does.
 */
export const raceBasis = (race: CrewRace): string =>
  [race.kind, race.bunch ? 'bunch' : 'alone', race.raceOn, race.bikeCourse ? `${race.bikeCourse.pts.length}:${courseHash(race.bikeCourse.pts)}` : 'none', race.basisAt ?? ''].join('|')

/**
 * Works out this rider's card for one race and puts it up when it changed. The line moves on Mondays (with the
 * coach's take, when they have AI; a device without AI keeps the last take, and one with AI can still give this week's
 * later in the week) or when the race changes. Nothing goes up once the race has started: the field is set and bets
 * stand on it.
 */
export async function publishRaceCard(race: CrewRace, mine: RaceEntry, now = Date.now()): Promise<RaceCard | null> {
  if (now >= race.startsAt) return mine.card
  const today = dateKey(now)
  const pmc = await pmcSeries(60).catch(() => [])
  const status = trainingStatus(pmc, daysOut(today, race.raceOn))
  const basis = raceBasis(race)
  const retake = mine.shares && takeDue(mine.card, now) && mine.card?.basis === basis && (await canTake())
  let card: RaceCard
  if (mine.card?.line && !retake && !lineDue(mine.card, now, basis)) {
    card = { ...mine.card, at: now, status }
  } else {
    const model = await myPrediction(race, now)
    const seconds = model ? { seconds: model.prediction.seconds, sigmaS: model.sigmaS } : null
    const coach = seconds && mine.shares ? await coachTake(race, seconds, now) : null
    const at = { today, now, basis, retake, last: mine.lastLine }
    card = nextRaceCard(mine.card, seconds, status, coach, at)
    if (changed(mine.card, card)) {
      try {
        await community.saveRaceCard(race.id, card, mine.shares)
      } catch (e) {
        // a week's move the database says came too soon (this device's clock ahead of it): the in-week band instead
        if (!/tenth at most|spread moves/.test(e instanceof Error ? e.message : String(e))) throw e
        card = nextRaceCard(mine.card, seconds, status, coach, { ...at, tight: true })
        if (changed(mine.card, card)) await community.saveRaceCard(race.id, card, mine.shares)
      }
    }
    return card
  }
  if (changed(mine.card, card)) await community.saveRaceCard(race.id, card, mine.shares)
  return card
}

/** Puts the race on this rider's calendar (an A race unless they've marked it otherwise), or moves it with the race. */
export async function keepRaceOnCalendar(race: CrewRace, priority?: DayMark['priority']): Promise<void> {
  const id = raceMarkId(race.id)
  const had = await db().dayMarks.get(id)
  const mark: DayMark = { id, date: race.raceOn, kind: 'event', name: race.name, priority: priority ?? had?.priority ?? 'A' }
  if (had && had.date === mark.date && had.name === mark.name && had.priority === mark.priority) return
  await restoreMark(mark)
}

/** After each sync: every crew race this rider is in gets their fresh card, and stays on their calendar. */
export async function publishCrewRaces(me: string, crewIds: readonly string[], now = Date.now()): Promise<void> {
  const inRaces = new Set<string>()
  let heardAll = true
  for (const crewId of crewIds) {
    try {
      const race = await community.crewRace(crewId)
      if (!race) continue
      const entries = await community.raceEntries(race.id)
      const mine = entries.find((e) => e.userId === me)
      if (!mine) continue
      inRaces.add(raceMarkId(race.id))
      await keepRaceOnCalendar(race)
      // a week after the race the card has nothing more to say
      if (now > race.startsAt + 7 * DAY) continue
      // a card the database won't take this time (a line held while bets name the rider, say) tries again next sync,
      // and never keeps the calendar from being tidied
      await publishRaceCard(race, mine, now).catch(() => undefined)
    } catch {
      // one crew's race failing (an older database, say) leaves the others, and every calendar mark as it is
      heardAll = false
    }
  }
  // a race cleared, left elsewhere or in a crew this rider left comes off the calendar, once every crew answered
  if (!heardAll) return
  const today = dateKey(now)
  const gone = (await db().dayMarks.toArray()).filter((m) => m.id.startsWith('crew-race-') && !inRaces.has(m.id) && m.date >= today)
  if (gone.length > 0) await removeMarks(gone.map((m) => m.id))
}
