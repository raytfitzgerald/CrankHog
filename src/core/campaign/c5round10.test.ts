// Chapter 5, after the tenth round of playtests: the loss landings said over where Loin lands (and the camera held
// through their fades), the door guard met again, Gristle kept off people's boots and making way early, the ledger
// heaps off the reading tiles, the night lines finished, Bryn's loaves, and the gutter pears.
import { describe, expect, it } from 'vitest'
import { answer, call, crowds, holds, lineAhead, makeWay, MAPS, next, pick, SCRIPTS, settleWay, start, type Beat, type Run } from './world'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c3', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const TOWN = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.unclipped', 'c5.choice', 'gristle']
const DUSK = [...TOWN, 'c5-counting-house.won', 'c5.fell', 'c5.ledgers', 'dusk']
const STEW = [...DUSK, 'c5.stew']
const MORNING = [...STEW, 'c5.done']
const EM_DASH = /\u2014/

function play(id: string, flags: Iterable<string>, pickIt = 0): { lines: string[]; steps: Beat[] } {
  const lines: string[] = []
  const steps: Beat[] = []
  let run: Run = start(SCRIPTS[id]!, new Set(flags))
  for (let i = 0; i < 300; i++) {
    const r = next(run)
    run = r.run
    const b = r.beat
    if (b.kind === 'done') return { lines, steps }
    steps.push(b)
    if (b.kind === 'say' || b.kind === 'narrate') lines.push(`${b.kind === 'say' ? b.who : ''}:${b.text}`)
    if (b.kind === 'choice') run = answer(run, pickIt)
    if (b.kind === 'run') run = call(run, SCRIPTS[b.script]!)
  }
  throw new Error(`${id} never ends`)
}
const text = (id: string, flags: Iterable<string>) => play(id, flags).lines.join(' ')

/** The run just after the first fade out of a script (what's left to play from there). */
function afterFadeOut(id: string, flags: Iterable<string>): Run {
  let run: Run = start(SCRIPTS[id]!, new Set(flags))
  for (let i = 0; i < 100; i++) {
    const r = next(run)
    run = r.run
    if (r.beat.kind === 'fade' && r.beat.to === 'out') return run
    if (r.beat.kind === 'done') break
  }
  throw new Error(`${id} has no fade out`)
}

describe('a loss is said over where Loin lands', () => {
  const BRAN_LOST = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.lost']
  const GUARD_LOST = [...TOWN, 'c5-counting-house.lost']
  for (const [id, flags, says] of [['c5-brannock.after', BRAN_LOST, /drops Loin/], ['c5-counting-house.after', GUARD_LOST, /into the street/]] as const) {
    it(id, () => {
      const { steps } = play(id, flags)
      const line = steps.findIndex((s) => s.kind === 'narrate' && says.test(s.text))
      const out = steps.findIndex((s) => s.kind === 'fade' && s.to === 'out')
      const warp = steps.findIndex((s) => s.kind === 'warp')
      const into = steps.findIndex((s) => s.kind === 'fade' && s.to === 'in')
      // straight out of the fight to black, then the warp, then in, then the line: no line before he's moved
      expect(out).toBe(0)
      expect(warp).toBeGreaterThan(out)
      expect(into).toBeGreaterThan(warp)
      expect(line).toBeGreaterThan(into)
      // and the camera knows a line is coming as it fades in, so it lands with the box's lift already on
      expect(lineAhead(afterFadeOut(id, flags), SCRIPTS)).toBe(true)
    })
  }
  it('lineAhead looks past fades and warps, and into scripts run on', () => {
    expect(lineAhead(afterFadeOut('c5-brannock.after', [...BRAN_LOST.filter((f) => f !== 'c5-brannock.lost'), 'c5-brannock.won']), SCRIPTS)).toBe(true)
    expect(lineAhead(start([{ fade: 'out' }, { fade: 'in' }], new Set()), SCRIPTS)).toBe(false)
    expect(lineAhead(start([{ fade: 'in' }, { wait: 1 }, { narrate: 'x' }], new Set()), SCRIPTS)).toBe(false)
  })
})

describe('the door guard, met again after a loss', () => {
  const lost = new Set([...TOWN, 'c5-counting-house.lost'])
  const guard = MAPS['bramblecross.town']!.npcs.find((n) => n.id === 'doorguard')!
  it('has a line of his own, and goes straight to the fight', () => {
    const rule = pick(guard.talk, lost)!
    expect(rule.script).toBe('c5.doorguard.again')
    const said = text(rule.script, lost)
    expect(said).not.toMatch(/Family business|Brannock’s lads/)
    expect(play(rule.script, lost).steps.some((s) => s.kind === 'fight' && s.fight === 'c5-counting-house')).toBe(true)
    expect(play(rule.script, lost, 1).steps.some((s) => s.kind === 'fight')).toBe(false)
  })
  it('first met, he still opens with the family business', () => {
    expect(pick(guard.talk, new Set(TOWN))!.script).toBe('c5.doorguard')
  })
})

