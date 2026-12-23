// Chapter 6, the Sawtooth: played through as the game plays it, and its fights against the engine.
import { describe, expect, it } from 'vitest'
import { canUse } from '../battles'
import { fightById } from './fights'
import { answer, call, companionNow, MAPS, next, npcsShown, objective, pick, RIDES, SCRIPTS, start, timeOfDay, type Beat, type Run } from './world'
import { loinMoves, playStoryRound, setUpFight, storyTeam, type StoryFight } from './story'

/** Plays scripts as the game does: every fight won and every ride ridden well, the chosen answers, warps followed. */
function runAll(id: string, flags: Set<string>, choose: (o: readonly string[]) => number = () => 0, at: { map: string } = { map: '' }): void {
  expect(SCRIPTS[id], id).toBeDefined()
  let run: Run = start(SCRIPTS[id]!, flags)
  for (let i = 0; i < 500; i++) {
    const out = next(run)
    run = out.run
    for (const f of [...flags]) if (!run.flags.has(f)) flags.delete(f)
    for (const f of run.flags) flags.add(f)
    const b: Beat = out.beat
    if (b.kind === 'done') return
    if (b.kind === 'warp') {
      at.map = b.to.map
      const m = MAPS[b.to.map]!
      expect(m.legend[m.rows[b.to.y]![b.to.x]!]?.walk, `${id} lands on ${b.to.map} ${b.to.x},${b.to.y}`).toBe(true)
    }
    if (b.kind === 'choice') run = answer(run, choose(b.options))
    if (b.kind === 'run') run = call(run, SCRIPTS[b.script]!)
    if (b.kind === 'ride') {
      const ride = RIDES[b.ride]!
      expect(ride, b.ride).toBeDefined()
      flags.add(ride.flag).add(ride.goodFlag)
      if (SCRIPTS[`${b.ride}.done`]) runAll(`${b.ride}.done`, flags, choose, at)
      run = { ...run, flags: new Set(flags) }
    }
    if (b.kind === 'fight') {
      const fight = fightById(b.fight)!
      if (b.phase === 1 && fight.kind === 'boss') flags.add(`${b.fight}.p1.won`).add(`${b.fight}.down.0`).add(`${b.fight}.down.1`)
      else flags.add(`${b.fight}.won`).add(`${b.fight}.done`)
      const after = b.phase === 1 && fight.kind === 'boss' ? `${b.fight}.p1` : `${b.fight}.after`
      if (SCRIPTS[after]) runAll(after, flags, choose, at)
      run = { ...run, flags: new Set(flags) }
    }
  }
  throw new Error(`${id} never ends`)
}
const talk = (map: string, npc: string, flags: Set<string>, choose?: (o: readonly string[]) => number) => {
  const n = MAPS[map]!.npcs.find((x) => x.id === npc)
  expect(n, npc).toBeDefined()
  runAll(pick(n!.talk, flags)!.script, flags, choose)
}
const use = (map: string, x: number, y: number, flags: Set<string>) =>
  runAll(pick(MAPS[map]!.things!.find((o) => o.x === x && o.y === y)!.talk, flags)!.script, flags)
const trigger = (map: string, x: number, y: number, flags: Set<string>, at?: { map: string }) => {
  const t = MAPS[map]!.triggers!.find((o) => o.x === x && o.y === y && pick([o], flags))
  expect(t, `${map} ${x},${y}`).toBeDefined()
  runAll(t!.script, flags, undefined, at)
}
const shown = (map: string, flags: Set<string>) => npcsShown(MAPS[map]!, flags).map((n) => n.id)

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c2-hester.done', 'c3', 'c3.letter', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const C5_DONE = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.choice', 'c5.brannock.wardens', 'c5.unclipped', 'gristle', 'c5-counting-house.won', 'c5.fell', 'c5.ledgers', 'c5.stew', 'c5.done']

