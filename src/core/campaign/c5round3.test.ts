// Chapter 5, after the third round of playtests: lines that said what hadn't happened (Gristle up again, the dogs where
// he left them, the afternoon in the morning), second lines for the morning, the doors Gristle comes through, and Gristle
// walking up the ditch road on camera.
import { describe, expect, it } from 'vitest'
import { fightById } from './fights'
import { answer, call, MAPS, next, pick, SCRIPTS, start, type Run } from './world'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c3', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const BRIDGE = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won']
const TOWN = [...BRIDGE, 'c5-brannock.won', 'c5.unclipped', 'c5.choice', 'gristle']
const LEDGERS = [...TOWN, 'c5-counting-house.won', 'c5.fell', 'c5.fell.told', 'c5.shelf.any', 'c5.shelf.halden', 'c5.shelf.pan', 'c5.shelf.sawtooth', 'c5.shelf.valley', 'c5.ledgers', 'dusk']
const MORNING = [...LEDGERS.filter((f) => f !== 'dusk'), 'c5.stew', 'c5.done']

/** Plays a script to its end (answers by `answers`, then the first), keeping its flags in `flags`; every line said. */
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
const said = (id: string, flags: Iterable<string>, answers: number[] = []) => lines(id, new Set(flags), answers).join(' ')
const npcTalk = (map: string, npc: string, flags: ReadonlySet<string>) => pick(MAPS[map]!.npcs.find((n) => n.id === npc)!.talk, flags)?.script
const thingTalk = (map: string, x: number, y: number, flags: ReadonlySet<string>) => pick(MAPS[map]!.things!.find((o) => o.x === x && o.y === y)!.talk, flags)?.script
/** Talks to someone twice on the same flags (the second picks up what the first set): both answers. */
function twice(map: string, npc: string, base: Iterable<string>): [string, string] {
  const f = new Set(base)
  const a = lines(npcTalk(map, npc, f)!, f).join(' ')
  return [a, lines(npcTalk(map, npc, f)!, f).join(' ')]
}

describe('Chapter 5 round 3: lines that matched what happened', () => {
  it('losing to Brannock: Gristle is "up on his feet again" only when he went down', () => {
    const lost = ['c5-brannock.lost']
    expect(said('c5-brannock.after', [...BRIDGE, ...lost, 'c5-brannock.p1.won'])).toContain('up on his feet again')
    const stood = said('c5-brannock.after', [...BRIDGE, ...lost, 'c5-brannock.p1.lost'])
    expect(stood).not.toContain('up on his feet')
    expect(stood).toContain('Gristle at his boot')
  })
  it('Quill after Gristle went down no longer says Brannock still has him', () => {
    const q = said('c5.quill', [...BRIDGE, 'c5-brannock.p1.won', 'c5-brannock.lost'])
    expect(q).toContain('I saw Gristle go down')
    expect(q).not.toContain('still got Gristle')
    expect(said('c5.quill', BRIDGE)).toContain('still got Gristle')
  })
  it('the dogs after a loss are back across the road, not "where he left them"', () => {
    const back = said('c5.dogs', [...ACT_ONE, 'c5', 'c5.dogs.met', 'c5-toll-dogs.lost'], [1])
    expect(back).toContain('back across the road, sitting')
    expect(back).not.toContain('where he left them')
    expect(said('c5.dogs', [...ACT_ONE, 'c5', 'c5.dogs.met'], [1])).not.toContain('where he left them')
  })
  it('Hollis and Ned met first in the morning speak of yesterday', () => {
    expect(said('c5.hollis', [...MORNING, 'c5.brannock.dead'])).toContain('yesterday afternoon')
    expect(said('c5.hollis', [...MORNING, 'c5.brannock.dead'])).not.toContain('this afternoon')
    expect(said('c5.hollis', [...MORNING, 'c5.brannock.free'])).toContain('at first light')
    expect(said('c5.hollis', [...MORNING, 'c5.brannock.free'])).not.toContain('an hour since')
    expect(said('c5.hollis', [...TOWN, 'c5.brannock.free'])).toContain('an hour since')
    expect(said('c5.ned', MORNING)).toContain('pears yesterday')
  })
  it('Gristle\u2019s line never mentions a bone he isn\u2019t carrying', () => {
    expect(said('c5.gristle.with.after', LEDGERS)).not.toContain('bone')
  })
  it('the counting house windows at dusk see the ledgers on the floor', () => {
    const d = new Set(LEDGERS)
    for (const x of [11, 14, 16]) expect(thingTalk('bramblecross.town', x, 5, d)).toBe('c5.window.counting.dusk')
    expect(said('c5.window.counting.dusk', d)).toContain('all over the floor')
    expect(thingTalk('bramblecross.town', 14, 5, new Set(TOWN))).toBe('c5.window.counting')
  })
  it('Corin\u2019s morning line doesn\u2019t tell a fed Loin to eat', () => {
    expect(said('c5.corin.morning', MORNING)).not.toContain('Eat something')
  })
  it('c5.open says where Pip went the way Act I\u2019s end says it', () => {
    const open = said('c5.open', ACT_ONE)
    expect(open).toContain('flew on ahead')
    expect(open).not.toContain('came down off the handlebars')
  })
  it('Brannock\u2019s fight is named for the bridge it\u2019s fought on', () => {
    expect(fightById('c5-brannock')?.name).toBe('Brannock on the bridge')
  })
})

