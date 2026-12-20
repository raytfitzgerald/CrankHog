// Chapter 5, the bridge: played through as the game plays it, and its fights against the engine.
import { describe, expect, it } from 'vitest'
import { canUse } from '../battles'
import { fightById } from './fights'
import { answer, call, companionNow, MAPS, next, npcsShown, objective, pick, SCRIPTS, start, type Beat, type Run } from './world'
import { loinMoves, playStoryRound, setUpFight, storyTeam, type StoryFight } from './story'

/** Plays scripts as the game does: every fight won, the chosen answers (first by default), warps followed. */
function runAll(id: string, flags: Set<string>, choose: (o: readonly string[]) => number = () => 0, at?: { map: string }): void {
  let run: Run = start(SCRIPTS[id]!, flags)
  expect(SCRIPTS[id], id).toBeDefined()
  for (let i = 0; i < 500; i++) {
    const out = next(run)
    run = out.run
    for (const f of [...flags]) if (!run.flags.has(f)) flags.delete(f)
    for (const f of run.flags) flags.add(f)
    const b: Beat = out.beat
    if (b.kind === 'done') return
    if (b.kind === 'warp' && at) at.map = b.to.map
    if (b.kind === 'choice') run = answer(run, choose(b.options))
    if (b.kind === 'run') run = call(run, SCRIPTS[b.script]!)
    if (b.kind === 'fight') {
      const fight = fightById(b.fight)!
      if (b.phase === 1 && fight.kind === 'boss') flags.add(`${b.fight}.p1.won`).add(`${b.fight}.down.0`)
      else flags.add(`${b.fight}.won`).add(`${b.fight}.done`)
      const after = b.phase === 1 && fight.kind === 'boss' ? `${b.fight}.p1` : `${b.fight}.after`
      if (SCRIPTS[after]) runAll(after, flags, choose, at)
      run = { ...run, flags: new Set(flags) }
    }
  }
  throw new Error(`${id} never ends`)
}
const talk = (map: string, npc: string, flags: Set<string>, choose?: (o: readonly string[]) => number) => {
  const n = MAPS[map]!.npcs.find((x) => x.id === npc)!
  expect(n, npc).toBeDefined()
  runAll(pick(n.talk, flags)!.script, flags, choose)
}
const use = (map: string, x: number, y: number, flags: Set<string>) =>
  runAll(pick(MAPS[map]!.things!.find((o) => o.x === x && o.y === y)!.talk, flags)!.script, flags)
const trigger = (map: string, x: number, y: number, flags: Set<string>) => {
  const t = MAPS[map]!.triggers!.find((o) => o.x === x && o.y === y && pick([o], flags))
  expect(t, `${map} ${x},${y}`).toBeDefined()
  runAll(t!.script, flags)
}
const shown = (map: string, flags: Set<string>) => npcsShown(MAPS[map]!, flags).map((n) => n.id)

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c3', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']

