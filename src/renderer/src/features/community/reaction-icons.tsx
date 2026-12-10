// The icons for the four reactions, on the feed and the smack board.
import { BicepsFlexed, Crown, Flame } from 'lucide-react'
import type { ReactionKind } from '@core/community/social'
import { HogHead } from '../../brand/hog/HogHead'

export function ReactionIcon({ kind, className }: { kind: ReactionKind; className?: string }) {
  if (kind === 'fire') return <Flame className={className} />
  if (kind === 'strong') return <BicepsFlexed className={className} />
  if (kind === 'chapeau') return <Crown className={className} />
  // Sir Loin's head: his colours, his only pink
  return (
    <svg viewBox="-13 -13 26 26" className={className} aria-hidden>
      <HogHead cap={false} />
    </svg>
  )
}
