// Chapter 8's fourteenth playtest, held: the chase ends only at a stop he never pedals on from, and is judged on the
// seconds he pedalled, so a slow clip-in, a drink stop, short freewheels or a last freewheel under a minute never tell
// the whole heath as a few minutes, or as out hard and faded, in the found scene, the morning or the drills debrief.
import { describe, expect, it } from 'vitest'
import { answer, call, keptUp, next, pedalled, RIDES, SCRIPTS, start, STOPPED_S, surgedEarly, timesFlags, untilStopped, type Run } from './index'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c2-hester.done', 'c3', 'c3.letter', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const C7_DONE = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.choice', 'gristle', 'c5.done', 'c6', 'c6-kidlet.won', 'c6-agathe.won', 'c6.done', 'c6.choice', 'c7', 'c7.in', 'c7-ambush.won', 'c7-hootlet.won', 'c7-sable.won', 'c7.choice', 'c7.done', 'moth']
const HEATH = [...C7_DONE, 'c8', 'c8-heath.won']
const chase = RIDES['c8.chase']!
const secs = (n: number, v: number): number[] => Array.from({ length: n }, () => v)
const repeat = (n: number, part: number[]): number[] => Array.from({ length: n }, () => part).flat()

/** The chase's flags as finishRide sets them (an open ride that asks for time). */
const chaseFlags = (samples: readonly number[]): string[] => {
  const { judged, seconds } = pedalled(samples)
  return [
    'c8.chase.ridden',
    ...(seconds >= chase.goodAfter! * 60 ? ['c8.chase.all'] : []),
    ...(!surgedEarly(judged) ? ['c8.chase.even'] : []),
    ...(keptUp(judged, chase) ? ['c8.chase.kept'] : []),
    ...timesFlags(judged, chase),
  ]
}

const said = (script: string, flags: string[]): string => {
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
/** The drills debrief after the line and the drills both ridden clean (no drills flags): yesterday's chase. */
const debrief = (f: string[]) => said('c8.drills.done', [...HEATH, ...f, 'c8.isolde', 'c8.isolde.morning', 'c8.form', 'c8.drills.ridden', 'c8.drills.good'])

const WHOLE = 'after one of them and then another, till there aren\u2019t any to be after'
const WHOLE_ISOLDE = 'and then the whole heath'
const KEPT_WHOLE = 'kept there, the whole heath of it'
const FADED = 'all of it out in the first minutes'
const SHORT = 'a few minutes of it'

describe('p1-1: only the last stretch is the stop', () => {
  it('a slow clip-in (74 s, then 18:44 at FTP) is the whole heath, even and kept', () => {
    const s = [...secs(74, 0), ...secs(1124, 1)]
    expect(pedalled(s).seconds).toBe(1124)
    const f = chaseFlags(s)
    expect(f).toEqual(expect.arrayContaining(['c8.chase.all', 'c8.chase.even', 'c8.chase.kept']))
    expect(found(f)).toContain(WHOLE)
    expect(found(f)).toContain(WHOLE_ISOLDE)
    expect(found(f)).not.toContain(SHORT)
  })
  it('a 70 s drink stop five minutes in, then ridden to the clock, is the whole heath', () => {
    const s = [...secs(291, 1), ...secs(70, 0), ...secs(829, 1)]
    expect(untilStopped(s)).toHaveLength(s.length)
    expect(pedalled(s).seconds).toBe(1120)
    const f = chaseFlags(s)
    expect(f).toEqual(expect.arrayContaining(['c8.chase.all', 'c8.chase.even', 'c8.chase.kept']))
    expect(found(f)).toContain(WHOLE)
    expect(found(f)).not.toContain('You didn\u2019t get far')
  })
  it('a long stop he pedals on from counts out of the time ridden', () => {
    expect(pedalled([...secs(120, 1.4), ...secs(600, 0), ...secs(120, 1.4)]).seconds).toBe(240)
  })
})

describe('p1-2: freewheels under a minute never count against him', () => {
  it('130 % with a 50 s freewheel every four minutes: the whole heath, kept, never behind, and the debrief agrees', () => {
    const s = repeat(5, [...secs(190, 1.3), ...secs(50, 0)])
    expect(s).toHaveLength(1200)
    const f = chaseFlags(s)
    expect(f).toEqual(expect.arrayContaining(['c8.chase.all', 'c8.chase.kept']))
    expect(f.some((x) => x.startsWith('c8.chase.behind.'))).toBe(false)
    expect(f).not.toContain('c8.chase.even')
    expect(found(f)).toContain(WHOLE)
    expect(debrief(f)).toContain(KEPT_WHOLE)
    expect(debrief(f)).not.toContain(FADED)
  })
  it('130 % to 19:05, then a freewheel of the last 55 s: the whole heath, kept', () => {
    const s = [...secs(1145, 1.3), ...secs(55, 0)]
    expect(untilStopped(s)).toHaveLength(1200)
    const f = chaseFlags(s)
    expect(f).toEqual(expect.arrayContaining(['c8.chase.all', 'c8.chase.kept']))
    expect(f.some((x) => x.startsWith('c8.chase.behind.'))).toBe(false)
    expect(found(f)).toContain(WHOLE)
    expect(debrief(f)).toContain(KEPT_WHOLE)
  })
  it('a last coast over a minute is the stop: 130 % for 15 minutes then coasting is the whole heath, kept', () => {
    const s = [...secs(900, 1.3), ...secs(300, 0)]
    expect(pedalled(s)).toEqual({ judged: secs(900, 1.3), seconds: 900, pushed: secs(900, 1.3) })
    const f = chaseFlags(s)
    expect(f).toEqual(expect.arrayContaining(['c8.chase.all', 'c8.chase.kept']))
    expect(debrief(f)).toContain(KEPT_WHOLE)
  })
  it('two minutes hard then coasting to the clock is still two minutes, out hard', () => {
    const s = [...secs(120, 1.4), ...secs(1080, 0)]
    const f = chaseFlags(s)
    expect(f).not.toContain('c8.chase.all')
    expect(found(f)).toContain('flat out from the first turn of the pedals')
    expect(debrief(f)).toContain('kept there, a few minutes of it')
  })
  it('out hard and faded (still pedalling) is still told as faded', () => {
    const s = [...secs(300, 1.5), ...secs(900, 0.15)]
    const f = chaseFlags(s)
    expect(f).toContain('c8.chase.all')
    expect(f).not.toContain('c8.chase.kept')
    expect(debrief(f)).toContain(FADED)
  })
  it('a freewheel just under a minute at the end is riding, a minute is the stop', () => {
    expect(untilStopped([...secs(600, 1), ...secs(STOPPED_S - 1, 0)])).toHaveLength(600 + STOPPED_S - 1)
    expect(untilStopped([...secs(600, 1), ...secs(STOPPED_S, 0)])).toHaveLength(600)
  })
})
