// Chapter 8's fifteenth playtest, held: a chase mostly coasted is never told as the whole heath kept up, a chase never
// pedalled is never praised as ridden with sense, and Gristle at the wood's edge says nothing of the Wardens' camp
// before Isolde has found Loin.
import { describe, expect, it } from 'vitest'
import { answer, call, companionNow, keptUp, next, NO_POWER, pedalled, pick, RIDES, SCRIPTS, start, surgedEarly, timesFlags, withPlace, type Run } from './index'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c2-hester.done', 'c3', 'c3.letter', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const C7_DONE = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.choice', 'gristle', 'c5.done', 'c6', 'c6-kidlet.won', 'c6-agathe.won', 'c6.done', 'c6.choice', 'c7', 'c7.in', 'c7-ambush.won', 'c7-hootlet.won', 'c7-sable.won', 'c7.choice', 'c7.done', 'moth']
const HEATH = [...C7_DONE, 'c8', 'c8-heath.won']
const chase = RIDES['c8.chase']!
const secs = (n: number, v: number): number[] => Array.from({ length: n }, () => v)
const repeat = (n: number, part: number[]): number[] => Array.from({ length: n }, () => part).flat()

/** The chase's flags as finishRide sets them (an open ride that asks for time). */
const chaseFlags = (samples: readonly number[]): string[] => {
  const { judged, seconds, pushed } = pedalled(samples)
  return [
    'c8.chase.ridden',
    ...(seconds >= chase.goodAfter! * 60 ? ['c8.chase.all'] : []),
    ...(pushed.some((s) => s >= NO_POWER) && !surgedEarly(pushed) ? ['c8.chase.even'] : []),
    ...(keptUp(judged, chase) ? ['c8.chase.kept'] : []),
    ...timesFlags(judged, chase),
  ]
}

const said = (script: string, flags: Iterable<string>): string => {
  const out: string[] = []
  let run: Run = start(SCRIPTS[script]!, new Set(flags))
  for (let i = 0; i < 400; i++) {
    const o = next(run); run = o.run
    if (o.beat.kind === 'done') break
    if (o.beat.kind === 'choice') run = answer(run, 0)
    if (o.beat.kind === 'run') run = call(run, SCRIPTS[o.beat.script]!)
    if (o.beat.kind === 'narrate' || o.beat.kind === 'say') out.push(o.beat.text)
  }
  return out.join(' ')
}
const found = (f: string[]) => said('c8.chase.done', [...HEATH, ...f])
const ask = (f: string[]) => said('c8.form.ask', [...HEATH, ...f, 'c8.isolde', 'c8.isolde.morning'])
const debrief = (f: string[]) => said('c8.drills.done', [...HEATH, ...f, 'c8.isolde', 'c8.isolde.morning', 'c8.form', 'c8.drills.ridden', 'c8.drills.good'])

const WHOLE = 'after one of them and then another, till there aren\u2019t any to be after'
const KEPT_WHOLE = 'kept there, the whole heath of it'
const SENSE = 'rode like one with sense'

