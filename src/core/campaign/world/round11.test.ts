// The eleventh playtest's fixes, held: what lies flat in the grass (the riders' bike at dawn, the tricycle in bits)
// moves nobody aside, Bracken's supper line after a trial she won, the collector turning to go before the line says
// he goes, and the yard's lantern on the shortest night to look at.
import { describe, expect, it } from 'vitest'
import { apart, holds, LOW_DECOR, MAPS, npcsShown, pick, SCRIPTS } from './index'

describe('flat things in the grass', () => {
  it('the lying bike and the tricycle in bits are low; whatever stands up is not', () => {
    const blocking = Object.values(MAPS).flatMap((m) => (m.decor ?? []).filter((d) => d.block).map((d) => d.who))
    expect(blocking).toContain('bike.rider.down')
    expect(blocking).toContain('trike.bits')
    // (and, from Chapter 5's round 18, the door guard's hat dropped against the wall) (and Chapter 6's dogs' bowl, round 1)
    // (and Chapter 8's round 12, the empty tile a parked bike's wheel reaches into on the Pan)
    for (const who of new Set(blocking)) expect(LOW_DECOR.has(who), who).toBe(['bike.rider.down', 'trike.bits', 'hat.dropped', 'bowl', 'blank.low'].includes(who))
  })

  it('Loin doesn\u2019t step aside for something low beside or below him', () => {
    // standing at 20,12 with the bike lying across 20..22 on row 13
    const out = apart({ x: 20, y: 12 }, [19, 20, 21].map((x) => ({ x, y: 13, fixed: true, low: true })))
    expect(out.me).toBe(0)
    expect(out.meDy).toBe(0)
    // the same, standing up, moves him
    expect(apart({ x: 20, y: 12 }, [{ x: 20, y: 13, fixed: true }]).me).not.toBe(0)
  })
})

describe('Bracken at supper', () => {
  it('after a trial she won, has her own line, and her own second one', () => {
    const green = MAPS['lowfield.green']!
    for (const flags of [new Set(['c3', 'c3.letter', 'c3-fair.done', 'c3-fair.p1.lost']), new Set(['c3', 'c3.letter', 'c3-fair.done', 'c3-fair.p1.lost', 'c3.prize'])]) {
      const b = npcsShown(green, flags).find((n) => n.who === 'bracken.lying')!
      expect(pick(b.talk, flags)?.script).toBe('c3.bracken.supper.lost')
    }
    const won = new Set(['c3', 'c3.letter', 'c3-fair.done', 'c3-fair.p1.won'])
    expect(pick(npcsShown(green, won).find((n) => n.who === 'bracken.lying')!.talk, won)?.script).toBe('c3.bracken.supper')
    expect(SCRIPTS['c3.bracken.supper.lost']![0]).toMatchObject({ narrate: expect.not.stringContaining('forgiven') })
    expect(SCRIPTS['c3.bracken.supper.lost.twice']).toBeDefined()
  })
})

describe('the collector', () => {
  it('turns down the lane before the line says he goes with his hat in his hand', () => {
    const s = Object.values(SCRIPTS).find((x) => x.some((b) => 'narrate' in b && b.narrate.includes('hat in his hand')))!
    const i = s.findIndex((b) => 'narrate' in b && b.narrate.includes('hat in his hand'))
    expect(s[i - 1]).toEqual({ face: 'collector', dir: 'down' })
  })
})

describe('midsummer in the yard', () => {
  it('the lantern on its post has a look line all night', () => {
    const yard = MAPS['lowfield.yard']!
    const lamp = (yard.decor ?? []).find((d) => d.who === 'lantern')!
    const thing = (yard.things ?? []).find((t) => t.x === lamp.x && t.y === lamp.y)!
    expect(pick(thing.talk, new Set(['c4']))?.script).toBe('c4.lantern')
    expect(pick(thing.talk, new Set(['c4', 'c4.lights']))?.script).toBe('c4.lantern.lights')
    expect(pick(thing.talk, new Set(['c4', 'c4.lights', 'c4.dawn']))).toBeUndefined()
    expect(holds(new Set(['c4', 'c4.dawn']), lamp.when)).toBe(false)
  })
})
