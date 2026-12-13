// A crew race finish, with its own look (Ray: a special look for the post): a
// chequered finish tape over the race's name, the bike split big, and the
// race-day ride's distance, climbing and time start to finish where the rider
// shares rides from where it came, credited (a Garmin ride names its device).
// On the friends' feed (kind `race`) and the crew's smack board (`finish`).
import type { RaceFinish } from '@core/community/extras'
import { formatSplit } from '@core/crew-race/book'
import { RACE_KIND_LABEL, type RaceKind } from '@core/crew-race/types'
import { raceFinishCredit } from '@core/hogbucks/race-finish'
import { distanceUnit, formatElevation, formatLongDistance } from '@core/units'
import { useSettings } from '../../stores/settings'
import { cn } from '../../ui/cn'
import { formatDurationShort } from '../../ui/format'

/** The finish tape: a row of squares in two of the theme's own colours. */
function Tape() {
  return (
    <div className="flex h-2.5 overflow-hidden rounded-t-xl" aria-hidden>
      {Array.from({ length: 48 }, (_, i) => (
        <span key={i} className={cn('h-full flex-1', i % 2 === 0 ? 'bg-ink' : 'bg-panel')} />
      ))}
    </div>
  )
}

export function RaceFinishCard({ finish, who, className }: { finish: RaceFinish; who?: string; className?: string }) {
  const units = useSettings((s) => s.units)
  const credit = raceFinishCredit(finish)
  const kind = RACE_KIND_LABEL[finish.kind as RaceKind] ?? null
  const stats = [
    finish.distanceM ? { label: 'Distance', value: `${formatLongDistance(finish.distanceM, units)} ${distanceUnit(units)}` } : null,
    finish.climbM ? { label: 'Climb', value: formatElevation(finish.climbM, units) } : null,
    finish.elapsedS ? { label: 'Start to finish', value: formatDurationShort(finish.elapsedS) } : null,
  ].filter((x): x is { label: string; value: string } => x !== null)
  return (
    <div className={cn('overflow-hidden rounded-xl border border-line-strong bg-panel-2', className)} data-testid="race-finish">
      <Tape />
      <div className="space-y-2 p-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="min-w-0">
            <div className="eyebrow text-accent">Crew race finish{kind ? ` · ${kind}` : ''}</div>
            <div className="truncate font-display text-lg font-bold">{who ? `${who} finished ${finish.name}` : finish.name}</div>
          </div>
          <div className="text-right">
            <div className="eyebrow text-ink-faint">Bike split</div>
            <div className="font-display text-2xl font-bold tabular-nums">{formatSplit(finish.seconds, true)}</div>
          </div>
        </div>
        {stats.length > 0 && (
          <div className="grid grid-cols-3 gap-3 border-t border-line pt-2">
            {stats.map((s) => (
              <div key={s.label}>
                <div className="eyebrow">{s.label}</div>
                <div className="font-display text-base font-bold tabular-nums">{s.value}</div>
              </div>
            ))}
          </div>
        )}
        {credit && stats.length > 0 && <p className="text-xs text-ink-faint">{finish.source === 'garmin' ? credit : `From ${credit}`}</p>}
      </div>
    </div>
  )
}
