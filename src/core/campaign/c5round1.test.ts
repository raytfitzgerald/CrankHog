// Chapter 5, after the first round of playtests: the fights the hints promise, the triggers by state, and the lines by how the ditch went.
import { describe, expect, it } from 'vitest'
import { canUse } from '../battles'
import { fightById } from './fights'
import { answer, call, MAPS, next, pick, SCRIPTS, start, type Run } from './world'
import { playStoryRound, setUpFight, type StoryFight } from './story'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c3', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const BRIDGE_DONE = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won']

/** Plays a script to its end (first answers, no fights), and returns every line said or narrated. */
function lines(id: string, flags: Set<string>): string[] {
  const out: string[] = []
  let run: Run = start(SCRIPTS[id]!, flags)
  for (let i = 0; i < 300; i++) {
    const r = next(run)
    run = r.run
    for (const f of [...flags]) if (!run.flags.has(f)) flags.delete(f)
    for (const f of run.flags) flags.add(f)
    const b = r.beat
    if (b.kind === 'done') return out
    if (b.kind === 'say' || b.kind === 'narrate') out.push(b.text)
    if (b.kind === 'choice') run = answer(run, 0)
    if (b.kind === 'run') run = call(run, SCRIPTS[b.script]!)
  }
  throw new Error(`${id} never ends`)
}
const talkScript = (map: string, npc: string, flags: ReadonlySet<string>) => pick(MAPS[map]!.npcs.find((n) => n.id === npc)!.talk, flags)?.script
const thingScript = (map: string, x: number, y: number, flags: ReadonlySet<string>) => pick(MAPS[map]!.things!.find((o) => o.x === x && o.y === y)!.talk, flags)?.script
const triggerAt = (map: string, x: number, y: number, flags: ReadonlySet<string>) => MAPS[map]!.triggers!.find((t) => t.x === x && t.y === y && pick([t], flags))?.script

function play(f: StoryFight, ids: readonly string[], clean = 1): string {
  for (let i = 0; i < 80; i++) {
    const m = ids.find((id) => canUse(f.bout.a, id)) ?? null
    const out = playStoryRound(f, m ? { moveId: m, clean } : null)
    f = out.fight
    if (out.over) return out.over
  }
  return 'long'
}

describe('Chapter 5 round 1: the fights', () => {
  const flags = new Set(BRIDGE_DONE)
  it('Gristle on the bridge falls to the hint: drive straight through him with Push on', () => {
    const f = setUpFight('c5-brannock', 1, flags, 5) as StoryFight
    expect(fightById('c5-brannock')!.beastsName).toBe('Gristle on the bridge')
    expect(play(f, ['push-on'])).toBe('won')
  })
  it('and can still be lost by sitting behind a guard', () => {
    const f = setUpFight('c5-brannock', 1, flags, 5) as StoryFight
    expect(play(f, ['smooth-operator', 'spin-up', 'whirl'])).toBe('lost')
  })
  it('the door guard can be lost by not riding (the cleanest a move gets at 0 W)', () => {
    const after = new Set([...flags, 'c5-brannock.won', 'gristle'])
    const lazy = setUpFight('c5-counting-house', 2, after, 5) as StoryFight
    expect(play(lazy, [lazy.moves[0]!.id, 'push-on'], 0.5)).toBe('lost')
    const clean = setUpFight('c5-counting-house', 2, after, 5) as StoryFight
    expect(play(clean, ['breakaway', 'grind-down', 'jump', 'long-pull', 'push-on'])).toBe('won')
  })
})

