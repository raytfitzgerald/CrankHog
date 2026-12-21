// Chapter 5, after the eighteenth round of playtests: the door guard's dropped hat is a small thing in the way, tucked
// against the wall at the top of its seat's tile, as the ledger heaps are in the counting house. Nobody stands on it,
// so nobody is ever seen wearing it and Gristle needs no rules of his own for it; the street along the counting house
// stays open round it whichever seat he took. Gristle making way picks a tile against nobody at all first (a corner
// above someone too), and anyone lifted toward it from below rises only half a nudge.
import { describe, expect, it } from 'vitest'
import { apart, holds, LOW_DECOR, makeWay, MAPS, npcsShown, SCRIPTS, tileAt, touches, covers } from './world'
import { DOORGUARD_SEATS } from './world/chapter5'

const town = MAPS['bramblecross.town']!
const seatFlags = (x: number) => ['c5', 'c5-counting-house.won', 'c5.doorguard.left', 'c5.doorguard.gone', `c5.doorguard.seat.${x}`, 'c5.fell', 'c5.ledgers']

/** Every tile Loin can reach from where he comes out of the counting house, with the hat down at its seat. */
function reach(flags: readonly string[]): Set<string> {
  const f = new Set(flags)
  const decor = (town.decor ?? []).filter((d) => d.block && holds(f, d.when))
  const people = npcsShown(town, f)
  const open = (x: number, y: number) => !!tileAt(town, x, y)?.walk && !decor.some((d) => covers(d, x, y)) && !people.some((n) => n.x === x && n.y === y)
  const seen = new Set<string>(['13,8'])
  const todo: [number, number][] = [[13, 8]]
  while (todo.length) {
    const [x, y] = todo.pop()!
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
      const k = `${nx},${ny}`
      if (seen.has(k) || !open(nx, ny)) continue
      seen.add(k)
      todo.push([nx, ny])
    }
  }
  return seen
}

describe('the dropped hat is in the way', () => {
  it('is blocking and low, at every seat and the old spot', () => {
    for (const d of (town.decor ?? []).filter((d) => d.who === 'hat.dropped')) {
      expect(d.block).toBe(true)
      expect(d.y).toBe(6)
    }
    expect(LOW_DECOR.has('hat.dropped')).toBe(true)
  })

  it('leaves the whole street reachable whichever seat it lies on: the doors, the people, the things', () => {
    for (const x of DOORGUARD_SEATS) {
      const flags = seatFlags(x)
      const at = reach(flags)
      const f = new Set(flags)
      // (the hat's own tile, and nothing else that was open before it lay there)
      const before = reach(['c5', 'c5-counting-house.won', 'c5.fell', 'c5.ledgers'])
      expect(at.has(`${x},6`)).toBe(false)
      expect([...before].filter((k) => !at.has(k))).toEqual([`${x},6`])
      const nextTo = (tx: number, ty: number) => [[tx + 1, ty], [tx - 1, ty], [tx, ty + 1], [tx, ty - 1]].some(([nx, ny]) => at.has(`${nx},${ny}`))
      // the counting house door and every other way off the map
      for (const w of town.warps) expect(at.has(`${w.x},${w.y}`) || nextTo(w.x, w.y), `warp ${w.x},${w.y} seat ${x}`).toBe(true)
      expect(at.has('13,5')).toBe(true)
      // Bryn's door, and every person and thing
      expect(nextTo(23, 5)).toBe(true)
      for (const n of npcsShown(town, f)) expect(nextTo(n.x, n.y), `${n.id} seat ${x}`).toBe(true)
      // (but the window straight behind the hat, which the hat's own line answers for from below; its neighbours on
      // the same house say the same)
      for (const t of town.things ?? []) if (!(t.x === x && t.y === 5)) expect(nextTo(t.x, t.y), `thing ${t.x},${t.y} seat ${x}`).toBe(true)
    }
  })

  it('appears only once the door guard has left his seat, in the dark between scenes', () => {
    const json = JSON.stringify(SCRIPTS['c5-counting-house.after'])
    const leave = json.indexOf('{"leave":"doorguard"}'), left = json.indexOf('{"set":"c5.doorguard.left"}')
    const fade = json.indexOf('{"fade":"out"}'), warp = json.indexOf('{"warp":{"map":"bramblecross.counting"')
    expect(fade).toBeGreaterThan(-1)
    expect(fade).toBeLessThan(leave)
    expect(leave).toBeLessThan(left)
    expect(left).toBeLessThan(warp)
  })

  it('nobody standing under it is lifted into it more than half a nudge', () => {
    // (Loin at 16,8, Pim straight above him at 16,7, the hat at 16,6)
    const out = apart({ x: 16, y: 8 }, [{ x: 16, y: 7 }, { x: 16, y: 6, fixed: true, low: true }, { x: 15, y: 8, fixed: true }, { x: 17, y: 8, fixed: true }])
    expect(out.dys[0]).toBeGreaterThanOrEqual(-3)
    // (Loin under it, with Pim straight below him: the same)
    const me = apart({ x: 16, y: 7 }, [{ x: 16, y: 8 }, { x: 16, y: 6, fixed: true, low: true }, { x: 15, y: 7, fixed: true }, { x: 17, y: 7, fixed: true }])
    expect(me.meDy).toBeGreaterThanOrEqual(-3)
  })
})

describe('Gristle making way, against nobody at all first', () => {
  it('a corner above someone counts as against them, as beside, over and under do', () => {
    const fell = { x: 6, y: 3 }
    for (const [x, y] of [[5, 3], [7, 3], [6, 2], [6, 4], [5, 2], [7, 2], [5, 4], [7, 4]] as const) expect(touches(fell, x, y)).toBe(true)
    for (const [x, y] of [[6, 3], [4, 3], [8, 3], [6, 1], [6, 5], [4, 2]] as const) expect(touches(fell, x, y)).toBe(false)
  })
  it('takes a tile against nobody over one only clear of crowds', () => {
    // (walking right into him at 10,5 with someone at 9,7: 10,6 is a corner above them, 11,5 ahead is against nobody)
    const who = { x: 9, y: 7 }
    const apartFrom = (x: number, y: number) => !touches(who, x, y)
    const ok = () => true
    expect(makeWay({ x: 10, y: 5 }, 'right', ok, apartFrom)?.to).toEqual([10, 4])
    expect(makeWay({ x: 10, y: 5 }, 'right', (x, y) => y !== 4, apartFrom)?.to).toEqual([11, 5])
  })
  it('in Fell’s room, behind the desk is the last resort: the shelves above, Fell below the step ahead', () => {
    const counting = MAPS['bramblecross.counting']!
    const fell = { x: 6, y: 3 }
    const free = (x: number, y: number) => !!tileAt(counting, x, y)?.walk && !(x === fell.x && y === fell.y) && !(x === 4 && y === 2)
    const apartFrom = (x: number, y: number) => !touches(fell, x, y)
    // (nothing one step from 5,2 is against nobody, so the plain rule picks, and the game moves him on at once: palPressed)
    expect(makeWay({ x: 5, y: 2 }, 'right', (x, y) => free(x, y) && apartFrom(x, y), apartFrom)).toBeNull()
    expect(apartFrom(4, 3)).toBe(true)
  })
})
