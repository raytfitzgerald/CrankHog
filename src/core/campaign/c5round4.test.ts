// Chapter 5, after the fourth round of playtests: Gristle's lines true to where he's been (at Loin's heel the whole
// time), the desk blow and the shelves with Loin walked to them, Wenna across her bar, second lines and morning lines
// that move on, the doors and the ditch road with room for Gristle behind Loin, and the inn's window counting right.
import { describe, expect, it } from 'vitest'
import { answer, call, companionNow, MAPS, next, pick, SCRIPTS, start, type Run } from './world'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c3', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const BRIDGE = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won']
const TOWN = [...BRIDGE, 'c5-brannock.won', 'c5.unclipped', 'c5.choice', 'gristle']
const SEARCHING = [...TOWN, 'c5-counting-house.won', 'c5.fell', 'c5.fell.told', 'c5.shelf.any', 'c5.shelf.halden']
const LEDGERS = [...SEARCHING, 'c5.shelf.pan', 'c5.shelf.sawtooth', 'c5.shelf.valley', 'c5.ledgers', 'dusk']
const STEW = [...LEDGERS, 'c5.stew']
const MORNING = [...STEW.filter((f) => f !== 'dusk'), 'c5.done']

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
const npc = (map: string, id: string) => MAPS[map]!.npcs.find((n) => n.id === id)!
/** Talks to someone twice in a row on the same flags (the second picks up what the first set): both answers. */
function twice(map: string, id: string, base: Iterable<string>): [string, string] {
  const f = new Set(base)
  const a = lines(pick(npc(map, id).talk, f)!.script, f).join(' ')
  return [a, lines(pick(npc(map, id).talk, f)!.script, f).join(' ')]
}
const gristleSays = (flags: Iterable<string>) => {
  const f = new Set(flags)
  return said(pick(companionNow(f)!.talk, f)!.script, f)
}

describe('Chapter 5 round 4: Gristle as he is', () => {
  it('never says he was off on his own, nor at a door, while he has walked at Loin\u2019s heel', () => {
    for (const f of [TOWN, LEDGERS, STEW, MORNING]) {
      const g = gristleSays(f)
      expect(g).not.toMatch(/off somewhere|on his own|mud|takes up the door/)
      // talked to, he's close: every line has him take his length back
      expect(g).toContain('length back')
    }
  })
  it('his line moves on after the ledgers, after the stew and in the morning', () => {
    const all = [TOWN, LEDGERS, STEW, MORNING].map(gristleSays)
    expect(new Set(all).size).toBe(4)
    expect(gristleSays(STEW)).toContain('whatever might be coming')
  })
})

describe('Chapter 5 round 4: the counting house', () => {
  it('Loin walks to the desk before he hits it, and to the shelves before he\u2019s at them', () => {
    const s = SCRIPTS['c5.fell']!
    const at = (pred: (b: (typeof s)[number]) => boolean) => s.findIndex(pred)
    const toDesk = at((b) => 'walk' in b && b.walk === 'loin' && !!b.to?.some(([x, y]) => y === 5 && x >= 5 && x <= 7))
    const blow = at((b) => 'narrate' in b && b.narrate.startsWith('Loin hits the desk'))
    const toShelves = at((b) => 'walk' in b && b.walk === 'loin' && !!b.to?.every(([, y]) => y === 2))
    const there = at((b) => 'narrate' in b && b.narrate.includes('already at the shelves'))
    expect(toDesk).toBeGreaterThan(0)
    expect(toDesk).toBeLessThan(blow)
    expect(blow).toBeLessThan(toShelves)
    expect(toShelves).toBeLessThan(there)
  })
  it('Fell says the Lowfield page isn\u2019t on the shelves once, then a short line', () => {
    const [a, b] = twice('bramblecross.counting', 'fell', SEARCHING)
    expect(a).toContain('The Lowfield page isn\u2019t on those shelves')
    expect(b).not.toContain('The Lowfield page isn\u2019t on those shelves')
    expect(b).toContain('said it once')
  })
  it('the cabinet knows the room was torn apart, and put back', () => {
    const cab = MAPS['bramblecross.counting']!.things!.find((t) => t.x === 14 && t.y === 3)!
    const s = (f: string[]) => said(pick(cab.talk, new Set(f))!.script, f)
    expect(s(SEARCHING)).toContain('every one with a name')
    expect(s(LEDGERS)).toContain('pulled out and emptied')
    expect(s(MORNING)).toContain('back in its hole')
  })
  it('Fell sits on a stool, as the line says, with nothing over his head', () => {
    expect(MAPS['bramblecross.counting']!.decor!.some((d) => d.who === 'stool' && d.x === 6 && d.y === 3)).toBe(true)
    expect(said('c5.ledgers', SEARCHING)).toContain('on his stool')
  })
})

