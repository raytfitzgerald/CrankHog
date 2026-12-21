// Chapter 5, after the thirteenth round of playtests: the door guard's closing line names where he sat (the step is
// where Gristle comes out no more), Gristle hemmed in by Hollis and Corin takes a longer way round to a clear place
// rather than staying pressed against Hollis, and his first talk fits whatever length he's at.
import { describe, expect, it } from 'vitest'
import { crowds, MAPS, next, SCRIPTS, settleWay, start, tileAt, type Run } from './world'

const EM_DASH = /\u2014/

function lines(id: string): string[] {
  let run: Run = start(SCRIPTS[id]!, new Set())
  const out: string[] = []
  for (let i = 0; i < 20; i++) {
    const r = next(run)
    run = r.run
    if (r.beat.kind === 'done') break
    if (r.beat.kind === 'narrate') out.push(r.beat.text)
  }
  return out
}

describe('the door guard gone', () => {
  it('says the bit of wall he sat against is empty, not the step', () => {
    const [line] = lines('c5.doorguard.gone')
    expect(line).toBe('The bit of wall where the door guard sat is empty but for his hat. Wherever he went, he went slowly, one hand on the wall.')
    expect(line).not.toMatch(EM_DASH)
  })
  it('he sat against the wall at 11,6 first, off the step', () => {
    // (the scene walks him to the first free of its tiles, the wall by the window, then sits him down)
    expect(JSON.stringify(SCRIPTS['c5-counting-house.after'])).toContain('"walk":"doorguard","to":[[11,6],')
  })
  it('coming out, the step under the door is next to the door (game.ts keeps Gristle off it)', () => {
    const town = MAPS['bramblecross.town']!
    const out = MAPS['bramblecross.counting']!.warps.find((w) => w.to.map === 'bramblecross.town')!.to
    const door = town.warps.find((w) => w.to.map === 'bramblecross.counting')!
    // two behind Loin as he comes out facing down is the step, one under the door
    expect([out.x, out.y - 2]).toEqual([door.x, door.y + 1])
    // a length off to his side is open ground, clear of everyone
    for (const x of [out.x - 2, out.x + 2]) expect(tileAt(town, x, out.y)?.walk).toBe(true)
  })
})

describe('hemmed in by Hollis and Corin (town, Loin at 7,6 above Corin)', () => {
  const town = MAPS['bramblecross.town']!
  const me = { x: 7, y: 6 }
  const people = [{ x: 4, y: 6 }, { x: 7, y: 7 }]
  const taken = (x: number, y: number) => people.some((p) => p.x === x && p.y === y)
  const pass = (x: number, y: number) => !!tileAt(town, x, y)?.walk && !taken(x, y) && !(x === me.x && y === me.y)
  const clear = (x: number, y: number) => pass(x, y) && !people.some((p) => crowds(p, x, y))
  it('has no clear place within four steps of 5,6', () => {
    expect(settleWay({ x: 5, y: 6 }, me, pass, clear, 3, 4, 2, { x: 8, y: 6 })).toBeNull()
  })
  it('finds one a step further on, the shortest way round, not the one nearest Loin', () => {
    // (game.ts settleFurther: five steps, then six, up to eight; the first found is the shortest)
    let way = null
    for (let n = 5; n <= 8 && !way; n++) way = settleWay({ x: 5, y: 6 }, me, pass, clear, 4, n, 2, { x: 8, y: 6 })
    expect(way).toHaveLength(5)
    expect(way![way!.length - 1]).toEqual([7, 9])
    expect(way!.some(([x, y]) => x === me.x && y === me.y)).toBe(false)
  })
})

describe('Gristle’s first talk', () => {
  it('fits him a tile off or at his usual length', () => {
    const [line] = lines('c5.gristle.with')
    expect(line).not.toMatch(/closer than he likes/)
    expect(line).toMatch(/keeps a length back/)
    expect(line).not.toMatch(EM_DASH)
  })
})