describe('Chapter 5 round 1: triggers by state', () => {
  it('the east road out of town says the right thing at each point of the day', () => {
    const town = 'bramblecross.town'
    expect(triggerAt(town, 33, 9, new Set([...BRIDGE_DONE, 'c5-brannock.won']))).toBe('c5.east')
    expect(triggerAt(town, 33, 10, new Set([...BRIDGE_DONE, 'c5-brannock.won', 'c5.ledgers']))).toBe('c5.east.dusk')
    expect(triggerAt(town, 33, 9, new Set([...BRIDGE_DONE, 'c5-brannock.won', 'c5.ledgers', 'c5.done']))).toBe('c5.east.later')
  })
  it('the bridge turns Loin back from both ends until Brannock is beaten, and Act I\u2019s east edge never fires', () => {
    const before = new Set(BRIDGE_DONE)
    for (const x of [13, 23]) for (const y of [5, 6]) expect(triggerAt('bramblecross.bridge', x, y, before)).toBe('c5.not.round')
    const after = new Set([...BRIDGE_DONE, 'c5-brannock.won'])
    expect(triggerAt('bramblecross.bridge', 23, 5, after)).toBe('c5.to.town')
    expect(triggerAt('bramblecross.bridge', 13, 5, after)).toBeUndefined()
    for (const f of [before, after]) expect(triggerAt('bramblecross.bridge', 23, 6, f)).not.toBe('c1.east')
  })
  it('the bed waits for Wenna\u2019s stew', () => {
    const inn = 'bramblecross.inn'
    const ledgers = new Set([...BRIDGE_DONE, 'c5-brannock.won', 'gristle', 'c5.ledgers'])
    expect(thingScript(inn, 12, 1, ledgers)).toBe('c5.bed.wenna')
    expect(thingScript(inn, 12, 1, new Set([...ledgers, 'c5.stew']))).toBe('c5.sleep')
    expect(thingScript(inn, 12, 1, new Set(BRIDGE_DONE))).toBe('c5.bed.notyet')
  })
  it('the dogs are looked over once; the second go just goes', () => {
    const f = new Set([...ACT_ONE, 'c5'])
    const first = lines('c5.dogs', new Set(f))
    expect(first.join(' ')).toContain('Brindle')
    const again = lines('c5.dogs', new Set([...f, 'c5.dogs.met']))
    expect(again.join(' ')).not.toContain('Brindle')
  })
  it('the shelves count down', () => {
    const f = new Set([...BRIDGE_DONE, 'c5-brannock.won', 'gristle', 'c5.fell'])
    expect(lines('c5.shelf.halden', f)).toContain('Three shelves left.')
    expect(lines('c5.shelf.pan', f)).toContain('Two shelves left.')
    expect(lines('c5.shelf.sawtooth', f)).toContain('One shelf left.')
  })
})

describe('Chapter 5 round 1: the town remembers the ditch', () => {
  const outcomes = ['c5.brannock.wardens', 'c5.brannock.free', 'c5.brannock.dead'] as const
  const after = (o: string) => new Set([...BRIDGE_DONE, 'c5-brannock.won', 'c5.choice', o, 'gristle'])
  it('Hollis says something different for each', () => {
    const said = outcomes.map((o) => lines('c5.hollis', after(o)).join(' '))
    expect(new Set(said).size).toBe(3)
    expect(said[0]).toContain('saddle')
    expect(said[2]).toContain('river')
  })
  it('Corin, Pim, Wenna in the morning and the night all know', () => {
    expect(lines('c5.corin', after('c5.brannock.wardens')).join(' ')).toContain('up the hill')
    expect(lines('c5.corin', after('c5.brannock.free')).join(' ')).not.toContain('up the hill')
    expect(lines('c5.pim', after('c5.brannock.dead')).join(' ')).toContain('true about Brannock')
    expect(lines('c5.wenna.morning', after('c5.brannock.dead')).join(' ')).toContain('river')
    expect(lines('c5.wenna.morning', after('c5.brannock.free')).join(' ')).not.toContain('river')
    const nights = outcomes.map((o) => lines('c5.sleep', new Set([...after(o), 'c5.ledgers', 'c5.stew'])).join(' '))
    expect(new Set(nights).size).toBe(3)
  })
  it('second talks are short, and say so', () => {
    const f = new Set([...after('c5.brannock.wardens'), 'c5.corin.1', 'c5.wenna.1'])
    expect(talkScript('bramblecross.town', 'corin.town', f)).toBe('c5.corin.again')
  })
  it('nothing written for the chapter has an em dash', () => {
    for (const [id, s] of Object.entries(SCRIPTS)) if (id.startsWith('c5.')) expect(JSON.stringify(s), id).not.toContain('\u2014')
  })
})
