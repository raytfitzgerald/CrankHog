import { Link, useNavigate, useParams } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { displayElevation, displaySpeedKmh, elevationUnit, distanceUnit, formatLongDistance, speedUnit } from '@core/units'
import { climbText, distanceText, finishedOn, useCourseThumb, useOneJourneyStats } from '../../journeys/journey-stats'
import { useSettings } from '../../stores/settings'
import { Button } from '../../ui/Button'
import { MetricTile } from '../../ui/MetricTile'
import { PageHeader } from '../../ui/PageHeader'
import { cn } from '../../ui/cn'
import { formatDate, formatDurationShort } from '../../ui/format'
import { ElevationThumb } from '../routes/ElevationThumb'

// A journey's page (History → Journeys): the whole road, what the journey took added up from its rides, and the rides
// day by day, each opening its own page. A journey under way shows its totals so far.

const round = (v: number | null) => (v === null ? null : Math.round(v))

export function JourneyPage() {
  const { journeyId } = useParams({ from: '/history/journey/$journeyId' })
  const stats = useOneJourneyStats(journeyId)
  const units = useSettings((s) => s.units)
  const speed = useSettings((s) => s.speedUnit)
  const thumb = useCourseThumb(stats?.journey.courseId ?? '', 160)
  const navigate = useNavigate()
  if (stats === undefined) return null
  if (stats === null) {
    return (
      <div className="mx-auto max-w-6xl px-4 pb-12 md:px-8">
        <PageHeader title="Journey not found" subtitle="It may have been deleted in Settings → Journeys." actions={<BackToJourneys />} />
      </div>
    )
  }
  const { journey: j, totals: t, days } = stats
  const finished = j.finishedAt !== null
  const pct = Math.min(100, (100 * j.progressM) / Math.max(1, j.lengthM))
  const span = `${t.rides} ${t.rides === 1 ? 'ride' : 'rides'}${t.spanDays > 1 ? ` over ${t.spanDays} days` : ''}`
  return (
    <div className="mx-auto max-w-6xl px-4 pb-12 md:px-8" data-testid="journey-page">
      <PageHeader
        title={j.name}
        subtitle={finished ? `Finished ${finishedOn(j.finishedAt!)} · ${span}` : `${Math.floor(pct)}% of the way · ${distanceText(j.progressM, units)} of ${distanceText(j.lengthM, units)} · ${span}`}
        actions={<BackToJourneys />}
      />

      <div className="mb-6 overflow-hidden rounded-2xl border border-line bg-panel p-4">
        <div className="relative">
          {thumb ? <ElevationThumb thumb={thumb} height={88} /> : <div className="h-[88px]" />}
          {!finished && <div className="absolute inset-y-0 right-0 border-l-2 border-accent bg-panel/70" style={{ width: `${100 - pct}%` }} aria-hidden />}
        </div>
        <div className="tabular mt-2 flex justify-between text-xs text-ink-dim">
          <span>Start</span>
          <span>{distanceText(j.lengthM, units)}</span>
        </div>
      </div>

      <div className="mb-3 grid grid-cols-2 gap-3 md:grid-cols-4">
        <MetricTile size="md" label="Ride time" value={formatDurationShort(t.movingS)} testId="journey-time" />
        <MetricTile size="md" label="Distance" value={formatLongDistance(t.distanceM, units, 0)} unit={distanceUnit(units)} />
        <MetricTile size="md" label="Climbing" value={t.climbM === null ? null : Math.round(displayElevation(t.climbM, units)).toLocaleString()} unit={elevationUnit(units)} />
        <MetricTile size="md" label="Work" value={Math.round(t.kj).toLocaleString()} unit="kJ" testId="journey-kj" />
      </div>
      <dl className="mb-8 grid grid-cols-2 gap-x-6 gap-y-4 rounded-2xl border border-line bg-panel px-5 py-4 sm:grid-cols-4">
        <Stat label="Avg power" value={round(t.avgPower)} unit="W" />
        <Stat label="Normalized power" value={round(t.np)} unit="W" />
        <Stat label="Max power" value={t.maxPower} unit="W" />
        <Stat label="Training load" value={t.tss === null ? null : Math.round(t.tss).toLocaleString()} unit="TSS" />
        <Stat label="Avg speed" value={t.avgSpeed === null ? null : displaySpeedKmh(t.avgSpeed * 3.6, speed).toFixed(1)} unit={speedUnit(speed)} />
        <Stat label="Avg heart rate" value={round(t.avgHr)} unit="bpm" />
        <Stat label="Max heart rate" value={t.maxHr} unit="bpm" />
        <Stat label="Avg cadence" value={round(t.avgCadence)} unit="rpm" />
        <Stat label="Energy" value={Math.round(t.kj).toLocaleString()} unit="kcal" hint="On a bike, kilojoules of work come to about as many kilocalories burned." />
        <Stat label="Time out" value={formatDurationShort(t.elapsedS)} hint="Elapsed time, pauses included." />
        <Stat label="Days" value={t.spanDays} />
        <Stat label="Rides" value={t.rides} />
      </dl>

      <h2 className="eyebrow mb-2 text-ink-faint">Day by day</h2>
      <div className="overflow-x-auto rounded-2xl border border-line" data-testid="journey-days">
        <table className="w-full text-sm">
          <thead className="bg-panel-2 text-left eyebrow text-ink-faint">
            <tr>
              <th className="px-4 py-2 font-medium">Day</th>
              <th className="px-4 py-2 font-medium">Ride</th>
              <th className="px-4 py-2 font-medium">Along the road</th>
              <th className="px-4 py-2 text-right font-medium">Time</th>
              <th className="px-4 py-2 text-right font-medium">Climbing</th>
              <th className="px-4 py-2 text-right font-medium">kJ</th>
              <th className="px-4 py-2 text-right font-medium">NP</th>
            </tr>
          </thead>
          <tbody>
            {days.map((d) => {
              const r = d.ride
              return (
                <tr
                  key={d.rideId}
                  className={cn('border-t border-line bg-panel', r && 'cursor-pointer hover:bg-panel-2')}
                  onClick={r ? () => void navigate({ to: '/history/$rideId', params: { rideId: r.id } }) : undefined}
                  data-testid="journey-day"
                >
                  <td className="tabular px-4 py-2.5 font-display font-semibold">{d.day}</td>
                  <td className="px-4 py-2.5">
                    {r ? <span className="font-medium">{r.name}</span> : <span className="text-ink-faint">Ride deleted</span>}
                    <div className="text-xs text-ink-dim">{formatDate(r?.startedAt ?? d.at)}</div>
                  </td>
                  <td className="tabular px-4 py-2.5 text-ink-dim">
                    {formatLongDistance(d.fromM, units, 0)} to {distanceText(d.toM, units)}
                  </td>
                  <td className="tabular px-4 py-2.5 text-right">{r ? formatDurationShort(r.movingS) : '—'}</td>
                  <td className="tabular px-4 py-2.5 text-right">{r ? climbText(r.elevationGainM, units) : '—'}</td>
                  <td className="tabular px-4 py-2.5 text-right">{r ? Math.round(r.kj).toLocaleString() : '—'}</td>
                  <td className="tabular px-4 py-2.5 text-right">{r?.np ?? '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {t.missing > 0 && (
        <p className="mt-2 text-xs text-ink-dim">
          {t.missing === 1 ? 'One ride was' : `${t.missing} rides were`} deleted from History, so the totals leave {t.missing === 1 ? 'it' : 'them'} out.
        </p>
      )}
    </div>
  )
}

function BackToJourneys() {
  return (
    <Button asChild size="sm" variant="ghost">
      <Link to="/history" search={{ tab: 'journeys' }}>
        <ArrowLeft className="size-3.5" /> Journeys
      </Link>
    </Button>
  )
}

function Stat({ label, value, unit, hint }: { label: string; value: number | string | null; unit?: string; hint?: string }) {
  return (
    <div title={hint}>
      <dt className="eyebrow text-ink-faint">{label}</dt>
      <dd className="mt-0.5 flex items-baseline gap-1">
        <span className={cn('tabular font-display text-2xl font-semibold', value === null && 'text-ink-faint')}>{value ?? '—'}</span>
        {unit && value !== null && <span className="text-xs text-ink-dim">{unit}</span>}
      </dd>
    </div>
  )
}
