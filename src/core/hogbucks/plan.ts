// Hogbucks: which workouts the earn pass asks the database to pay. Every ride
// recorded or imported here (never a simulated one) and every activity (a run,
// swim, gym session, an outdoor ride synced from intervals.icu…) dated on or
// after the rider's start, not paid yet, and already in the cloud (the
// database pays only for a record it can see). Oldest first, a few at a time.

export type WorkoutKind = 'db:rides' | 'db:activities'

export interface PayCandidate {
  kind: WorkoutKind
  key: string
  startedAt: number
}

/** The ledger's ref for a workout: what it was paid under. */
export const workoutRef = (kind: WorkoutKind, key: string) => `workout:${kind}:${key}`

/** The workout a ledger ref names, or null for anything else. */
export function refWorkout(ref: string): { kind: WorkoutKind; key: string } | null {
  const m = /^(?:workout|clawback:workout|floor:workout):(db:rides|db:activities):(.+)$/.exec(ref)
  return m ? { kind: m[1] as WorkoutKind, key: m[2] as string } : null
}

export interface PlanInput {
  rides: readonly { id: string; startedAt: number; simulated: boolean }[]
  activities: readonly { id: string; startedAt: number }[]
  /** When the rider began earning, ms. */
  startedAt: number
  /** Refs already paid (or refused for good). */
  done: ReadonlySet<string>
  /** Whether a workout's record is in the cloud. */
  synced: (kind: WorkoutKind, key: string) => boolean
  /** At most this many. */
  limit?: number
}

export function workoutsToPay(i: PlanInput): PayCandidate[] {
  const out: PayCandidate[] = []
  const add = (kind: WorkoutKind, key: string, startedAt: number) => {
    if (startedAt < i.startedAt || i.done.has(workoutRef(kind, key)) || !i.synced(kind, key)) return
    out.push({ kind, key, startedAt })
  }
  for (const r of i.rides) if (!r.simulated) add('db:rides', r.id, r.startedAt)
  for (const a of i.activities) add('db:activities', a.id, a.startedAt)
  out.sort((a, b) => a.startedAt - b.startedAt)
  return out.slice(0, i.limit ?? 25)
}

/** The database's answers that mean asking again won't help. */
export const FINAL_REASONS: ReadonlySet<string> = new Set(['paid', 'before', 'twin', 'simulated'])
