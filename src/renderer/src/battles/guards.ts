// The road guards the rider has beaten (core/battles/trainers.ts GUARDS), kept in kv `battles.guards` (synced, so a road
// opened on one device is open on all of theirs) as their trainer ids. A road stays open once its guard is beaten.
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'

export const GUARDS_KEY = 'battles.guards'

/** The guards beaten, cleaned. */
export function readGuards(value: unknown): readonly string[] {
  return Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === 'string' && id.startsWith('tr.guard.')))] : []
}

export function useGuards(): readonly string[] {
  return useLiveQuery(async () => readGuards((await db().kv.get(GUARDS_KEY))?.value), [], [])
}

/** Opens the road past a guard for good. */
export async function beatGuard(id: string): Promise<void> {
  const d = db()
  await d.transaction('rw', d.kv, async () => {
    const had = readGuards((await d.kv.get(GUARDS_KEY))?.value)
    if (!had.includes(id)) await d.kv.put({ key: GUARDS_KEY, value: [...had, id] })
  })
}
