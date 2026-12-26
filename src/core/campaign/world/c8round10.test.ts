// Chapter 8's tenth playtest, held: the whole heath only for a chase ridden the whole heath, the fury's lead-in naming
// the spent number first, a ridden move told by its own name where two share an engine move, a narrated line framed
// as the line after it, the raid's walk in off the crowd rider's tile and round Gristle, Wren's lap clear of the bars,
// the heath's flung bike clear of the talk spot, and the Pan's east edge a tile in.
import { describe, expect, it } from 'vitest'
import { answer, call, MAPS, next, sayerAhead, SCRIPTS, start, type Run } from './index'
import { LOIN_MOVES, loinMoveFor } from '../story'
import type { Step } from '../../world/types'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c2-hester.done', 'c3', 'c3.letter', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const C7_DONE = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.choice', 'gristle', 'c5.done', 'c6', 'c6-kidlet.won', 'c6-agathe.won', 'c6.done', 'c6.choice', 'c7', 'c7.in', 'c7-ambush.won', 'c7-hootlet.won', 'c7-sable.won', 'c7.choice', 'c7.done', 'moth']
const CAMP = [...C7_DONE, 'c8', 'c8-heath.won', 'c8.chase.ridden', 'c8.isolde', 'c8.isolde.morning']

const said = (script: string, flags: Set<string>): string[] => {
  const out: string[] = []
  let run: Run = start(SCRIPTS[script]!, flags)
  for (let i = 0; i < 600; i++) {
    const o = next(run); run = o.run
    if (o.beat.kind === 'done' || o.beat.kind === 'choice') break
    if (o.beat.kind === 'run') run = call(run, SCRIPTS[o.beat.script]!)
    if (o.beat.kind === 'narrate' || o.beat.kind === 'say') out.push(o.beat.text)
  }
  return out
}
const words = (script: string, fl: readonly string[]) => said(script, new Set(fl)).join(' ')
const WHOLE = 'the whole heath of it'
const FEW = 'kept there, a few minutes of it, till the bill came due'

describe('p1-1 / p2-1: the whole heath only where he rode the whole heath', () => {
  for (const d of ['c8.drills.held', 'c8.drills.under']) {
    it(`${d}: kept up and the whole way, the whole heath`, () => {
      const w = words('c8.drills.done', [...CAMP, 'c8.form', 'c8.drills.ridden', d, 'c8.chase.all', 'c8.chase.kept'])
      expect(w).toContain(WHOLE)
      expect(w).not.toContain(FEW)
    })
    it(`${d}: kept up but stopped early, a few minutes of it`, () => {
      const w = words('c8.drills.done', [...CAMP, 'c8.form', 'c8.drills.ridden', d, 'c8.chase.kept'])
      expect(w).toContain(FEW)
      expect(w).not.toContain(WHOLE)
    })
  }
  it('no script says the whole heath without asking for the whole way too', () => {
    const walk = (steps: readonly Step[], need: readonly string[]): string[] => steps.flatMap((s) => {
      if ('if' in s) return [...walk(s.then, [...need, ...s.if]), ...walk(s.else ?? [], need)]
      if ('choice' in s) return s.then.flatMap((b) => walk(b, need))
      if ('narrate' in s && s.narrate.includes(WHOLE) && !need.includes('c8.chase.all')) return [s.narrate]
      return []
    })
    for (const [id, sc] of Object.entries(SCRIPTS)) expect(walk(sc, []), id).toEqual([])
  })
})

describe('p1-2: the fury\u2019s lead-in names the spent number first', () => {
  it('"What you spend has a number" before "That\u2019s your fury"', () => {
    const out = said('c8.drills.done', new Set([...CAMP, 'c8.chase.even', 'c8.form', 'c8.drills.ridden', 'c8.drills.under', 'c8.drills.behind.all']))
    const fury = out.findIndex((l) => l.startsWith('That\u2019s your fury'))
    expect(out[fury - 1]).toBe('What you spend has a number. So does what you don\u2019t. Same number, the other way.')
  })
})

describe('p3-2: a ridden move named as itself where two share an engine move', () => {
  const shared = LOIN_MOVES.filter((m) => LOIN_MOVES.some((o) => o !== m && o.moveId === m.moveId))
  it('the pairs are there to be told apart', () => {
    expect(shared.map((m) => m.name)).toEqual(expect.arrayContaining(['Freewheel Click', 'Lane Drop', 'Ambush', 'The Ditch', 'The Long Dark', 'Low Gear Guard']))
  })
  for (const m of shared) {
    it(`${m.name}: picked, it's the one told`, () => expect(loinMoveFor(LOIN_MOVES, m.moveId, m)?.name).toBe(m.name))
  }
  it('a foe\u2019s move on another engine move never borrows the picked one', () => {
    const fc = LOIN_MOVES.find((m) => m.name === 'Freewheel Click')!
    expect(loinMoveFor(LOIN_MOVES, 'snap', fc)?.name).toBe('Last One In')
  })
})

