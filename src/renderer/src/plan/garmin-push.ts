// Planned sessions sent to the rider's Garmin Connect calendar, and from there
// to their watch or bike computer (Garmin's Training API, through CrankHog's
// server: src/cloud/garmin.ts). Bike workouts go too (for a ride outdoors on a
// Garmin Edge), with their power in watts from the FTP as it is when sent; runs
// and swims with their steps (core/workout/garmin-workout.ts). A session sent
// once follows changes made here, as one sent to intervals.icu does: moved, it
// goes again on its new day (in place of the first copy); removed, it goes
// there too; edited (a coach card, a plan change, Claude), it goes again, found
// by a hash of what was sent (`garminSentHash`). Every send names its calendar
// entry (`key`), and the server keeps one Garmin workout per entry, so two
// devices sending the same session never leave two on the watch. Nothing is
// sent without the rider pressing Send or turning on Send my week, consent
// kept as a record of its own (plan/garmin-consent.ts; Garmin's agreement
// §4.5; the notice is in the planned workout dialog and by the switch).
import { GARMIN_WORKOUT_VERSION, garminBikeWorkout, garminSessionWorkout, type GarminWorkoutResult } from '@core/workout/garmin-workout'
import { parseSession } from '@core/multisport/parse'
import { hashValue } from '@core/cloud/hash'
import { addDays, dateKey, entrySport, type GarminChanges } from '@core/workout/schedule'
import { currentFtp, DEFAULT_FTP_W } from '../db/athlete-repo'
import { db } from '../db/db'
import { bridge } from '../platform/bridge'
import { getWorkout } from '../workouts/library'
import { getSessionWorkout, sessionSteps, sessionThresholds } from '../workouts/sessions-repo'
import { cloudStore } from '../cloud/runtime'
import { GARMIN_AUTOSEND_KEY, garminConsent } from './garmin-consent'

async function garmin<T>(op: { op: 'status' } | { op: 'sendWorkout'; workout: Record<string, unknown>; date: string; replace?: number; key?: string } | { op: 'removeWorkout'; workoutId: number; key?: string }): Promise<T> {
  const r = await bridge().invoke('garmin', op)
  if (!r.ok) throw new Error(r.error ?? 'Garmin Connect didn’t answer.')
  return r.data as T
}

/** Whether this rider can send workouts to Garmin now: connected, and Garmin lets CrankHog import workouts. Never throws. */
export async function garminTakesWorkouts(): Promise<boolean> {
  try {
    const s = await garmin<{ connected: boolean; permissions: string[] }>({ op: 'status' })
    return s.connected && s.permissions.includes('WORKOUT_IMPORT')
  } catch {
    return false
  }
}

/** The Garmin workout for a calendar entry: a bike workout, a run or a swim with steps. */
export async function garminWorkoutFor(entryId: string): Promise<GarminWorkoutResult> {
  const e = await db().schedule.get(entryId)
  if (!e) return { ok: false, problem: 'That session is no longer on the calendar.' }
  const sport = entrySport(e)
  if (sport === 'ride') {
    const w = e.workout ?? (e.workoutId ? await getWorkout(e.workoutId) : null)
    if (!w) return { ok: false, problem: 'This ride has no workout steps to send.' }
    const ftp = await currentFtp()
    return garminBikeWorkout({ ...w, name: e.name || w.name }, ftp?.ftpW ?? DEFAULT_FTP_W)
  }
  if (sport !== 'run' && sport !== 'swim') return { ok: false, problem: 'Only bike workouts, runs and swims go to Garmin.' }
  const s = e.session
  const text = s ? await sessionSteps(e.name, s) : null
  if (!text) return { ok: false, problem: 'It has no steps to send.' }
  const parsed = parseSession(e.name, text)
  const library = s?.sessionWorkoutId ? await getSessionWorkout(s.sessionWorkoutId) : null
  return garminSessionWorkout({ sport, name: e.name, notes: s?.notes, sections: parsed.sections, pool: parsed.header.pool ?? library?.pool ?? null, thresholds: await sessionThresholds() })
}

/** What a send is the same as: the workout as Garmin gets it, its day, and the build that made it. */
const sentHash = (workout: unknown, date: string) => hashValue({ v: GARMIN_WORKOUT_VERSION, workout, date })

/** Sends a planned session to Garmin Connect, or sends it again after a change. Returns Garmin's workout id. */
export async function sendToGarmin(entryId: string): Promise<number> {
  const made = await garminWorkoutFor(entryId)
  if (!made.ok) throw new Error(made.problem)
  const e = await db().schedule.get(entryId)
  if (!e) throw new Error('That session is no longer on the calendar.')
  const r = await garmin<{ workoutId: number }>({ op: 'sendWorkout', workout: made.workout as unknown as Record<string, unknown>, date: e.date, key: e.id, ...(e.garminWorkoutId ? { replace: e.garminWorkoutId } : {}) })
  await db().schedule.update(e.id, { garminWorkoutId: r.workoutId, garminSentHash: sentHash(made.workout, e.date), garminSentVersion: GARMIN_WORKOUT_VERSION })
  return r.workoutId
}

/**
 * Sends again each sent session whose workout changed here since (a coach card, a plan edit, Claude, its library
 * workout edited, the FTP its watts come from): today and the next four weeks. Best effort, as moves are. Returns how
 * many went.
 */
