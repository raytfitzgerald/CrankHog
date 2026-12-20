// Chapter 5, after the ninth round of playtests: Gristle's second lines, Bryn and Ama at night, losing a fight puts
// Loin where its line says, the town shut up after the stew, and the rules Gristle and Pip move by (companion.ts).
import { describe, expect, it } from 'vitest'
import { answer, call, companionNow, holds, makeWay, MAPS, next, pick, pickSeat, SCRIPTS, settleWay, start, type Beat, type Run, type Seat } from './world'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c3', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const TOWN = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.unclipped', 'c5.choice', 'gristle']
const DUSK = [...TOWN, 'c5-counting-house.won', 'c5.fell', 'c5.ledgers', 'dusk']
const STEW = [...DUSK, 'c5.stew']
const MORNING = [...STEW, 'c5.done']
const EM_DASH = /\u2014/

/** What a script says, first option at every choice, and the flags it leaves. */
function play(id: string, flags: Iterable<string>): { lines: string[]; flags: Set<string>; steps: Beat[] } {
  const lines: string[] = []
  const steps: Beat[] = []
  let run: Run = start(SCRIPTS[id]!, new Set(flags))
  for (let i = 0; i < 300; i++) {
    const r = next(run)
    run = r.run
    const b = r.beat
    if (b.kind === 'done') return { lines, flags: new Set(run.flags), steps }
    steps.push(b)
    if (b.kind === 'say' || b.kind === 'narrate') lines.push(`${b.kind === 'say' ? b.who : ''}:${b.text}`)
    if (b.kind === 'choice') run = answer(run, 0)
    if (b.kind === 'run') run = call(run, SCRIPTS[b.script]!)
  }
  throw new Error(`${id} never ends`)
}
const text = (id: string, flags: Iterable<string>) => play(id, flags).lines.join(' ')

describe('Gristle moves on when talked to again, at every stage', () => {
  for (const [name, flags] of [['town', [...TOWN, 'c5.gristle.with.1']], ['after the ledgers', DUSK], ['after the stew', STEW], ['morning', MORNING]] as const) {
    it(name, () => {
      const rule = pick(companionNow(new Set(flags))!.talk, new Set(flags))!
      const twice = SCRIPTS[`${rule.script}.twice`]
      expect(twice, rule.script).toBeDefined()
      expect(text(`${rule.script}.twice`, flags)).not.toBe(text(rule.script, flags))
    })
  }
  it('after the stew his line fits the street at night as well as the taproom', () => {
    const t = text('c5.gristle.with.stew', STEW)
    expect(t).not.toMatch(/planted|way out|door/)
  })
})

describe('Bryn at night and in the morning', () => {
  it('met first after the stew, Loin says he has eaten before she says no, take it', () => {
    const l = play('c5.bryn', STEW).lines
    const no = l.findIndex((s) => s.includes('No, take it'))
    expect(no).toBeGreaterThan(0)
    expect(l[no - 1]).toMatch(/^loin:/)
  })
  it('met at night, in the morning she knows they spoke', () => {
    const night = play('c5.bryn', STEW).flags
    expect(night.has('c5.bread.night')).toBe(true)
    const morning = text('c5.bryn', [...MORNING, ...night])
    expect(morning).not.toContain('Heard you ate Wenna')
    expect(morning).toContain('cold one')
    // met only in the morning, the news comes to her secondhand as before
    expect(text('c5.bryn', MORNING)).toContain('Heard you ate Wenna')
  })
})

describe('Ama keeps the cloth she folded', () => {
  it('her night line has the bolt she folded on the board, and the art agrees', () => {
    expect(text('c5.ama.again', DUSK)).toContain('folding')
    expect(text('c5.ama.night', STEW)).toMatch(/folded/)
    const town = MAPS['bramblecross.town']!
    const cloth = (town.decor ?? []).filter((d) => d.who === 'cloth.trodden')
    expect(cloth.filter((d) => holds(new Set(DUSK), d.when))).toHaveLength(2)
    expect(cloth.filter((d) => holds(new Set(STEW), d.when))).toHaveLength(1)
  })
})

