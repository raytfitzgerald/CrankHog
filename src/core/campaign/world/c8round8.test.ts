// Chapter 8's eighth playtest, held (the sideways phone's ride picture is in features/pokehog/phone-room.test.ts): a
// drag's asked-for seconds never counted as Fury, cold easy minutes told as cold with only some drags sat up in, Fenn's
// rematch advice, Isolde not naming the Pan before her brief, "you went round" after a guard first, the raid's walk in
// a tile clear of the crab, and the lamp moth at the Pan's lamps.
import { describe, expect, it } from 'vitest'
import { answer, call, MAPS, next, SCRIPTS, start, type Run } from './index'
import { DRAG_SPRINT, dragFlags, dragSpans, furyOf, RIDES, rideShare, rodeOver, rodeUnder, timesFlags, wentOver } from './rides'
import { wentRoundOver } from '../story'
import type { Step } from '../../world/types'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c2-hester.done', 'c3', 'c3.letter', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const C7_DONE = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.choice', 'gristle', 'c5.done', 'c6', 'c6-kidlet.won', 'c6-agathe.won', 'c6.done', 'c6.choice', 'c7', 'c7.in', 'c7-ambush.won', 'c7-hootlet.won', 'c7-sable.won', 'c7.choice', 'c7.done', 'moth']
const CAMP = [...C7_DONE, 'c8', 'c8-heath.won', 'c8.chase.ridden', 'c8.isolde', 'c8.isolde.morning']
const C8_PAN = [...CAMP, 'c8.form', 'c8.drills', 'fury.named', 'c8.pan', 'night']

const said = (script: string, flags: Set<string>, picks: readonly number[] = [0]): string[] => {
  const out: string[] = []
  let run: Run = start(SCRIPTS[script]!, flags)
  let n = 0
  for (let i = 0; i < 600; i++) {
    const o = next(run); run = o.run
    if (o.beat.kind === 'done') break
    if (o.beat.kind === 'choice') { if (n >= picks.length) break; run = answer(run, picks[n++] ?? 0) }
    if (o.beat.kind === 'run') run = call(run, SCRIPTS[o.beat.script]!)
    if (o.beat.kind === 'narrate' || o.beat.kind === 'say') out.push(o.beat.text)
  }
  return out
}
const words = (script: string, fl: readonly string[]) => said(script, new Set(fl), []).join(' ')

const BRACKET = RIDES['c8.bracket']!
const ridden = (easy: number, drag: (i: number) => number): number[] => {
  const spans = dragSpans(BRACKET)
  return Array.from({ length: BRACKET.minutes * 60 }, (_, s) => {
    const i = spans.findIndex(([a, b]) => s >= a && s < b)
    return i < 0 ? easy : drag(i)
  })
}
const flagsOf = (samples: readonly number[]): string[] => {
  const r = BRACKET, out: string[] = []
  if (rideShare(samples, r) >= r.goodShare) out.push(r.goodFlag)
  if (rodeOver(samples, r)) out.push('c8.bracket.over')
  if (rodeUnder(samples, r)) out.push('c8.bracket.under')
  if (wentOver(samples, r)) out.push('c8.bracket.ahead')
  return [...out, ...timesFlags(samples, r), ...dragFlags(samples, r)]
}
const debrief = (samples: readonly number[]) => said('c8.bracket.done', new Set([...C8_PAN, 'c8.ivo.1', 'c8.bracket.ridden', ...flagsOf(samples)]), []).join(' ')
const COLD = 'He rode the easy minutes so easy he went cold'
const ASLEEP = 'Not four minutes asleep'
const SLACK_ONE = 'He sat up in a drag when the lamp dropped'

describe('Fury on the bracket', () => {
  it('a drag sprinted as asked is never Fury', () => {
    expect(furyOf(ridden(0.7, () => 1.5), BRACKET)).toBe(0)
  })
  it('the easy minutes ridden over the line still are, drags left out', () => {
    const drags = dragSpans(BRACKET).reduce((n, [a, b]) => n + b - a, 0)
    expect(furyOf(ridden(1.1, () => 1.5), BRACKET)).toBe(BRACKET.minutes * 60 - drags)
  })
  it('a ride with no drags counts every second over its line, as before', () => {
    const form = RIDES['c8.drills']!
    expect(furyOf([0.5, (form.fury ?? 1) + 0.1, (form.fury ?? 1) + 0.2], form)).toBe(2)
    expect(DRAG_SPRINT).toBeGreaterThan(BRACKET.fury ?? 0)
  })
})

