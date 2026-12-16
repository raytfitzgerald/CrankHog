import { Link } from '@tanstack/react-router'
import { ChevronRight, Flag, Route as RouteIcon } from 'lucide-react'
import { climbText, distanceText, finishedOn, useCourseThumb, useJourneyStats, type JourneyStats } from '../../journeys/journey-stats'
import { useSettings } from '../../stores/settings'
import { cn } from '../../ui/cn'
import { formatDurationShort } from '../../ui/format'
import { ElevationThumb } from '../routes/ElevationThumb'

// History's Journeys tab (Ray, December 2026): every journey with what it took, finished ones first, each opening its
// page with the totals and the rides day by day.

export function JourneysTab() {
  const stats = useJourneyStats()
  if (!stats) return null
  const done = stats.filter((s) => s.journey.finishedAt !== null)
  const going = stats.filter((s) => s.journey.finishedAt === null)
  if (stats.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line p-10 text-center text-ink-faint" data-testid="journeys-empty">
        No journeys yet. Pick a grand journey or one of your routes on a workout's route card, and every ride along it adds up here.
      </div>
    )
  }
  return (
    <div className="space-y-8" data-testid="journey-list">
      {done.length > 0 && <JourneyGroup title="Finished" items={done} />}
      {going.length > 0 && <JourneyGroup title="Under way" items={going} />}
    </div>
  )
}

function JourneyGroup({ title, items }: { title: string; items: JourneyStats[] }) {
  return (
    <section>
      <h2 className="eyebrow mb-2 text-ink-faint">
        {title} · {items.length}
      </h2>
      <div className="grid gap-3 md:grid-cols-2">
        {items.map((s) => (
          <JourneyCard key={s.journey.id} s={s} />
        ))}
      </div>
    </section>
  )
}

function JourneyCard({ s }: { s: JourneyStats }) {
  const units = useSettings((st) => st.units)
  const { journey: j, totals: t } = s
  const thumb = useCourseThumb(j.courseId, 64)
  const finished = j.finishedAt !== null
  const pct = Math.min(100, (100 * j.progressM) / Math.max(1, j.lengthM))
  const Icon = finished ? Flag : RouteIcon
  return (
    <Link
      to="/history/journey/$journeyId"
      params={{ journeyId: j.id }}
      className="group flex flex-col gap-3 rounded-2xl border border-line bg-panel p-4 transition-colors hover:border-line-strong hover:bg-panel-2"
      data-testid="journey-card"
    >
      <div className="flex items-start gap-3">
        <Icon className={cn('mt-0.5 size-4 shrink-0', finished ? 'text-good' : 'text-accent')} />
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold">{j.name}</div>
          <div className="text-xs text-ink-dim">
            {finished ? `Finished ${finishedOn(j.finishedAt!)}` : `${Math.floor(pct)}% · ${distanceText(j.progressM, units)} of ${distanceText(j.lengthM, units)}`}
            {' · '}
            {t.rides} {t.rides === 1 ? 'ride' : 'rides'}
            {t.spanDays > 1 && ` over ${t.spanDays} days`}
          </div>
        </div>
        <ChevronRight className="size-4 shrink-0 text-ink-faint transition-colors group-hover:text-ink" />
      </div>
      <div className="relative overflow-hidden rounded-lg">
        {thumb ? <ElevationThumb thumb={thumb} height={36} /> : <div className="h-9 rounded-lg bg-panel-2" />}
        {!finished && <div className="absolute inset-y-0 right-0 bg-panel/70" style={{ width: `${100 - pct}%` }} aria-hidden />}
      </div>
      <dl className="grid grid-cols-4 gap-2">
        <Stat label="Time" value={formatDurationShort(t.movingS)} />
        <Stat label="Distance" value={distanceText(t.distanceM, units)} />
        <Stat label="Climbing" value={climbText(t.climbM, units)} />
        <Stat label="Work" value={`${Math.round(t.kj).toLocaleString()} kJ`} />
      </dl>
    </Link>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="eyebrow text-ink-faint">{label}</dt>
      <dd className="tabular truncate font-display text-lg font-semibold">{value}</dd>
    </div>
  )
}
