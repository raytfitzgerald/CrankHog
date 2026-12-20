// Chapter 5, after the seventh round of playtests: the door guard walks round Loin and Gristle to a bit of wall with
// nobody a tile off it, Pip picks a good shoulder (else sits behind his head), and second lines for the bakery door
// and Gristle on the bridge and in the ditch.
import { describe, expect, it } from 'vitest'
import { ahead, answer, call, clearOf, MAPS, next, perchOn, pick, routeTo, SCRIPTS, start, type Run } from './world'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c3', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const TOWN = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.unclipped', 'c5.choice', 'gristle']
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

describe('the door guard sits down clear of everyone', () => {
  const town = MAPS['bramblecross.town']!
  const walk = (x: number, y: number) => !!town.legend[town.rows[y]![x]!]?.walk
  const won = SCRIPTS['c5-counting-house.after']![0]!
  const steps = 'if' in won ? won.then : []
  const sit = steps.find((s) => 'walk' in s && s.walk === 'doorguard')
  it('walks to a list of places, apart, not along a fixed path', () => {
    expect(sit && 'to' in sit && sit.apart).toBe(true)
    // every place is open ground along the counting house wall, never the sign
    for (const [x, y] of (sit && 'to' in sit ? sit.to : undefined) ?? []) { expect(walk(x, y)).toBe(true); expect(y).toBe(6) }
  })
  it('from every side Loin can ask, with Gristle anywhere near: round them both, and nobody a tile off where he sits', () => {
    const to = (sit && 'to' in sit ? sit.to : undefined) ?? []
    const guard = { x: 13, y: 6 }
    let cases = 0
    for (const me of [{ x: 12, y: 6 }, { x: 14, y: 6 }, { x: 13, y: 7 }]) {
      for (let gy = 4; gy <= 10; gy++) for (let gx = 8; gx <= 18; gx++) {
        const gr = { x: gx, y: gy }
        const d = Math.abs(gx - me.x) + Math.abs(gy - me.y)
        if (!walk(gx, gy) || d < 1 || d > 3 || (gx === guard.x && gy === guard.y)) continue
        const taken = (x: number, y: number) => (x === me.x && y === me.y) || (x === gr.x && y === gr.y)
        const places = clearOf(to, [me, gr])
        const way = routeTo(town, guard.x, guard.y, places, taken)
        expect(way, `${me.x},${me.y} G${gx},${gy}`).not.toBeNull()
        let x = guard.x, y = guard.y
        for (const s of way!) { [x, y] = ahead(x, y, s); expect(taken(x, y)).toBe(false) }
        // where there's a clear place to sit, he sits at it
        if (places !== to) for (const o of [me, gr]) expect(Math.max(Math.abs(o.x - x), Math.abs(o.y - y))).toBeGreaterThan(1)
        cases++
      }
    }
    expect(cases).toBeGreaterThan(40)
  })
  it('two along to the left when that is clear (Loin below him)', () => {
    const to = (sit && 'to' in sit ? sit.to : undefined) ?? []
    expect(clearOf(to, [{ x: 13, y: 7 }, { x: 13, y: 9 }])[0]).toEqual([11, 6])
    // Loin on his left: the other way, one along
    expect(clearOf(to, [{ x: 12, y: 6 }, { x: 10, y: 6 }])[0]).toEqual([14, 6])
  })
})

describe('Pip perched', () => {
  it('takes the shoulder away from Gristle, else the other, else neither (behind his head)', () => {
    expect(perchOn(1, () => true)).toBe(1)
    expect(perchOn(1, (w) => w === -1)).toBe(-1)
    expect(perchOn(-1, (w) => w === 1)).toBe(1)
    expect(perchOn(-1, () => false)).toBe(0)
  })
})

describe('second lines', () => {
  const door = MAPS['bramblecross.town']!.things!.find((t) => t.x === 23 && t.y === 5)!
  const at = (flags: string[]) => pick(door.talk, new Set(flags))!.script
  it('the bakery door moves on with the loaf, the stew and the morning', () => {
    expect(at(TOWN)).toBe('c5.bakery.door')
    expect(at([...TOWN, 'c5.bread'])).toBe('c5.bakery.door.bread')
    expect(at([...TOWN, 'c5.bread', 'c5.stew'])).toBe('c5.bakery.door.stew')
    expect(at([...TOWN, 'c5.bread', 'c5.stew', 'c5.done'])).toBe('c5.bakery.door.morning')
    expect(said('c5.bakery.door.morning', [])).toMatch(/doesn’t say anything/)
  })
  it('Gristle on the bridge and in the ditch has a second line', () => {
    expect(said('c5.gristle.bridge.twice', ['c5'])).toMatch(/hasn’t moved/)
    expect(said('c5.gristle.bridge.twice', ['c5', 'c5-brannock.p1.won'])).toMatch(/slower/)
    expect(said('c5.gristle.stays.twice', [])).toMatch(/still watching the water/)
  })
  it('no em dashes', () => {
    for (const id of ['c5.bakery.door.bread', 'c5.bakery.door.stew', 'c5.bakery.door.morning', 'c5.gristle.bridge.twice', 'c5.gristle.stays.twice']) {
      expect(said(id, ['c5']), id).not.toMatch(EM_DASH)
    }
  })
})
