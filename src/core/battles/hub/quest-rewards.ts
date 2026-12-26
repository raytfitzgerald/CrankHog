// What a finished side quest pays (Ray, 26 December 2026: "yes, and give some good XP for finishing them"): Hogbucks and
// Hog balls, paid once an account by the database (supabase/migrations/*_hoggeymon_quest_rewards.sql, which must agree;
// a test checks), and XP to each Hoggeymon on the team, paid once from the quest's own record (QuestState.paid). The XP
// is a level's worth at the level of what the quest brings out, so a quest never takes a team past a gym on its own.
// Finishing all eight is a badge, with more Hogbucks and balls. Quest ids are save keys: never rename one.
import {
  BELL,
  BELL_STEP,
  GEESE,
  GEESE_STEP,
  LAMP,
  LAMP_STEP,
  LAMPS,
  LAMPS_STEP,
  QUESTS,
  RING,
  RING_STEP,
  STOVE,
  STOVE_STEP,
  WHEEL,
  WHEEL_STEP,
  YACHT,
  YACHT_STEP,
  type QuestDef,
  type Quests,
} from './quests'

export interface QuestReward {
  readonly hogbucks: number
  readonly balls: number
  /** XP to each Hoggeymon on the team. */
  readonly xp: number
}

export const QUEST_REWARDS: Readonly<Record<string, QuestReward>> = {
  [GEESE]: { hogbucks: 150, balls: 2, xp: 40 },
  [LAMP]: { hogbucks: 200, balls: 2, xp: 70 },
  [WHEEL]: { hogbucks: 300, balls: 2, xp: 90 },
  [RING]: { hogbucks: 200, balls: 3, xp: 170 },
  [LAMPS]: { hogbucks: 200, balls: 3, xp: 270 },
  [YACHT]: { hogbucks: 250, balls: 3, xp: 330 },
  [STOVE]: { hogbucks: 250, balls: 4, xp: 440 },
  [BELL]: { hogbucks: 300, balls: 5, xp: 590 },
}

/** The database's key for the badge for finishing every quest. */
export const ALL_QUESTS = 'all'
export const ALL_QUESTS_REWARD = { hogbucks: 1000, balls: 5 } as const

/** Each quest's last step: the town put right. */
export const DONE_STEP: Readonly<Record<string, number>> = {
  [GEESE]: GEESE_STEP.home,
  [LAMP]: LAMP_STEP.lit,
  [WHEEL]: WHEEL_STEP.turned,
  [RING]: RING_STEP.glow,
  [LAMPS]: LAMPS_STEP.lit,
  [YACHT]: YACHT_STEP.home,
  [STOVE]: STOVE_STEP.warm,
  [BELL]: BELL_STEP.rung,
}

/** Whether a quest is finished: at its last step. */
export const questDone = (q: QuestDef, qs: Quests): boolean => DONE_STEP[q.id] !== undefined && (qs[q.id]?.step ?? 0) >= DONE_STEP[q.id]!

/** The quests finished, in the game's order. */
export const doneQuests = (qs: Quests): readonly QuestDef[] => QUESTS.filter((q) => questDone(q, qs))

/** Whether every quest is finished: the badge. */
export const allQuestsDone = (qs: Quests): boolean => QUESTS.every((q) => questDone(q, qs))

/** Finished quests whose XP hasn't been paid. */
export const xpDue = (qs: Quests): readonly QuestDef[] => doneQuests(qs).filter((q) => !qs[q.id]?.paid && QUEST_REWARDS[q.id])

/** A quest's record with its XP marked paid. */
export const withXpPaid = (qs: Quests, id: string): Quests => (qs[id] ? { ...qs, [id]: { ...qs[id], paid: true } } : qs)

/** What a quest's rewards come to, in words: "250 Hogbucks and 3 Hog balls". */
export function rewardWords(r: { readonly hogbucks: number; readonly balls: number }): string {
  return `${r.hogbucks.toLocaleString('en-US')} Hogbucks and ${r.balls} Hog ball${r.balls === 1 ? '' : 's'}`
}