describe('Chapter 6, the Sawtooth', () => {
  it('plays from the Toll Gate\u2019s east road to the foot of the mountain', () => {
    const flags = new Set(C5_DONE)
    const at = { map: 'bramblecross.town' }
    trigger('bramblecross.town', 33, 9, flags, at)
    expect(flags.has('c6')).toBe(true)
    expect(at.map).toBe('sawtooth.road')
    expect(objective(flags, 'sawtooth.road')).toContain('switchbacks')
    expect(companionNow(flags)?.id).toBe('gristle.with')
    expect(pick(companionNow(flags)!.talk, flags)?.script).toBe('c6.gristle.with')
    // the first switchbacks, then the hairpin
    trigger('sawtooth.road', 17, 0, flags, at)
    expect(flags.has('c6.half')).toBe(true)
    expect(at.map).toBe('sawtooth.hairpin')
    expect(shown('sawtooth.hairpin', flags)).toEqual(['kidlet'])
    // the kidlet levels all three pets
    talk('sawtooth.hairpin', 'kidlet', flags)
    expect(flags.has('c6-kidlet.won')).toBe(true)
    expect(storyTeam(flags).map((p) => [p.id, p.level])).toEqual([['pip', 10], ['mouse', 8], ['gristle', 14]])
    expect(shown('sawtooth.hairpin', flags)).toEqual([])
    // the rest of the climb, to her gate
    trigger('sawtooth.hairpin', 14, 0, flags, at)
    expect(flags.has('c6.top') && flags.has('c6.gate')).toBe(true)
    expect(at.map).toBe('sawtooth.farm')
    expect(shown('sawtooth.farm', flags)).toEqual(expect.arrayContaining(['bell', 'moss']))
    expect(shown('sawtooth.farm', flags)).not.toContain('agathe.gate')
    expect(objective(flags, 'sawtooth.farm')).toContain('pot')
    // supper, then the hairpin with the lantern
    expect(shown('sawtooth.house', flags)).toEqual(['agathe.house'])
    talk('sawtooth.house', 'agathe.house', flags)
    expect(flags.has('c6.supper') && flags.has('c6.crosses')).toBe(true)
    expect(timeOfDay(flags)).toBe('night')
    expect(loinMoves(flags).map((m) => m.id)).toContain('supper-first')
    expect(shown('sawtooth.hairpin', flags)).toEqual([])
    expect(shown('sawtooth.house', flags)).toEqual(['agathe.night'])
    expect(objective(flags, 'sawtooth.house')).toContain('cot')
    // the cot, then the morning
    use('sawtooth.house', 12, 1, flags)
    expect(flags.has('c6.morning')).toBe(true)
    expect(timeOfDay(flags)).toBe('day')
    expect(shown('sawtooth.house', flags)).toEqual([])
    expect(shown('sawtooth.farm', flags)).toContain('agathe.yard')
    // the price of supper: her dogs, then her, all the way down, and what he does at the bottom
    talk('sawtooth.farm', 'agathe.yard', flags)
    expect(flags.has('c6-agathe.won')).toBe(true)
    expect(flags.has('c6.agathe.wardens')).toBe(true)
    expect(flags.has('c6.done')).toBe(true)
    expect(shown('sawtooth.road', flags)).toEqual([])
    expect(loinMoves(flags).map((m) => m.id)).toEqual(expect.arrayContaining(['sawtooth-grind', 'hairpin']))
    expect(objective(flags)).toContain('Chapter 6')
    expect(pick(MAPS['sawtooth.road']!.triggers!.filter((t) => t.x === 23 && t.y === 6), flags)?.script).toBe('c6.east.later')
    // the town's east road is just the way back up now
    const back = { map: '' }
    trigger('bramblecross.town', 33, 9, flags, back)
    expect(back.map).toBe('sawtooth.road')
  })

  it('makes each way of leaving Agathe at the bottom its own', () => {
    const base = [...C5_DONE, 'c6', 'c6.half', 'c6.top', 'c6.gate', 'c6.supper', 'c6.crosses', 'c6.morning', 'c6-agathe.p1.won', 'c6-agathe.won']
    for (const [i, flag] of [[0, 'c6.agathe.wardens'], [1, 'c6.agathe.free'], [2, 'c6.agathe.dead']] as const) {
      const flags = new Set(base)
      runAll('c6.foot', flags, (o) => (o.length === 3 ? i : 0))
      expect([...flags].filter((f) => f.startsWith('c6.agathe.'))).toEqual([flag])
      expect(shown('sawtooth.farm', flags).includes('agathe.home')).toBe(flag === 'c6.agathe.free')
    }
  })

  it('lets a lost descent be ridden again', () => {
    const flags = new Set([...C5_DONE, 'c6', 'c6.top', 'c6.gate', 'c6.supper', 'c6.crosses', 'c6.morning', 'c6-agathe.p1.lost', 'c6-agathe.lost'])
    expect(pick(MAPS['sawtooth.farm']!.npcs.find((n) => n.id === 'agathe.yard')!.talk, flags)?.script).toBe('c6.agathe.again')
    expect(JSON.stringify(SCRIPTS['c6.agathe.again'])).toContain('"phase":2')
  })

  it('never shows Agathe in two places', () => {
    const stages = [['c6.top'], ['c6.top', 'c6.gate'], ['c6.top', 'c6.gate', 'c6.supper'], ['c6.top', 'c6.gate', 'c6.supper', 'c6.crosses'],
      ['c6.top', 'c6.gate', 'c6.supper', 'c6.crosses', 'c6.morning'], ['c6.top', 'c6.gate', 'c6.supper', 'c6.crosses', 'c6.morning', 'c6-agathe.won'],
      ['c6.top', 'c6.gate', 'c6.supper', 'c6.crosses', 'c6.morning', 'c6-agathe.won', 'c6.choice', 'c6.agathe.free']]
    for (const s of stages) {
      const flags = new Set([...C5_DONE, 'c6', ...s])
      const all = ['sawtooth.road', 'sawtooth.hairpin', 'sawtooth.farm', 'sawtooth.house'].flatMap((m) => npcsShown(MAPS[m]!, flags).filter((n) => n.who === 'agathe'))
      expect(all.length, s.join(',')).toBeLessThanOrEqual(1)
    }
  })
})

