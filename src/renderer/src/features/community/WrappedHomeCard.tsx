import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { bigDistance, bigHours } from '@core/community/wrapped'
import { loadWrapped, wrappedYear } from '../../community/wrapped-data'
import { useSettings } from '../../stores/settings'
import { Button } from '../../ui/Button'
import { useNow } from '../../ui/useNow'
import { useWrappedRides } from './wrapped-rides'

/**
 * Home's way into Wrapped, from December 1 through January 14, once there's a
 * ride in the year to review. Otherwise it renders nothing. It counts the rides this device's year in review does
 * (every ride, outdoor ones from intervals.icu too, unless the rider chose CrankHog's only).
 */
export function WrappedHomeCard() {
  const now = useNow()
  const year = wrappedYear(now)
  const units = useSettings((s) => s.units)
  const [which] = useWrappedRides()
  // there whenever the year has a ride, so "CrankHog only" over a year of rides done elsewhere keeps the way back to it
  const both = useLiveQuery(async () => {
    if (year === null) return null
    const all = await loadWrapped(year, 0, { rides: 'all' })
    return { all, summary: which === 'crankhog' ? await loadWrapped(year, 0, { rides: 'crankhog' }) : all }
  }, [year, which])
  if (year === null || !both || both.all.year !== year || both.all.rides === 0) return null
  const { summary } = both

  const dist = bigDistance(summary.distanceM, units)
  return (
    <section className="mt-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-2xl border border-line bg-panel px-5 py-4" aria-label={`Your ${year} in review`} data-testid="wrapped-home-card">
      <div className="min-w-0">
        <h2 className="font-display text-lg font-semibold">Your {year} in review</h2>
        <dl className="mt-2 flex flex-wrap gap-x-8 gap-y-2">
          <div>
            <dt className="eyebrow text-ink-faint">Distance</dt>
            <dd className="tabular font-display text-3xl font-bold">
              {dist.value} <span className="text-base font-medium text-ink-dim">{dist.unit}</span>
            </dd>
          </div>
          <div>
            <dt className="eyebrow text-ink-faint">Time on the bike</dt>
            <dd className="tabular font-display text-3xl font-bold">
              {bigHours(summary.movingS)} <span className="text-base font-medium text-ink-dim">h</span>
            </dd>
          </div>
        </dl>
      </div>
      <Button asChild variant="secondary">
        <Link to="/community/wrapped" data-testid="wrapped-home-open">
          See your year <ArrowRight className="size-4" />
        </Link>
      </Button>
    </section>
  )
}