describe('Chapter 5, the bridge', () => {
  it('plays from the end of Act I to the bed at the Toll Gate', () => {
    const flags = new Set(ACT_ONE)
    runAll('c5.open', flags)
    expect(flags.has('c5')).toBe(true)
    expect(objective(flags)).toContain('dogs')
    expect(companionNow(flags)?.id).toBe('pip.act2')
    // the dogs, then Brannock's riders standing across the bridge
    expect(shown('bramblecross.bridge', flags)).toEqual(expect.arrayContaining(['yarddog.1', 'tollrider.1', 'brannock', 'gristle', 'quill.c5']))
    trigger('bramblecross.bridge', 4, 5, flags)
    expect(flags.has('c5-toll-dogs.won')).toBe(true)
    expect(storyTeam(flags).map((p) => [p.id, p.level])).toEqual([['pip', 9], ['mouse', 7]])
    // home is closed, the far side is shut until he's beaten
    expect(pick(MAPS['bramblecross.bridge']!.triggers!.filter((t) => t.x === 0 && t.y === 5), flags)?.script).toBe('c5.west')
    talk('bramblecross.bridge', 'brannock', flags)
    expect(flags.has('c5-brannock.won')).toBe(true)
    expect(flags.has('c5.unclipped')).toBe(true)
    expect(flags.has('c5.brannock.wardens')).toBe(true)
    expect(shown('bramblecross.bridge', flags)).not.toContain('brannock')
    expect(shown('bramblecross.ditch', flags)).toEqual(['gristle.ditch'])
    expect(loinMoves(flags).map((m) => m.id)).toEqual(expect.arrayContaining(['the-ditch', 'toll-chain']))
    // a mile up the road
    trigger('bramblecross.ditch', 11, 3, flags)
    expect(flags.has('gristle')).toBe(true)
    expect(storyTeam(flags).map((p) => p.id)).toEqual(['pip', 'mouse', 'gristle'])
    expect(companionNow(flags)?.id).toBe('gristle.with')
    expect(objective(flags, 'bramblecross.town')).toContain('counting house')
    // the town, then the counting house
    for (const id of ['hollis', 'corin.town', 'bryn', 'pim', 'ned.town', 'ama.town']) talk('bramblecross.town', id, flags)
    expect(flags.has('c5.pear') && flags.has('c5.bread')).toBe(true)
    talk('bramblecross.town', 'doorguard', flags)
    expect(flags.has('c5.fell')).toBe(true)
    expect(shown('bramblecross.town', flags)).not.toContain('doorguard')
    for (const x of [2, 5, 8, 11]) use('bramblecross.counting', x, 1, flags)
    expect(flags.has('c5.ledgers')).toBe(true)
    expect(objective(flags, 'bramblecross.town')).toContain('Toll Gate')
    // the bed waits for Wenna's stew
    use('bramblecross.inn', 12, 1, flags)
    expect(flags.has('c5.done')).toBe(false)
    talk('bramblecross.inn', 'wenna', flags)
    expect(flags.has('c5.stew')).toBe(true)
    use('bramblecross.inn', 12, 1, flags)
    expect(flags.has('c5.done')).toBe(true)
    expect(objective(flags)).toContain('Chapter 5')
  })

  it('makes each way of leaving Brannock in the ditch its own, and Gristle stays put until the road', () => {
    for (const [i, flag] of [[0, 'c5.brannock.wardens'], [1, 'c5.brannock.free'], [2, 'c5.brannock.dead']] as const) {
      const flags = new Set([...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won'])
      runAll('c5.ditch', flags, (o) => (o.length === 3 ? i : 0))
      expect([...flags].filter((f) => f.startsWith('c5.brannock.'))).toEqual([flag])
      expect(flags.has('gristle')).toBe(false)
      expect(shown('bramblecross.ditch', flags)).toEqual(['gristle.ditch'])
    }
  })

  it('lets a lost fight be tried again from where it was lost', () => {
    const flags = new Set([...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.lost', 'c5.brannock.asked'])
    const rule = pick(MAPS['bramblecross.bridge']!.npcs.find((n) => n.id === 'brannock')!.talk, flags)
    expect(rule?.script).toBe('c5.brannock.again')
    expect(JSON.stringify(SCRIPTS['c5.brannock.again'])).toContain('"phase":2')
  })
})

describe('Chapter 5\u2019s fights on the engine', () => {
  const play = (f: StoryFight, ids: string[]) => {
    for (let i = 0; i < 80; i++) {
      const m = ids.find((id) => canUse(f.bout.a, id)) ?? null
      const out = playStoryRound(f, m ? { moveId: m, clean: 1 } : null)
      f = out.fight
      if (out.over) return out.over
    }
    return 'long'
  }
  const flags = new Set([...ACT_ONE, 'c5'])
  it('the dogs can be beaten by Pip and the mouse spinning', () => {
    const f = setUpFight('c5-toll-dogs', 1, flags, 5) as StoryFight
    expect(play(f, ['cyclone', 'whirl', 'spin-up', 'push-on'])).toBe('won')
  })
  it('a toll-rider, Brannock and the door guard can all be dropped by riding clean', () => {
    const toll = setUpFight('c5-toll-riders', 2, flags, 5) as StoryFight
    expect(toll.bout.b.pets[0]!.type).toBe('sprint')
    expect(play(toll, ['long-pull', 'jump', 'double-kick', 'steady-drip', 'push-on'])).toBe('won')
    const brannock = setUpFight('c5-brannock', 2, flags, 5) as StoryFight
    expect(brannock.joined.map((p) => p.name)).toEqual(['Gristle'])
    expect(play(brannock, ['long-pull', 'jump', 'double-kick', 'steady-drip', 'push-on'])).toBe('won')
    const after = new Set([...flags, 'c5-brannock.won', 'gristle'])
    const guard = setUpFight('c5-counting-house', 2, after, 5) as StoryFight
    expect(guard.moves.map((m) => m.id)).toContain('the-ditch')
    expect(play(guard, ['breakaway', 'grind-down', 'jump', 'long-pull', 'push-on'])).toBe('won')
  })
})
