import { describe, expect, it } from 'vitest'
import {
  LAMP,
  LAMP_FIND,
  LAMP_RIDE_MIN,
  LAMP_STEP,
  LAMPS,
  LAMPS_FIND,
  LAMPS_RIDE_MIN,
  LAMPS_STEP,
  BELL,
  BELL_FIND,
  BELL_RIDE_MIN,
  BELL_STEP,
  bellRung,
  RING,
  RING_FIND,
  RING_RIDE_MIN,
  RING_STEP,
  ringGlowing,
  STOVE,
  STOVE_FIND,
  STOVE_RIDE_MIN,
  STOVE_STEP,
  bothyWarm,
  lampFindAgain,
  lampLit,
  mergeQuests,
  NO_QUESTS,
  QUESTS,
  questById,
  questHints,
  readQuests,
  rodeSinceIn,
  GEESE,
  GEESE_FIND,
  GEESE_RIDE_MIN,
  GEESE_STEP,
  WHEEL,
  YACHT,
  YACHT_FIND,
  YACHT_RIDE_MIN,
  YACHT_STEP,
  landmarkState,
  WHEEL_FIND,
  WHEEL_RIDE_MIN,
  WHEEL_STEP,
  wheelTurning,
  type Quests,
} from './quests'
import { HUB, HUB_START, outdoorOf, safeStart } from './town'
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

describe('Millbrook’s wheel', () => {
  const wheel = questById(WHEEL)!
  it('goes from the widow, through the paddle, grease and pin, to the wheel and a ride, then turns and puts a find out', () => {
    let qs: Quests = NO_QUESTS
    expect(wheel.talk(qs, 'wheel', world(0))!.quests).toBe(qs)
    expect(wheel.talk(qs, 'pin', world(0))).toBeNull()
    qs = wheel.talk(qs, 'widow', world(1))!.quests
    expect(questHints(qs)[0]!.hint).toContain('paddle')
    for (const part of ['paddle', 'grease', 'pin']) qs = wheel.talk(qs, part, world(2))!.quests
    expect(qs[WHEEL]!.step).toBe(WHEEL_STEP.fit)
    qs = wheel.talk(qs, 'wheel', world(10_000_000))!.quests
    expect(qs[WHEEL]!.step).toBe(WHEEL_STEP.turn)
    // the lamp's twenty minutes aren't enough here, and nor is a ride from before the parts went in
    const short = wheel.talk(qs, 'wheel', world(20_000_000, [{ at: 0, s: 7200 }, { at: 10_000_000, s: 20 * 60 }]))!
    expect(short.quests).toBe(qs)
    expect(wheelTurning(qs)).toBe(false)
    const done = wheel.talk(qs, 'wheel', world(30_000_000, [{ at: 20_000_000, s: WHEEL_RIDE_MIN * 60 }]))!
    expect(done.find).toEqual({ ...WHEEL_FIND, id: `quest:${WHEEL}:1` })
    expect(wheelTurning(done.quests)).toBe(true)
    expect(wheel.again!.talk(done.quests, 1, true, false)!.find).toBeUndefined()
    expect(wheel.again!.talk(done.quests, 1, false, false)!.find!.id).toBe(`quest:${WHEEL}:2`)
  })
  it('has everyone in it standing in Millbrook, and every quest’s find again on a part someone holds', () => {
    const parts = (id: string) =>
      Object.values(HUB).flatMap((p) => [...p.people, ...p.things].flatMap((q) => (q.action?.k === 'quest' && q.action.questId === id ? [{ part: q.action.part, map: p.map.id }] : [])))
    const here = parts(WHEEL)
    expect(here.map((h) => h.part).sort()).toEqual(['grease', 'paddle', 'pin', 'wheel', 'widow'])
    for (const h of here) expect(h.map === 'hub.millbrook' || h.map.startsWith('hub.house.mb')).toBe(true)
    for (const q of QUESTS) if (q.again) expect(parts(q.id).some((h) => h.part === q.again!.part)).toBe(true)
  })
})

