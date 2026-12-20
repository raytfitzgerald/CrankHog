// Chapter 5, after the eighth round of playtests: the door guard sits at the nearest place by walking, never across a
// tile right next to Loin or Gristle, and the town has moved on after the stew (Bryn's window and night lines for
// everyone in the street).
import { describe, expect, it } from 'vitest'
import { ahead, answer, call, MAPS, next, pick, SCRIPTS, sitRoute, start, type Run } from './world'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c3', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const TOWN = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.unclipped', 'c5.choice', 'gristle']
const DUSK = [...TOWN, 'c5-counting-house.won', 'c5.fell', 'c5.ledgers', 'dusk']
const STEW = [...DUSK, 'c5.stew']
const EM_DASH = /\u2014/

function lines(id: string, flags: Set<string>): string[] {
  const out: string[] = []
  let run: Run = start(SCRIPTS[id]!, flags)
  for (let i = 0; i < 300; i++) {
    const r = next(run)
    run = r.run
    const b = r.beat
    if (b.kind === 'done') return out
    if (b.kind === 'say' || b.kind === 'narrate') out.push(b.text)
    if (b.kind === 'choice') run = answer(run, 0)
    if (b.kind === 'run') run = call(run, SCRIPTS[b.script]!)
  }
  throw new Error(`${id} never ends`)
}
const said = (id: string, flags: Iterable<string>) => lines(id, new Set(flags)).join(' ')

describe('the door guard sits at the nearest place, round in front of nobody', () => {
  const town = MAPS['bramblecross.town']!
  const walk = (x: number, y: number) => !!town.legend[town.rows[y]![x]!]?.walk
  const won = SCRIPTS['c5-counting-house.after']![0]!
  const sit = ('if' in won ? won.then : []).find((s) => 'walk' in s && s.walk === 'doorguard')
  const to = (sit && 'to' in sit ? sit.to : undefined) ?? []
  const next1 = (a: { x: number; y: number }, x: number, y: number) => Math.abs(a.x - x) + Math.abs(a.y - y) === 1
  it('from every asking tile, Gristle anywhere near and Pim on the street: a short walk, never beside either of them', () => {
    let cases = 0
    for (const me of [{ x: 12, y: 6 }, { x: 14, y: 6 }, { x: 13, y: 7 }]) {
      for (let gy = 4; gy <= 10; gy++) for (let gx = 8; gx <= 18; gx++) {
        const gr = { x: gx, y: gy }
        const d = Math.abs(gx - me.x) + Math.abs(gy - me.y)
        if (!walk(gx, gy) || d < 1 || d > 3 || (gx === 13 && gy === 6)) continue
        for (const pim of [null, { x: 17, y: 7 }, { x: 18, y: 8 }]) {
          const others = [me, gr, ...(pim ? [pim] : [])]
          const taken = (x: number, y: number) => others.some((o) => o.x === x && o.y === y)
          const way = sitRoute(town, 13, 6, to, others, taken, (x, y) => next1(me, x, y) || next1(gr, x, y))
          expect(way, `${me.x},${me.y} G${gx},${gy}`).not.toBeNull()
          expect(way!.length).toBeLessThanOrEqual(7)
          let x = 13, y = 6
          way!.forEach((s, i) => {
            ;[x, y] = ahead(x, y, s)
            expect(taken(x, y)).toBe(false)
            // never beside Loin; beside Gristle only on the step off the doorstep, when every way off it is
            expect(next1(me, x, y), `${me.x},${me.y} G${gx},${gy} at ${x},${y}`).toBe(false)
            if (i > 0) expect(next1(gr, x, y), `${me.x},${me.y} G${gx},${gy} at ${x},${y}`).toBe(false)
          })
          // nobody straight beside, over or under him where he sits
          for (const o of others) expect(next1(o, x, y)).toBe(false)
          cases++
        }
      }
    }
    expect(cases).toBeGreaterThan(120)
  })
  it('a near place a corner off beats a long loop round the party (p2: Pim at 17,7)', () => {
    const me = { x: 12, y: 6 }, gr = { x: 13, y: 7 }, pim = { x: 17, y: 7 }
    const taken = (x: number, y: number) => [me, gr, pim].some((o) => o.x === x && o.y === y)
    expect(sitRoute(town, 13, 6, to, [me, gr, pim], taken, (x, y) => next1(me, x, y) || next1(gr, x, y))).toEqual(['right'])
  })
  it('never straight below Loin on the way (p2: Loin at 14,6, Gristle at 12,6)', () => {
    const me = { x: 14, y: 6 }, gr = { x: 12, y: 6 }
    const taken = (x: number, y: number) => [me, gr].some((o) => o.x === x && o.y === y)
    const way = sitRoute(town, 13, 6, to, [me, gr], taken, (x, y) => next1(me, x, y) || next1(gr, x, y))!
    let x = 13, y = 6
    for (const s of way) { [x, y] = ahead(x, y, s); expect(x === 14 && y === 7).toBe(false) }
  })
})

describe('after the stew, the town has moved on', () => {
  const town = MAPS['bramblecross.town']!
  const npc = (id: string) => town.npcs.find((n) => n.id === id)!
  it('everyone met in the street has a night line, and a second one', () => {
    const met: [string, string, string][] = [['hollis', 'c5.hollis.1', 'c5.hollis.night'], ['corin.town', 'c5.corin.1', 'c5.corin.night'],
      ['bryn', 'c5.bread', 'c5.bryn.night'], ['pim', 'c5.pim.1', 'c5.pim.night'], ['ned.town', 'c5.pear', 'c5.ned.night'], ['ama.town', 'c5.ama.1', 'c5.ama.night']]
    for (const [id, flag, script] of met) {
      expect(pick(npc(id).talk, new Set([...STEW, flag]))!.script, id).toBe(script)
      // at dusk, before the stew, as before
      expect(pick(npc(id).talk, new Set([...DUSK, flag]))!.script, id).not.toBe(script)
      // and in the morning, the morning's
      expect(pick(npc(id).talk, new Set([...STEW, flag, 'c5.done']))!.script, id).not.toBe(script)
      expect(said(`${script}.twice`, STEW)).not.toBe(said(script, STEW))
      for (const s of [script, `${script}.twice`]) expect(said(s, STEW), s).not.toMatch(EM_DASH)
    }
  })
  it('Bryn met first after the stew gives the last loaf, not a week’s hunger', () => {
    const text = said('c5.bryn', STEW)
    expect(text).toMatch(/turnips/)
    expect(text).not.toMatch(/eaten in a week/)
    expect(said('c5.bryn', DUSK)).toMatch(/eaten in a week/)
  })
  it('her window is dark after the stew, and the bakery door reads right', () => {
    const win = town.things!.find((t) => t.x === 21 && t.y === 5)!
    expect(pick(win.talk, new Set(STEW))!.script).toBe('c5.window.bakery.night')
    expect(pick(win.talk, new Set(DUSK))!.script).toBe('c5.window.bakery')
    expect(pick(win.talk, new Set([...STEW, 'c5.done']))!.script).toBe('c5.window.morning')
    expect(said('c5.window.bakery.night', STEW)).toMatch(/handprint/)
    expect(said('c5.bakery.door.stew', STEW)).toMatch(/still sits up at the smell/)
    expect(said('c5.bakery.door.stew', STEW)).not.toMatch(/turns over/)
  })
})
