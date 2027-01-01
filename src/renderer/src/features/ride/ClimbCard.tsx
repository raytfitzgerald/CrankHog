import { useMemo } from 'react'
import { oxygenPct } from '@core/journeys/expedition'
import { sampleAt } from '@core/routes/lookup'
import { displayElevation, elevationUnit } from '@core/units'
import { courseTickOf, useRide } from '../../stores/ride'
import { useSettings } from '../../stores/settings'
import { formatGrade } from '../../routes/grade'
import { cn } from '../../ui/cn'

/** What's next up or down the mountain, and how far up or down it is. */
function useClimb() {
  const course = useRide((s) => s.journeyCourse)
  const tick = useRide(courseTickOf)
  const units = useSettings((s) => s.units)
  if (!course?.summit || !tick) return null
  const at = sampleAt(course.route.profile, tick.positionM)
  const next = course.milestones.find((m) => m.atM > tick.positionM + 1) ?? null
  const height = (m: number) => Math.round(displayElevation(m, units)).toLocaleString('en-US')
  return { course, tick, at, next, up: next ? sampleAt(course.route.profile, next.atM).ele - at.ele : 0, height, unit: elevationUnit(units) }
}

/** The same on one line, for a narrow window: how high, and what's next. */
export function ClimbStrip({ className }: { className?: string }) {
  const c = useClimb()
  if (!c) return null
  const { next, up, height, unit } = c
  return (
    <p className={cn('tabular pointer-events-auto max-w-full truncate rounded-xl border border-line/70 bg-panel/85 px-3 py-1 text-xs text-ink-dim shadow-lg backdrop-blur-sm', className)} data-testid="climb-strip">
      <b className="font-display text-base text-ink">
        {height(c.at.ele)} {unit}
      </b>
      {next && ` · ${next.name}, ${height(Math.abs(up))} ${unit} ${up >= 0 ? 'up' : 'down'}`}
    </p>
  )
}

const W = 200
const H = 44
const STEPS = 100

/**
 * On a mountain climbed on foot, in the place of the road ahead: how high the rider stands, how much air there is up
 * there, and the whole climb up and down with them on it. A few hundred metres of a 7.9 mile climb would say little.
 */
export function ClimbCard({ className }: { className?: string }) {
  const climb = useClimb()
  const course = climb?.course
  const shape = useMemo(() => {
    if (!course?.summit) return null
    const lo = course.route.profile[0]!.ele
    const x = (m: number) => (m / course.lengthM) * W
    const y = (ele: number) => H - 3 - ((ele - lo) / (course.summit!.ele - lo)) * (H - 10)
    const pts = Array.from({ length: STEPS + 1 }, (_, i) => {
      const m = (i / STEPS) * course.lengthM
      return [x(m), y(sampleAt(course.route.profile, m).ele)] as const
    })
    return { x, y, pts }
  }, [course])
  if (!climb || !course?.summit || !shape) return null
  const { tick, at, next, up, height, unit } = climb
  const line = (to: number) => shape.pts.filter(([px]) => px <= to).map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`)
  const dot = [shape.x(tick.positionM), shape.y(at.ele)] as const
  return (
    <div className={cn('pointer-events-auto w-52 rounded-xl border border-line/70 bg-panel/85 px-2.5 pb-1.5 pt-1.5 shadow-lg backdrop-blur-sm', className)} data-testid="climb-card">
      <div className="flex items-baseline justify-between">
        <span className="eyebrow text-[10px] text-ink-faint">Altitude</span>
        <span className="tabular text-xs text-ink-dim">{formatGrade(at.gradePct)} slope</span>
      </div>
      <p className="tabular font-display text-2xl font-bold leading-tight" data-testid="climb-altitude">
        {height(at.ele)} <span className="text-sm font-semibold text-ink-dim">{unit}</span>
      </p>
      <p className="text-[11px] leading-snug text-ink-dim">Air has {oxygenPct(at.ele)} % of the oxygen at sea level</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-1 h-11 w-full" role="img" aria-label={`The climb to ${height(course.summit.ele)} ${unit} and back down, and where you are on it`}>
        <polygon points={`0,${H} ${line(W).join(' ')} ${W},${H}`} fill="var(--color-panel-2)" stroke="var(--color-line)" />
        <polygon points={`0,${H} ${[...line(dot[0]), dot.map((n) => n.toFixed(1)).join(',')].join(' ')} ${dot[0].toFixed(1)},${H}`} fill="var(--color-accent)" opacity={0.85} />
        <circle cx={dot[0]} cy={dot[1]} r={3.5} fill="var(--color-ink)" stroke="var(--color-panel)" strokeWidth={1.5} />
      </svg>
      {next && (
        <p className="tabular text-[11px] text-ink-dim" data-testid="climb-next">
          Next: <span className="font-semibold text-ink">{next.name}</span>, {height(Math.abs(up))} {unit} {up >= 0 ? 'up' : 'down'}
        </p>
      )}
    </div>
  )
}