describe('Nell’s geese', () => {
  const geese = questById(GEESE)!
  it('rounds up three geese, then a ride, then the gate, and the geese flush a find out of the long grass', () => {
    let qs: Quests = NO_QUESTS
    expect(geese.talk(qs, 'goose1', world(0))).toBeNull()
    qs = geese.talk(qs, 'nell', world(1))!.quests
    expect(geese.talk(qs, 'gate', world(2))!.quests).toBe(qs)
    for (const part of ['goose1', 'goose2', 'goose3']) qs = geese.talk(qs, part, world(5_000_000))!.quests
    expect(qs[GEESE]!.step).toBe(GEESE_STEP.herd)
    expect(geese.talk(qs, 'gate', world(10_000_000, [{ at: 0, s: 3600 }]))!.quests).toBe(qs)
    const done = geese.talk(qs, 'gate', world(20_000_000, [{ at: 6_000_000, s: GEESE_RIDE_MIN * 60 }]))!
    expect(done.find).toEqual({ ...GEESE_FIND, id: `quest:${GEESE}:1` })
    expect(geese.habitat).toBe('grass')
    expect(geese.talk(done.quests, 'goose2', world(1))!.quests).toBe(done.quests)
  })
  it('has the three geese, the gate and Nell’s farmhand in Pen Town', () => {
    const parts = Object.values(HUB).flatMap((p) =>
      [...p.people, ...p.things].flatMap((q) => (q.action?.k === 'quest' && q.action.questId === GEESE ? [`${p.map.id}:${q.action.part}`] : [])),
    )
    expect(parts.sort()).toEqual(['hub.town:gate', 'hub.town:goose1', 'hub.town:goose2', 'hub.town:goose3', 'hub.town:nell'])
  })
})

describe('Saltpan’s land yacht', () => {
  const yacht = questById(YACHT)!
  it('collects her sail, wheel and rope, rigs her, waits on a ride for wind, and a find stands up out of the dunes', () => {
    let qs: Quests = NO_QUESTS
    expect(yacht.talk(qs, 'sail', world(0))).toBeNull()
    qs = yacht.talk(qs, 'commodore', world(1))!.quests
    expect(yacht.talk(qs, 'yacht', world(2))!.quests).toBe(qs)
    for (const part of ['sail', 'wheel', 'rope']) qs = yacht.talk(qs, part, world(3))!.quests
    expect(qs[YACHT]!.step).toBe(YACHT_STEP.rig)
    qs = yacht.talk(qs, 'yacht', world(5_000_000))!.quests
    expect(qs[YACHT]!.step).toBe(YACHT_STEP.wind)
    expect(landmarkState(qs).yacht).toBe(false)
    expect(yacht.talk(qs, 'yacht', world(10_000_000, [{ at: 0, s: 3600 }]))!.quests).toBe(qs)
    const done = yacht.talk(qs, 'yacht', world(20_000_000, [{ at: 6_000_000, s: YACHT_RIDE_MIN * 60 }]))!
    expect(done.find).toEqual({ ...YACHT_FIND, id: `quest:${YACHT}:1` })
    expect(yacht.habitat).toBe('sand')
    expect(landmarkState(done.quests)).toEqual({ lit: false, turning: false, yacht: true, caves: false, warm: false, glow: false, aurora: false, geese: false })
  })
  it('has the commodore, the salt raker, the hermit, the rope and the yacht in Saltpan', () => {
    const parts = Object.values(HUB).flatMap((p) =>
      [...p.people, ...p.things].flatMap((q) => (q.action?.k === 'quest' && q.action.questId === YACHT ? [q.action.part] : [])),
    )
    expect(parts.sort()).toEqual(['commodore', 'rope', 'sail', 'wheel', 'yacht'])
  })
})

