import { moveById } from '@core/battles/moves'
import { useRideBanked } from '../../battles/bank'

/** On the saved ride's card: the battle moves this ride banked a charge of. Nothing when it banked none. */
export function BankedLine({ rideId }: { rideId: string }) {
  const banked = useRideBanked(rideId)
  if (!banked || banked.length === 0) return null
  const counts = new Map<string, number>()
  for (const b of banked) counts.set(b.moveId, (counts.get(b.moveId) ?? 0) + 1)
  return (
    <div className="mt-3 border-t border-line pt-3 text-sm" data-testid="battles-banked">
      <span className="eyebrow mr-2">Moves banked</span>
      <span className="text-ink-dim">
        {[...counts].map(([id, n]) => `${moveById(id)?.name ?? id}${n > 1 ? ` ×${n}` : ''}`).join(', ')}
      </span>
    </div>
  )
}
