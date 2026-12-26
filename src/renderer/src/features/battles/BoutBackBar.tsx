// The way back to a live bout from the Ride page (the multiplayer players' ask, Ray's yes, 26 December 2026): the bout
// is a ride, so the Ride tab shows that ride, and this bar takes the rider back to the fight where they pick moves.
import { Link } from '@tanstack/react-router'
import { useLiveBout } from '../../battles/live-bout-store'

export function BoutBackBar() {
  const boutId = useLiveBout((s) => s.boutId)
  const owes = useLiveBout((s) => s.round !== null && s.round.turn === null && !s.round.eased)
  if (!boutId) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.5rem)] z-40 flex justify-center px-3">
      <Link
        to="/pokehog/town"
        search={{ bout: boutId }}
        className="pointer-events-auto rounded-full border border-line bg-panel px-4 py-1.5 text-sm shadow-md hover:bg-panel-2"
        data-testid="bout-back"
      >
        {owes ? 'Your Hoggeymon bout needs a move. ' : 'You’re in a Hoggeymon bout. '}
        <span className="font-semibold text-accent">Back to the bout</span>
      </Link>
    </div>
  )
}
