// What each of the rider's pets holds in its head (core/battles/learnset.ts MoveMemory: five moves, and how far through
// its learnset it's been asked), kept in kv `battles.moves` (synced, so every device of theirs agrees) by the pen's ids.
// A pet with no record holds its type's core five.
import { PICK_MAX, type MoveMemory } from '@core/battles/learnset'
import { db } from '../db/db'

export const MOVES_KEY = 'battles.moves'

export type MoveMemories = Readonly<Record<string, MoveMemory>>

const readIds = (ids: unknown): string[] =>
  Array.isArray(ids) ? [...new Set(ids.filter((id): id is string => typeof id === 'string' && id.length > 0 && id.length < 80))].slice(0, PICK_MAX) : []

/** What's kept, cleaned: five moves at most a pet. A bare list (the first build of the picker) has been asked nothing. */
export function readMoveMemories(value: unknown): MoveMemories {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const out: Record<string, MoveMemory> = {}
  for (const [uid, v] of Object.entries(value as Record<string, unknown>)) {
    const raw = Array.isArray(v) ? { moves: v, offered: 1 } : (v as { moves?: unknown; offered?: unknown } | null)
    if (!raw || typeof raw !== 'object') continue
    const moves = readIds(raw.moves)
    const offered = typeof raw.offered === 'number' && Number.isFinite(raw.offered) ? Math.max(1, Math.min(100, Math.floor(raw.offered))) : 1
    if (moves.length) out[uid] = { moves, offered }
  }
  return out
}

/** Keeps one pet's memory. */
export async function setMoveMemory(uid: string, mem: MoveMemory): Promise<void> {
  const d = db()
  await d.transaction('rw', d.kv, async () => {
    const next: Record<string, MoveMemory> = { ...readMoveMemories((await d.kv.get(MOVES_KEY))?.value) }
    next[uid] = { moves: [...new Set(mem.moves)].slice(0, PICK_MAX), offered: mem.offered }
    await d.kv.put({ key: MOVES_KEY, value: next })
  })
}
