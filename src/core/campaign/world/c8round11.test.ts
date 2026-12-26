// Chapter 8's eleventh playtest, held: the lurcher's own line at the raid, the crab met at the raid not found again
// after it, the Pan's east line only on the way east with the edge itself saying it, Wren stood in her cap till her own
// line, the salt crab's fight named apart from its place, the heath's opening pan short of cutting Loin off, and a
// narrated line framed for whoever it names or speaks next.
import { describe, expect, it } from 'vitest'
import { call, MAPS, namedFirst, next, npcsShown, sayerSoon, SCRIPTS, start, type Run } from './index'
import { FIGHTS } from '../fights'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c2-hester.done', 'c3', 'c3.letter', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const C7_DONE = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.choice', 'gristle', 'c5.done', 'c6', 'c6-kidlet.won', 'c6-agathe.won', 'c6.done', 'c6.choice', 'c7', 'c7.in', 'c7-ambush.won', 'c7-hootlet.won', 'c7-sable.won', 'c7.choice', 'c7.done', 'moth']
const PAN = [...C7_DONE, 'c8', 'c8-heath.won', 'c8.chase.ridden', 'c8.isolde', 'c8.isolde.morning', 'c8.form', 'c8.drills', 'fury.named', 'c8.pan', 'night', 'c8.ivo.1', 'c8.bracket.ridden', 'c8.bracket']
const RAID = [...PAN, 'c8-twins.won', 'c8-twins.done', 'squall']

/** Every narrated or said line of a script and what it runs, to its end or first choice; the flags it leaves too. */
const play = (script: string, flags: readonly string[]): { lines: string[]; flags: Set<string> } => {
  const lines: string[] = []
  let run: Run = start(SCRIPTS[script]!, new Set(flags))
  for (let i = 0; i < 600; i++) {
    const o = next(run); run = o.run
    if (o.beat.kind === 'done' || o.beat.kind === 'choice') break
    if (o.beat.kind === 'run') run = call(run, SCRIPTS[o.beat.script]!)
    if (o.beat.kind === 'narrate' || o.beat.kind === 'say') lines.push(o.beat.text)
  }
  return { lines, flags: new Set(run.flags) }
}

describe('p1-1: the lurcher at the raid has a line of its own', () => {
  const WAIT = 'much better at waiting than its owner'
  it('not the waiting joke, nor "to be tied too" again', () => {
    const line = play('c8.lurcher.held', RAID).lines.join(' ')
    expect(line).not.toContain(WAIT)
    expect(line).not.toContain('to be tied too')
    expect(line).toContain('the only one of the pair not talking')
  })
  it('the Pan\u2019s and the cart\u2019s keep it, the cart\u2019s payoff with it', () => {
    expect(play('c8.lurcher', PAN).lines.join(' ')).toContain(WAIT)
    expect(play('c8.lurcher.cart', [...RAID, 'c8.done']).lines.join(' ')).toContain('It\u2019s had practice now')
  })
})

describe('p1-2: the crab met at the raid isn\u2019t found for the first time after it', () => {
  it('talked to in the raid, it\u2019s met', () => {
    expect(play('c8.crab.raid', [...RAID, 'c8.raid']).flags.has('c8.crab.1')).toBe(true)
  })
  it('after the raid, the short line, never the first meeting', () => {
    const fl = new Set([...RAID, 'c8.raid', 'c8.choice', 'c8.done', 'c8.crab.1'])
    const crab = MAPS['pan.flats']!.npcs.find((n) => n.id === 'crab')!
    const rule = crab.talk.find((t) => !t.when || t.when.every((w) => (w.startsWith('!') ? !fl.has(w.slice(1)) : fl.has(w))))
    expect(rule?.script).toBe('c8.crab.short')
  })
})

describe('p2-3: the Pan\u2019s east line on the way out east only, and the edge says it too', () => {
  const pan = MAPS['pan.flats']!
  it('the line a tile in only fires going east, so walking home west off the edge isn\u2019t sent back', () => {
    for (const y of [7, 8]) {
      const t = (pan.triggers ?? []).find((q) => q.x === 26 && q.y === y && q.script === 'c8.east.later')!
      expect(t.going).toBe('right')
    }
  })
  it('the very edge (27,7) and (27,8) says it once the chapter\u2019s done', () => {
    for (const y of [7, 8]) {
      const t = (pan.triggers ?? []).find((q) => q.x === 27 && q.y === y && q.when?.includes('c8.done'))
      expect(t?.script).toBe('c8.east.edge')
      // (Chapter 9) it goes on to Bridgewater now
      expect(play('c8.east.edge', [...RAID, 'c8.done']).flags.has('c9')).toBe(true)
    }
  })
})

