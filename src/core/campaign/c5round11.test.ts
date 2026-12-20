// Chapter 5, after the eleventh round of playtests: Z is for Gristle when Loin faces him (two tiles straight on, right
// beside him, or a corner off on the side he faces), the hour's tossed ledger heaps block like the shelves' own and the
// room stays open, and the door guard met again after a loss says "Back already?" once, then something shorter, in the present tense.
import { describe, expect, it } from 'vitest'
import { answer, call, covers, gristleFaced, holds, MAPS, next, pick, SCRIPTS, start, type Beat, type Run } from './world'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c3', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const TOWN = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.unclipped', 'c5.choice', 'gristle']
const SEARCHED = [...TOWN, 'c5-counting-house.won', 'c5.fell', 'c5.fell.told', 'c5.shelf.any', 'c5.shelf.halden', 'c5.shelf.pan', 'c5.shelf.sawtooth', 'c5.shelf.valley']
const DUSK = [...SEARCHED, 'c5.ledgers', 'dusk']
const LOST = [...TOWN, 'c5-counting-house.lost']
const EM_DASH = /\u2014/

/** A script played through, first option at every choice (or `pickIt`): its lines, beats and the flags it leaves. */
function play(id: string, flags: Iterable<string>, pickIt = 0): { lines: string[]; steps: Beat[]; flags: Set<string> } {
  const lines: string[] = []
  const steps: Beat[] = []
  let run: Run = start(SCRIPTS[id]!, new Set(flags))
  for (let i = 0; i < 300; i++) {
    const r = next(run)
    run = r.run
    const b = r.beat
    if (b.kind === 'done') return { lines, steps, flags: new Set(run.flags) }
    steps.push(b)
    if (b.kind === 'say' || b.kind === 'narrate') lines.push(`${b.kind === 'say' ? b.who : ''}:${b.text}`)
    if (b.kind === 'choice') run = answer(run, pickIt)
    if (b.kind === 'run') run = call(run, SCRIPTS[b.script]!)
  }
  throw new Error(`${id} never ends`)
}
const text = (id: string, flags: Iterable<string>, pickIt = 0) => play(id, flags, pickIt).lines.join(' ')

describe('talking to Gristle', () => {
  const me = { x: 10, y: 9 }
  it('is facing him straight on, a tile or two off', () => {
    expect(gristleFaced(me, 'left', { x: 9, y: 9 })).toBe(true)
    expect(gristleFaced(me, 'left', { x: 8, y: 9 })).toBe(true)
    expect(gristleFaced(me, 'down', { x: 10, y: 11 })).toBe(true)
    expect(gristleFaced(me, 'up', { x: 10, y: 7 })).toBe(true)
    expect(gristleFaced(me, 'left', { x: 7, y: 9 })).toBe(false)
  })
  it('or right beside him, or a corner off on the side Loin faces, but never behind him', () => {
    expect(gristleFaced(me, 'left', { x: 10, y: 10 })).toBe(true)
    expect(gristleFaced(me, 'up', { x: 11, y: 9 })).toBe(true)
    expect(gristleFaced(me, 'left', { x: 10, y: 11 })).toBe(false)
    expect(gristleFaced(me, 'left', { x: 9, y: 10 })).toBe(true)
    expect(gristleFaced(me, 'down', { x: 9, y: 10 })).toBe(true)
    expect(gristleFaced(me, 'right', { x: 9, y: 10 })).toBe(false)
    expect(gristleFaced(me, 'up', { x: 9, y: 10 })).toBe(false)
    expect(gristleFaced(me, 'right', { x: 8, y: 9 })).toBe(false)
    expect(gristleFaced(me, 'left', { x: 8, y: 10 })).toBe(false)
  })
})

