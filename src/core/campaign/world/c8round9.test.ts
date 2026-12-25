// Chapter 8's ninth playtest, held (the sideways phone's layout is in features/pokehog/phone-room.test.ts): the chase
// told as kept up to the end only where it was, rides over the band the whole way told as one bill, a lead-in to the
// fury after drills ridden too easy, the raid's horns said once, Fenn's rematch line for a rider who kept going into
// the fans, the lamp moth's look once, and the raid's walk in clear of the parked bikes and Wren.
import { describe, expect, it } from 'vitest'
import { answer, call, lineAhead, MAPS, next, SCRIPTS, start, type Run } from './index'
import { keptUp, RIDES } from './rides'
import type { Step } from '../../world/types'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c2-hester.done', 'c3', 'c3.letter', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const C7_DONE = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.choice', 'gristle', 'c5.done', 'c6', 'c6-kidlet.won', 'c6-agathe.won', 'c6.done', 'c6.choice', 'c7', 'c7.in', 'c7-ambush.won', 'c7-hootlet.won', 'c7-sable.won', 'c7.choice', 'c7.done', 'moth']
const CAMP = [...C7_DONE, 'c8', 'c8-heath.won', 'c8.chase.ridden', 'c8.isolde', 'c8.isolde.morning']
const C8_PAN = [...CAMP, 'c8.form', 'c8.drills', 'fury.named', 'c8.pan', 'night']

const said = (script: string, flags: Set<string>, picks: readonly number[] = [0]): string[] => {
  const out: string[] = []
  let run: Run = start(SCRIPTS[script]!, flags)
  let n = 0
  for (let i = 0; i < 600; i++) {
    const o = next(run); run = o.run
    if (o.beat.kind === 'done') break
    if (o.beat.kind === 'choice') { if (n >= picks.length) break; run = answer(run, picks[n++] ?? 0) }
    if (o.beat.kind === 'run') run = call(run, SCRIPTS[o.beat.script]!)
    if (o.beat.kind === 'narrate' || o.beat.kind === 'say') out.push(o.beat.text)
  }
  return out
}
const words = (script: string, fl: readonly string[]) => said(script, new Set(fl), []).join(' ')
const KEPT = 'kept there, the whole heath of it'
const HOLE = 'all of it out in the first minutes, and the hole after it'

describe('p1-1: the chase kept up to the end, or out hard and faded', () => {
  const CHASE = RIDES['c8.chase']!
  const secs = 20 * 60
  it('the chase leaves its kept flag', () => expect(CHASE.keptFlag).toBe('c8.chase.kept'))
  it('flat out to the end is kept; a sprint then 70 %, or pedalling stopped, is not', () => {
    expect(keptUp(Array(secs).fill(1.3), CHASE)).toBe(true)
    expect(keptUp([...Array(180).fill(1.5), ...Array(secs - 180).fill(0.7)], CHASE)).toBe(false)
    expect(keptUp([...Array(180).fill(1.5), ...Array(secs - 180).fill(0)], CHASE)).toBe(false)
    // held over the line most of the way but a stretch sat up near the end: under the band, not kept
    expect(keptUp([...Array(secs - 120).fill(1.3), ...Array(120).fill(0.1)], CHASE)).toBe(false)
  })
  it('clean drills after a faded chase: the hole, never "kept there"', () => {
    const w = words('c8.drills.done', [...CAMP, 'c8.form', 'c8.drills.ridden', 'c8.drills.held', 'c8.chase.all'])
    expect(w).toContain(HOLE)
    expect(w).not.toContain(KEPT)
  })
  it('drills ridden too easy after a faded chase: the same', () => {
    const w = words('c8.drills.done', [...CAMP, 'c8.form', 'c8.drills.ridden', 'c8.drills.under', 'c8.chase.all', 'c8.chase.behind.all'])
    expect(w).toContain(HOLE)
    expect(w).not.toContain(KEPT)
  })
  it('kept up to the end: "kept there", both ways', () => {
    for (const d of ['c8.drills.held', 'c8.drills.under']) expect(words('c8.drills.done', [...CAMP, 'c8.form', 'c8.drills.ridden', d, 'c8.chase.all', 'c8.chase.kept'])).toContain(KEPT)
  })
})

