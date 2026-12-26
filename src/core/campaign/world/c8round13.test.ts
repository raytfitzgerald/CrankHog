// Chapter 8's thirteenth playtest, held: Gristle's camp line moves on once the night's been had, and the chase is
// told by the seconds he really pedalled, a long stretch with no power counting as stopping, so two minutes hard and
// then coasting to the clock is never the whole heath, and the flags that tell it agree with each other.
import { describe, expect, it } from 'vitest'
import { answer, call, keptUp, next, NO_POWER, RIDES, SCRIPTS, start, STOPPED_S, surgedEarly, untilStopped, type Run } from './index'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c2-hester.done', 'c3', 'c3.letter', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const C7_DONE = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.choice', 'gristle', 'c5.done', 'c6', 'c6-kidlet.won', 'c6-agathe.won', 'c6.done', 'c6.choice', 'c7', 'c7.in', 'c7-ambush.won', 'c7-hootlet.won', 'c7-sable.won', 'c7.choice', 'c7.done', 'moth']
const DUSK = [...C7_DONE, 'c8', 'c8-heath.won', 'c8.chase.ridden', 'c8.isolde', 'dusk']
const MORNING = [...C7_DONE, 'c8', 'c8-heath.won', 'c8.chase.ridden', 'c8.isolde', 'c8.isolde.morning']

const said = (script: string, flags: string[]): string => {
  const out: string[] = []
  let run: Run = start(SCRIPTS[script]!, new Set(flags))
  for (let i = 0; i < 200; i++) {
    const o = next(run); run = o.run
    if (o.beat.kind === 'done') break
    if (o.beat.kind === 'choice') run = answer(run, 0)
    if (o.beat.kind === 'run') run = call(run, SCRIPTS[o.beat.script]!)
    if (o.beat.kind === 'narrate' || o.beat.kind === 'say') out.push(o.beat.text)
  }
  return out.join(' ')
}

describe('p1-2: Gristle at the camp, before the night and after it', () => {
  it('at dusk he will lie across the tent door', () => {
    expect(said('c8.gristle.with.camp', DUSK)).toContain('He\u2019ll lie down across the tent door anyway.')
  })
  it('from first light he did, and nothing says he will', () => {
    const t = said('c8.gristle.with.camp', MORNING)
    expect(t).toContain('lay across the tent door all night')
    expect(t).not.toContain('He\u2019ll lie down')
    // (one short line, in the game's own punctuation)
    expect(t).not.toMatch(/\u2014|!/)
  })
})

describe('p1-S1: the chase counts what was pedalled', () => {
  const chase = RIDES['c8.chase']!
  const secs = (n: number, v: number) => Array.from({ length: n }, () => v)
  const flags = (samples: readonly number[]) => {
    const ridden = untilStopped(samples)
    return { all: ridden.length >= chase.goodAfter! * 60, kept: keptUp(ridden, chase), even: !surgedEarly(ridden) }
  }
  it('two minutes hard, then coasting to the clock: two minutes, not the whole heath, and told as out hard', () => {
    const s = [...secs(120, 1.4), ...secs(1080, 0)]
    expect(untilStopped(s)).toHaveLength(120)
    expect(flags(s)).toEqual({ all: false, kept: true, even: false })
  })
  it('the same coasting as pressing stop at the same moment', () => {
    expect(flags([...secs(120, 1.4), ...secs(1080, 0)])).toEqual(flags(secs(120, 1.4)))
    expect(flags([...secs(720, 1.1), ...secs(480, 0)])).toEqual(flags(secs(720, 1.1)))
  })
  it('a freewheel shorter than a minute is still riding; the whole heath at the Fury line is the whole heath, kept', () => {
    const s = [...secs(400, 1.05), ...secs(STOPPED_S - 1, 0), ...secs(400, 1.05), ...secs(400, 1.05)]
    expect(untilStopped(s)).toHaveLength(s.length)
    expect(flags(secs(1200, 1.02))).toEqual({ all: true, kept: true, even: true })
  })
  it('only no power at all counts toward stopping, and a stop at the start leaves nothing ridden', () => {
    expect(untilStopped([...secs(30, 0.6), ...secs(90, NO_POWER), ...secs(30, 0)])).toHaveLength(150)
    expect(untilStopped(secs(200, 0))).toHaveLength(0)
    expect(flags(secs(200, 0))).toEqual({ all: false, kept: false, even: true })
  })
  it('the chase is the only story ride judged this way (an open ride that asks for time)', () => {
    expect(Object.values(RIDES).filter((r) => r.open && r.goodAfter).map((r) => r.id)).toEqual(['c8.chase'])
  })
})