describe('p3-3: Wren stands in her cap till her own line says she\u2019s sat down', () => {
  const pan = MAPS['pan.flats']!
  const raid = SCRIPTS['c8.raid']!
  it('in the raid\u2019s first lines she\u2019s the one in the cap, never the one sat down', () => {
    const fl = new Set([...RAID, 'c8.raid', 'c8.raid.up'])
    const here = npcsShown(pan, fl).map((n) => [n.id, n.who])
    expect(here).toContainEqual(['wren.up', 'wren.cap'])
    expect(here.map(([id]) => id)).not.toContain('wren.raid')
  })
  it('she sits on the line that says so, and the scene ends with her sat (an old save, with no stood flag, has her sat)', () => {
    const at = raid.findIndex((s) => 'narrate' in s && s.narrate.startsWith('Wren has sat down'))
    const before = raid.slice(0, at)
    expect(before.some((s) => 'look' in s && s.look === 'wren.up' && s.as === 'wren.sat')).toBe(true)
    // no sitting look before the Wardens are in and Ivo's had his say
    const firstLook = raid.findIndex((s) => 'look' in s && (s.as === 'wren.sat'))
    expect(firstLook).toBeGreaterThan(raid.findIndex((s) => 'say' in s && s.say === 'ivo'))
    const end = play('c8.raid', RAID).flags
    expect(end.has('c8.raid.up')).toBe(false)
    expect(npcsShown(pan, end).map((n) => n.id)).toContain('wren.raid')
  })
  it('walked to her sitting spot clear of the Wardens\u2019 way, where the map sits her', () => {
    const walk = raid.find((s) => 'walk' in s && s.walk === 'wren.up') as { path: readonly string[] }
    const up = pan.npcs.find((n) => n.id === 'wren.up')!, sat = pan.npcs.find((n) => n.id === 'wren.raid')!
    let [x, y] = [up.x, up.y]
    for (const d of walk.path) { x += d === 'right' ? 1 : d === 'left' ? -1 : 0; y += d === 'down' ? 1 : d === 'up' ? -1 : 0 }
    expect([x, y]).toEqual([sat.x, sat.y])
  })
})

describe('p3-5: the heath\u2019s opening pan stops short of the toll-rider, with Loin whole', () => {
  it('the camera on a tile west of the toll-rider for "And Family riders"', () => {
    const open = SCRIPTS['c8.open']!
    const i = open.findIndex((s) => 'narrate' in s && s.narrate.startsWith('And Family riders'))
    const cam = open.slice(0, i).reverse().find((s) => 'camera' in s) as { camera: string }
    const rider = MAPS['heath.road']!.npcs.find((n) => n.id === 'heath.rider')!
    const m = /^([\d.]+),([\d.]+)$/.exec(cam.camera)!
    expect(Number(m[1])).toBeLessThan(rider.x)
  })
})

describe('p3-6: the salt crab\u2019s fight is named as the other fights are, apart from its place', () => {
  it('"The salt crab"', () => {
    const f = FIGHTS.find((q) => q.id === 'c8-crab')!
    expect(f.name).toBe('The salt crab')
    expect(f.name.toUpperCase()).not.toContain('PAN CRAB')
  })
})

describe('p3-1: a narrated line framed for whoever it names, else whoever speaks next in the stretch', () => {
  const people = [{ id: 'ivo', name: 'Ivo' }, { id: 'wren.cap', name: 'Wren' }]
  it('"Ivo is delighted" is Ivo\u2019s; "Wren doesn\u2019t look at him" is Wren\u2019s', () => {
    expect(namedFirst('Ivo is delighted. He\u2019s never seen anybody win so badly, three times.', people)).toBe('ivo')
    expect(namedFirst('Wren doesn\u2019t look at him. He can feel her not looking.', people)).toBe('wren.cap')
    expect(namedFirst('Ivo\u2019s lurcher sits beside Ivo.', people)).toBe('ivo')
    expect(namedFirst('He went at every easy minute between like it was a drag.', people)).toBeNull()
    expect(namedFirst('Ivory gulls.', people)).toBeNull()
  })
  it('past other narrations to the next say ("He went at every easy minute" before Ivo\u2019s "A final!")', () => {
    const run = start([{ narrate: 'One.' }, { narrate: 'Two.' }, { narrate: 'Three.' }, { say: 'ivo', text: 'Four.' }], new Set())
    expect(sayerSoon(next(run).run, SCRIPTS)).toBe('ivo')
  })
  it('never past a choice or a fade to someone a scene away', () => {
    const run = start([{ narrate: 'One.' }, { fade: 'out' }, { say: 'ivo', text: 'Two.' }], new Set())
    expect(sayerSoon(next(run).run, SCRIPTS)).toBeNull()
  })
  it('the bracket\u2019s debrief, ridden with the easy minutes hard: every line up to "A final!" looks ahead to Ivo', () => {
    let run: Run = start(SCRIPTS['c8.bracket.done'] ?? SCRIPTS['c8.bracket.after'] ?? [], new Set([...PAN, 'c8.bracket.won', 'c8.bracket.over', 'c8.bracket.sat', 'c8.bracket.sat.1']))
    const seen: string[] = []
    for (let i = 0; i < 300; i++) {
      const o = next(run); run = o.run
      if (o.beat.kind === 'run') { const sc = SCRIPTS[o.beat.script]; if (sc) run = call(run, sc); continue }
      if (o.beat.kind === 'narrate' && /^Ivo is delighted|^He went at every easy minute/.test(o.beat.text)) seen.push(sayerSoon(run, SCRIPTS) ?? 'none')
      if (o.beat.kind === 'done' || o.beat.kind === 'choice' || (o.beat.kind === 'say' && o.beat.text.startsWith('A final'))) break
    }
    expect(seen.length).toBeGreaterThanOrEqual(2)
    for (const s of seen) expect(s).toBe('ivo')
  })
})