describe('cold easy minutes with some drags sat up in', () => {
  it('one sat: the cold line, the drag besides, and Wren\u2019s asleep line', () => {
    const d = debrief(ridden(0.45, (i) => (i === 1 ? 0.8 : 1.5)))
    expect(d).toContain(COLD)
    expect(d).toContain('And he sat up in one of them besides.')
    expect(d).toContain(ASLEEP)
    expect(d).not.toContain(SLACK_ONE)
  })
  it('two sat: two of them besides', () => {
    const d = debrief(ridden(0.45, (i) => (i === 2 ? 1.5 : 0.8)))
    expect(d).toContain(COLD)
    expect(d).toContain('And he sat up in two of the drags besides.')
  })
  it('every drag sat up in: the slack line, never the cold one', () => {
    const d = debrief(ridden(0.45, () => 0.8))
    expect(d).toContain('He sat up in every drag')
    expect(d).not.toContain(COLD)
  })
  it('easy minutes in the band with a drag sat up in: the slack line alone, as before', () => {
    const d = debrief(ridden(0.68, (i) => (i === 1 ? 0.8 : 1.5)))
    expect(d).toContain(SLACK_ONE)
    expect(d).not.toContain(COLD)
    expect(d).not.toContain('besides')
  })
  it('cold with every drag sprinted: the cold line, nothing besides', () => {
    const d = debrief(ridden(0.45, () => 1.5))
    expect(d).toContain(COLD)
    expect(d).not.toContain('besides')
  })
})

describe('lines', () => {
  it('Fenn\u2019s rematch: keep going into the fans', () => {
    const w = words('c8.fenn.again', [...C8_PAN, 'c8.bracket', 'c8-twins.lost'])
    expect(w).toContain('Keep going when the fans come on this time, Lowfield.')
    expect(w).not.toContain('look at the fans')
  })
  it('Isolde\u2019s drills ridden under never names the Pan before her brief', () => {
    const w = words('c8.drills.done', [...CAMP, 'c8.form', 'c8.form.easy', 'c8.drills.under', 'c8.chase.even'])
    expect(w).toContain('Nobody\u2019s going to wait for you where I\u2019m sending you.')
    expect(w).not.toContain('on the Pan')
  })
  it('the lamp moth has a look at the Pan\u2019s lamp, and only while it\u2019s along', () => {
    expect(words('c8.lamp', C8_PAN)).toContain('The lamp moth climbs up out of the crate')
    expect(words('c8.lamp', C8_PAN.filter((f) => f !== 'moth'))).not.toContain('moth climbs')
    expect((MAPS['pan.flats']!.things ?? []).some((t) => t.x === 8 && t.y === 3 && t.talk.some((k) => k.script === 'c8.lamp'))).toBe(true)
  })
})

describe('the hold-up: went round every round', () => {
  it('a guard first, then every strike a spin over its band: went round', () => {
    expect(wentRoundOver({ spins: 4, strikes: 4, spinsOver: 4 })).toBe(true)
  })
  it('one sprint among the spins, one spin in its band, or no spins: not', () => {
    expect(wentRoundOver({ spins: 4, strikes: 5, spinsOver: 4 })).toBe(false)
    expect(wentRoundOver({ spins: 4, strikes: 4, spinsOver: 3 })).toBe(false)
    expect(wentRoundOver({ spins: 0, strikes: 0, spinsOver: 0 })).toBe(false)
  })
})

describe('the raid\u2019s walk in', () => {
  const pan = MAPS['pan.flats']!
  const crab = pan.npcs.find((n) => n.id === 'crab')!
  const steps = SCRIPTS['c8.raid'] ?? []
  const comes = Object.fromEntries(steps.filter((s): s is Extract<Step, { come: string }> => 'come' in s).map((s) => [s.come, s.at]))
  const trail = (who: string): [number, number][] => {
    const w = steps.find((s): s is Extract<Step, { walk: string }> => 'walk' in s && s.walk === who && !!s.path)!
    const out: [number, number][] = [[...comes[who]!] as [number, number]]
    for (const d of w.path!) { const [x, y] = out[out.length - 1]!; out.push([x + (d === 'right' ? 1 : d === 'left' ? -1 : 0), y + (d === 'down' ? 1 : d === 'up' ? -1 : 0)]) }
    return out
  }
  for (const who of ['isolde.pan', 'warden.pan2', 'hask.pan', 'warden.pan']) {
    it(`${who}: a tile clear of the crab every step, on salt, ending where the map stands them`, () => {
      const t = trail(who)
      for (const [x, y] of t) {
        expect(Math.max(Math.abs(x - crab.x), Math.abs(y - crab.y)), `${x},${y}`).toBeGreaterThanOrEqual(2)
        expect('aSq').toContain(pan.rows[y]![x]!)
      }
      const n = pan.npcs.find((p) => p.id === who)!
      expect(t.at(-1)).toEqual([n.x, n.y])
    })
  }
})
