// Chapter 5, after the fifth round of playtests: the desk split at the blow, Fell answered from behind him and a second
// line after the ledgers, Gristle's day line true whether or not there's room to step back (and a second line), the
// morning for Pim, Quill and the Wardens' post, the end of Wenna's bar, and the doors landing Loin with room for Gristle.
import { describe, expect, it } from 'vitest'
import { answer, call, companionNow, MAPS, next, pick, SCRIPTS, start, type Run } from './world'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c3', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const BRIDGE = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won']
const TOWN = [...BRIDGE, 'c5-brannock.won', 'c5.unclipped', 'c5.choice', 'gristle']
const SEARCHING = [...TOWN, 'c5-counting-house.won', 'c5.fell', 'c5.fell.told', 'c5.shelf.any', 'c5.shelf.halden']
const LEDGERS = [...SEARCHING, 'c5.shelf.pan', 'c5.shelf.sawtooth', 'c5.shelf.valley', 'c5.ledgers', 'dusk']
const MORNING = [...LEDGERS.filter((f) => f !== 'dusk'), 'c5.stew', 'c5.done']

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
const said = (id: string, flags: Iterable<string>) => lines(id, new Set(flags)).join(' ')
const npc = (map: string, id: string) => MAPS[map]!.npcs.find((n) => n.id === id)!
function twice(map: string, id: string, base: Iterable<string>): [string, string] {
  const f = new Set(base)
  const a = lines(pick(npc(map, id).talk, f)!.script, f).join(' ')
  return [a, lines(pick(npc(map, id).talk, f)!.script, f).join(' ')]
}
const shown = (map: string, flags: Iterable<string>) => {
  const m = new Set(flags)
  return (MAPS[map]!.decor ?? []).filter((d) => !d.when || d.when.every((w) => (w.startsWith('!') ? !m.has(w.slice(1)) : m.has(w))))
}
const thing = (map: string, x: number, y: number, flags: Iterable<string>) => {
  const t = MAPS[map]!.things!.find((o) => o.x === x && o.y === y)
  return t ? pick(t.talk, new Set(flags))?.script : undefined
}
const EM_DASH = /\u2014/

describe('Chapter 5 round 5: the desk splits at the blow', () => {
  it('the blow sets its own flag, before the line that says it split, and the split art follows it', () => {
    const s = SCRIPTS['c5.fell']!
    const set = s.findIndex((b) => 'set' in b && b.set === 'c5.desk.split')
    const blow = s.findIndex((b) => 'narrate' in b && b.narrate.startsWith('Loin hits the desk'))
    const end = s.findIndex((b) => 'set' in b && b.set === 'c5.fell')
    expect(set).toBeGreaterThan(0)
    expect(set).toBeLessThan(blow)
    expect(set).toBeLessThan(end)
    const room = 'bramblecross.counting'
    const splits = (f: string[]) => shown(room, f).filter((d) => d.who === 'desk.split').length
    expect(splits([...TOWN, 'c5-counting-house.won'])).toBe(0)
    expect(splits([...TOWN, 'c5-counting-house.won', 'c5.desk.split'])).toBe(1)
    expect(splits(LEDGERS)).toBe(1)
    expect(splits([...LEDGERS, 'c5.desk.split'])).toBe(1)
  })
})

describe('Chapter 5 round 5: Fell', () => {
  it('from behind him he answers without turning, with a line for where Loin stands', () => {
    expect(SCRIPTS['c5.fell.shelves.behind']).toBeDefined()
    expect(SCRIPTS['c5.fell.shelves.again.behind']).toBeDefined()
    const f = new Set(SEARCHING.filter((x) => x !== 'c5.fell.told' && !x.startsWith('c5.shelf')))
    const behind = lines('c5.fell.shelves.behind', f).join(' ')
    expect(behind).toContain('doesn\u2019t turn round')
    expect(behind).toContain('standing at them')
    expect(f.has('c5.fell.told')).toBe(true)
  })
  it('after the ledgers a second, shorter line, and the desk says something else', () => {
    const [a, b] = twice('bramblecross.counting', 'fell', LEDGERS)
    expect(a).toContain('stew on')
    expect(b).not.toBe(a)
    expect(b).not.toContain('stew on')
    expect(a).not.toContain('doesn\u2019t look up from the clean page')
    const desk = said(thing('bramblecross.counting', 6, 4, LEDGERS)!, LEDGERS)
    expect(desk).not.toContain('clean page')
  })
})

