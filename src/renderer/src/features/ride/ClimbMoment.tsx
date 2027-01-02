import { useState } from 'react'
import { Flag, Mountain, Square } from 'lucide-react'
import { displayElevation, elevationUnit } from '@core/units'
import { getRuntime } from '../../runtime/composition'
import { useLive } from '../../stores/live'
import { courseTickOf, useRide } from '../../stores/ride'
import { useSettings } from '../../stores/settings'
import { useWardrobe } from '../../wardrobe/store'
import { Button } from '../../ui/Button'
import { cn } from '../../ui/cn'
import { formatDuration } from '../../ui/format'

/** One of each reward's things, to know whether the rider has it already (core/wardrobe/catalog.ts). */
const SUMMIT_SUIT = 'jersey.summit'
const PRAYER_FLAGS = 'bits.prayer-flags'

/**
 * On a mountain climbed on foot, the two moments there are, over the picture: standing at the top, for as long as the
 * climber stops there, and back at base camp, until the ride's finished. `compact` is for the ride screen's own panel.
 */
export function ClimbMoment({ compact = false, className }: { compact?: boolean; className?: string }) {
  const course = useRide((s) => s.journeyCourse)
  const climb = useRide((s) => courseTickOf(s)?.climb ?? null)
  const saving = useRide((s) => s.saving)
  const units = useSettings((s) => s.units)
  const simulated = useLive((f) => f.simulated)
  const unlocked = useWardrobe((s) => s.unlocks.unlocked)
  // a second press while the first is on its way
  const [pressed, setPressed] = useState(false)
  if (!course?.summit || !climb || climb.summitS === null) return null
  const height = `${Math.round(displayElevation(course.summit.ele, units)).toLocaleString('en-US')} ${elevationUnit(units)}`
  const back = climb.finishS !== null
  if (!back && climb.restS <= 0) return null
  // a simulated ride opens nothing
  const fresh = (id: string) => !simulated && !unlocked.has(id)
  const Icon = back ? Flag : Mountain
  return (
    <div
      className={cn(
        'pointer-events-auto max-w-sm rounded-2xl border border-gold-edge bg-panel/90 text-center shadow-lg backdrop-blur-sm',
        compact ? 'px-3 py-2' : 'px-5 py-3',
        className,
      )}
      role="status"
      data-testid={back ? 'climb-finished' : 'climb-summit'}
    >
      <p className={cn('flex items-center justify-center gap-2 font-display font-bold leading-tight', compact ? 'text-base' : 'text-xl sm:text-2xl')}>
        <Icon className={cn('shrink-0 text-gold', compact ? 'size-4' : 'size-5')} aria-hidden />
        {back ? `Back at ${course.end}` : `The top of ${course.name}`}
      </p>
      <p className={cn('tabular mt-0.5 text-ink-dim', compact ? 'text-xs' : 'text-sm')}>
        {back ? (
          <>
            Up {course.name} and down again in one ride: <b className="text-ink">{formatDuration(climb.finishS!)}</b>, the top at {formatDuration(climb.summitS)}
          </>
        ) : (
          <>
            <b className="text-ink">{height}</b>, {formatDuration(climb.summitS)} from {course.start}
          </>
        )}
      </p>
      {back
        ? fresh(PRAYER_FLAGS) && <p className={cn('mt-1', compact ? 'text-xs' : 'text-sm')}>Prayer flags for your bike are yours once you save the ride.</p>
        : fresh(SUMMIT_SUIT) && <p className={cn('mt-1', compact ? 'text-xs' : 'text-sm')}>The summit suit is yours once you save the ride.</p>}
      {back && (
        <Button
          size="sm"
          variant="primary"
          className="mt-2"
          disabled={saving || pressed}
          onClick={() => {
            setPressed(true)
            void getRuntime()
              .rides.finish()
              .finally(() => setPressed(false))
          }}
          data-testid="climb-save"
        >
          <Square className="size-3.5 fill-current" /> Finish and save
        </Button>
      )}
    </div>
  )
}
