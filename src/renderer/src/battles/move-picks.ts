// The moves each of the rider's pets takes into a fight, kept in kv `battles.moves` (synced, so every device of theirs
// brings the same) as the pen's ids to up to five move ids. A pet with no pick, or a pick it can't use (core/battles/
// learnset.ts), fights with its type's core moves.
import { PICK_MAX } from '@core/battles/learnset'
import { db } from '../db/db'

export const MOVES_KEY = 'battles.moves'

export type MovePicks = Readonly<Record<string, readonly string[]>>

/** What's kept, cleaned: only strings, five at most a pet. */
export function readMovePicks(value: unknown): MovePicks {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const out: Record<string, string[]> = {}
  for (const [uid, ids] of Object.entries(value as Record<string, unknown>)) {
    if (!Array.isArray(ids)) continue
    const clean = [...new Set(ids.filter((id): id is string => typeof id === 'string' && id.length > 0 && id.length < 80))].slice(0, PICK_MAX)
    if (clean.length) out[uid] = clean
  }
  return out
}

/** Sets one pet's moves, or with null puts it back on its core moves. */
export async function setMovePick(uid: string, ids: readonly string[] | null): Promise<void> {
  const d = db()
  await d.transaction('rw', d.kv, async () => {
    const next: Record<string, readonly string[]> = { ...readMovePicks((await d.kv.get(MOVES_KEY))?.value) }
    if (ids && ids.length) next[uid] = [...new Set(ids)].slice(0, PICK_MAX)
    else delete next[uid]
    await d.kv.put({ key: MOVES_KEY, value: next })
  })
}
