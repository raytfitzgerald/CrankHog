// Chapter 5, after the second round of playtests: the Gristle phase no spinner wins, the morning after in every line,
// and the lines that went stale.
import { describe, expect, it } from 'vitest'
import { canUse } from '../battles'
import { answer, call, MAPS, next, pick, SCRIPTS, start, type Run } from './world'
import { playStoryRound, setUpFight, type StoryFight } from './story'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c3', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const BRIDGE_DONE = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won']

function play(f: StoryFight, ids: readonly string[], clean = 1): string {
  for (let i = 0; i < 80; i++) {
    const m = ids.find((id) => canUse(f.bout.a, id)) ?? null
    const out = playStoryRound(f, m ? { moveId: m, clean } : null)
    f = out.fight
    if (out.over) return out.over
  }
  return 'long'
}

describe('Chapter 5 round 2: Gristle on the bridge', () => {
  const flags = new Set(BRIDGE_DONE)
  it('Push on, the hint, still wins', () => {
    expect(play(setUpFight('c5-brannock', 1, flags, 5) as StoryFight, ['push-on'])).toBe('won')
  })
  it('a spinner glances off him: Whirl mashed every round loses, and so does every spin move', () => {
    expect(play(setUpFight('c5-brannock', 1, flags, 5) as StoryFight, ['whirl', 'push-on'])).toBe('lost')
    expect(play(setUpFight('c5-brannock', 1, flags, 5) as StoryFight, ['cyclone', 'whirl', 'push-on'])).toBe('lost')
  })
})

/** Plays a script to its end (answers by `answers`, then the first; no fights), and returns every line said or narrated. */
function lines(id: string, flags: Set<string>, answers: number[] = []): string[] {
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
    if (b.kind === 'choice') run = answer(run, answers.shift() ?? 0)
    if (b.kind === 'run') run = call(run, SCRIPTS[b.script]!)
  }
  throw new Error(`${id} never ends`)
}
const talkScript = (map: string, npc: string, flags: ReadonlySet<string>) => pick(MAPS[map]!.npcs.find((n) => n.id === npc)!.talk, flags)?.script
const thingScript = (map: string, x: number, y: number, flags: ReadonlySet<string>) => pick(MAPS[map]!.things!.find((o) => o.x === x && o.y === y)!.talk, flags)?.script
const said = (id: string, flags: Iterable<string>, answers: number[] = []) => lines(id, new Set(flags), answers).join(' ')

const TOWN = [...BRIDGE_DONE, 'c5-brannock.won', 'c5.unclipped', 'c5.choice', 'gristle']
const LEDGERS = [...TOWN, 'c5-counting-house.won', 'c5.fell', 'c5.fell.told', 'c5.shelf.any', 'c5.shelf.halden', 'c5.shelf.pan', 'c5.shelf.sawtooth', 'c5.shelf.valley', 'c5.ledgers', 'dusk']
const MORNING = [...LEDGERS.filter((f) => f !== 'dusk'), 'c5.stew', 'c5.done']

describe('Chapter 5 round 2: the morning after matches the room', () => {
  const room = 'bramblecross.counting'
  it('the shelves, the desk and the strongbox are put back, as Fell says and the art shows', () => {
    const m = new Set(MORNING)
    for (const x of [2, 6, 9, 13]) expect(thingScript(room, x, 1, m)).toBe('c5.shelf.morning')
    expect(thingScript(room, 6, 4, m)).toBe('c5.desk.morning')
    expect(thingScript(room, 1, 6, m)).toBe('c5.strongbox.morning')
    for (const id of ['c5.shelf.morning', 'c5.desk.morning', 'c5.strongbox.morning']) expect(said(id, m)).not.toMatch(/on the floor|bent back/i)
    // and the mess is all gone by then: every pile, the gaps in the bays and the forced box
    const shown = (MAPS[room]!.decor ?? []).filter((d) => !d.when || d.when.every((w) => (w.startsWith('!') ? !m.has(w.slice(1)) : m.has(w))))
    expect(shown.map((d) => d.who).sort()).toEqual(['chair', 'desk.split'])
  })
  it('Fell slept no better, and doesn\u2019t contradict fourteen hours of sleep', () => {
    expect(said('c5.fell.morning', MORNING)).not.toMatch(/didn\u2019t sleep\. Nor/)
    expect(said('c5.sleep', MORNING)).toMatch(/fourteen hours/)
  })
  it('the square has moved on: the stalls, Ned and Ama', () => {
    const m = new Set([...MORNING, 'c5.pear', 'c5.ama.1'])
    expect(thingScript('bramblecross.town', 4, 13, m)).toBe('c5.stall.morning')
    expect(talkScript('bramblecross.town', 'ned.town', m)).toBe('c5.ned.morning')
    expect(talkScript('bramblecross.town', 'ama.town', m)).toBe('c5.ama.morning')
    for (const id of ['c5.stall.morning', 'c5.ned.morning', 'c5.ama.morning']) expect(said(id, m)).not.toMatch(/gutter|trodden/)
  })
  it('Bryn met first in the morning knows Loin has eaten', () => {
    expect(said('c5.bryn', MORNING)).not.toMatch(/not eaten/)
    expect(said('c5.bryn', TOWN)).toMatch(/not eaten in a week/)
  })
  it('the bed is drawn made, and the words say so', () => {
    expect(said('c5.bed.morning', MORNING)).toMatch(/made the bed/)
  })
  it('the bridge after Brannock: the stalls and the shutters don\u2019t watch him any more', () => {
    const after = new Set([...BRIDGE_DONE, 'c5-brannock.won'])
    const bridge = MAPS['bramblecross.bridge']!.things!
    const at = (x: number, y: number, f: ReadonlySet<string>) => pick(bridge.find((o) => o.x === x && o.y === y && pick(o.talk, f))!.talk, f)?.script
    expect(at(19, 8, after)).toBe('c5.stall.bridge.after')
    expect(at(16, 3, after)).toBe('c5.market.window.after')
    expect(at(19, 8, new Set([...after, 'c5.done']))).toBe('c5.stall.bridge.morning')
  })
})