describe('p1-2: over the band the whole way, told as one bill', () => {
  it('the drills ridden over throughout: no "here, and here", and the book says the whole way', () => {
    const fl = [...CAMP, 'c8.form', 'c8.drills.ridden', 'c8.drills.over', 'c8.drills.ahead', 'c8.drills.ahead.all']
    const w = words('c8.drills.done', fl)
    expect(w).toContain('Over from the first minute')
    expect(w).not.toContain('Here. And here')
    expect(w).not.toContain('Every surge')
    const book = words('c8.table', [...fl, 'c8.drills'])
    expect(book).toContain('The drills: over, the whole way.')
    expect(book).not.toContain('too many to count')
  })
  it('the line ridden over throughout and the drills clean: the morning as one bill, and the book', () => {
    const fl = [...CAMP, 'c8.form', 'c8.form.over', 'c8.form.ahead', 'c8.form.ahead.all', 'c8.drills.ridden', 'c8.drills.held']
    const w = words('c8.drills.done', fl)
    expect(w).toContain('Over, the whole way')
    expect(w).not.toContain('Here, and here')
    expect(w).not.toContain('every time he went over in the line')
    const book = words('c8.table', [...fl, 'c8.drills'])
    expect(book).toContain('The line: over, every pull and every turn sat in.')
    expect(book).not.toContain('surges, too many to count')
  })
  it('surges again and again still get "here, and here"', () => {
    expect(words('c8.drills.done', [...CAMP, 'c8.form', 'c8.drills.ridden', 'c8.drills.ahead', 'c8.drills.ahead.often'])).toContain('Here. And here. And here.')
  })
})

describe('p1-3: a lead-in to the fury after drills ridden too easy and an even chase', () => {
  it('a number for what he didn\u2019t spend, before "That\u2019s your fury"', () => {
    const out = said('c8.drills.done', new Set([...CAMP, 'c8.chase.even', 'c8.form', 'c8.drills.ridden', 'c8.drills.under', 'c8.drills.behind.all']), [])
    const fury = out.findIndex((l) => l.startsWith('That\u2019s your fury'))
    expect(out[fury - 1]).toContain('So does what you don\u2019t')
  })
  it('only there: after a surge the fury follows the surge', () => {
    expect(words('c8.drills.done', [...CAMP, 'c8.form', 'c8.drills.ridden', 'c8.drills.ahead', 'c8.drills.ahead.once'])).not.toContain('So does what you don\u2019t')
  })
})

describe('p1-4: the horns over the salt said once', () => {
  it('the raid opens on its own words', () => {
    const raid = said('c8.raid', new Set([...C8_PAN, 'c8.bracket', 'c8-twins.won', 'squall']), [])
    expect(raid[0]).toMatch(/^Horns, closer\./)
    expect(raid[0]).not.toContain('over the salt from the west')
    expect((raid[0] ?? '').toLowerCase()).not.toContain('from the west')
  })
})

describe('p2-2: Fenn\u2019s rematch line after keeping going into the fans', () => {
  const base = [...C8_PAN, 'c8.ivo.1', 'c8.bracket', 'c8-twins.lost']
  it('kept going into them alone: the other heats', () => {
    const w = words('c8.fenn.again', [...base, 'c8-twins.fans.kept'])
    expect(w).toContain('Do something when they\u2019re off this time')
    expect(w).not.toContain('Keep going when the fans come on')
  })
  it('otherwise, or kept and sprinted too: keep going into the fans', () => {
    expect(words('c8.fenn.again', base)).toContain('Keep going when the fans come on this time')
    expect(words('c8.fenn.again', [...base, 'c8-twins.fans.kept', 'c8-twins.fans.sprinted'])).toContain('Keep going when the fans come on this time')
  })
})