describe('Gristle keeps off people', () => {
  it('a corner below someone is pressed against them; a corner above is not', () => {
    const hollis = { x: 4, y: 6 }
    expect(crowds(hollis, 5, 7)).toBe(true)
    expect(crowds(hollis, 3, 7)).toBe(true)
    expect(crowds(hollis, 4, 7)).toBe(true)
    expect(crowds(hollis, 5, 6)).toBe(true)
    expect(crowds(hollis, 5, 5)).toBe(false)
    expect(crowds(hollis, 6, 7)).toBe(false)
    expect(crowds(hollis, 4, 8)).toBe(false)
  })
  it('walking along a row, he steps down out of the way, never up behind Loin\'s head', () => {
    const any = () => true
    expect(makeWay({ x: 15, y: 10 }, 'left', any, any)).toEqual({ to: [15, 11], aside: true })
    expect(makeWay({ x: 15, y: 10 }, 'left', (x, y) => y !== 11, any)).toEqual({ to: [15, 9], aside: true })
  })
  it('a clear tile ahead comes before a free one aside pressed against someone', () => {
    const any = () => true
    // (aside up and down both by people; backing off left is clear)
    expect(makeWay({ x: 6, y: 6 }, 'left', any, (x) => x === 5)).toEqual({ to: [5, 6], aside: false })
    expect(makeWay({ x: 6, y: 6 }, 'left', (x) => x === 6, () => false)).toEqual({ to: [6, 7], aside: true })
  })
  it('hemmed in, a longer way round finds a clear place two steps would not', () => {
    // a corridor along row 0, Loin at 0,0 and Gristle at 2,0, people under 2..4 (and so by 1..5's corners): clear only
    // from 5 on, three steps away
    const pass = (x: number, y: number) => y === 0 && x >= 0 && x <= 7
    const people = [{ x: 2, y: 1 }, { x: 3, y: 1 }, { x: 4, y: 1 }]
    const rest = (x: number, y: number) => pass(x, y) && !people.some((p) => crowds(p, x, y))
    const me = { x: 0, y: 0 }
    expect(settleWay({ x: 2, y: 0 }, me, pass, rest, 6)).toBeNull()
    const far = settleWay({ x: 2, y: 0 }, me, pass, rest, 6, 4)!
    expect(far[far.length - 1]).toEqual([5, 0])
  })
})

describe('the counting house heaps', () => {
  const room = MAPS['bramblecross.counting']!
  const heaps = (room.decor ?? []).filter((d) => d.who.startsWith('ledgers.floor') && holds(new Set([...DUSK, 'c5.shelf.halden', 'c5.shelf.pan', 'c5.shelf.sawtooth', 'c5.shelf.valley']), d.when))
  it('are never on a tile Loin reads a shelf from, and nobody stands on the shelves\' own', () => {
    const reading = new Set((room.things ?? []).filter((t) => t.y === 1).map((t) => `${t.x},2`))
    for (const h of heaps) expect(reading.has(`${h.x},${h.y}`), `${h.x},${h.y}`).toBe(false)
    // (round 11: the hour's tossed heaps block too, so every heap does; the shelves' are those a shelf's flag brings)
    for (const h of heaps) expect(h.block).toBe(true)
    const shelfHeaps = heaps.filter((h) => h.when?.some((f) => f.startsWith('c5.shelf.')))
    expect(shelfHeaps).toHaveLength(4)
    for (const h of shelfHeaps) expect(h.y).toBe(3)
    // (never on Fell's stool, the desk, or one another)
    expect(new Set(heaps.map((h) => `${h.x},${h.y}`)).size).toBe(heaps.length)
    for (const h of shelfHeaps) expect(room.legend[room.rows[h.y]![h.x]!]!.walk).toBe(true)
  })
})

describe('the night town and the morning', () => {
  it('Ama and Ned are done shutting up, and Ama never mentions folding what nobody saw her fold', () => {
    expect(text('c5.ama.night', STEW)).not.toMatch(/is putting|she folded/)
    expect(text('c5.ama.night.twice', STEW)).not.toMatch(/drops a shutter/)
    expect(text('c5.ned.night', STEW)).not.toMatch(/is roping/)
    expect(text('c5.ned.night.twice', STEW)).not.toMatch(/ties the last knot/)
    expect(text('c5.ama', [...STEW])).toMatch(/shuttered/)
    expect(text('c5.ama', TOWN)).not.toMatch(/shuttered/)
  })
  it('Bryn hands over one hot loaf, then a second makes two', () => {
    const said = text('c5.bryn', [...MORNING, 'c5.bread.night'])
    expect(said).toContain('this one’s still hot')
    expect(said).not.toContain('these are still hot')
  })
  it('the gutter pears are never straight over the gap between the stalls', () => {
    const town = MAPS['bramblecross.town']!
    for (const d of (town.decor ?? []).filter((x) => x.who === 'pears.gutter')) {
      const below = town.legend[town.rows[d.y + 1]![d.x]!]!
      // (over a stall: nobody stands under them, with them for antlers)
      if (d.y === 12) expect(below.walk, `${d.x},${d.y}`).toBe(false)
    }
  })
  it('no em dashes in anything new', () => {
    for (const id of ['c5.doorguard.again', 'c5.doorguard.go.again', 'c5.ama.night', 'c5.ama.night.twice', 'c5.ned.night', 'c5.ned.night.twice', 'c5-counting-house.after', 'c5-brannock.after']) {
      expect(JSON.stringify(SCRIPTS[id]), id).not.toMatch(EM_DASH)
    }
  })
})
