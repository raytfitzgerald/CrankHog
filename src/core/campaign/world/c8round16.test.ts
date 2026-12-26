// Chapter 8's sixteenth playtest, held: a chase never pedalled (sat to the clock, or stopped) is told as never got
// going, never as a surge that blew up, in the found scene, Isolde's ask and the drills debrief.
import { describe, expect, it } from 'vitest'
import { answer, call, keptUp, next, NO_POWER, pedalled, RIDES, SCRIPTS, start, surgedEarly, timesFlags, type Run } from './index'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c2-hester.done', 'c3', 'c3.letter', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const C7_DONE = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.choice', 'gristle', 'c5.done', 'c6', 'c6-kidlet.won', 'c6-agathe.won', 'c6.done', 'c6.choice', 'c7', 'c7.in', 'c7-ambush.won', 'c7-hootlet.won', 'c7-sable.won', 'c7.choice', 'c7.done', 'moth']
const HEATH = [...C7_DONE, 'c8', 'c8-heath.won']
const chase = RIDES['c8.chase']!
const secs = (n: number, v: number): number[] => Array.from({ length: n }, () => v)

/** The chase's flags as finishRide sets them (an open ride that asks for time). */
const chaseFlags = (samples: readonly number[]): string[] => {
  const { judged, seconds, pushed } = pedalled(samples)
  const any = pushed.some((s) => s >= NO_POWER)
  return [
    'c8.chase.ridden',
    ...(seconds >= chase.goodAfter! * 60 ? ['c8.chase.all'] : []),
    ...(any && !surgedEarly(pushed) ? ['c8.chase.even'] : []),
    ...(keptUp(judged, chase) ? ['c8.chase.kept'] : []),
    ...(any ? [] : [chase.stillFlag!]),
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
const CAMP = ['c8.isolde', 'c8.isolde.morning']
const found = (f: string[]) => said('c8.chase.done', [...HEATH, ...f])
const ask = (f: string[]) => said('c8.form.ask', [...HEATH, ...f, ...CAMP])
const held = (f: string[]) => said('c8.drills.done', [...HEATH, ...f, ...CAMP, 'c8.form', 'c8.drills.ridden', 'c8.drills.good'])
const under = (f: string[]) => said('c8.drills.done', [...HEATH, ...f, ...CAMP, 'c8.form', 'c8.drills.ridden', 'c8.drills.under', 'c8.drills.behind.often'])

const SURGE = 'flat out from the first turn of the pedals'
const FIRE = 'man on fire'
const FIRST_MINUTES = 'all of it out in the first minutes'
const THE_HEATH = 'The heath.'
const STILL_FOUND = 'never really gets going'
const STILL_ASK = 'you never turned a pedal. So I don\u2019t know how you ride yet'
const STILL_HELD = 'And yesterday you never turned a pedal. So this is what one looks like.'

const tellsStill = (f: string[]) => {
  expect(f).toContain('c8.chase.still')
  expect(f).not.toContain('c8.chase.even')
  expect(f).not.toContain('c8.chase.all')
  const fs = found(f)
  expect(fs).toContain(STILL_FOUND)
  expect(fs).toContain('over the bars into the heather')
  expect(fs).not.toContain(SURGE)
  const a = ask(f)
  expect(a).toContain(STILL_ASK)
  expect(a).not.toContain(FIRE)
  const h = held(f)
  expect(h).toContain(STILL_HELD)
  expect(h).not.toContain(FIRST_MINUTES)
  expect(h).not.toContain(THE_HEATH)
  expect(h).not.toContain('Good.')
  const u = under(f)
  expect(u).toContain('Nobody\u2019s going to wait for you')
  expect(u).not.toContain(FIRST_MINUTES)
  expect(u).not.toContain(THE_HEATH)
}

describe('p1-1: a chase never pedalled is never told as a surge', () => {
  it('sat to the clock with no power', () => tellsStill(chaseFlags(secs(1200, 0))))
  it('no power, then Z at 3:00', () => tellsStill(chaseFlags(secs(180, 0))))
  it('a few seconds under the no-power line are still never pedalled', () => tellsStill(chaseFlags(secs(600, NO_POWER / 2))))
  it('a pedalled ride is told as before', () => {
    // all out then faded (p1's M4): the surge, the man on fire, the first minutes
    const m4 = chaseFlags([...secs(591, 1.3), ...secs(599, 0.3)])
    expect(m4).not.toContain('c8.chase.still')
    expect(found(m4)).not.toContain(STILL_FOUND)
    expect(ask(m4)).toContain(FIRE)
    // ridden even and stopped a few minutes in: the even lines
    const even = chaseFlags([...secs(292, 1), ...secs(119, 0), ...secs(249, 1)])
    expect(even).not.toContain('c8.chase.still')
    expect(found(even)).not.toContain(STILL_FOUND)
    expect(ask(even)).toContain('rode like one with sense')
    // a short burst then stopped: the blow-up, as before
    const burst = chaseFlags([...secs(150, 1.6), ...secs(30, 0)])
    expect(burst).not.toContain('c8.chase.still')
    expect(found(burst)).toContain(SURGE)
    expect(held(burst)).toContain(THE_HEATH)
    expect(held(burst)).not.toContain(STILL_HELD)
  })
})