describe('Crag End’s cave lamps', () => {
  const lamps = questById(LAMPS)!
  it('collects oil and mantles, fits three lamps in the caves, waits on a ride for the dynamo, and a find comes to the light', () => {
    let qs: Quests = NO_QUESTS
    expect(lamps.talk(qs, 'oil', world(0))).toBeNull()
    expect(lamps.talk(qs, 'lamp1', world(0))!.quests).toBe(qs)
    qs = lamps.talk(qs, 'lampman', world(1))!.quests
    expect(lamps.talk(qs, 'lamp1', world(2))!.quests).toBe(qs)
    for (const part of ['oil', 'mantles']) qs = lamps.talk(qs, part, world(3))!.quests
    expect(qs[LAMPS]!.step).toBe(LAMPS_STEP.fit)
    for (const part of ['lamp1', 'lamp2']) qs = lamps.talk(qs, part, world(4))!.quests
    expect(lamps.talk(qs, 'dynamo', world(4))!.quests).toBe(qs)
    qs = lamps.talk(qs, 'lamp3', world(5_000_000))!.quests
    expect(qs[LAMPS]!.step).toBe(LAMPS_STEP.spin)
    expect(lamps.talk(qs, 'dynamo', world(10_000_000, [{ at: 0, s: 3600 }]))!.quests).toBe(qs)
    const done = lamps.talk(qs, 'dynamo', world(20_000_000, [{ at: 6_000_000, s: LAMPS_RIDE_MIN * 60 }]))!
    expect(done.find).toEqual({ ...LAMPS_FIND, id: `quest:${LAMPS}:1` })
    expect(lamps.habitat).toBe('cave')
    expect(landmarkState(qs).caves).toBe(false)
    expect(landmarkState(done.quests).caves).toBe(true)
  })
  it('has the lampman, the smith, the old climber, the dynamo and three lamps in Crag End and its caves', () => {
    const where = Object.values(HUB).flatMap((p) =>
      [...p.people, ...p.things].flatMap((q) => (q.action?.k === 'quest' && q.action.questId === LAMPS ? [`${outdoorOf(p.map.id)}:${q.action.part}`] : [])),
    )
    expect(where.sort()).toEqual(['dynamo', 'lamp1', 'lamp2', 'lamp3', 'lampman', 'mantles', 'oil'].map((p) => `hub.crag:${p}`))
  })
})

describe('the Summit’s bothy stove', () => {
  const stove = questById(STOVE)!
  it('collects the kettle and the coil, waits on a ride for the battery, and a find comes in out of the snow', () => {
    let qs: Quests = NO_QUESTS
    expect(stove.talk(qs, 'kettle', world(0))).toBeNull()
    expect(stove.talk(qs, 'stove', world(0))!.quests).toBe(qs)
    qs = stove.talk(qs, 'keeper', world(1))!.quests
    qs = stove.talk(qs, 'kettle', world(2))!.quests
    expect(qs[STOVE]!.step).toBe(STOVE_STEP.collect)
    qs = stove.talk(qs, 'coil', world(5_000_000))!.quests
    expect(qs[STOVE]!.step).toBe(STOVE_STEP.charge)
    expect(stove.talk(qs, 'stove', world(10_000_000, [{ at: 0, s: 3600 }]))!.quests).toBe(qs)
    const done = stove.talk(qs, 'stove', world(20_000_000, [{ at: 6_000_000, s: STOVE_RIDE_MIN * 60 }]))!
    expect(done.find).toEqual({ ...STOVE_FIND, id: `quest:${STOVE}:1` })
    expect(stove.habitat).toBe('snow')
    expect(bothyWarm(qs)).toBe(false)
    expect(bothyWarm(done.quests)).toBe(true)
  })
  it('has the keeper, the hiker, the cache and the stove at the Summit', () => {
    const where = Object.values(HUB).flatMap((p) =>
      [...p.people, ...p.things].flatMap((q) => (q.action?.k === 'quest' && q.action.questId === STOVE ? [`${outdoorOf(p.map.id)}:${q.action.part}`] : [])),
    )
    expect(where.sort()).toEqual(['coil', 'keeper', 'kettle', 'stove'].map((p) => `hub.peak:${p}`))
  })
})

