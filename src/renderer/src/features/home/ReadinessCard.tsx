import { useEffect, useState } from 'react'
import { hm, READINESS_WORDS, type Readiness } from '@core/health/readiness'
import { dateKey } from '@core/workout/schedule'
import { todaysReadiness } from '../../health/garmin-health'
import { cn } from '../../ui/cn'
import { useNow } from '../../ui/useNow'

// Home's readiness card: last night's sleep, HRV and resting heart rate from the rider's Garmin against their own
// last week (core/health/readiness.ts). Only while Garmin Connect shares their health, and credited to Garmin
// under its title, as Garmin's brand rules ask.

const TONE = { ready: 'border-good/50', steady: 'border-warn/50', rest: 'border-bad/50' } as const

export function ReadinessCard() {
  const [r, setR] = useState<Readiness | null>(null)
  // read again on a new day: Home left open overnight shows this morning's, not yesterday's
  const today = dateKey(useNow())
  useEffect(() => {
    let live = true
    void todaysReadiness().then((x) => live && setR(x?.readiness ?? null))
    return () => {
      live = false
    }
  }, [today])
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
    </section>
  )
}
