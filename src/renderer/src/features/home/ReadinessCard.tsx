import { useEffect, useState } from 'react'
import { hm, READINESS_WORDS, type Readiness } from '@core/health/readiness'
import { easierAction, type TodaySession } from '@core/health/swap'
import type { CoachAction } from '@core/coach-actions/actions'
import { workoutStats } from '@core/workout/stats'
import { dateKey, entrySport } from '@core/workout/schedule'
import { applyProposal, undoSteps, type Applied } from '../../ai/coach-actions'
import { currentFtp, DEFAULT_FTP_W } from '../../db/athlete-repo'
import { db } from '../../db/db'
import { todaysReadiness } from '../../health/garmin-health'
import { Button } from '../../ui/Button'
import { cn } from '../../ui/cn'
import { useNow } from '../../ui/useNow'
import { getWorkout } from '../../workouts/library'

// Home's readiness card: last night's sleep, HRV and resting heart rate from the rider's Garmin against their own
// last week (core/health/readiness.ts). Only while Garmin Connect shares their health, and credited to Garmin
// under its title, as Garmin's brand rules ask.

const TONE = { ready: 'border-good/50', steady: 'border-warn/50', rest: 'border-bad/50' } as const
/** Today's first hard planned session, as the swap offer reads it, with what it would become; null when there's none. */
async function hardToday(level: Readiness['level']): Promise<{ name: string; action: CoachAction } | null> {
  if (level === 'ready') return null
  const today = dateKey(Date.now())
  const ftp = (await currentFtp())?.ftpW ?? DEFAULT_FTP_W
  for (const e of await db().schedule.where('date').equals(today).toArray()) {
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

export function ReadinessCard() {
  const [r, setR] = useState<Readiness | null>(null)
  // read again on a new day: Home left open overnight shows this morning's, not yesterday's
  const today = dateKey(useNow())
  // on a low day, today's hard session swapped for an easier one, with one tap and an undo (as a coach card does it)
  const [offer, setOffer] = useState<{ name: string; action: CoachAction } | null>(null)
  const [applied, setApplied] = useState<{ undo: Applied['undo']; to: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    void todaysReadiness().then(async (x) => {
      if (!live) return
      setR(x?.readiness ?? null)
      if (x) setOffer(await hardToday(x.readiness.level).catch(() => null))
    })
    return () => {
      live = false
    }
  }, [today])
  const swap = async () => {
    if (!offer) return
    setBusy(true)
    setProblem(null)
    try {
      const done = await applyProposal({ summary: `${offer.name} made easier for today's recovery`, actions: [offer.action] })
      setApplied({ undo: done.undo, to: offer.action.type === 'replace' ? offer.action.name.toLowerCase() : 'an easier session' })
    } catch (e) {
      setProblem(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }
  const undo = async () => {
    if (!applied) return
    setBusy(true)
    await undoSteps(applied.undo).catch(() => undefined)
    setApplied(null)
    setBusy(false)
  }
  if (!r) return null
  const words = READINESS_WORDS[r.level]
  const facts = [
    r.today.sleepS !== null ? `Sleep ${hm(r.today.sleepS)}${r.today.sleepScore !== null ? ` · score ${Math.round(r.today.sleepScore)}` : ''}` : null,
    r.today.hrv !== null ? `HRV ${Math.round(r.today.hrv)} ms${r.baseline.hrv !== null ? ` (week ${r.baseline.hrv})` : ''}` : null,
    r.today.restingHr !== null ? `Resting HR ${Math.round(r.today.restingHr)}${r.baseline.restingHr !== null ? ` (usual ${r.baseline.restingHr})` : ''}` : null,
    r.today.bodyBattery !== null ? `Body Battery +${Math.round(r.today.bodyBattery)} overnight` : null,
  ].filter((x): x is string => x !== null)
  return (
    <section className={cn('mt-4 rounded-2xl border bg-panel px-5 py-4', TONE[r.level])} aria-label="Readiness" data-testid="readiness-card">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="font-display text-lg font-semibold">{words.title}</h2>
        <span className="text-xs text-ink-faint">From your Garmin, last night</span>
      </div>
      <p className="mt-1 text-sm text-ink-dim">
        {r.reasons.length > 0 ? `${r.reasons.join('; ').replace(/^./, (c) => c.toUpperCase())}. ` : ''}
        {words.advice}
      </p>
      {facts.length > 0 && <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs tabular text-ink-dim">{facts.map((f) => <span key={f}>{f}</span>)}</p>}
      {r.baselineDays < 3 && <p className="mt-1 text-xs text-ink-faint">HRV and resting heart rate count once Garmin has sent three nights or more.</p>}
      {offer && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          {applied ? (
            <>
              <span className="text-good" data-testid="readiness-swapped">
                Today’s {offer.name} is now {applied.to}.
              </span>
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => void undo()}>
                Undo
              </Button>
            </>
          ) : (
            <Button size="sm" disabled={busy} onClick={() => void swap()} data-testid="readiness-swap">
              Make today’s {offer.name} {r.level === 'rest' ? 'an easy spin' : 'steady'}
            </Button>
          )}
          {problem && <span className="text-bad">{problem}</span>}
        </div>
      )}
    </section>
  )
}
