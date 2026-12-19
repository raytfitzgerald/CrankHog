// The sixth playtest's fixes, held: standing a little further apart up and down, wide things taking their sides,
// people walking off in a scene, the night's end as its own checkpoint, the Fair spelt as a name, and the second talks.
import { describe, expect, it } from 'vitest'
import { apart, covers, holds, isCheckpoint, MAPS, next, NUDGE_UP_DOWN, RIDES, SCRIPTS, start, type Step } from './index'

const text = (id: string): string => JSON.stringify(SCRIPTS[id] ?? [])

describe('standing apart up and down', () => {
  it('someone straight above stands higher, and Loin lower', () => {
    // a crowd either side, so nobody can step sideways
    const r = apart({ x: 5, y: 5 }, [{ x: 5, y: 4 }, { x: 4, y: 5, fixed: true }, { x: 6, y: 5, fixed: true }, { x: 4, y: 4, fixed: true }, { x: 6, y: 4, fixed: true }])
    expect(r.me).toBe(0)
    expect(r.dys[0]).toBe(-NUDGE_UP_DOWN)
    expect(r.meDy).toBe(NUDGE_UP_DOWN)
  })
  it('half as much when they stepped aside anyway', () => {
    const r = apart({ x: 5, y: 5 }, [{ x: 5, y: 6 }])
    expect(r.dys[0]).toBe(NUDGE_UP_DOWN / 2)
    expect(r.meDy).toBe(-NUDGE_UP_DOWN / 2)
  })
  it('a prop above never moves, and graves and sleepers are left alone', () => {
    const r = apart({ x: 5, y: 5 }, [{ x: 5, y: 4, fixed: true }, { x: 5, y: 6, low: true }])
    expect(r.dys).toEqual([0, 0])
    expect(r.meDy).toBeGreaterThan(0)
    expect(Math.abs(r.meDy)).toBeLessThanOrEqual(NUDGE_UP_DOWN * 2)
  })
})

describe('wide things', () => {
  it('the tricycle and the riders\u2019 bikes take the tiles either side', () => {
    expect(covers({ who: 'trike', x: 21, y: 6 }, 20, 6)).toBe(true)
    expect(covers({ who: 'trike', x: 21, y: 6 }, 22, 6)).toBe(true)
    expect(covers({ who: 'trike', x: 21, y: 6 }, 21, 7)).toBe(false)
    expect(covers({ who: 'bike.rider', x: 9, y: 11 }, 10, 11)).toBe(true)
    expect(covers({ who: 'chair', x: 11, y: 8 }, 12, 8)).toBe(false)
  })
  it('on Fair day the trike has room to be walked round, and Coyle clear of the door', () => {
    const flags = new Set(['c2', 'c3', 'c3.letter', 'pip'])
    const green = MAPS['lowfield.green']!
    const trike = (green.decor ?? []).find((d) => d.who === 'trike' && holds(flags, d.when ?? []))!
    const coyle = (green.npcs ?? []).find((n) => n.id === 'coyle.fair')!
    expect(covers(trike, coyle.x, coyle.y)).toBe(false)
    expect(Math.abs(coyle.x - trike.x) > 2 || Math.abs(coyle.y - trike.y) > 1).toBe(true)
  })
  it('the trike in bits and its pram wheel each have a tile and a word on the lane', () => {
    const lane = MAPS['lowfield.lane']!
    const flags = new Set(['c3', 'c3-fair.done'])
    const bits = (lane.decor ?? []).find((d) => d.who === 'trike.bits' && holds(flags, d.when ?? []))!
    const wheel = (lane.decor ?? []).find((d) => d.who === 'pramwheel' && holds(flags, d.when ?? []))!
    expect(bits).toBeDefined()
    expect(wheel).toBeDefined()
    expect(covers(bits, wheel.x, wheel.y)).toBe(false)
    const said = (x: number, y: number) => (lane.things ?? []).filter((t) => t.x === x && t.y === y).flatMap((t) => t.talk).find((r) => holds(flags, r.when ?? []))?.script
    expect(said(wheel.x, wheel.y)).toBe('c3.pramwheel')
    expect(said(bits.x, bits.y)).toBeDefined()
    expect(wheel.block).toBe(true)
    // Coyle at home doesn't close off the corner the wheel is looked at from
    const coyle = (lane.npcs ?? []).find((n) => n.id === 'coyle.loft4')!
    expect(coyle.x === wheel.x - 2 && coyle.y === wheel.y).toBe(false)
  })
  it('the sheet over the grave is walked round, not through', () => {
    const sheet = (MAPS['lowfield.yard']!.decor ?? []).find((d) => d.who === 'sheet')
    expect(sheet?.block).toBe(true)
  })
})

