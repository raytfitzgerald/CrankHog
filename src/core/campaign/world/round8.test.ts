// The eighth playtest's fixes, held: the evening before the Fair at dusk, nobody fading out in plain view (they walk
// off, or go under a fade), the collector's bike, Marjoram back out of the door at midsummer, Tusker at the supper,
// Bracken with Barnaby at the prize-giving, and Coyle's corner by the loft open in Chapter 2 too.
import { describe, expect, it } from 'vitest'
import { MAPS, next, npcsShown, SCRIPTS, start, timeOfDay, type Step } from './index'

const ids = (map: string, flags: readonly string[]): string[] => npcsShown(MAPS[map]!, new Set(flags)).map((n) => n.id)

/** A script's steps in order, branches inline after the step that holds them. */
function flat(steps: readonly Step[]): Step[] {
  const out: Step[] = []
  for (const s of steps) {
    out.push(s)
    if ('if' in s) out.push(...flat(s.then), ...flat(s.else ?? []))
    if ('choice' in s) for (const b of s.then) out.push(...flat(b))
  }
  return out
}

describe('the evening before the Fair', () => {
  it('is dusk once both afternoons are done, and day before and after', () => {
    expect(timeOfDay(new Set(['c2', 'c2-badger.won', 'c2-hester.done']))).toBe('dusk')
    expect(timeOfDay(new Set(['c2', 'c2-badger.won']))).toBe('day')
    expect(timeOfDay(new Set(['c2', 'c2-hester.done']))).toBe('day')
    expect(timeOfDay(new Set(['c2', 'c2-badger.won', 'c2-hester.done', 'c3']))).toBe('day')
  })
})

describe('nobody fades out where they stand in plain view', () => {
  it('every leave in Act I comes after their own walk, under a fade, or is Hester picked up', () => {
    for (const [id, script] of Object.entries(SCRIPTS)) {
      const steps = flat(script)
      steps.forEach((s, i) => {
        if (!('leave' in s)) return
        const before = steps.slice(0, i)
        const prev = before[before.length - 1]
        const walked = !!prev && 'walk' in prev && prev.walk === s.leave
        const fades = before.filter((b): b is Extract<Step, { fade: 'out' | 'in' }> => 'fade' in b)
        const dark = fades.length > 0 && fades[fades.length - 1]!.fade === 'out'
        const picked = s.leave === 'hester.asleep' && 'look' in (steps[i + 1] ?? {})
        expect(walked || dark || picked, `${id}: leave ${s.leave}`).toBe(true)
      })
    }
  })
  it('the walk-offs go where the report asked', () => {
    const walks = (id: string) => flat(SCRIPTS[id]!).filter((s): s is Extract<Step, { walk: string }> => 'walk' in s)
    expect(walks('c1.loop.done').find((w) => w.walk === 'barnaby.home')).toMatchObject({ to: [[6, 5], [5, 5]], off: true })
    expect(walks('c1.home').find((w) => w.walk === 'marjoram.yard')).toMatchObject({ to: [[22, 5]], off: true })
    expect(walks('c4.dot').find((w) => w.walk === 'dot')).toMatchObject({ to: [[5, 4]], path: ['up'], off: true })
    const packet = walks('c3.packet').filter((w) => w.walk === 'marjoram.bike')
    expect(packet[0]).toMatchObject({ toward: 'loin' })
    expect(packet[1]).toMatchObject({ off: true })
  })
})

describe('the collector', () => {
  it('has a black bike by the gate, and wheels it off down the lane with him', () => {
    const flags = ['c2', 'c2.lane']
    expect(ids('lowfield.yard', flags)).toContain('collector.bike')
    expect(ids('lowfield.yard', [...flags, 'c2.collector'])).not.toContain('collector.bike')
    const bike = MAPS['lowfield.yard']!.npcs.find((n) => n.id === 'collector.bike')!
    expect(bike.who).toBe('bike.rider')
    const steps = flat(SCRIPTS['c2.lane.done']!)
    const i = steps.findIndex((s) => 'walk' in s && s.walk === 'collector.bike' && !!s.together)
    const j = steps.findIndex((s) => 'walk' in s && s.walk === 'collector')
    expect(i).toBeGreaterThan(-1)
    expect(j).toBe(i + 1)
  })
})

