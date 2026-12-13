// Planned sessions sent to the rider's Garmin Connect calendar, and from there
// to their watch or bike computer (Garmin's Training API, through CrankHog's
// server: src/cloud/garmin.ts). Bike workouts go too (for a ride outdoors on a
// Garmin Edge), with their power in watts from the FTP as it is when sent; runs
// and swims with their steps (core/workout/garmin-workout.ts). A session sent
// once follows changes made here, as one sent to intervals.icu does: moved, it
// goes again on its new day (in place of the first copy); removed, it goes
// there too. Nothing is sent without the rider pressing Send (Garmin's
// agreement §4.5; the notice is in the planned workout dialog).
import { garminBikeWorkout, garminSessionWorkout, type GarminWorkoutResult } from '@core/workout/garmin-workout'
import { parseSession } from '@core/multisport/parse'
import { entrySport, type GarminChanges } from '@core/workout/schedule'
import { currentFtp, DEFAULT_FTP_W } from '../db/athlete-repo'
import { db } from '../db/db'
import { bridge } from '../platform/bridge'
import { getWorkout } from '../workouts/library'
import { getSessionWorkout, sessionSteps, sessionThresholds } from '../workouts/sessions-repo'

async function garmin<T>(op: { op: 'status' } | { op: 'sendWorkout'; workout: Record<string, unknown>; date: string; replace?: number } | { op: 'removeWorkout'; workoutId: number }): Promise<T> {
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

/** Sends a planned session to Garmin Connect, or sends it again after a change. Returns Garmin's workout id. */
export async function sendToGarmin(entryId: string): Promise<number> {
  const made = await garminWorkoutFor(entryId)
  if (!made.ok) throw new Error(made.problem)
  const e = await db().schedule.get(entryId)
  if (!e) throw new Error('That session is no longer on the calendar.')
  const r = await garmin<{ workoutId: number }>({ op: 'sendWorkout', workout: made.workout as unknown as Record<string, unknown>, date: e.date, ...(e.garminWorkoutId ? { replace: e.garminWorkoutId } : {}) })
  await db().schedule.update(e.id, { garminWorkoutId: r.workoutId })
  return r.workoutId
}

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
      await garmin({ op: 'removeWorkout', workoutId: r.workoutId })
    } catch {
      // as above
    }
  }
}