describe('Chapter 5 round 5: Gristle', () => {
  it('his day line is true with or without room to step back, and the second is shorter', () => {
    const f = new Set(TOWN)
    const first = said(pick(companionNow(f)!.talk, f)!.script, f)
    const f2 = new Set([...f, 'c5.gristle.with.1'])
    const second = said(pick(companionNow(f2)!.talk, f2)!.script, f2)
    expect(first).not.toContain('He takes a length back')
    expect(first).toContain('room')
    expect(second).not.toBe(first)
    expect(second.length).toBeLessThan(first.length)
    for (const s of ['c5.gristle.with.after', 'c5.gristle.with.stew', 'c5.gristle.with.morning']) expect(said(s, LEDGERS)).not.toMatch(/takes a length back/)
  })
})

describe('Chapter 5 round 5: the morning', () => {
  it('Pim and Quill know it\u2019s a new day, and say something else the second time', () => {
    const met = [...MORNING, 'c5.pim.1', 'c5.quill.1', 'c5.quill.after.1']
    expect(pick(npc('bramblecross.town', 'pim').talk, new Set(met))?.script).toBe('c5.pim.morning')
    const bridge = MAPS['bramblecross.bridge']!.npcs.find((n) => n.id === 'quill.c5')!
    expect(pick(bridge.talk, new Set(met))?.script).toBe('c5.quill.morning')
    for (const id of ['c5.pim.morning', 'c5.quill.morning']) {
      expect(said(id, met)).not.toBe(said(`${id}.twice`, met))
      expect(said(id, met)).not.toMatch(/folding them very small|very busy looking at the sky/)
    }
  })
  it('the Wardens\u2019 post sign and door have moved on from dinner', () => {
    expect(said(thing('bramblecross.town', 8, 6, MORNING)!, MORNING)).not.toContain('CLOSED FOR DINNER')
    expect(said(thing('bramblecross.town', 6, 5, MORNING)!, MORNING)).not.toContain('DO NOT RING')
    expect(said(thing('bramblecross.town', 8, 6, TOWN)!, TOWN)).toContain('CLOSED FOR DINNER')
  })
})

describe('Chapter 5 round 5: the Toll Gate', () => {
  it('the end of Wenna\u2019s bar has a line of its own, and her front is still hers', () => {
    for (const y of [1, 2, 3]) expect(thing('bramblecross.inn', 4, y, LEDGERS)).toBe('c5.inn.bar')
    for (const x of [1, 2, 3]) expect(thing('bramblecross.inn', x, 3, LEDGERS)).toBeUndefined()
  })
})

describe('Chapter 5 round 5: through the doors with Gristle', () => {
  it('into the houses Loin lands further in, and over the bridge two steps off the edge', () => {
    const town = MAPS['bramblecross.town']!
    const to = (map: string) => town.warps.find((w) => w.to.map === map)!.to
    expect([to('bramblecross.counting').x, to('bramblecross.counting').y]).toEqual([7, 6])
    expect([to('bramblecross.inn').x, to('bramblecross.inn').y]).toEqual([6, 6])
    const cross = SCRIPTS['c5.to.town']!.find((b) => 'warp' in b) as { warp: { x: number; y: number } }
    expect([cross.warp.x, cross.warp.y]).toEqual([3, 9])
    // the tiles behind each landing, back toward the door, are floor (Gristle's), never a door
    const count = MAPS['bramblecross.counting']!, inn = MAPS['bramblecross.inn']!
    const walk = (m: typeof count, x: number, y: number) => !!m.legend[m.rows[y]![x]!]?.walk && !m.warps.some((w) => w.x === x && w.y === y)
    expect(walk(count, 7, 7) && walk(count, 7, 8)).toBe(true)
    expect(walk(inn, 6, 7)).toBe(true)
    expect(walk(town, 1, 9) && walk(town, 2, 9)).toBe(true)
  })
  it('no new line has an em dash', () => {
    for (const id of ['c5.fell.shelves.behind', 'c5.fell.shelves.again.behind', 'c5.fell.after.again', 'c5.gristle.with.again', 'c5.pim.morning', 'c5.quill.morning', 'c5.post.sign.morning', 'c5.post.door.morning', 'c5.inn.bar']) {
      expect(said(id, MORNING)).not.toMatch(EM_DASH)
    }
  })
})