describe('Chapter 5 round 2: lines that went stale', () => {
  it('Fell says the shelves once, then points; after the stew it\u2019s bed, not stew', () => {
    const room = 'bramblecross.counting'
    const seen = [...TOWN, 'c5-counting-house.won', 'c5.fell']
    expect(talkScript(room, 'fell', new Set(seen))).toBe('c5.fell.shelves')
    const told = new Set(seen)
    lines('c5.fell.shelves', told)
    expect(talkScript(room, 'fell', told)).toBe('c5.fell.shelves.again')
    expect(talkScript(room, 'fell', new Set([...LEDGERS, 'c5.stew']))).toBe('c5.fell.bed')
    expect(said('c5.fell.bed', LEDGERS)).not.toMatch(/stew on/)
  })
  it('Fell sits at his desk, and answers across it', () => {
    const fell = MAPS['bramblecross.counting']!.npcs.find((n) => n.id === 'fell')!
    expect([fell.x, fell.y, fell.across]).toEqual([6, 3, true])
    expect(MAPS['bramblecross.counting']!.decor!.some((d) => d.who === 'chair' && d.x === 6 && d.y === 3)).toBe(true)
  })
  it('the Toll Gate\u2019s windows look out of the back, and never at a door guard who has gone', () => {
    for (const id of ['c5.inn.window.day', 'c5.inn.window', 'c5.inn.window.morning']) expect(said(id, LEDGERS)).toMatch(/back/i)
    expect(said('c5.inn.window.day', TOWN)).not.toMatch(/door|across the street/i)
  })
  it('the town\u2019s windows aren\u2019t all the same line', () => {
    const scripts = new Set([3, 11, 21, 27].map((x) => thingScript('bramblecross.town', x, 5, new Set(TOWN))))
    expect(scripts.size).toBe(4)
  })
  it('Brannock\u2019s toll goes up once and stays up', () => {
    // first ask, Not yet: it'll be two
    const f = new Set([...BRIDGE_DONE.filter((x) => x !== 'c5-toll-riders.won')])
    expect(said('c5.brannock', f, [1])).toMatch(/Next time it\u2019s two/)
    // asked again, Not yet: no promise of a rise that's already happened
    expect(said('c5.brannock.asked', f, [1])).not.toMatch(/Next time it\u2019s two/)
    // lost to the riders: two, and the rider goes back to the end of the bridge
    const lost = SCRIPTS['c5-toll-riders.after']!
    expect(JSON.stringify(lost)).toMatch(/Two pennies, next time/)
    expect(JSON.stringify(lost)).toMatch(/"walk":"tollrider.1","to":\[\[13,6\]\]/)
  })
  it('Hollis heard Brannock went away from town; Quill saw the riders go in the river', () => {
    expect(said('c5.hollis', [...TOWN, 'c5.brannock.free'])).toMatch(/A lad saw Brannock.*away from town/)
    expect(said('c5.quill', BRIDGE_DONE)).toMatch(/riders go in the river/)
  })
  it('the dogs never look at a spent Pip, and Finish him says what\u2019s left once', () => {
    expect(said('c5-toll-dogs.after', [...BRIDGE_DONE])).not.toMatch(/looks at Pip/)
    const dead = lines('c5.ditch.choice', new Set([...BRIDGE_DONE, 'c5-brannock.won']), [2]).join(' ')
    expect(dead.match(/what\u2019s left/g)?.length).toBe(1)
  })
  it('the door guard: lost says go again, and a reload in the fight comes back to the door', () => {
    expect(said('c5-counting-house.after', TOWN)).toMatch(/You can go again/)
    const go = SCRIPTS['c5.doorguard.go']!
    expect(go[0]).toEqual({ checkpoint: true })
    expect(go.some((b) => 'fight' in b && b.fight === 'c5-counting-house')).toBe(true)
  })
  it('Pim\u2019s second line is what he does on screen; Pip rides Loin\u2019s shoulder once Gristle comes', () => {
    expect(said('c5.pim.again', TOWN)).not.toMatch(/following|three lengths/)
    expect(said('c5.gristle.follows', TOWN)).toMatch(/Pip gets up on Loin\u2019s shoulder/)
  })
  it('no em dashes in anything Chapter 5 says', () => {
    for (const [id, script] of Object.entries(SCRIPTS)) if (id.startsWith('c5')) expect(JSON.stringify(script)).not.toMatch(/\u2014/)
  })
})
