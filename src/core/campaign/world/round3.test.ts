// The third playtest's fixes, held: rides that tell too easy from too hard, Coyle who knows whether you got ahead,
// Tibb's own voice, beds that ask before the day ends, the yard's south edge, and the end card's words.
import { describe, expect, it } from 'vitest'
import {
  actOneSummary, aheadFlag, holds, MAPS, RIDES, rodeOver, rodeUnder, SCRIPTS, underFlag, wentOver, type Step,
} from './index'

function need<T>(v: T | undefined, what: string): T {
  if (v === undefined) throw new Error(`missing ${what}`)
  return v
}

const haul = need(RIDES['c1.haul'] ?? Object.values(RIDES).find((r) => !r.open), 'a banded ride')
const steady = (v: number, n: number) => Array.from({ length: n }, () => v)

/** Every say step in every script, with its script's id. */
function says(): { id: string; who: string; text: string }[] {
  const out: { id: string; who: string; text: string }[] = []
  const walk = (id: string, steps: readonly Step[]) => {
    for (const s of steps) {
      if ('say' in s) out.push({ id, who: s.say, text: s.text })
      if ('choice' in s) s.then.forEach((t) => walk(id, t))
      if ('if' in s) { walk(id, s.then); if (s.else) walk(id, s.else) }
    }
  }
  for (const [id, steps] of Object.entries(SCRIPTS)) walk(id, steps)
  return out
}

describe('too easy is not too hard', () => {
  const mid = (haul.low + haul.high) / 2
  it('a ride under the band is under, never over', () => {
    const slow = steady(haul.low * 0.5, 300)
    expect(rodeUnder(slow, haul)).toBe(true)
    expect(rodeOver(slow, haul)).toBe(false)
  })
  it('a ride over the band is over, never under', () => {
    const fast = steady(haul.high * 1.4, 300)
    expect(rodeOver(fast, haul)).toBe(true)
    expect(rodeUnder(fast, haul)).toBe(false)
  })
  it('a ride in the band is neither', () => {
    const good = steady(mid, 300)
    expect(rodeOver(good, haul)).toBe(false)
    expect(rodeUnder(good, haul)).toBe(false)
  })
  it('the flags are new names beside the old ones', () => {
    expect(underFlag(haul)).toBe(`${haul.id}.under`)
    expect(aheadFlag(haul)).toBe(`${haul.id}.ahead`)
  })
})

describe('Coyle: not once ahead, only when it is true', () => {
  const coyle = need(RIDES['c3.coyle'] ?? Object.values(RIDES).find((r) => r.id.includes('coyle')), 'Coyle ride')
  const mid = (coyle.low + coyle.high) / 2
  it('a steady ride never went over', () => expect(wentOver(steady(mid, 240), coyle)).toBe(false))
  it('a half minute over, in an otherwise steady ride, went over', () => {
    const s = [...steady(mid, 100), ...steady(coyle.high * 1.5, 40), ...steady(mid, 100)]
    expect(wentOver(s, coyle)).toBe(true)
  })
  it('the end card says which', () => {
    const base = ['c3.coyle', 'c3.coyle.steady']
    expect(actOneSummary(new Set(base)).lines.join(' ')).toContain('never once ahead')
    expect(actOneSummary(new Set([...base, 'c3.coyle.ahead'])).lines.join(' ')).toContain('ahead once')
  })
})

describe('the words', () => {
  it('Tibb speaks as Tibb: no script named for Tibb gives Tam a line in Tibb\u2019s place', () => {
    for (const s of says().filter((x) => x.id.includes('tibb'))) expect(s.who, s.id).not.toBe('tam')
  })
  it('no "five pairs of boots" once the family is gone', () => {
    for (const s of says()) expect(s.text).not.toMatch(/five pairs of boots/i)
    const boots = Object.entries(SCRIPTS).filter(([id]) => id.startsWith('c4') && id.includes('boots'))
    for (const [id, steps] of boots) expect(JSON.stringify(steps), id).not.toMatch(/five pairs/i)
  })
  it('the loop and the far rows on the end card tell too easy from too hard', () => {
    const under = actOneSummary(new Set(['c1.loop', 'c1.loop.under'])).lines.join(' ')
    expect(under).toContain('a walk, not a loop')
    expect(under).not.toContain('racing')
  })
  it('Barnaby never says spinning beats Bracken (Spin against Spin is even)', () => {
    for (const s of says()) expect(s.text).not.toMatch(/spin her dizzy|can\u2019t stand anything that spins/i)
  })
})

describe('the bed asks first', () => {
  for (const id of ['c1.bed.sleep', 'c2.bed.sleep']) {
    it(`${id} starts on Not yet and says no with the cancel key`, () => {
      const steps = need(SCRIPTS[id], id)
      const choice = steps.find((s): s is Extract<Step, { choice: readonly string[] }> => 'choice' in s)
      expect(choice?.choice).toEqual(['Sleep', 'Not yet'])
      expect(choice?.start).toBe(1)
      expect(choice?.cancel).toBe(1)
    })
  }
})

describe('the yard\u2019s south field', () => {
  it('answers on every tile of its bottom row but the way out', () => {
    const yard = need(Object.values(MAPS).find((m) => (m.triggers ?? []).some((t) => t.script === 'c1.field.edge')), 'yard')
    const edge = (yard.triggers ?? []).filter((t) => t.script === 'c1.field.edge')
    expect(edge.length).toBeGreaterThan(20)
    expect(edge.every((t) => holds(new Set(), t.when))).toBe(true)
  })
})
