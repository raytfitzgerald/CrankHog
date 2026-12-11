// A friend's presence (core/community/presence.ts): a green dot riding, a blue
// one on CrankHog, and in words how long ago they were on after that.
import { presenceWords, type Presence } from '@core/community/presence'
import { usePresence } from '../../community/use-presence'
import { cn } from '../../ui/cn'
import { RiderFace } from './shared'

const presenceTone = (p: Presence): string => (p.kind === 'riding' ? 'text-good' : p.kind === 'on' ? 'text-accent' : 'text-ink-faint')

/** The dot on a face, riding or on CrankHog; nothing for "Active … ago". Put it in a `relative` box with the face. */
export function PresenceDot({ p, className }: { p: Presence | null; className?: string }) {
  if (!p || p.kind === 'seen') return null
  return (
    <span
      className={cn('absolute -right-0.5 -top-0.5 size-3 rounded-full border-2 border-panel', p.kind === 'riding' ? 'bg-good' : 'bg-accent', className)}
      data-testid={`presence-${p.kind}`}
      aria-hidden
    />
  )
}

/** The presence in words, coloured as its dot. */
export function PresenceWords({ p, className }: { p: Presence | null; className?: string }) {
  if (!p) return null
  return (
    <span className={cn(presenceTone(p), className)} data-testid="presence-words">
      {presenceWords(p)}
    </span>
  )
}

/** A small face with a friend's dot on it (a crew's board, say), named for screen readers and on hover. */
export function PresenceFace({ rider, userId }: { rider: { name: string; photo: string | null }; userId: string }) {
  const p = usePresence(userId)
  const said = p && p.kind !== 'seen' ? presenceWords(p) : undefined
  return (
    <span className="relative shrink-0" title={said}>
      <RiderFace rider={rider} size="sm" />
      <PresenceDot p={p} className="size-2.5" />
      {said && <span className="sr-only">{said}</span>}
    </span>
  )
}
