import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { isExpedition } from '@core/journeys/expedition'
import { climbLog, type ClimbLog } from '@core/journeys/climb-log'
import type { JourneyCourse } from '@core/journeys/course'
import type { RideSummary } from '@core/ride/types'
import { displayElevation, elevationUnit } from '@core/units'
import { EVEREST_ID } from '@core/wardrobe'
import { db } from '../../db/db'
import { loadCourse } from '../../journeys/catalogue'
import { useSettings } from '../../stores/settings'
import { formatDuration } from '../../ui/format'
import { cn } from '../../ui/cn'

// A climb of Everest on the saved ride and in History: how high, how long it
// took, and the height through the ride with the camps along it. Read from the
// ride's own records (core/journeys/climb-log.ts), so nothing more is kept.

const W = 640
const H = 150
const PAD = 8

/** Nothing for a ride anywhere else, or one that never left base camp. */
export function ClimbLogCard({ ride, className }: { ride: Pick<RideSummary, 'id' | 'extras'>; className?: string }) {
  const here = ride.extras?.journey?.courseId === EVEREST_ID
  const found = useLiveQuery(async () => {
    if (!here) return null
    const [course, streams] = await Promise.all([loadCourse(EVEREST_ID), db().rideStreams.get(ride.id)])
    if (!streams || !isExpedition(course)) return null
    const log = climbLog(course, streams.distance, streams.altitude)
    return log && { course, log }
  }, [ride.id, here])
  return found ? <Shown {...found} className={className} /> : null
}

function Shown({ course, log, className }: { course: JourneyCourse; log: ClimbLog; className?: string }) {
  const units = useSettings((s) => s.units)
  const height = (m: number) => `${Math.round(displayElevation(m, units)).toLocaleString('en-US')} ${elevationUnit(units)}`
  const { x, y, line } = useMemo(() => {
    const lo = course.route.profile[0]!.ele
    const hi = course.summit!.ele
    const x = (s: number) => (s / log.lengthS) * W
    const y = (ele: number) => H - PAD - ((ele - lo) / (hi - lo)) * (H - 2 * PAD)
    return { x, y, line: log.heights.map((h) => `${x(h.atS).toFixed(1)},${y(h.ele).toFixed(1)}`).join(' ') }
  }, [course, log])
  const first = log.heights[0]!
  const last = log.heights.at(-1)!
  const facts: [string, string][] = [
    [log.summitS === null ? 'Highest' : 'Summit', height(log.summitS === null ? log.highest.ele : course.summit!.ele)],
    ['Climbed', height(log.climbedM)],
    ...(log.summitS === null ? [] : ([['To the top', formatDuration(log.summitS)]] as [string, string][])),
    ...(log.summitS === null || log.finishS === null ? [] : ([['Back down', formatDuration(log.finishS - log.summitS)]] as [string, string][])),
  ]
  return (
    <section className={cn('rounded-2xl border border-line bg-panel p-4', className)} aria-label={`Your climb of ${course.name}`} data-testid="climb-log">
      <h3 className="font-display text-base font-semibold">
        {log.finishS !== null ? `${course.name}, up and back down` : log.summitS !== null ? `The top of ${course.name}` : `Your climb on ${course.name}`}
      </h3>
      <dl className="mt-2 flex flex-wrap gap-x-8 gap-y-2">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="eyebrow text-[10px] text-ink-faint">{label}</dt>
            <dd className="tabular font-display text-xl font-semibold leading-tight">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 flex gap-2">
        <div className="tabular flex flex-col justify-between py-1 text-right text-[10px] text-ink-faint" aria-hidden>
          <span>{height(course.summit!.ele)}</span>
          <span>{height(course.route.profile[0]!.ele)}</span>
        </div>
        <div className="min-w-0 flex-1">
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-32 w-full" role="img" aria-label={`Your height through the ride, up to ${height(log.highest.ele)}`}>
            <polygon points={`${x(first.atS)},${H} ${line} ${x(last.atS)},${H}`} fill="var(--color-accent)" opacity={0.25} />
            {log.marks.map((m) => (
              <line key={`${m.name}${m.way}`} x1={x(m.atS)} x2={x(m.atS)} y1={y(m.ele)} y2={H} stroke="var(--color-line)" vectorEffect="non-scaling-stroke" />
            ))}
            <polyline points={line} fill="none" stroke="var(--color-accent)" strokeWidth={2} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
          <div className="tabular flex justify-between text-[10px] text-ink-faint" aria-hidden>
            <span>0:00</span>
            <span>{formatDuration(log.lengthS)}</span>
          </div>
        </div>
      </div>
      {log.marks.length > 0 && (
        <ol className="tabular mt-3 grid grid-cols-1 gap-x-6 text-xs text-ink-dim sm:grid-cols-2 lg:grid-cols-3" data-testid="climb-marks">
          {log.marks.map((m) => (
            <li key={`${m.name}${m.way}`} className={cn('flex items-baseline justify-between gap-2 border-b border-line/60 py-1', m.way === 'top' && 'font-semibold text-ink')}>
              <span className="min-w-0 truncate">
                {m.name}
                {m.way === 'down' && m.name !== course.end && ', going down'}
              </span>
              <span className="shrink-0">
                {height(m.ele)} · <span className="text-ink">{formatDuration(m.atS)}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
