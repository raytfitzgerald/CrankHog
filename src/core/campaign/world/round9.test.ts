// The ninth playtest's fixes, held: Brannock and Gristle keep facing along the chain, the hint after the supper, the
// supper's lanterns, the riders each on a bike with the leader astride his until he gets off it, and Bracken in the
// barn with Barnaby after the loop.
import { describe, expect, it } from 'vitest'
import { holds, MAPS, npcsShown, objective, SCRIPTS, tileAt, type Step } from './index'

const ids = (map: string, flags: readonly string[]): string[] => npcsShown(MAPS[map]!, new Set(flags)).map((n) => n.id)
const decor = (map: string, flags: readonly string[]) => (MAPS[map]?.decor ?? []).filter((d) => holds(new Set(flags), d.when))

describe('the chain on the bridge', () => {
  it('Brannock stays facing as he stands when Loin talks to him, and both start facing left along the chain', () => {
    const bridge = MAPS['bramblecross.bridge']!
    for (const id of ['brannock', 'gristle']) expect(bridge.npcs.find((x) => x.id === id)!.dir, id).toBe('left')
    // (Gristle turns to look at Loin since round 10: round10.test.ts)
    expect(bridge.npcs.find((x) => x.id === 'brannock')!.keepsFacing).toBe(true)
  })
})

describe('after the supper', () => {
  it('the hint is just bed once the supper\u2019s had', () => {
    const flags = ['c3', 'c3.letter', 'c3-fair.done', 'c3.packet']
    expect(objective(new Set(flags))).toBe('Supper on the green, if you like. Then bed.')
    expect(objective(new Set([...flags, 'c3.supper']))).toBe('Bed.')
  })
  it('the green has lanterns for the supper, on open grass, clear of everyone and of the ways round', () => {
    const green = MAPS['lowfield.green']!
    const flags = ['c3', 'c3.letter', 'c3-fair.done', 'c3.packet']
    const lanterns = decor('lowfield.green', flags).filter((d) => d.who === 'lantern')
    expect(lanterns.length).toBeGreaterThanOrEqual(2)
    expect(decor('lowfield.green', ['c3', 'c3.letter']).filter((d) => d.who === 'lantern')).toEqual([])
    expect(decor('lowfield.green', [...flags, 'c3.prize']).filter((d) => d.who === 'lantern')).toEqual([])
    expect(decor('lowfield.green', [...flags, 'c4']).filter((d) => d.who === 'lantern')).toEqual([])
    const people = npcsShown(green, new Set(flags))
    for (const l of lanterns) {
      expect(tileAt(green, l.x, l.y)?.walk, `${l.x},${l.y}`).toBe(true)
      // nobody on it, nor on the tile above it (the lantern's top reaches into that row)
      expect(people.some((n) => n.x === l.x && (n.y === l.y || n.y === l.y - 1)), `${l.x},${l.y}`).toBe(false)
      expect(green.warps.some((w) => w.x === l.x && w.y === l.y)).toBe(false)
    }
  })
})

describe('the riders at midsummer', () => {
  const flags = ['c4', 'c4.sat', 'c4.hester.in', 'c4.lights']
  it('twelve riders, every one on a bike', () => {
    const shown = npcsShown(MAPS['lowfield.yard']!, new Set(flags)).filter((n) => n.who === 'rider' || n.who === 'leader')
    expect(shown).toHaveLength(12)
    const bikes = decor('lowfield.yard', flags).filter((d) => d.who === 'bike.rider' || d.who === 'bike.rider.near')
    for (const r of shown) expect(bikes.some((b) => b.x === r.x && b.y === r.y), `${r.id} ${r.x},${r.y}`).toBe(true)
    // side on, bikes are a tile and a half wide: two on a row are never closer than two tiles
    const side = bikes.filter((b) => b.who === 'bike.rider' && (b.dir === 'left' || b.dir === 'right'))
    for (const a of side) for (const b of side) if (a !== b && a.y === b.y) expect(Math.abs(a.x - b.x), `${a.x} ${b.x}`).toBeGreaterThanOrEqual(2)
    // and nobody stands in the tile under another
    const tiles = new Set(shown.map((n) => `${n.x},${n.y}`))
    for (const n of shown) expect(tiles.has(`${n.x},${n.y + 1}`), n.id).toBe(false)
  })
  it('the leader is astride his when the fade comes up, and gets off it as the line says so', () => {
    const steps = SCRIPTS['c4.night']!
    const at = (pred: (s: Step) => boolean) => steps.findIndex(pred)
    const lit = at((s) => 'fade' in s && s.fade === 'in' && steps.slice(0, steps.indexOf(s)).some((b) => 'set' in b && b.set === 'c4.lights'))
    const off = at((s) => 'walk' in s && s.walk === 'leader')
    const line = at((s) => 'narrate' in s && s.narrate.startsWith('Their leader gets off his bike'))
    expect(lit).toBeGreaterThan(-1)
    expect(off).toBeGreaterThan(lit)
    expect(line).toBe(off + 1)
    expect(steps[off]).toMatchObject({ together: true })
    expect(steps[line + 2]).toEqual({ face: 'leader', dir: 'up' })
    const leader = MAPS['lowfield.yard']!.npcs.find((n) => n.id === 'leader')!
    const under = decor('lowfield.yard', flags).filter((d) => d.x === leader.x && d.y === leader.y).map((d) => d.who).sort()
    expect(under).toEqual(['bike.rider', 'bike.rider.near'])
  })
})

describe('Bracken after the loop', () => {
  it('pads into the barn after Barnaby and lies by his bench, and is back in the yard in the morning', () => {
    const steps = SCRIPTS['c1.loop.done']!
    const him = steps.findIndex((s) => 'walk' in s && s.walk === 'barnaby.home')
    const her = steps.findIndex((s) => 'walk' in s && s.walk === 'bracken')
    expect(her).toBe(him + 1)
    expect(steps[her]).toMatchObject({ to: [[6, 5], [5, 5]], off: true })
    expect(steps[her + 1]).toEqual({ set: 'c1.bracken.barn' })
    const evening = ['c1.home', 'c1.loop', 'c1.bracken.barn']
    expect(ids('lowfield.yard', evening)).not.toContain('bracken')
    expect(ids('lowfield.barn', evening)).toEqual(expect.arrayContaining(['barnaby.loop', 'bracken.bench']))
    expect(SCRIPTS['c2.open']).toContainEqual({ unset: 'c1.bracken.barn' })
    expect(ids('lowfield.yard', ['c1.home', 'c1.loop'])).toContain('bracken')
  })
})
