import { describe, expect, it } from 'vitest'
import { LAMP, LAMP_FIND, LAMP_RIDE_MIN, LAMP_STEP, lampFindAgain, lampLit, mergeQuests, NO_QUESTS, questById, questHints, readQuests, rodeSinceIn, type Quests } from './quests'
import { HUB, safeStart, HUB_START } from './town'
import { GYM_TRAINERS, gymTrainerPassed } from '../trainers'

const lamp = questById(LAMP)!
const world = (now: number, spans: { at: number; s: number }[] = []) => ({ now, rodeSince: rodeSinceIn(spans) })

describe('the Quay light', () => {
  it('goes from asking, through the three parts and the tower, to a ride, then lights and puts a find out', () => {
    let qs: Quests = NO_QUESTS
    expect(lamp.talk(qs, 'tower', world(0))!.quests).toBe(qs)
    expect(lamp.talk(qs, 'bulb', world(0))).toBeNull()
    qs = lamp.talk(qs, 'keeper', world(1))!.quests
    expect(qs[LAMP]!.step).toBe(LAMP_STEP.collect)
    expect(questHints(qs)[0]!.hint).toContain('bulb')
    for (const part of ['bulb', 'belt', 'cloth']) qs = lamp.talk(qs, part, world(2))!.quests
    expect(qs[LAMP]!.step).toBe(LAMP_STEP.fit)
    qs = lamp.talk(qs, 'tower', world(10_000_000))!.quests
    expect(qs[LAMP]!.step).toBe(LAMP_STEP.charge)
    // a ride from before the parts went in, or a short one, doesn't charge it
    const early = lamp.talk(qs, 'tower', world(20_000_000, [{ at: 0, s: 3600 }, { at: 10_000_000, s: 60 }]))!
    expect(early.find).toBeUndefined()
    expect(early.quests).toBe(qs)
    const done = lamp.talk(qs, 'tower', world(30_000_000, [{ at: 20_000_000, s: LAMP_RIDE_MIN * 60 }]))!
    expect(done.find).toEqual({ ...LAMP_FIND, id: `quest:${LAMP}:1` })
    expect(lampLit(done.quests)).toBe(true)
    expect(questHints(done.quests)).toEqual([])
    // the keeper puts it out again only once it's gone uncaught
    // still waiting, or caught: the keeper talks about the light, and nothing more is put out
    for (const [waiting, caught] of [[true, false], [false, true]] as const) {
      const t = lampFindAgain(done.quests, 1, waiting, caught)!
      expect(t.find).toBeUndefined()
      expect(t.quests).toBe(done.quests)
      expect(t.lines.join(' ')).not.toMatch(/any more/)
    }
    expect(lampFindAgain(done.quests, 1, false, false)!.find!.id).toBe(`quest:${LAMP}:2`)
  })

  it('keeps every part either device picked up, and never goes back a step', () => {
    const a = readQuests({ [LAMP]: { step: 1, at: 5, got: ['bulb'] } })
    const b = readQuests({ [LAMP]: { step: 1, at: 6, got: ['cloth'] }, junk: { step: 'x' } })
    expect(mergeQuests(a, b)[LAMP]!.got).toEqual(['bulb', 'cloth'])
    expect(mergeQuests(readQuests({ [LAMP]: { step: 4, at: 1 } }), a)[LAMP]!.step).toBe(4)
    expect(Object.keys(b)).toEqual([LAMP])
  })
})

describe('saved places', () => {
  it('stands a save in a wall at the nearest way in, and an unknown map at the start', () => {
    expect(safeStart({ map: 'hub.nowhere', x: 1, y: 1, dir: 'down' })).toEqual(HUB_START)
    const q = HUB['hub.quay']!
    const wall = (() => {
      for (let y = 0; y < q.map.rows.length; y++)
        for (let x = 0; x < q.map.rows[y]!.length; x++) if (!q.map.legend[q.map.rows[y]![x]!]?.walk) return { x, y }
      return null
    })()!
    const s = safeStart({ map: 'hub.quay', ...wall, dir: 'down' })
    expect(s.map).toBe('hub.quay')
    expect(q.map.legend[q.map.rows[s.y]![s.x]!]?.walk).toBe(true)
  })
})

describe('gym trainers', () => {
  it('stand aside for anyone with the badge', () => {
    const t = GYM_TRAINERS[0]!
    expect(gymTrainerPassed(t.id, {})).toBe(false)
    expect(gymTrainerPassed(t.id, { [t.gym!]: 1 })).toBe(true)
    expect(gymTrainerPassed('tr.guard.bramble', { 'gym.quay': 1 })).toBe(false)
  })
})
