// Synced kv records that two devices can both change and must not lose either's change to (December 2026, Hoggeymon:
// a win on one device was undone by the other's older copy arriving later, last writer winning the whole pen). For
// these keys a pull that meets a copy changed here too merges the two instead of picking one: the merge is kept here
// and goes up on the next push. Every Hoggeymon record that holds progress is here; the team (a choice, not progress)
// is left to the last writer.
import { mergeBankRecords, readBankRecord } from '@core/battles/bank'
import { mergePens, readPen } from '@core/battles/catching'
import { mergeGyms, readGyms } from '@core/battles/gyms'
import { mergeQuests, readQuests } from '@core/battles/hub/quests'
import { MARKS_KEEP } from '@core/battles/ride-marks'
import { readFeats, type Feats } from '../battles/feats'
import { readGuards } from '../battles/guards'
import { readMoveMemories, type MoveMemories } from '../battles/move-picks'

/** Every feat either unlocked (at the earlier time), and every ride's marks either kept, this device's first. */
export function mergeFeats(a: Feats, b: Feats): Feats {
  const unlocked: Record<string, number> = { ...a.unlocked }
  for (const [id, at] of Object.entries(b.unlocked)) unlocked[id] = Math.min(at, unlocked[id] ?? at)
  const marks = { ...a.marks }
  for (const [id, m] of Object.entries(b.marks)) if (!(id in marks) && Object.keys(marks).length < MARKS_KEEP) marks[id] = m
  return { unlocked, marks }
}

/** Each pet's moves as far through its learnset as either device got it. */
export function mergeMoveMemories(a: MoveMemories, b: MoveMemories): MoveMemories {
  const out = { ...a }
  for (const [uid, m] of Object.entries(b)) if (!out[uid] || m.offered > out[uid].offered) out[uid] = m
  return out
}

const cheersOf = (v: unknown): number => {
  const n = (v as { n?: unknown } | null)?.n
  return typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0
}

export const KV_MERGES: Readonly<Record<string, (local: unknown, remote: unknown) => unknown>> = {
  'battles.pen': (local, remote) => mergePens(readPen(local), readPen(remote)),
  'battles.quests': (local, remote) => mergeQuests(readQuests(local), readQuests(remote)),
  'battles.guards': (local, remote) => [...new Set([...readGuards(local), ...readGuards(remote)])],
  'battles.gyms': (local, remote) => mergeGyms(readGyms(local), readGyms(remote)),
  'battles.bank': (local, remote) => mergeBankRecords(readBankRecord(local), readBankRecord(remote)),
  'battles.feats': (local, remote) => mergeFeats(readFeats(local), readFeats(remote)),
  'battles.moves': (local, remote) => mergeMoveMemories(readMoveMemories(local), readMoveMemories(remote)),
  'battles.cheers': (local, remote) => ({ n: Math.max(cheersOf(local), cheersOf(remote)) }),
}
