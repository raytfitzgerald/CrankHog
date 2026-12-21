// Chapter 5, after the fourteenth round of playtests: Gristle on a long way round to a clear place walks it facing the
// way he goes (short backing settles keep his eyes on Loin), and sets off sooner when that's the only way off someone;
// the door guard leaves his hat on the bit of wall where he sat; and a save from before his closing line never gets it
// the morning after.
import { describe, expect, it } from 'vitest'
import { crowds, eyesOn, MAPS, next, SCRIPTS, SETTLE_BACKS, SETTLE_LONG_WAIT, settleFacing, settleWay, start, stepDir, tileAt, type Run } from './world'

function flagsAfter(id: string, flags: Set<string>): Set<string> {
  let run: Run = start(SCRIPTS[id]!, flags)
  for (let i = 0; i < 40; i++) {
    const r = next(run)
    run = r.run
    if (r.beat.kind === 'done') break
  }
  return new Set(run.flags)
}

describe('Gristle on a long way round (Hollis, Loin at 7,6)', () => {
  const town = MAPS['bramblecross.town']!
  const me = { x: 7, y: 6 }
  const people = [{ x: 4, y: 6 }, { x: 7, y: 7 }]
  const taken = (x: number, y: number) => people.some((p) => p.x === x && p.y === y)
  const pass = (x: number, y: number) => !!tileAt(town, x, y)?.walk && !taken(x, y) && !(x === me.x && y === me.y)
  const clear = (x: number, y: number) => pass(x, y) && !people.some((p) => crowds(p, x, y))
  const longWay = () => {
    let way = null
    for (let n = 5; n <= 8 && !way; n++) way = settleWay({ x: 5, y: 6 }, me, pass, clear, 4, n, 2, { x: 8, y: 6 })
    return way!
  }
  it('faces the way he walks on every step, never sideways', () => {
    const way = longWay()
    expect(way.length).toBeGreaterThan(SETTLE_BACKS)
    let at = { x: 5, y: 6 }
    for (const [x, y] of way) {
      const to = { x, y }
      const d = settleFacing(way.length, at, to, me)
      expect(d).toBe(stepDir(at, to))
      // (the way he faces is the way he moves: a step down faces down, a step right faces right)
      if (to.y !== at.y) expect(d).toBe(to.y > at.y ? 'down' : 'up')
      else expect(d).toBe(to.x > at.x ? 'right' : 'left')
      at = to
    }
  })
  it('turns to Loin when he gets there', () => {
    const end = longWay().at(-1)!
    expect(eyesOn({ x: end[0], y: end[1] }, me)).toBe('up')
  })
  it('a one- or two-step settle still backs off with his eyes on Loin', () => {
    // (Loin at 7,6; Gristle backing from 6,8 down to 6,9: still looking up at him, not down the way he goes)
    expect(settleFacing(1, { x: 6, y: 8 }, { x: 6, y: 9 }, me)).toBe(eyesOn({ x: 6, y: 9 }, me))
    expect(settleFacing(2, { x: 5, y: 6 }, { x: 5, y: 7 }, me)).toBe('right')
    expect(settleFacing(3, { x: 5, y: 6 }, { x: 5, y: 7 }, me)).toBe('down')
  })
  it('sets off sooner when the long way is the only one off someone', () => {
    // (game.ts: the usual wait before he settles is two seconds, WITH_STEP_OFF)
    expect(SETTLE_LONG_WAIT).toBeLessThan(2)
    expect(SETTLE_LONG_WAIT).toBeGreaterThan(0)
  })
})

describe('the door guard’s hat', () => {
  const town = MAPS['bramblecross.town']!
  // (round 15: one a seat; this is the one for a save from before the seats were kept)
  const hat = (town.decor ?? []).find((d) => d.who === 'hat.dropped' && d.x === 11 && !d.when?.includes('c5.doorguard.seat.11'))!
  it('lies on the bit of wall where he sat, flat against it', () => {
    expect(hat).toBeDefined()
    expect([hat.x, hat.y]).toEqual([11, 6])
    // (in the way since round 18, tucked against the wall: c5round18)
    expect(hat.block).toBe(true)
    expect(tileAt(town, 11, 6)?.walk).toBe(true)
    expect(tileAt(town, 11, 5)?.walk).toBe(false)
    // (where the fight's after-scene sits him first)
    expect(JSON.stringify(SCRIPTS['c5-counting-house.after'])).toContain('"walk":"doorguard","to":[[11,6],')
  })
  it('appears once he has gone, and is cleared by the morning', () => {
    expect(hat.when).toContain('c5.doorguard.left')
    expect(hat.when).toContain('!c5.done')
    const won = new Set(['c5', 'c5-counting-house.won'])
    expect(flagsAfter('c5-counting-house.after', won).has('c5.doorguard.left')).toBe(true)
    // (a save from after the fight but before the flag existed gets it with the closing line)
    expect(flagsAfter('c5.doorguard.gone', won).has('c5.doorguard.left')).toBe(true)
  })
})

describe('the door guard’s closing line on an old save', () => {
  it('never plays once the morning has come', () => {
    const counting = MAPS['bramblecross.counting']!
    const outs = counting.warps.filter((w) => w.to.map === 'bramblecross.town')
    expect(outs).toHaveLength(2)
    for (const w of outs) {
      expect(w.arrive?.script).toBe('c5.doorguard.gone')
      expect(w.arrive?.when).toContain('!c5.done')
      expect(w.arrive?.when).toContain('!c5.doorguard.gone')
    }
  })
})