describe('midsummer: Marjoram back out, the riders under a fade', () => {
  it('she comes back out of the door and walks to Tusker before the lights, and the riders come in under a fade', () => {
    const steps = SCRIPTS['c4.night']!
    const at = (pred: (s: Step) => boolean) => steps.findIndex(pred)
    const come = at((s) => 'come' in s && s.come === 'marjoram.night')
    const walk = at((s) => 'walk' in s && s.walk === 'marjoram.night')
    const out = at((s) => 'fade' in s && s.fade === 'out')
    const lights = at((s) => 'set' in s && s.set === 'c4.lights')
    const back = at((s) => 'fade' in s && s.fade === 'in')
    expect(come).toBeGreaterThan(-1)
    expect(walk).toBeGreaterThan(come)
    expect(out).toBeGreaterThan(walk)
    expect(lights).toBeGreaterThan(out)
    expect(back).toBeGreaterThan(lights)
    expect(JSON.stringify(steps)).toContain('as she comes back out to stand by Tusker')
    expect(JSON.stringify(steps)).not.toContain('Then she comes back out')
  })
  it('a come beat carries who, where and which way', () => {
    const r = start([{ come: 'a', at: [3, 4], dir: 'down' }] as Step[], new Set())
    expect(next(r).beat).toEqual({ kind: 'come', who: 'a', at: [3, 4], dir: 'down' })
  })
})

describe('the green after the Fair', () => {
  it('Tusker is at the family stall for the supper, and on the road for the prize-giving', () => {
    const supper = ids('lowfield.green', ['c3', 'c3.letter', 'c3-fair.done'])
    expect(supper).toContain('tusker.supper')
    expect(supper).not.toContain('tusker.fair')
    const prize = ids('lowfield.green', ['c3', 'c3.letter', 'c3-fair.done', 'c3.prize'])
    expect(prize).toContain('tusker.prize')
    expect(prize).not.toContain('tusker.supper')
    expect(ids('lowfield.green', ['c3', 'c3.letter'])).toContain('tusker.fair')
    const t = MAPS['lowfield.green']!.npcs.find((n) => n.id === 'tusker.supper')!
    expect(t.y).toBe(10)
  })
  it('Bracken lies by Barnaby at the prize-giving, not alone at the empty stall', () => {
    const prize = ids('lowfield.green', ['c3', 'c3.letter', 'c3-fair.done', 'c3.prize'])
    expect(prize).toContain('bracken.prize')
    expect(prize).not.toContain('bracken.supper')
  })
  it('nobody stands on anyone at the supper or the prize-giving', () => {
    for (const set of [['c3', 'c3.letter', 'c3-fair.done'], ['c3', 'c3.letter', 'c3-fair.done', 'c3.packet'], ['c3', 'c3.letter', 'c3-fair.done', 'c3.prize']]) {
      const shown = npcsShown(MAPS['lowfield.green']!, new Set(set))
      const tiles = shown.map((n) => `${n.x},${n.y}`)
      expect(new Set(tiles).size, set.join(' ')).toBe(tiles.length)
    }
  })
})

describe('Coyle at his loft in Chapter 2', () => {
  it('never stands on the ways into the corner', () => {
    const c = MAPS['lowfield.lane']!.npcs.find((n) => n.id === 'coyle.loft')!
    expect(c.keepOff).toEqual([[15, 27], [16, 27]])
    expect(c.keepOff!.some(([x, y]) => x === c.x && y === c.y)).toBe(false)
  })
})