describe('p3-5: a narrated line before someone\u2019s own is framed as theirs', () => {
  it('the raid: "The twins don\u2019t run" looks ahead to Ivo', () => {
    let run: Run = start(SCRIPTS['c8.raid']!, new Set([...CAMP, 'c8.form', 'c8.drills', 'fury.named', 'c8.pan', 'night', 'c8.bracket', 'c8-twins.won', 'squall']))
    for (let i = 0; i < 200; i++) {
      const o = next(run); run = o.run
      if (o.beat.kind === 'narrate' && o.beat.text.startsWith('The twins don\u2019t run')) break
      if (o.beat.kind === 'choice') run = answer(run, 0)
      if (o.beat.kind === 'done') throw new Error('no line')
    }
    expect(sayerAhead(run, SCRIPTS)).toBe('ivo')
  })
  it('a narration followed by another narration looks ahead to nobody', () => {
    const run = start([{ narrate: 'One.' }, { narrate: 'Two.' }, { say: 'ivo', text: 'Three.' }], new Set())
    expect(sayerAhead(next(run).run, SCRIPTS)).toBeNull()
  })
})

describe('the raid\u2019s walk in', () => {
  const pan = MAPS['pan.flats']!
  const raid = SCRIPTS['c8.raid'] ?? []
  const comeAt = (id: string) => (raid.find((s) => 'come' in s && s.come === id) as unknown as { at: [number, number] }).at
  const walk = (id: string) => (raid.find((s) => 'walk' in s && s.walk === id && 'path' in s) as { path: readonly string[] }).path
  const tiles = (from: [number, number], path: readonly string[]) => path.reduce<[number, number][]>((t, d) => {
    const [x, y] = t[t.length - 1]!
    return [...t, [x + (d === 'right' ? 1 : d === 'left' ? -1 : 0), y + (d === 'down' ? 1 : d === 'up' ? -1 : 0)]]
  }, [from])
  it('p2-2: the second Warden comes in on no one\u2019s tile, the crowd rider\u2019s least', () => {
    const at = comeAt('warden.pan2')
    const shown = pan.npcs.filter((n) => n.when?.includes('c8.pan') && !n.when.includes('!c8.pan'))
    for (const n of shown) expect(at, n.id).not.toEqual([n.x, n.y])
    expect(at).not.toEqual([2, 9])
  })
  it('p3-1: the first Warden never sets foot on Gristle\u2019s tile behind Loin (7,7), nor the banner, and ends where the map stands him', () => {
    const way = tiles(comeAt('warden.pan'), walk('warden.pan'))
    for (const t of way.slice(1)) { expect(t).not.toEqual([7, 7]); expect(t).not.toEqual([6, 6]) }
    const npc = pan.npcs.find((n) => n.id === 'warden.pan')!
    expect(way[way.length - 1]).toEqual([npc.x, npc.y])
  })
  it('p2-5: no parked bike\u2019s bars reach Wren (none on the tile down and left of her)', () => {
    const wren = pan.npcs.find((n) => n.id === 'wren.raid')!
    const bikes = (pan.decor ?? []).filter((d) => d.who === 'bike.warden')
    for (const b of bikes) expect([b.x, b.y]).not.toEqual([wren.x - 1, wren.y + 1])
  })
})

describe('p3-7 / p3-8: the heath\u2019s flung bike and the Pan\u2019s east edge', () => {
  it('the flung bike isn\u2019t over the talk spot (11,6) facing the toll-rider at (12,6)', () => {
    const bike = (MAPS['heath.road']!.decor ?? []).find((d) => d.who === 'bike.dark')!
    expect([bike.x, bike.y]).not.toEqual([11, 5])
    expect(bike.x).toBeGreaterThanOrEqual(12)
  })
  it('the chapter\u2019s end line is a tile in from the east edge, so all of Loin is in its picture', () => {
    const pan = MAPS['pan.flats']!
    const later = (pan.triggers ?? []).filter((t) => t.script === 'c8.east.later')
    expect(later.length).toBeGreaterThan(0)
    for (const t of later) expect(t.x).toBe(pan.rows[0]!.length - 2)
  })
})
