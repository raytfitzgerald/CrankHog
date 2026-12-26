import { moveById } from '@core/battles/moves'
import { useRideBanked } from '../../battles/bank'

/** On the saved ride's card: the battle moves this ride banked a charge of. Nothing when it banked none. */
export function BankedLine({ rideId }: { rideId: string }) {
  const banked = useRideBanked(rideId)
  const counts = Object.entries(banked ?? {}).filter(([, n]) => n > 0)
  if (!counts.length) return null
  return (
    <div className="mt-3 border-t border-line pt-3 text-sm" data-testid="battles-banked">
      <span className="eyebrow mr-2">Moves banked</span>
      <span className="text-ink-dim">{counts.map(([id, n]) => `${moveById(id)?.name ?? id}${n > 1 ? ` ×${n}` : ''}`).join(', ')}</span>
    </div>
  )
}
