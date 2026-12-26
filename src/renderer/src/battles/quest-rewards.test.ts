import { describe, expect, it, vi } from 'vitest'
import { DONE_STEP } from '@core/battles/hub/quest-rewards'
import { GEESE, LAMP } from '@core/battles/hub/quests'

const kv = new Map<string, unknown>()
vi.mock('../db/db', () => ({
  db: () => ({
    transaction: async (_m: string, _t: unknown, f: () => Promise<unknown>) => f(),
    kv: {
      get: async (key: string) => (kv.has(key) ? { key, value: structuredClone(kv.get(key)) } : undefined),
      put: async (r: { key: string; value: unknown }) => void kv.set(r.key, structuredClone(r.value)),
    },
  }),
}))
const reward = vi.fn(async (quest: string) => (quest === LAMP ? { hogbucks: 200, balls: 2 } : null))
vi.mock('./bouts', () => ({ petBouts: { questReward: (q: string) => reward(q) } }))
vi.mock('./team', () => ({ readTeamUids: async () => ['a'] }))
vi.mock('../hogbucks/client', () => ({ call: vi.fn() }))
vi.mock('../cloud/runtime', () => ({ cloudStore: {}, afterEachSync: vi.fn() }))
vi.mock('../community/runtime', () => ({ communityStore: {} }))
const { payQuests } = await import('./quest-rewards')

describe('paying a finished quest', () => {
  it('pays XP once into the pen, Hogbucks from the database once, and asks nothing again', async () => {
    kv.set('battles.pen', { pets: [{ uid: 'a', kind: 'pet.dog', name: 'Biscuit', xp: 100, look: 'plain', caughtAt: 1 }], encounters: [], rides: [] })
    kv.set('battles.quests', { [LAMP]: { step: DONE_STEP[LAMP], at: 1 }, [GEESE]: { step: 1, at: 1 } })
    const first = await payQuests(true)
    expect(first).toEqual([{ quest: LAMP, gains: [expect.objectContaining({ gained: 70 })], hogbucks: 200, balls: 2 }])
    expect((kv.get('battles.pen') as { pets: { xp: number }[] }).pets[0]!.xp).toBe(170)
    expect((kv.get('battles.quests') as Record<string, { paid?: boolean }>)[LAMP]!.paid).toBe(true)
    expect(reward).toHaveBeenCalledTimes(1)
    // a second look pays nothing and doesn't ask the database again
    expect(await payQuests(true)).toEqual([])
    expect((kv.get('battles.pen') as { pets: { xp: number }[] }).pets[0]!.xp).toBe(170)
    expect(reward).toHaveBeenCalledTimes(1)
  })
  it('pays XP signed out, and the Hogbucks once signed in', async () => {
    kv.set('battles.quests', { [GEESE]: { step: DONE_STEP[GEESE], at: 1 } })
    const out = await payQuests(false)
    expect(out.map((p) => [p.quest, p.hogbucks])).toEqual([[GEESE, 0]])
    expect(reward).not.toHaveBeenCalledWith(GEESE)
    await payQuests(true)
    expect(reward).toHaveBeenLastCalledWith(GEESE)
  })
})
