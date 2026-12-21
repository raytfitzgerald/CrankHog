// Chapter 5, after the fifteenth round of playtests: the door guard's hat lies on the seat he actually took (the
// after-scene marks it), on the old spot for a save from before seats were marked; the closing line points at it; and
// it can be looked at.
import { describe, expect, it } from 'vitest'
import { holds, MAPS, next, pick, SCRIPTS, start, tileAt, type Run } from './world'
import { DOORGUARD_SEATS } from './world/chapter5'

const EM_DASH = /\u2014/
const town = MAPS['bramblecross.town']!
const hats = (flags: readonly string[]) => (town.decor ?? []).filter((d) => d.who === 'hat.dropped' && holds(new Set(flags), d.when)).map((d) => [d.x, d.y])
const lookAt = (x: number, y: number, flags: readonly string[]) => {
  const thing = (town.things ?? []).find((t) => t.x === x && t.y === y && pick(t.talk, new Set(flags)))
  return thing ? pick(thing.talk, new Set(flags))?.script : undefined
}

function narration(id: string): string[] {
  let run: Run = start(SCRIPTS[id]!, new Set())
  const out: string[] = []
  for (let i = 0; i < 40; i++) {
    const r = next(run)
    run = r.run
    if (r.beat.kind === 'done') break
    if (r.beat.kind === 'narrate') out.push(r.beat.text)
  }
  return out
}

describe('the door guard’s hat on the seat he took', () => {
  it('the after-scene marks the seat it walks him to', () => {
    const steps = SCRIPTS['c5-counting-house.after']!
    const json = JSON.stringify(steps)
    expect(json).toContain('"marks":"c5.doorguard.seat"')
    expect(json).toContain('"walk":"doorguard","to":[[11,6],[14,6],[16,6],[10,6],[17,6],[12,6]]')
    expect([...DOORGUARD_SEATS]).toEqual([11, 14, 16, 10, 17, 12])
  })
  it('one hat, on the marked seat, for each seat', () => {
    for (const x of DOORGUARD_SEATS) {
      expect(hats(['c5', 'c5.doorguard.left', `c5.doorguard.seat.${x}`])).toEqual([[x, 6]])
      // (gone in the morning)
      expect(hats(['c5', 'c5.doorguard.left', `c5.doorguard.seat.${x}`, 'c5.done'])).toEqual([])
      // (a bit of wall, ground under the house; the hat itself is in the way, round 18)
      expect(tileAt(town, x, 6)?.walk).toBe(true)
      expect(tileAt(town, x, 5)?.walk).toBe(false)
    }
  })
  it('a save from before seats were marked keeps it by the door at 11,6', () => {
    expect(hats(['c5', 'c5.doorguard.left'])).toEqual([[11, 6]])
    expect(hats(['c5'])).toEqual([])
  })
  it('lies in the way, as the ledger heaps do (round 18: nobody stands on it)', () => {
    for (const d of (town.decor ?? []).filter((d) => d.who === 'hat.dropped')) expect(d.block).toBe(true)
  })
})

describe('the door guard’s closing line', () => {
  it('points at his hat', () => {
    const [line] = narration('c5.doorguard.gone')
    expect(line).toBe('The bit of wall where the door guard sat is empty but for his hat. Wherever he went, he went slowly, one hand on the wall.')
    expect(line).not.toMatch(EM_DASH)
  })
})

describe('looking at the hat', () => {
  it('has a line of its own wherever it lies, and nothing where it isn’t', () => {
    expect(narration('c5.hat')).toEqual(['His hat. He didn’t come back for it.'])
    for (const x of DOORGUARD_SEATS) {
      const flags = ['c5', 'c5.doorguard.left', `c5.doorguard.seat.${x}`]
      expect(lookAt(x, 6, flags)).toBe('c5.hat')
      for (const o of DOORGUARD_SEATS) if (o !== x) expect(lookAt(o, 6, flags)).toBeUndefined()
      expect(lookAt(x, 6, [...flags, 'c5.done'])).toBeUndefined()
    }
    expect(lookAt(11, 6, ['c5', 'c5.doorguard.left'])).toBe('c5.hat')
    expect(lookAt(11, 6, ['c5'])).toBeUndefined()
  })
  it('one thing a tile, so facing it reads the right rule', () => {
    for (const x of DOORGUARD_SEATS) expect((town.things ?? []).filter((t) => t.x === x && t.y === 6)).toHaveLength(1)
  })
})
