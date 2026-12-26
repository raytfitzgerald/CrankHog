import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DONE_STEP, ALL_QUESTS, ALL_QUESTS_REWARD, allQuestsDone, doneQuests, QUEST_REWARDS, rewardWords, withXpPaid, xpDue } from './quest-rewards'
import { mergeQuests, QUESTS, readQuests, type Quests } from './quests'
import { earnFromQuest } from '../earn-xp'
import { petKind } from '../pets'

const allDone: Quests = Object.fromEntries(QUESTS.map((q) => [q.id, { step: DONE_STEP[q.id]!, at: 1 }]))

describe('quest rewards', () => {
  it('pays for every quest, and the database pays the same', () => {
    expect(Object.keys(QUEST_REWARDS).sort()).toEqual(QUESTS.map((q) => q.id).sort())
    const sql = readFileSync(new URL('../../../../supabase/migrations/20270101160000_hoggeymon_quest_rewards.sql', import.meta.url), 'utf8')
    const rows = Object.fromEntries([...sql.matchAll(/\('([a-z0-9.]+)', (\d+), (\d+)\)/g)].map((m) => [m[1], { hogbucks: +m[2]!, balls: +m[3]! }]))
    for (const [id, r] of Object.entries(QUEST_REWARDS)) expect(rows[id]).toEqual({ hogbucks: r.hogbucks, balls: r.balls })
    expect(rows[ALL_QUESTS]).toEqual(ALL_QUESTS_REWARD)
  })

  it('knows a finished quest, and the badge only once all are', () => {
    expect(doneQuests({})).toEqual([])
    expect(doneQuests(allDone)).toHaveLength(QUESTS.length)
    expect(allQuestsDone(allDone)).toBe(true)
    const { [QUESTS[0]!.id]: _, ...lessOne } = allDone
    expect(allQuestsDone(lessOne)).toBe(false)
    expect(xpDue({ [QUESTS[0]!.id]: { step: 1, at: 1 } })).toEqual([])
    // every quest's last step is the one its list goes quiet at, and no step before it
    for (const q of QUESTS) {
      expect(q.hint({ step: DONE_STEP[q.id]!, at: 0 })).toBeNull()
      for (let step = 1; step < DONE_STEP[q.id]!; step++) expect(q.hint({ step, at: 0, got: [] })).not.toBeNull()
    }
  })

  it('pays a quest’s XP once, and the mark survives two devices and a re-read', () => {
    const id = QUESTS[0]!.id
    const paid = withXpPaid(allDone, id)
    expect(xpDue(paid).map((q) => q.id)).not.toContain(id)
    expect(xpDue(mergeQuests(allDone, paid)).map((q) => q.id)).not.toContain(id)
    expect(xpDue(mergeQuests(paid, allDone)).map((q) => q.id)).not.toContain(id)
    expect(xpDue(readQuests(JSON.parse(JSON.stringify(paid)))).map((q) => q.id)).not.toContain(id)
  })

  it('gives a level’s worth at the find’s level, more the further into the world', () => {
    const xps = [QUEST_REWARDS['quest.town.geese'], QUEST_REWARDS['quest.quay.lamp'], QUEST_REWARDS['quest.sky.bell']].map((r) => r!.xp)
    expect(xps).toEqual([...xps].sort((a, b) => a - b))
    const pen = { pets: [{ uid: 'a', kind: 'pet.dog', name: 'Biscuit', xp: 100, look: 'plain' }], encounters: [], rides: [] } as never
    const r = earnFromQuest(pen, ['a'], 70)
    expect(r.gains[0]?.gained).toBe(70)
    expect(earnFromQuest(pen, ['nobody'], 70).gains).toEqual([])
    expect(petKind('pet.dog')).toBeTruthy()
  })

  it('says what it paid', () => {
    expect(rewardWords({ hogbucks: 1000, balls: 1 })).toBe('1,000 Hogbucks and 1 Hog ball')
  })
})
