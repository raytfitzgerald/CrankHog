// Paying a finished side quest (core/battles/hub/quest-rewards.ts): its XP into the pen once, marked on the quest's own
// synced record, and its Hogbucks and Hog balls from the database, once an account. Asked after a quest moves on and as
// the town opens, so quests finished before rewards came in pay too. Never throws: what can't be paid now is asked again.
import { ALL_QUESTS, allQuestsDone, doneQuests, QUEST_REWARDS, withXpPaid, xpDue } from '@core/battles/hub/quest-rewards'
import { readQuests } from '@core/battles/hub/quests'
import { earnFromQuest, type Gain } from '@core/battles/earn-xp'
import { readPen } from '@core/battles/catching'
import { db } from '../db/db'
import { profileKey } from '../platform/web-profiles'
import { petBouts } from './bouts'
import { PEN_KEY } from './pen'
import { QUESTS_KEY } from './quests'
import { readTeamUids } from './team'

export interface QuestPaid {
  readonly quest: string
  readonly gains: readonly Gain[]
  readonly hogbucks: number
  readonly balls: number
}

/** The quests this device knows the database has paid, so it isn't asked again every visit. */
const PAID_KEY = () => profileKey('crankhog.battles.questsPaid')
function paidHere(): Set<string> {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(PAID_KEY()) ?? '[]')
    return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])
  } catch {
    return new Set()
  }
}
function notePaidHere(ids: Set<string>): void {
  try {
    localStorage.setItem(PAID_KEY(), JSON.stringify([...ids]))
  } catch {
    // asked again next time; the database pays once whatever
  }
}

let running: Promise<QuestPaid[]> | null = null

/** Pays every finished quest not yet paid: what was paid now, a line each quest. */
export function payQuests(signedIn: boolean): Promise<QuestPaid[]> {
  running ??= pay(signedIn).finally(() => (running = null))
  return running
}

async function pay(signedIn: boolean): Promise<QuestPaid[]> {
  const out = new Map<string, { gains: readonly Gain[]; hogbucks: number; balls: number }>()
  try {
    const uids = await readTeamUids(true)
    // XP: read and marked in one go with the pen, so it's paid once on this device; across devices the quest's mark
    // syncs, and the pen keeps the higher XP of two copies, so two devices paying before a sync still pay once
    const paidXp = await db().transaction('rw', db().kv, async () => {
      let qs = readQuests((await db().kv.get(QUESTS_KEY))?.value)
      let pen = readPen((await db().kv.get(PEN_KEY))?.value)
      const paid: { quest: string; gains: readonly Gain[] }[] = []
      for (const q of xpDue(qs)) {
        const r = earnFromQuest(pen, uids, QUEST_REWARDS[q.id]!.xp)
        pen = r.pen
        qs = withXpPaid(qs, q.id)
        paid.push({ quest: q.id, gains: r.gains })
      }
      if (paid.length) {
        await db().kv.put({ key: PEN_KEY, value: pen })
        await db().kv.put({ key: QUESTS_KEY, value: qs })
      }
      return { paid, qs }
    })
    for (const p of paidXp.paid) out.set(p.quest, { gains: p.gains, hogbucks: 0, balls: 0 })
    if (signedIn) {
      const known = paidHere()
      const ask = [...doneQuests(paidXp.qs).map((q) => q.id), ...(allQuestsDone(paidXp.qs) ? [ALL_QUESTS] : [])].filter((id) => !known.has(id))
      for (const id of ask) {
        try {
          const r = await petBouts.questReward(id)
          known.add(id)
          if (r) out.set(id, { gains: out.get(id)?.gains ?? [], hogbucks: r.hogbucks, balls: r.balls })
        } catch {
          // not paid now (offline, no ride paid yet): asked again next time
          break
        }
      }
      notePaidHere(known)
    }
  } catch {
    // nothing paid this time; asked again
  }
  return [...out].map(([quest, r]) => ({ quest, ...r }))
}
