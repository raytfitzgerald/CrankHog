// The three pets the rider brings to a bout, kept in kv `battles.team`
// (synced, so every device of theirs brings the same three). Which pets they
// can pick is the Locker's: a pet they've unlocked (every pet in a
// development build, to try bouts before the ladder's long minutes).
import { useLiveQuery } from 'dexie-react-hooks'
import { PET_KINDS, petKind } from '@core/battles/pets'
import { db } from '../db/db'

export const TEAM_KEY = 'battles.team'

/** Ids the kept team holds that this build knows, in order, at most three. */
export function readTeam(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter((id): id is string => typeof id === 'string' && !!petKind(id)))].slice(0, 3)
}

export async function setTeam(ids: readonly string[]): Promise<void> {
  await db().kv.put({ key: TEAM_KEY, value: readTeam(ids) })
}

export function useTeam(): string[] {
  return useLiveQuery(async () => readTeam((await db().kv.get(TEAM_KEY))?.value), [], [])
}

/** The pets this rider can bring, from what the Locker has unlocked. */
export function pickablePets(unlocked: ReadonlySet<string>, everything: boolean): typeof PET_KINDS {
  return everything ? PET_KINDS : PET_KINDS.filter((k) => unlocked.has(k.id))
}
