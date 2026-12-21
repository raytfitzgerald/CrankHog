// Chapter 5, after the twelfth round of playtests: Gristle's settle routes keep off the tile in front of Loin where a
// way as short goes round it, the hour's two single-book heaps are piles, and the first time Loin comes back out of the
// counting house after the door guard is beaten a line says the step is empty.
import { describe, expect, it } from 'vitest'
import { gristleFaced, holds, MAPS, next, SCRIPTS, settleWay, start, type Run } from './world'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c3', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const TOWN = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.unclipped', 'c5.choice', 'gristle']
const WON = [...TOWN, 'c5-counting-house.won', 'c5.fell', 'c5.fell.told', 'c5.shelf.any', 'c5.ledgers', 'dusk']
const EM_DASH = /\u2014/

describe('settling, Gristle keeps off the tile in front of Loin', () => {
  it('goes round it when a way as short does (the inn, by Jem)', () => {
    // Loin at 10,6 facing up, Gristle pressed by Jem at 9,4: to 11,5, a corner off Loin still faces
    const me = { x: 10, y: 6 }
    const jem = (x: number, y: number) => x === 9 && y === 4
    const pass = (x: number, y: number) => x >= 1 && x <= 12 && y >= 1 && y <= 7 && !jem(x, y)
    const faced = (x: number, y: number) => pass(x, y) && gristleFaced(me, 'up', { x, y }) && !(x === 9 && y === 5)
    const way = settleWay({ x: 10, y: 4 }, me, pass, faced, 3, 2, 2, { x: 10, y: 5 })
    expect(way).toEqual([[11, 4], [11, 5]])
  })
  it('weighs every way of one length to a tile, not just the first found', () => {
    // with nothing to avoid, the way keeping further from Loin still wins over the one through the tile beside him
    const me = { x: 10, y: 6 }
    const pass = () => true
    const at = (x: number, y: number) => x === 11 && y === 5
    expect(settleWay({ x: 10, y: 4 }, me, pass, at, 3)).toEqual([[11, 4], [11, 5]])
  })
  it('still takes the only way there is through it', () => {
    const me = { x: 10, y: 6 }
    const pass = (x: number, y: number) => x === 10 || (y === 5 && x === 11)
    const at = (x: number, y: number) => x === 11 && y === 5
    expect(settleWay({ x: 10, y: 4 }, me, pass, at, 3, 2, 2, { x: 10, y: 5 })).toEqual([[10, 5], [11, 5]])
  })
  it('moving off someone a tile from Loin, finds a clear tile Loin still faces (town, by Corin)', () => {
    // Loin at 6,8 facing up, Gristle at 6,7 beside Corin at 7,7: 5,7 is a corner off on the side Loin faces
    const me = { x: 6, y: 8 }
    const corin = { x: 7, y: 7 }
    const pressed = (x: number, y: number) => Math.abs(x - corin.x) + Math.abs(y - corin.y) <= 1 || (Math.abs(x - corin.x) === 1 && y - corin.y === 1)
    const pass = (x: number, y: number) => !(x === corin.x && y === corin.y) && y >= 7
    const faced = (x: number, y: number) => pass(x, y) && !pressed(x, y) && gristleFaced(me, 'up', { x, y })
    expect(settleWay({ x: 6, y: 7 }, me, pass, faced, 3, 2, 2, { x: 6, y: 7 })).toEqual([[5, 7]])
  })
})

describe('the counting house after the hour', () => {
  const room = MAPS['bramblecross.counting']!
  it('the two tossed heaps that were a single book are piles, and still block', () => {
    const flags = new Set(WON)
    for (const [x, y] of [[12, 3], [9, 7]] as const) {
      const d = (room.decor ?? []).find((h) => h.x === x && h.y === y && holds(flags, h.when))
      expect(d?.who).toBe('ledgers.floor.pile')
      expect(d?.block).toBe(true)
    }
  })
})

describe('coming back out after the door guard is beaten', () => {
  const room = MAPS['bramblecross.counting']!
  const out = room.warps.filter((w) => w.to.map === 'bramblecross.town')
  it('both door tiles go to the same place and carry the line', () => {
    expect(out).toHaveLength(2)
    for (const w of out) {
      expect(w.to).toEqual({ map: 'bramblecross.town', x: 13, y: 8, dir: 'down' })
      expect(w.arrive?.script).toBe('c5.doorguard.gone')
    }
  })
  it('only once, and only once he is beaten', () => {
    const when = out[0]!.arrive!.when
    expect(holds(new Set(WON), when)).toBe(true)
    expect(holds(new Set(TOWN), when)).toBe(false)
    expect(holds(new Set([...TOWN, 'c5-counting-house.lost']), when)).toBe(false)
    let run: Run = start(SCRIPTS['c5.doorguard.gone']!, new Set(WON))
    const lines: string[] = []
    for (let i = 0; i < 20; i++) {
      const r = next(run)
      run = r.run
      if (r.beat.kind === 'done') break
      if (r.beat.kind === 'narrate') lines.push(r.beat.text)
    }
    expect(lines).toHaveLength(1)
    expect(lines[0]).toMatch(/wall where the door guard sat is empty/)
    expect(lines[0]).not.toMatch(EM_DASH)
    expect(holds(new Set(run.flags), when)).toBe(false)
  })
})
