// The readiness card's one-tap swap (features/home/ReadinessCard.tsx): on a low day, today's first hard planned
// session made easier, with the rule core/health/swap.ts decides, applied and undone the way a coach card is
// (ai/coach-actions.ts). No AI is involved, so a session already done on the watch counts as done. What it did, and
// how to undo it, is kept (kv `readiness.swap`), so Undo is still there after leaving Home.
import type { CoachAction } from '@core/coach-actions/actions'
import { easierAction, type TodaySession } from '@core/health/swap'
import type { ReadinessLevel } from '@core/health/readiness'
import { workoutStats } from '@core/workout/stats'
import { dateKey, entrySport } from '@core/workout/schedule'
import { actionWorld, applyProposal, undoSteps, type Applied } from '../ai/coach-actions'
import { currentFtp, DEFAULT_FTP_W } from '../db/athlete-repo'
import { db } from '../db/db'
import { getWorkout } from '../workouts/library'

export const SWAP_KEY = 'readiness.swap'

export interface SwapOffer {
  name: string
  action: CoachAction
}

export interface SwapDone {
  day: string
  name: string
  /** What it became, in words ("an easy spin"). */
  to: string
  undo: Applied['undo']
}

/**
 * Today's first hard planned session (in the day's own order), with what it would become; null when there's none. Never
 * one imported from intervals.icu (the next import would undo it, and coach cards refuse them) or one already done.
 */
export async function hardToday(level: ReadinessLevel, now = Date.now()): Promise<SwapOffer | null> {
  if (level === 'ready') return null
  const today = dateKey(now)
  const world = await actionWorld(now, { garmin: true })
  const open = new Set(world.entries.filter((e) => e.date === today && !e.done && !e.fromIntervals).map((e) => e.id))
  const ftp = (await currentFtp(now))?.ftpW ?? DEFAULT_FTP_W
  const entries = (await db().schedule.where('date').equals(today).toArray()).filter((e) => open.has(e.id)).sort((a, b) => a.createdAt - b.createdAt)
  for (const e of entries) {
    const sport = entrySport(e)
    let s: TodaySession = { id: e.id, name: e.name, sport, durationS: e.session?.durationS ?? null, effort: e.session?.effort }
    if (sport === 'ride') {
      const w = e.workout ?? (e.workoutId ? await getWorkout(e.workoutId) : null)
      if (w) {
        const st = workoutStats(w, ftp)
        s = { ...s, intensity: st.if, durationS: st.durationS }
      }
    }
    const action = easierAction(s, level)
    if (action) return { name: e.name, action }
  }
  return null
}

/** Makes the swap and keeps how to undo it. Throws the coach card's words when it can't be done. */
export async function swapToday(offer: SwapOffer, now = Date.now()): Promise<SwapDone> {
  const done = await applyProposal({ summary: `${offer.name} made easier for today's recovery`, actions: [offer.action] }, now, { garmin: true })
  const kept: SwapDone = { day: dateKey(now), name: offer.name, to: offer.action.type === 'replace' ? offer.action.name.toLowerCase() : 'an easier session', undo: done.undo }
  await db().kv.put({ key: SWAP_KEY, value: kept })
  return kept
}

/** Today's swap, if one was made (to show Undo). */
export async function swapMade(now = Date.now()): Promise<SwapDone | null> {
  const v = (await db().kv.get(SWAP_KEY))?.value as SwapDone | undefined
  return v && v.day === dateKey(now) ? v : null
}

/** Puts today's session back. Throws when it can't be undone, and the swap stays kept to try again. */
export async function undoSwap(): Promise<void> {
  const v = (await db().kv.get(SWAP_KEY))?.value as SwapDone | undefined
  if (!v) return
  await undoSteps(v.undo)
  await db().kv.delete(SWAP_KEY)
}
