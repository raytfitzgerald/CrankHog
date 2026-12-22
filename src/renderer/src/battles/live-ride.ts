// A live bout on the bike is a ride: started from its page it records like a
// free ride (so it's saved, banks moves, heals the team and can turn up a wild
// pet like any other), and its plan writes down what the bout asks of the
// trainer, set by battles/live-bout.ts as each phase comes.
import type { Desired } from '@core/control/trainer-controller'
import { IDLE_TICK, type PlanTick, type RidePlan } from '@core/ride/plan'

let target: Desired | null = null
let label: string | null = null

/** A free ride whose trainer follows the bout. */
export function boutRidePlan(name: string): RidePlan {
  return {
    kind: 'free',
    name,
    tick: (): PlanTick => ({
      ...IDLE_TICK,
      desired: target,
      targetW: target?.mode === 'erg' ? target.watts : null,
      segmentLabel: label,
    }),
  }
}

/** What the trainer holds now, or null to leave it where it is. */
export function setBoutTarget(next: Desired | null, words: string | null = null): void {
  target = next
  label = words
}