describe('losing a fight puts Loin where its line says', () => {
  const warpAfter = (id: string, flags: Iterable<string>, says: RegExp) => {
    const { steps } = play(id, flags)
    const i = steps.findIndex((s) => s.kind === 'narrate' && says.test(s.text))
    expect(i).toBeGreaterThanOrEqual(0)
    // (round 10: the line is said over where he lands, so the warp comes just before it)
    const w = steps.slice(0, i).reverse().find((s) => s.kind === 'warp')
    return w?.kind === 'warp' ? w.to : undefined
  }
  it('the door guard throws him into the street', () => {
    const to = warpAfter('c5-counting-house.after', TOWN, /into the street/)
    expect(to).toMatchObject({ map: 'bramblecross.town', y: 9, dir: 'up' })
    const town = MAPS['bramblecross.town']!
    expect(town.legend[town.rows[to!.y]![to!.x]!]!.art).toBe('path')
  })
  it('Brannock drops him at the foot of the bridge, off the planks', () => {
    const to = warpAfter('c5-brannock.after', [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won'], /drops Loin/)
    expect(to).toMatchObject({ map: 'bramblecross.bridge' })
    const bridge = MAPS['bramblecross.bridge']!
    expect(bridge.legend[bridge.rows[to!.y]![to!.x]!]!.art).toBe('path')
  })
})

describe('the town after the stew', () => {
  const town = MAPS['bramblecross.town']!
  const shown = (flags: readonly string[]) => (town.decor ?? []).filter((d) => holds(new Set(flags), d.when))
  it('the bakery window is dark only that night, as its line says', () => {
    expect(shown(STEW).some((d) => d.who === 'window.dark' && d.x === 21 && d.y === 5)).toBe(true)
    expect(shown(DUSK).some((d) => d.who === 'window.dark')).toBe(false)
    expect(shown(MORNING).some((d) => d.who === 'window.dark')).toBe(false)
    expect(text('c5.window.bakery.night', STEW)).toContain('Dark')
  })
  it('every stall shut up for the night, Ned\'s cart under its sheet, and their look says so', () => {
    const stalls: [number, number][] = []
    town.rows.forEach((r, y) => [...r].forEach((c, x) => { if (town.legend[c]?.art === 'stall') stalls.push([x, y]) }))
    for (const [x, y] of stalls) expect(shown(STEW).some((d) => (d.who === 'stall.shut' || d.who === 'stall.sheeted') && d.x === x && d.y === y), `${x},${y}`).toBe(true)
    expect(shown(STEW).some((d) => d.who === 'stall.sheeted')).toBe(true)
    expect(shown(MORNING).some((d) => d.who.startsWith('stall.'))).toBe(false)
    const look = (town.things ?? []).find((t) => t.x === stalls[0]![0] && t.y === stalls[0]![1])!
    expect(text(pick(look.talk, new Set(STEW))!.script, STEW)).toMatch(/[Ss]huttered/)
  })
})

describe('Gristle settles clear of people in one go', () => {
  // an open yard; Loin at 5,5; someone standing at 3,4
  const person = { x: 3, y: 4 }
  const pass = (x: number, y: number) => x >= 0 && y >= 0 && x < 10 && y < 10 && !(x === person.x && y === person.y)
  const near = (x: number, y: number) => Math.abs(x - person.x) + Math.abs(y - person.y) === 1
  const me = { x: 5, y: 5 }
  it('from a tile under someone, a length off Loin: two steps to a tile a length off and clear, never out to three and back', () => {
    const way = settleWay({ x: 3, y: 5 }, me, pass, (x, y) => pass(x, y) && !near(x, y), 3)!
    expect(way).not.toBeNull()
    const [ex, ey] = way[way.length - 1]!
    expect(Math.abs(ex - me.x) + Math.abs(ey - me.y)).toBe(2)
    expect(near(ex, ey)).toBe(false)
    for (const [x, y] of way) expect(x === me.x && y === me.y).toBe(false)
  })
  it('with nothing clear a length off within reach, he goes further rather than staying against someone', () => {
    const tight = (x: number, y: number) => pass(x, y) && (Math.abs(x - me.x) + Math.abs(y - me.y) !== 2 || (x === 3 && y === 5))
    const way = settleWay({ x: 3, y: 5 }, me, tight, (x, y) => tight(x, y) && !near(x, y), 3)
    expect(way).not.toBeNull()
    const [ex, ey] = way![way!.length - 1]!
    expect(Math.abs(ex - me.x) + Math.abs(ey - me.y)).toBe(3)
  })
  it('in every Chapter 5 town spot next to a townsperson, he finds a clear rest with no more than two steps', () => {
    const town = MAPS['bramblecross.town']!
    const walk = (x: number, y: number) => !!town.legend[town.rows[y]?.[x] ?? '']?.walk
    const people = town.npcs.filter((n) => n.id !== 'doorguard')
    const on = (x: number, y: number) => people.some((n) => n.x === x && n.y === y)
    const by = (x: number, y: number) => people.some((n) => Math.abs(n.x - x) + Math.abs(n.y - y) === 1)
    let cases = 0, found = 0
    for (let y = 0; y < town.rows.length; y++) for (let x = 0; x < town.rows[0]!.length; x++) {
      if (!walk(x, y) || on(x, y) || !by(x, y)) continue
      for (const [mx, my] of [[x + 2, y], [x - 2, y], [x, y + 2], [x, y - 2], [x + 1, y + 1], [x - 1, y - 1]] as const) {
        if (!walk(mx, my) || on(mx, my)) continue
        const loin = { x: mx, y: my }
        const ok = (a: number, b: number) => walk(a, b) && !on(a, b) && !(a === mx && b === my)
        const way = settleWay({ x, y }, loin, ok, (a, b) => ok(a, b) && !by(a, b), 3)
        cases++
        if (!way) continue
        found++
        expect(way.length).toBeLessThanOrEqual(2)
        const [ex, ey] = way[way.length - 1]!
        expect(by(ex, ey)).toBe(false)
      }
    }
    expect(cases).toBeGreaterThan(20)
    expect(found / cases).toBeGreaterThan(0.9)
  })
})

describe('walking back into Gristle, they never pass through each other', () => {
  const open = () => true
  it('he steps aside, onto the side clear of people first', () => {
    const w = makeWay({ x: 5, y: 5 }, 'left', open, (x, y) => !(x === 5 && y === 4))
    expect(w).toEqual({ to: [5, 6], aside: true })
  })
  it('in a one-tile alley he backs off ahead of Loin', () => {
    const alley = (x: number) => x === 5
    expect(makeWay({ x: 5, y: 5 }, 'up', (x) => alley(x), open)).toEqual({ to: [5, 4], aside: false })
  })
  it('hemmed in, nowhere: Loin stays', () => {
    expect(makeWay({ x: 5, y: 5 }, 'up', () => false, open)).toBeNull()
  })
})

describe('Pip takes the first seat that keeps her off everyone', () => {
  it('a shoulder over Gristle is passed over for the back, and a back over him for his chest', () => {
    const over = new Map<Seat, number>([['left', 40], ['right', 0]])
    expect(pickSeat(['left', 'right', 'back', 'low'], (s) => over.get(s) ?? 0)).toBe('right')
    expect(pickSeat(['back', 'low'], (s) => (s === 'back' ? 90 : 0))).toBe('low')
    expect(pickSeat(['left', 'back', 'low'], (s) => (s === 'left' ? 30 : s === 'back' ? 20 : 50))).toBe('back')
  })
})

describe('no em dashes in this round\'s lines', () => {
  it('none', () => {
    for (const id of ['c5.gristle.with.again.twice', 'c5.gristle.with.after.twice', 'c5.gristle.with.stew', 'c5.gristle.with.stew.twice', 'c5.gristle.with.morning.twice', 'c5.bryn', 'c5.ama.night', 'c5.stall.night', 'c5-counting-house.after', 'c5-brannock.after'])
      expect(JSON.stringify(SCRIPTS[id]), id).not.toMatch(EM_DASH)
  })
})