describe('Chapter 5 round 4: the Toll Gate', () => {
  it('Wenna is talked to across her bar, and behind it is hers', () => {
    const inn = MAPS['bramblecross.inn']!
    expect(npc('bramblecross.inn', 'wenna').across).toBe(true)
    const walk = (x: number, y: number) => !!inn.legend[inn.rows[y]![x]!]?.walk
    // nothing walks round the end of the bar to her side of it
    for (const [x, y] of [[4, 1], [4, 2], [4, 3]] as const) expect(walk(x, y)).toBe(false)
    for (const x of [1, 2, 3]) expect([walk(x, 3), walk(x, 4)]).toEqual([false, true])
  })
  it('the back window counts two doors down to the counting house', () => {
    const w = said('c5.inn.window', LEDGERS)
    expect(w).toContain('two doors down')
    expect(w).not.toContain('three doors')
  })
})

describe('Chapter 5 round 4: lines that move on', () => {
  it('Bryn and Hollis, met yesterday, have news in the morning, and then a second line', () => {
    const met = [...MORNING, 'c5.bread', 'c5.hollis.1']
    const [b1, b2] = twice('bramblecross.town', 'bryn', met)
    expect(b1).toContain('Then you\u2019ll want two')
    expect(b2).not.toContain('Then you\u2019ll want two')
    expect(b2).not.toContain('Don\u2019t thank me')
    for (const branch of ['c5.brannock.free', 'c5.brannock.dead', 'c5.brannock.wardens']) {
      const [h1, h2] = twice('bramblecross.town', 'hollis', [...met, branch])
      expect(h1).not.toContain('Where were you')
      expect(h1).not.toBe(h2)
      expect(h1).not.toContain('then at nothing at all')
      expect(h2).toContain('then at nothing at all')
    }
    expect(twice('bramblecross.town', 'hollis', [...met, 'c5.brannock.free'])[0]).toContain('first light')
    expect(twice('bramblecross.town', 'hollis', [...met, 'c5.brannock.dead'])[0]).toContain('men out in a boat')
  })
  it('met first in the morning, Hollis still answers Loin\u2019s question', () => {
    expect(twice('bramblecross.town', 'hollis', [...MORNING, 'c5.brannock.free'])[0]).toContain('Where were you')
  })
  it('the dogs after a loss: "as if nothing happened" once, not twice in a row', () => {
    const lost = said('c5-toll-dogs.after', [...ACT_ONE, 'c5', 'c5-toll-dogs.lost'])
    const back = said('c5.dogs', [...ACT_ONE, 'c5', 'c5.dogs.met', 'c5-toll-dogs.lost'], [1])
    expect(`${lost} ${back}`.match(/as if nothing/g)?.length).toBe(1)
  })
})

describe('Chapter 5 round 4: room for Gristle behind Loin', () => {
  it('town to the ditch lands Loin down the lane, with the road behind him clear', () => {
    const w = MAPS['bramblecross.town']!.warps.find((v) => v.to.map === 'bramblecross.ditch')!
    // (round 6: three steps down, so Gristle is fully on screen behind him)
    expect([w.to.x, w.to.y]).toEqual([11, 3])
    const d = MAPS['bramblecross.ditch']!
    expect(d.legend[d.rows[1]![11]!]?.walk).toBe(true)
  })
  it('out of a house door Loin lands two steps out, so Gristle stands in front of the door, not in it', () => {
    for (const [room, door] of [['bramblecross.counting', [13, 5]], ['bramblecross.inn', [29, 5]]] as const) {
      for (const w of MAPS[room]!.warps) expect([w.to.x, w.to.y]).toEqual([door[0], door[1] + 3])
    }
  })
})