describe('people walk off', () => {
  it('a walk beat and a look beat come out as beats', () => {
    let r = start([{ look: 'collector', as: 'collector.bare' }, { walk: 'collector', path: ['down', 'down'] }] as Step[], new Set())
    let o = next(r)
    expect(o.beat).toEqual({ kind: 'look', who: 'collector', as: 'collector.bare' })
    r = o.run
    o = next(r)
    expect(o.beat).toEqual({ kind: 'walk', who: 'collector', path: ['down', 'down'] })
  })
  it('Barnaby walks out to the barn, the collector bareheaded down the lane, Marjoram carries Hester in', () => {
    expect(text('c1.marjoram')).toContain('"walk":"barnaby"')
    expect(text('c2.lane.done')).toContain('"as":"collector.bare"')
    expect(text('c2.lane.done')).toContain('"walk":"collector"')
    expect(text('c4.night')).toContain('"walk":"marjoram.mid"')
    expect(text('c4.night')).toContain('"set":"c4.hester.in"')
  })
  it('Hester sleeps on her own tile, and Marjoram comes back to Tusker after', () => {
    const yard = MAPS['lowfield.yard']!
    const asleep = (yard.npcs ?? []).find((n) => n.id === 'hester.asleep')!
    const barnaby = (yard.npcs ?? []).find((n) => n.id === 'barnaby.mid')!
    expect(asleep.x !== barnaby.x || asleep.y !== barnaby.y).toBe(true)
    expect(asleep.when).toContain('!c4.hester.in')
    expect((yard.npcs ?? []).find((n) => n.id === 'marjoram.night')?.when).toContain('c4.hester.in')
  })
  it('the riders right of the leader stand a tile apart', () => {
    const riders = (MAPS['lowfield.yard']!.npcs ?? []).filter((n) => n.who === 'rider')
    for (const a of riders) for (const b of riders) if (a !== b && a.y === 11 && b.y === 11) expect(Math.abs(a.x - b.x), `${a.id} ${b.id}`).toBeGreaterThan(1)
  })
})

describe('the night and the morning', () => {
  it('the night\u2019s end is a checkpoint of its own, on the branded face', () => {
    const end = SCRIPTS['c4.night.end']!
    expect(isCheckpoint(end)).toBe(true)
    // through the night's own checkpoints (round 7)
    expect(text('c4.night')).toContain('"run":"c4.night.hours"')
    expect(text('c4.night.barnaby')).toContain('"run":"c4.night.end"')
  })
  it('the long line near dawn is two sentences', () => {
    expect(text('c4.night')).not.toMatch(/never gets up again, and fights/)
  })
  it('the tenth day sets its flag before the line, so it plays once', () => {
    const s = text('c4.bike.ny')
    if (s.includes('c4.ny.3')) expect(s.indexOf('"set":"c4.ny.3"')).toBeLessThan(s.indexOf('"run":"c4.bike.ny.2"'))
  })
})

describe('the Fair', () => {
  it('is spelt as a name wherever it\u2019s said', () => {
    for (const [id, steps] of Object.entries(SCRIPTS)) {
      const said = (steps as readonly Step[]).flatMap((s) => ('text' in s && typeof s.text === 'string' ? [s.text] : 'narrate' in s && typeof s.narrate === 'string' ? [s.narrate] : []))
      for (const t of said) expect(t, id).not.toMatch(/\bthe fair\b|\bfair day\b|\bfair supper\b/)
    }
  })
  it('has its prize-giving at Mags\u2019s stall, with the cheese handed over', () => {
    const green = MAPS['lowfield.green']!
    expect((green.npcs ?? []).some((n) => n.id === 'barnaby.prize')).toBe(true)
    expect((green.decor ?? []).some((d) => d.held && (d.when ?? []).includes('c3.prize.given'))).toBe(true)
    expect(text('c3-fair.after')).toContain('"set":"c3.prize"')
    expect(text('c3-fair.after')).toContain('"unset":"c3.prize"')
  })
  it('the village has a word for Fair day, and another the second time', () => {
    for (const who of ['dot', 'bess', 'ottery', 'tam', 'nettle']) {
      expect(SCRIPTS[`c3.${who}.fair`], who).toBeDefined()
      expect(SCRIPTS[`c3.${who}.fair.twice`], who).toBeDefined()
    }
  })
})

describe('rides', () => {
  it('a goodbye clears once it\u2019s passed', () => {
    const line = Object.values(RIDES).flatMap((r) => r.lines).find((l) => l.text === '...Bye, Coyle.')!
    expect(line.until).toBeGreaterThan(line.at)
  })
  it('riding the Fair easy draws a word from Pell and from Tusker', () => {
    expect(JSON.stringify(RIDES['c3.start']!.lines)).toContain('MY YEAR')
    expect(JSON.stringify(RIDES['c3.hill']!.lines)).toContain('sat down in it')
  })
})
