// The rider's side quests in the walking world (core/battles/hub/quests.ts), kept in kv `battles.quests` (synced, so a
// quest moved on one device is moved on all of theirs).
import { useLiveQuery } from 'dexie-react-hooks'
import { mergeQuests, NO_QUESTS, readQuests, type Quests } from '@core/battles/hub/quests'
import { db } from '../db/db'

export const QUESTS_KEY = 'battles.quests'

export function useQuests(): Quests {
  return useLiveQuery(async () => readQuests((await db().kv.get(QUESTS_KEY))?.value), [], NO_QUESTS)
}

/** Moves the quests on: `f` gets them as kept and gives them back changed; never moves one back. */
export async function changeQuests(f: (qs: Quests) => Quests): Promise<Quests> {
  const d = db()
  return d.transaction('rw', d.kv, async () => {
    const had = readQuests((await d.kv.get(QUESTS_KEY))?.value)
    const next = mergeQuests(had, f(had))
    await d.kv.put({ key: QUESTS_KEY, value: next })
    return next
  })
}