describe('the counting house after the hour', () => {
  const room = MAPS['bramblecross.counting']!
  const flags = new Set(DUSK)
  const blocks = (room.decor ?? []).filter((d) => d.block && holds(flags, d.when))
  const fell = room.npcs.find((n) => n.id === 'fell')!
  const open = (x: number, y: number) => {
    const ch = room.rows[y]?.[x]
    return !!ch && !!room.legend[ch]?.walk && !blocks.some((d) => covers(d, x, y)) && !(x === fell.x && y === fell.y)
  }
  it('has every heap of ledgers in the way, so nobody stands in the books', () => {
    const heaps = (room.decor ?? []).filter((d) => d.who.startsWith('ledgers.floor') && holds(flags, d.when))
    expect(heaps).toHaveLength(9)
    for (const h of heaps) expect(h.block, `${h.x},${h.y}`).toBe(true)
  })
  it('stays open: every shelf read from its row, the door and where Loin comes in all reached from one another', () => {
    const seen = new Set<string>(['7,6'])
    const todo: [number, number][] = [[7, 6]]
    while (todo.length) {
      const [x, y] = todo.pop()!
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
        const k = `${nx},${ny}`
        if (!seen.has(k) && open(nx, ny)) { seen.add(k); todo.push([nx, ny]) }
      }
    }
    for (const t of (room.things ?? []).filter((th) => th.y === 1)) expect(seen.has(`${t.x},2`), `reading ${t.x},2`).toBe(true)
    for (const w of room.warps) expect(seen.has(`${w.x},${w.y}`)).toBe(true)
    // (and where the desk, the strongbox and the cabinet are read from)
    for (const [x, y] of [[6, 5], [2, 6], [13, 3], [13, 4]] as const) expect(seen.has(`${x},${y}`), `${x},${y}`).toBe(true)
  })
  it('never drops a heap where Loin can be standing as the hour starts (he reads the last shelf from its row)', () => {
    const tossed = (room.decor ?? []).filter((d) => d.who.startsWith('ledgers.floor') && d.when?.includes('c5.ledgers'))
    for (const h of tossed) expect(h.y).not.toBe(2)
  })
})

describe('the door guard after a loss', () => {
  const guard = MAPS['bramblecross.town']!.npcs.find((n) => n.id === 'doorguard')!
  it('throws Loin into the street in the present tense, after the fade, and forgets he said "Back already?"', () => {
    const lost = play('c5-counting-house.after', [...LOST, 'c5.doorguard.back'])
    const said = lost.lines.join(' ')
    expect(said).toMatch(/takes Loin .* throws him into the street/)
    expect(said).not.toMatch(/\btook\b|\bthrew\b/)
    const fadeIn = lost.steps.findIndex((b) => b.kind === 'fade' && b.to === 'in')
    const line = lost.steps.findIndex((b) => b.kind === 'narrate' && /into the street/.test(b.text))
    expect(fadeIn).toBeGreaterThan(-1)
    expect(line).toBeGreaterThan(fadeIn)
    expect(lost.flags.has('c5.doorguard.back')).toBe(false)
  })
  it('says "Back already?" once a loss, then "You again." when Loin comes back, and "Still here?" asked again where he stands', () => {
    expect(pick(guard.talk, new Set(LOST))!.script).toBe('c5.doorguard.again')
    const first = play('c5.doorguard.again', LOST, 1)
    expect(first.lines.join(' ')).toMatch(/Back already\?/)
    expect(first.flags.has('c5.doorguard.back')).toBe(true)
    const back = text('c5.doorguard.again', first.flags, 1)
    expect(back).not.toMatch(/Back already/)
    expect(back).toMatch(/You again\./)
    // (and the arms joke only the once)
    expect(back).not.toMatch(/arms/)
    const still = text('c5.doorguard.again.twice', first.flags, 1)
    expect(still).toMatch(/Still here\?/)
    expect(still).not.toMatch(/Back already|folds his arms again/)
  })
  it('goes again from every one of them, by the same checkpointed fight', () => {
    for (const id of ['c5.doorguard.again', 'c5.doorguard.again.twice']) {
      for (const f of [LOST, [...LOST, 'c5.doorguard.back']]) {
        expect(play(id, f, 0).steps.some((s) => s.kind === 'fight' && s.fight === 'c5-counting-house'), id).toBe(true)
      }
    }
  })
  it('counts walking off down the street and back as a new visit', () => {
    expect(guard.newVisitAfter).toBeGreaterThan(1)
  })
  it('has no em dashes in the new lines', () => {
    for (const id of ['c5.doorguard.again', 'c5.doorguard.again.twice', 'c5-counting-house.after']) {
      for (const f of [LOST, [...LOST, 'c5.doorguard.back']]) for (const k of [0, 1]) expect(text(id, f, k)).not.toMatch(EM_DASH)
    }
  })
})
