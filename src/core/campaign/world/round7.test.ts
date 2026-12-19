// The seventh playtest's fixes, held: one cheese on the green, supper at the family stall, people walking a shortest
// way to where they go and off, the night with two more checkpoints, the haul's bridge line in time, and second talks.
import { describe, expect, it } from 'vitest'
import { holds, isCheckpoint, MAPS, next, RIDES, routeTo, SCRIPTS, start, type GameMap, type Step } from './index'

const text = (id: string): string => JSON.stringify(SCRIPTS[id] ?? [])
const green = MAPS['lowfield.green']!

// the green's flags as a Fair day goes
const FAIR_DAY: readonly string[][] = [
  ['c3'],
  ['c3', 'c3.letter'],
  ['c3', 'c3.letter', 'c3-fair.done', 'c3-fair.close'],
  ['c3', 'c3.letter', 'c3-fair.done', 'c3-fair.dropped'],
  ['c3', 'c3.letter', 'c3-fair.done', 'c3.prize'],
  ['c3', 'c3.letter', 'c3-fair.done', 'c3.prize', 'c3.prize.given'],
  ['c3', 'c3.letter', 'c3-fair.done', 'c3.prize', 'c3.prize.given', 'c3.attack'],
  ['c3', 'c3.letter', 'c3-fair.done', 'c3.attack', 'c4'],
]

describe('the cheese', () => {
  it('there is only ever one on the green', () => {
    for (const set of FAIR_DAY) {
      const flags = new Set(set)
      const shown = (green.decor ?? []).filter((d) => d.who === 'cheese' && holds(flags, d.when ?? []))
      expect(shown.length, set.join(' ')).toBeLessThanOrEqual(1)
    }
  })
  it('Barnaby holds it at his chest, on his own tile, with Mags a tile off', () => {
    const flags = new Set(['c3', 'c3.letter', 'c3-fair.done', 'c3.prize', 'c3.prize.given'])
    const held = (green.decor ?? []).find((d) => d.who === 'cheese' && holds(flags, d.when ?? []))!
    const barnaby = green.npcs!.find((n) => n.id === 'barnaby.prize')!
    expect([held.x, held.y]).toEqual([barnaby.x, barnaby.y])
    expect(barnaby.dir).toBe('down')
    const by = green.npcs!.filter((n) => n.id !== barnaby.id && holds(flags, n.when ?? []) && n.x === barnaby.x && n.y === barnaby.y)
    expect(by).toEqual([])
  })
})

describe('supper at the family stall', () => {
  it('the family sit there after the Fair, until the prize-giving', () => {
    const flags = new Set(['c3', 'c3.letter', 'c3-fair.done'])
    const there = green.npcs!.filter((n) => holds(flags, n.when ?? [])).map((n) => n.id)
    expect(there).toEqual(expect.arrayContaining(['barnaby.supper', 'bracken.supper', 'hester.supper']))
    expect(there).not.toContain('barnaby.fair')
    expect(there).not.toContain('hester.fair')
  })
})

describe('walking a way', () => {
  const field: GameMap = { id: 'test.field', name: 'Field', rows: ['.....', '.###.', '.....'], legend: { '.': { walk: true }, '#': { walk: false } } } as unknown as GameMap
  it('finds the shortest way round, and goes on straight while it can', () => {
    const r = routeTo(field, 0, 0, [[4, 2]], () => false)
    expect(r).not.toBeNull()
    expect(r!.length).toBe(6)
    // one turn, not a staircase
    expect(r!.filter((d, i) => i > 0 && d !== r![i - 1]).length).toBe(1)
  })
  it('takes the next target when the first is taken', () => {
    const r = routeTo(field, 0, 0, [[4, 0], [0, 2]], (x, y) => x === 4 && y === 0)
    expect(r).toEqual(['down', 'down'])
  })
  it('is nothing when there is no way', () => {
    expect(routeTo(field, 0, 0, [[4, 0]], (x, y) => x === 1 && y === 0 || x === 0 && y === 1)).toBeNull()
  })
  it('a walk beat carries where it goes, together, off and toward', () => {
    const r = start([{ walk: 'a', to: [[1, 2]], together: true, off: true, toward: 'b' }] as Step[], new Set())
    const { beat } = next(r)
    expect(beat).toMatchObject({ kind: 'walk', who: 'a', path: [], to: [[1, 2]], together: true, off: true, toward: 'b' })
  })
})

describe('people go where they say', () => {
  it('Marjoram carries Hester to the door, and goes back in at the gate', () => {
    expect(text('c4.night')).toContain('"as":"marjoram.carry"')
    expect(text('c4.night')).toMatch(/"walk":"marjoram.mid","to":\[\[22,5\]\],"off":true/)
    expect(text('c2.lane.done')).toMatch(/"walk":"marjoram.gate","to":\[\[22,5\]\],"off":true/)
  })
  it('the badger and the collector walk off', () => {
    const all = Object.values(SCRIPTS).map((s) => JSON.stringify(s)).join('\n')
    expect(all).toMatch(/"walk":"badger"[^}]*"off":true/)
    expect(all).toMatch(/"walk":"collector"[^}]*"off":true/)
  })
  it('Coyle never wanders onto the tile by the pram wheel', () => {
    const coyle = Object.values(MAPS).flatMap((m) => m.npcs ?? []).find((n) => n.id === 'coyle.loft4')!
    expect(coyle.keepOff).toEqual([[15, 27]])
    expect([coyle.x, coyle.y]).not.toEqual([15, 27])
  })
})

describe('the night', () => {
  it('has a checkpoint for the hours and one for Barnaby, each on the hurt face', () => {
    for (const id of ['c4.night.hours', 'c4.night.barnaby']) {
      expect(isCheckpoint(SCRIPTS[id]!), id).toBe(true)
      expect(text(id)).toContain('"closeup":"loin.hurt"')
    }
    expect(text('c4.night')).toContain('"run":"c4.night.hours"')
    expect(text('c4.night.hours')).toContain('"run":"c4.night.barnaby"')
    expect(text('c4.night.barnaby')).toContain('"run":"c4.night.end"')
  })
})

describe('lines', () => {
  it('the haul asks about the pig on the bridge while the bridge is in view', () => {
    const line = RIDES['c1.haul']!.lines.find((l) => l.text.includes('pig on a chain'))!
    expect(line.at).toBeGreaterThan(0.9)
    expect(line.until).toBeDefined()
    expect(line.until!).toBeGreaterThan(line.at)
  })
  it('a Fair ridden too easy, and Barnaby waiting twice, are said', () => {
    expect(text('c3-fair.after')).toContain('You never once got on his wheel. He noticed.')
    expect(text('c3-fair.after')).toContain('Twice in one day.')
  })
  it('the second talks are there', () => {
    for (const id of ['c2.hester.after', 'c4.bracken', 'c4.mags', 'c4.bess', 'c4.ottery', 'c4.tam', 'c4.tibb']) {
      expect(SCRIPTS[`${id}.twice`], id).toBeDefined()
    }
  })
  it('the house window has an evening before the Fair', () => {
    expect(text('c2.window.evening')).toContain('bunting')
  })
})