describe('Fernhollow’s Glowcap Ring', () => {
  const ring = questById(RING)!
  it('collects spores, dew and moss, waits on a ride, and the ring glows with a find', () => {
    let qs: Quests = NO_QUESTS
    expect(ring.talk(qs, 'dew', world(0))).toBeNull()
    expect(ring.talk(qs, 'ring', world(0))).toBeNull()
    qs = ring.talk(qs, 'herbalist', world(1))!.quests
    qs = ring.talk(qs, 'spores', world(2))!.quests
    qs = ring.talk(qs, 'moss', world(3))!.quests
    expect(qs[RING]!.step).toBe(RING_STEP.collect)
    qs = ring.talk(qs, 'dew', world(5_000_000))!.quests
    expect(qs[RING]!.step).toBe(RING_STEP.ride)
    // a ride before the last part was in doesn't count
    expect(ring.talk(qs, 'ring', world(10_000_000, [{ at: 0, s: 3600 }]))!.quests).toBe(qs)
    const done = ring.talk(qs, 'ring', world(20_000_000, [{ at: 6_000_000, s: RING_RIDE_MIN * 60 }]))!
    expect(done.find).toEqual({ ...RING_FIND, id: `quest:${RING}:1` })
    expect(ring.habitat).toBe('wood')
    expect(ringGlowing(qs)).toBe(false)
    expect(ringGlowing(done.quests)).toBe(true)
    expect(landmarkState(done.quests).glow).toBe(true)
  })
  it('has the herbalist, the forager, the tea-maker, the spring and the ring in Fernhollow', () => {
    const where = Object.values(HUB).flatMap((p) =>
      [...p.people, ...p.things].flatMap((q) => (q.action?.k === 'quest' && q.action.questId === RING ? [`${outdoorOf(p.map.id)}:${q.action.part}`] : [])),
    )
    expect(where.sort()).toEqual(['dew', 'herbalist', 'moss', 'ring', 'spores'].map((p) => `hub.fern:${p}`))
  })
})

describe('Skyhold’s bell', () => {
  const bell = questById(BELL)!
  it('collects the clapper and the rope, waits on a ride, and the bell brings the lights and a find', () => {
    let qs: Quests = NO_QUESTS
    expect(bell.talk(qs, 'clapper', world(0))).toBeNull()
    expect(bell.talk(qs, 'bell', world(0))).toBeNull()
    qs = bell.talk(qs, 'keeper', world(1))!.quests
    qs = bell.talk(qs, 'rope', world(2))!.quests
    expect(qs[BELL]!.step).toBe(BELL_STEP.collect)
    qs = bell.talk(qs, 'clapper', world(5_000_000))!.quests
    expect(qs[BELL]!.step).toBe(BELL_STEP.ride)
    expect(bell.talk(qs, 'bell', world(10_000_000, [{ at: 0, s: 3600 }]))!.quests).toBe(qs)
    const done = bell.talk(qs, 'bell', world(20_000_000, [{ at: 6_000_000, s: BELL_RIDE_MIN * 60 }]))!
    expect(done.find).toEqual({ ...BELL_FIND, id: `quest:${BELL}:1` })
    expect(bellRung(qs)).toBe(false)
    expect(landmarkState(done.quests).aurora).toBe(true)
  })
  it('has the bell keeper, the hut keeper, the clapper and the bell at Skyhold', () => {
    const where = Object.values(HUB).flatMap((p) =>
      [...p.people, ...p.things].flatMap((q) => (q.action?.k === 'quest' && q.action.questId === BELL ? [`${outdoorOf(p.map.id)}:${q.action.part}`] : [])),
    )
    expect(where.sort()).toEqual(['bell', 'clapper', 'keeper', 'rope'].map((p) => `hub.sky:${p}`))
  })
})

describe('finding one again', () => {
  // (the Mac's find) TownPage asks `again` only when `talk` has nothing to say, so once a quest is done, `talk` must
  // say nothing to whoever `again` belongs to, or the find never comes back
  it('leaves every finished quest’s again part to again', () => {
    const withAgain = QUESTS.filter((q) => q.again)
    expect(withAgain.length).toBeGreaterThan(3)
    for (const q of withAgain) {
      const done = Array.from({ length: 12 }, (_, step) => step).find((step) => {
        const qs: Quests = { ...NO_QUESTS, [q.id]: { step, at: 0, got: [], finds: 1 } }
        return q.again!.talk(qs, 1e12, false, false) !== null
      })
      expect(done, q.id).toBeDefined()
      const qs: Quests = { ...NO_QUESTS, [q.id]: { step: done!, at: 0, got: [], finds: 1 } }
      expect(q.talk(qs, q.again!.part, world(1e12)), q.id).toBeNull()
    }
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