export async function followGarminEdits(now = Date.now()): Promise<number> {
  const from = dateKey(now)
  // a newer build's send is left to the newer build: two versions never re-send each other's sessions
  const sent = (await db().schedule.where('date').between(from, addDays(from, 27), true, true).toArray()).filter((e) => e.garminWorkoutId && (e.garminSentVersion ?? 1) <= GARMIN_WORKOUT_VERSION)
  if (sent.length === 0 || !(await garminTakesWorkouts())) return 0
  const fails = { ...(((await db().kv.get(EDIT_FAILS_KEY))?.value as Record<string, { at: number; n: number }> | undefined) ?? {}) }
  let n = 0
  for (const e of sent) {
    const made = await garminWorkoutFor(e.id)
    if (!made.ok || sentHash(made.workout, e.date) === e.garminSentHash) continue
    const f = fails[e.id]
    if (f && now - f.at < Math.min(RETRY_FIRST_MS * 2 ** (f.n - 1), RETRY_MOST_MS)) continue
    try {
      await sendToGarmin(e.id)
      delete fails[e.id]
      n++
    } catch {
      // offline, Garmin busy or refusing: tried again later, after a longer wait each time
      fails[e.id] = { at: now, n: (f?.n ?? 0) + 1 }
    }
  }
  for (const id of Object.keys(fails)) if (!sent.some((e) => e.id === id)) delete fails[id]
  await db().kv.put({ key: EDIT_FAILS_KEY, value: fails })
  return n
}

/** Edited sessions Garmin wouldn't take again, by calendar entry: tried again after a wait that doubles, as Send my week's are. */
const EDIT_FAILS_KEY = 'garmin.edits.fails'

/**
 * Brings Garmin Connect in line after sent sessions moved or went here. Best effort: without a connection the change
 * waits for the next send, and is never a reason to refuse the change here.
 */
export async function followGarmin(changes: GarminChanges): Promise<void> {
  for (const m of changes.moved) {
    try {
      await sendToGarmin(m.entryId)
    } catch {
      // offline, or disconnected: the next send catches up
    }
  }
  for (const r of changes.removed) {
    try {
      await garmin({ op: 'removeWorkout', workoutId: r.workoutId, key: r.entryId })
    } catch {
      // as above
    }
  }
}

/** How far ahead the automatic send looks: today and the six days after. */
export const AUTO_SEND_DAYS = 7

/** Send my week's last run, for its switch to say: when, how many went, and the first refusal Garmin gave. */
export const AUTO_SEND_LAST_KEY = 'garmin.autoSend.last'
export interface AutoSendLast {
  at: number
  sent: number
  failed: number
  problem: string | null
}
/** Sessions Send my week couldn't get through, by calendar entry: tried again after a wait that doubles, up to a day. */
const AUTO_SEND_FAILS_KEY = 'garmin.autoSend.fails'
const RETRY_FIRST_MS = 30 * 60_000
const RETRY_MOST_MS = 24 * 3_600_000

/**
 * With Settings → Connections → Garmin Connect → Send my week on (consent `garmin.consent.autoSend`): sends each planned
 * session of the coming week that has steps and isn't there yet. One that can't go (no steps, another sport) is passed
 * over without asking Garmin; a send that fails waits, longer each time (so a session Garmin refuses isn't sent every
 * half hour forever), and the last run's outcome is kept for the switch to show. Sessions imported from intervals.icu
 * stay out (intervals.icu may be putting them on the watch already). Returns how many went.
 */
export async function autoSendWeek(now = Date.now()): Promise<number> {
  if (!(await garminConsent(GARMIN_AUTOSEND_KEY)) || !(await garminTakesWorkouts())) return 0
  const from = dateKey(now)
  const to = addDays(from, AUTO_SEND_DAYS - 1)
  const due = (await db().schedule.where('date').between(from, to, true, true).toArray()).filter((e) => !e.garminWorkoutId && e.source !== 'intervals')
  const fails = { ...(((await db().kv.get(AUTO_SEND_FAILS_KEY))?.value as Record<string, { at: number; n: number }> | undefined) ?? {}) }
  let sent = 0
  let failed = 0
  let problem: string | null = null
  for (const e of due) {
    const f = fails[e.id]
    if (f && now - f.at < Math.min(RETRY_FIRST_MS * 2 ** (f.n - 1), RETRY_MOST_MS)) continue
    if (!(await garminWorkoutFor(e.id)).ok) continue
    try {
      await sendToGarmin(e.id)
      delete fails[e.id]
      sent++
    } catch (err) {
      fails[e.id] = { at: now, n: (f?.n ?? 0) + 1 }
      failed++
      problem ??= `${e.name}: ${err instanceof Error ? err.message : String(err)}`
    }
  }
  // what's past or gone needs no more tries
  for (const id of Object.keys(fails)) if (!due.some((e) => e.id === id)) delete fails[id]
  await db().kv.put({ key: AUTO_SEND_FAILS_KEY, value: fails })
  if (sent > 0 || failed > 0) await db().kv.put({ key: AUTO_SEND_LAST_KEY, value: { at: now, sent, failed, problem } satisfies AutoSendLast })
  return sent
}

/** How often the sends look again while the app is open (only sessions not sent yet, or edited, cost a call). */
const AUTO_SEND_EVERY_MS = 30 * 60_000
let autoRunning: Promise<number> | null = null
/** Send my week now (it was just turned on, say), unless a run is under way. Sent sessions that were edited go again too. */
export function runGarminSends(): Promise<number> {
  autoRunning ??= Promise.all([autoSendWeek().catch(() => 0), followGarminEdits().catch(() => 0)])
    .then(([a, b]) => a + b)
    .finally(() => {
      autoRunning = null
    })
  return autoRunning
}

/** While signed in: at launch and every half hour (Settings runs it when Send my week is turned on). */
export function startGarminAutoSend(): () => void {
  const signedIn = () => cloudStore.getState().status.signedIn
  if (signedIn()) void runGarminSends()
  const timer = window.setInterval(() => {
    if (signedIn()) void runGarminSends()
  }, AUTO_SEND_EVERY_MS)
  return () => window.clearInterval(timer)
}