describe('the lamp moth\u2019s look, once', () => {
  const lamp = (flags: Set<string>): { text: string; flags: Set<string> } => {
    let run: Run = start(SCRIPTS['c8.lamp']!, flags)
    const out: string[] = []
    for (let i = 0; i < 50; i++) {
      const o = next(run); run = o.run
      if (o.beat.kind === 'done') break
      if (o.beat.kind === 'narrate' || o.beat.kind === 'say') out.push(o.beat.text)
    }
    return { text: out.join(' '), flags: new Set(run.flags) }
  }
  it('the first lamp has it, the next only the lamp', () => {
    const first = lamp(new Set(C8_PAN))
    expect(first.text).toContain('The lamp moth climbs up')
    expect(first.flags.has('c8.lamp.moth')).toBe(true)
    const again = lamp(first.flags)
    expect(again.text).not.toContain('The lamp moth')
    expect(again.text).toContain('Moths round it')
  })
})

describe('p3-2: the raid\u2019s walk in clear of the parked bikes, Wren and the crab', () => {
  const pan = MAPS['pan.flats']!
  const raid = SCRIPTS['c8.raid'] ?? []
  const comeAt = (id: string) => (raid.find((s): s is Extract<Step, { come: string }> => 'come' in s && s.come === id) as unknown as { at: [number, number] }).at
  const walk = (id: string) => (raid.find((s): s is Extract<Step, { walk: string }> => 'walk' in s && s.walk === id && 'path' in s) as { path: readonly string[] }).path
  const tiles = (from: [number, number], path: readonly string[]) => path.reduce<[number, number][]>((t, d) => {
    const [x, y] = t[t.length - 1]!
    return [...t, [x + (d === 'right' ? 1 : d === 'left' ? -1 : 0), y + (d === 'down' ? 1 : d === 'up' ? -1 : 0)]]
  }, [from])
  const bikes = (pan.decor ?? []).filter((d) => d.who === 'bike.warden').map((d) => [d.x, d.y] as const)
  const wren = pan.npcs.find((n) => n.id === 'wren.raid')!
  const crab = pan.npcs.find((n) => n.id === 'crab')!
  for (const id of ['isolde.pan', 'hask.pan', 'warden.pan2']) {
    it(`${id}: never on or just east of a bike (its bars reach a tile east), a tile clear of Wren and the crab, ending where the map stands them`, () => {
      const way = tiles(comeAt(id), walk(id)).slice(1)
      for (const [x, y] of way) {
        for (const [bx, by] of bikes) expect([x, y], `${x},${y} by the bike at ${bx},${by}`).not.toEqual([bx + 1, by])
        for (const [bx, by] of bikes) expect([x, y]).not.toEqual([bx, by])
        expect(Math.max(Math.abs(x - wren.x), Math.abs(y - wren.y)), `${x},${y} by Wren`).toBeGreaterThanOrEqual(2)
        expect(Math.max(Math.abs(x - crab.x), Math.abs(y - crab.y)), `${x},${y} by the crab`).toBeGreaterThanOrEqual(2)
      }
      const npc = pan.npcs.find((n) => n.id === id)!
      expect(way[way.length - 1]).toEqual([npc.x, npc.y])
    })
  }
})

describe('p3-1: a walk between two lines keeps the box\u2019s lift', () => {
  it('lineAhead past walks sees the line after Wren walks off with the crown; plain, it stops at the walk', () => {
    const fl = new Set([...C8_PAN])
    let run: Run = start(SCRIPTS['c8.ivo']!, fl)
    for (let i = 0; i < 100; i++) {
      const o = next(run); run = o.run
      if (o.beat.kind === 'walk') break
      if (o.beat.kind === 'done') throw new Error('no walk')
    }
    expect(lineAhead(run, SCRIPTS, true)).toBe(true)
  })
})