describe('p2-1: a chase mostly coasted is never the whole heath kept up', () => {
  it('5 s at 120 % a minute for 20 minutes: neither all nor kept', () => {
    const s = repeat(20, [...secs(5, 1.2), ...secs(55, 0)])
    expect(pedalled(s).seconds).toBeLessThan(600)
    const f = chaseFlags(s)
    expect(f).not.toContain('c8.chase.all')
    expect(f).not.toContain('c8.chase.kept')
    expect(found(f)).not.toContain(WHOLE)
    expect(debrief(f)).not.toContain(KEPT_WHOLE)
    // a few seconds hard each minute is still out over the top, never ridden with sense
    expect(f).not.toContain('c8.chase.even')
    expect(ask(f)).not.toContain(SENSE)
  })
  it('30 s on and 50 s off (37 % pedalled): neither all nor kept', () => {
    const f = chaseFlags(repeat(15, [...secs(30, 1.2), ...secs(50, 0)]))
    expect(f).not.toContain('c8.chase.all')
    expect(f).not.toContain('c8.chase.kept')
    expect(found(f)).not.toContain(WHOLE)
  })
  it('pedalled more than freewheeled still counts the short freewheels as riding', () => {
    expect(pedalled(repeat(15, [...secs(50, 1.2), ...secs(30, 0)])).seconds).toBe(1200)
    const f = chaseFlags(repeat(5, [...secs(190, 1.3), ...secs(50, 0)]))
    expect(f).toEqual(expect.arrayContaining(['c8.chase.all', 'c8.chase.kept']))
  })
  it('p1\u2019s mixes tell as they did', () => {
    const m1 = chaseFlags([...secs(60, 0), ...secs(300, 1.2), ...secs(75, 0), ...secs(754, 1.2)])
    expect(m1).toEqual(expect.arrayContaining(['c8.chase.all', 'c8.chase.kept']))
    const m2 = chaseFlags([...secs(111, 1.1), ...repeat(5, [...secs(65, 0), ...secs(120, 1.1)]), ...secs(65, 0), ...secs(89, 1.1)])
    expect(m2).toEqual(expect.arrayContaining(['c8.chase.all', 'c8.chase.kept']))
    const m3 = chaseFlags([...secs(892, 1), ...secs(239, 0), ...secs(59, 1)])
    expect(m3).toEqual(expect.arrayContaining(['c8.chase.all', 'c8.chase.even', 'c8.chase.kept']))
    const m4 = chaseFlags([...secs(591, 1.3), ...secs(599, 0.3)])
    expect(m4).toContain('c8.chase.all')
    expect(m4).not.toContain('c8.chase.kept')
    const m7 = chaseFlags(repeat(7, [...secs(80, 1.2), ...secs(90, 0)]))
    expect(m7).toContain('c8.chase.kept')
    expect(m7).not.toContain('c8.chase.all')
    const m9 = chaseFlags([...secs(291, 1), ...secs(120, 0), ...secs(238, 1)])
    expect(m9).toEqual(expect.arrayContaining(['c8.chase.even', 'c8.chase.kept']))
    expect(m9).not.toContain('c8.chase.all')
  })
})

describe('p2-2: a chase never pedalled is never ridden with sense', () => {
  it('no power at all to the clock: not even, and Isolde takes the other ask', () => {
    const f = chaseFlags(secs(200, 0))
    expect(f).not.toContain('c8.chase.even')
    expect(ask(f)).not.toContain(SENSE)
    expect(ask(f)).toContain('That\u2019s fine on your own')
  })
  it('ridden even, she still says it', () => {
    const f = chaseFlags(secs(1190, 1))
    expect(f).toContain('c8.chase.even')
    expect(ask(f)).toContain(SENSE)
  })
})

describe('p1-1: Gristle at the wood\u2019s edge before Isolde', () => {
  const edge = (f: string[]) => {
    const flags = withPlace(new Set(f), 'gloamwood.edge')
    return pick(companionNow(flags)!.talk, flags)!.script
  }
  it('from the hold-up to Isolde\u2019s offer it\u2019s Chapter 7\u2019s edge line', () => {
    expect(edge([...C7_DONE, 'c8'])).toBe('c7.gristle.with.done')
    expect(edge([...HEATH])).toBe('c7.gristle.with.done')
    expect(edge([...HEATH, 'c8.chase.ridden'])).toBe('c7.gristle.with.done')
    expect(said(edge([...HEATH]), withPlace(new Set(HEATH), 'gloamwood.edge'))).not.toContain('Wardens')
  })
  it('once Isolde has found him, the camp line', () => {
    expect(edge([...HEATH, 'c8.chase.ridden', 'c8.isolde'])).toBe('c8.gristle.with.edge')
  })
})