describe('Chapter 6\u2019s fights on the engine', () => {
  const play = (f: StoryFight, ids: string[]) => {
    for (let i = 0; i < 80; i++) {
      const m = ids.find((id) => canUse(f.bout.a, id)) ?? null
      const out = playStoryRound(f, m ? { moveId: m, clean: 1 } : null)
      f = out.fight
      if (out.over) return out.over
    }
    return 'long'
  }
  const flags = new Set([...C5_DONE, 'c6'])
  it('the kidlet can be beaten', () => {
    expect(play(setUpFight('c6-kidlet', 1, flags, 6) as StoryFight, ['root', 'grind-down', 'dig-in', 'cyclone', 'whirl', 'push-on'])).toBe('won')
  })
  it('Bell and Moss are hard: beaten only with the kidlet\u2019s levels and Cyclone, then Gristle', () => {
    const after = new Set([...flags, 'c6-kidlet.won'])
    expect(play(setUpFight('c6-agathe', 1, after, 6) as StoryFight, ['cyclone', 'root', 'grind-down', 'push-on'])).toBe('won')
  })
  it('Agathe can be ridden down, with both dogs running beside her', () => {
    const f = setUpFight('c6-agathe', 2, new Set([...flags, 'c6.supper']), 6) as StoryFight
    expect(f.joined.map((p) => p.name)).toEqual(['Bell', 'Moss'])
    expect(f.bout.b.pets[0]!.type).toBe('climb')
    expect(play(f, ['breakaway', 'grind-down', 'jump', 'long-pull', 'push-on'])).toBe('won')
  })
})
