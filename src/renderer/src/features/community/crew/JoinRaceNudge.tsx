// The way into the crew's race, under the banner on every tab, for a rider who
// is in the crew but not the race. Joining the crew is easy (a code, a link, an
// ask); the race is a second step that's easy to miss, with its box under the
// poster on Home. This says so, and takes them to it.
import { Flag } from 'lucide-react'
import type { CrewRace } from '@cloud/crew-race'
import { Button } from '../../../ui/Button'

/** Shown while `asksToJoin` (core/crew-race/racers.ts) says so. */
export function JoinRaceNudge({ race, onJoin }: { race: CrewRace; onJoin: () => void }) {
  const day = new Date(`${race.raceOn}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-accent/40 bg-accent/10 px-4 py-3 pointer-coarse:[&_button]:min-h-11" data-testid="race-join-nudge">
      <Flag className="size-4 shrink-0 text-accent" aria-hidden />
      <div className="min-w-0 flex-1 text-sm">
        <div className="font-semibold">You’re in the crew, not the race yet</div>
        <div className="text-ink-dim">
          The crew is training for {race.name} on {day}. Join to race it with them.
        </div>
      </div>
      <Button size="sm" variant="primary" onClick={onJoin} data-testid="race-join-nudge-button">
        Join the race
      </Button>
    </div>
  )
}
