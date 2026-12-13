import { Eye, Hand, Heart } from 'lucide-react'
import { watchingWords } from '@core/hogbucks/arrivals'
import { useWatchHost, waveNow } from '../../community/watch-host'
import { useSettings } from '../../stores/settings'
import { cn } from '../../ui/cn'

// Friends arriving to watch (core/hogbucks/arrivals.ts): "Dana is watching ·
// spin up to wave", with a Wave button, in the cue banner's place beside the
// road (CueBanner shows it there), so it never covers the riders or the
// numbers. Arrivals within ten seconds share it; a wave closes it. With no
// arrival, a line from what friends sent (a compliment, a coach swap) for a
// moment. CueBanner puts a workout cue or a safety line first, always.

/** Over a picture, the same opaque box the cue banner takes. */
const SOLID = { background: 'color-mix(in srgb, var(--color-accent) 10%, var(--color-panel))' }

export function WatchBanner({ solid = false, compact = false }: { solid?: boolean; compact?: boolean }) {
  const banner = useWatchHost((s) => s.banner)
  const note = useWatchHost((s) => s.note)
  const w = useSettings((s) => s.community.watchers)
  if (!banner && note)
    return (
      <div
        className={cn('flex items-center gap-3 rounded-2xl border border-accent/40 bg-accent/10 font-medium', compact ? 'px-4 py-2 text-sm' : 'px-5 py-3 text-base')}
        style={solid ? SOLID : undefined}
        role="status"
        aria-live="polite"
        data-testid="watch-note"
      >
        <Heart className={cn('shrink-0 text-accent', compact ? 'size-4' : 'size-5')} aria-hidden />
        <span className="min-w-0 flex-1">{note.text}</span>
      </div>
    )
  if (!banner) return null
  // how to wave, as the rider has it set
  const how = w.autoWave ? 'waving for you' : w.handsFreeWave ? 'spin up to wave' : w.coastWave ? 'stop pedalling to wave' : 'press W to wave'
  return (
    <div
      className={cn('flex items-center gap-3 rounded-2xl border border-accent/40 bg-accent/10 font-medium', compact ? 'px-4 py-1.5 text-sm' : 'px-5 py-2.5 text-base')}
      style={solid ? SOLID : undefined}
      role="status"
      aria-live="polite"
      data-testid="watch-banner"
    >
      <Eye className={cn('shrink-0 text-accent', compact ? 'size-4' : 'size-5')} aria-hidden />
      <span className="min-w-0 flex-1">
        {watchingWords(banner.names)} <span className="text-ink-dim">· {how}</span>
      </span>
      <button
        type="button"
        onClick={() => waveNow('button')}
        className={cn(
          'inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-accent font-display font-bold text-on-accent shadow outline-none focus-visible:ring-2 focus-visible:ring-ink',
          compact ? 'h-7 px-2.5 text-sm' : 'h-9 px-3.5 text-base',
        )}
        title="Wave at everyone who's just come to watch (W)"
        data-testid="watch-banner-wave"
      >
        <Hand className={compact ? 'size-4' : 'size-5'} aria-hidden />
        Wave
      </button>
    </div>
  )
}