describe('Chapter 5 round 3: second lines', () => {
  const cases: [string, string, readonly string[]][] = [
    ['bramblecross.bridge', 'tollrider.1', BRIDGE.filter((f) => f !== 'c5-toll-riders.won')],
    ['bramblecross.inn', 'wenna', MORNING],
    ['bramblecross.counting', 'fell', MORNING],
    ['bramblecross.counting', 'fell', [...LEDGERS.filter((f) => f !== 'dusk'), 'c5.stew']],
    ['bramblecross.town', 'corin.town', MORNING],
  ]
  for (const [map, npc, flags] of cases) {
    it(`${npc} on ${map} moves on the second time`, () => {
      const [a, b] = twice(map, npc, flags)
      expect(a.length).toBeGreaterThan(0)
      expect(b.length).toBeGreaterThan(0)
      expect(b).not.toBe(a)
    })
  }
})

describe('Chapter 5 round 3: Gristle on camera and through doors', () => {
  it('Gristle walks up the ditch road into sight before he is there', () => {
    const s = SCRIPTS['c5.gristle.follows']!
    const walk = s.findIndex((b) => 'walk' in b && b.walk === 'gristle.ditch')
    const stops = s.findIndex((b) => 'narrate' in b && b.narrate.startsWith('Gristle. He stops'))
    const joins = s.findIndex((b) => 'set' in b && b.set === 'gristle')
    expect(walk).toBeGreaterThan(0)
    expect(walk).toBeLessThan(stops)
    expect(stops).toBeLessThan(joins)
  })
  it('coming out of a door, Loin lands a step out, so the doorway behind him is Gristle\u2019s', () => {
    const out = (map: string) => MAPS[map]!.warps.map((w) => w.to)
    // (round 4: two steps out of the house doors, so Gristle stands clear of the door)
    for (const to of out('bramblecross.counting')) expect([to.x, to.y]).toEqual([13, 8])
    for (const to of out('bramblecross.inn')) expect([to.x, to.y]).toEqual([29, 8])
    // (round 6: from the ditch, three steps up the river road, so Gristle is clear of the screen's bottom edge)
    for (const to of out('bramblecross.ditch')) expect([to.x, to.y]).toEqual([20, 18])
    // and the tile between him and the door is open ground
    const town = MAPS['bramblecross.town']!
    for (const [x, y] of [[13, 6], [29, 6], [20, 20]] as const) expect(town.legend[town.rows[y]![x]!]?.walk).toBe(true)
  })
  it('the toll-rider comes at Loin beside him on the lower lane first, not in front of him', () => {
    const go = SCRIPTS['c5.brannock.choice']!.find((b) => 'choice' in b)
    const first = go && 'choice' in go ? go.then[0]!.find((b) => 'walk' in b) : undefined
    expect(first && 'walk' in first ? first.to?.[0] : null).toEqual([9, 6])
  })
})
