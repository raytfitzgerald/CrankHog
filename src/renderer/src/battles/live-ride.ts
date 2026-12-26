// A live bout on the bike is a ride: started from its page it records like a
// free ride (so it's saved, banks moves, heals the team and can turn up a wild
// pet like any other), and its plan writes down what the bout asks of the
// trainer, set by battles/live-bout.ts as each phase comes.
import type { Desired } from '@core/control/trainer-controller'
import { IDLE_TICK, type PlanTick, type RidePlan } from '@core/ride/plan'

let target: Desired | null = null
let label: string | null = null
/** The friends fought on the bike on the ride under way, in the order they came. */
let fought: string[] = []

/**
 * A ride's name for the friends fought on it: "Live bout with Dev", "Live bouts with Mia and Sol", and past three
 * "Live bouts with Mia, Sol and 2 more".
 */
export function boutRideName(names: readonly string[]): string {
  const n = [...new Set(names)]
  if (n.length <= 1) return `Live bout with ${n[0] ?? 'a friend'}`
  if (n.length === 2) return `Live bouts with ${n[0]} and ${n[1]}`
  if (n.length === 3) return `Live bouts with ${n[0]}, ${n[1]} and ${n[2]}`
  return `Live bouts with ${n[0]}, ${n[1]} and ${n.length - 2} more`
}

/** A friend fought on the bike on this ride: the saved ride is named for them too (a ride started for a bout only). */
export function noteBoutFriend(name: string): void {
  if (fought.length && !fought.includes(name)) fought = [...fought, name]
}

/** A free ride whose trainer follows the bout, started for a bout with this friend. */
export function boutRidePlan(them: string): RidePlan {
  fought = [them]
  return {
    kind: 'free',
    name: boutRideName([them]),
    finalName: () => boutRideName(fought),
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
