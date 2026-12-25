// Chapter 8's sixth playtest, held: the bracket's drags judged apart from the easy riding (p2's cases played through
// the ride's own judgements), Ivo catching up with the roads question, the hold-up's "round us" only after going round,
// the trestle bare once the twins are gone, the book's "Wren paid for those", Isolde remembering the question, and the
// second Warden stood clear of the crab and everyone else.
import { describe, expect, it } from 'vitest'
import { answer, call, MAPS, next, SCRIPTS, start, type Run } from './index'
import { DRAG_SPRINT, dragFlags, dragSpans, easyPart, RIDES, rideShare, rodeOver, rodeUnder, timesFlags, wentOver } from './rides'
import type { Step } from '../../world/types'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c2-hester.done', 'c3', 'c3.letter', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const C7_DONE = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.choice', 'gristle', 'c5.done', 'c6', 'c6-kidlet.won', 'c6-agathe.won', 'c6.done', 'c6.choice', 'c7', 'c7.in', 'c7-ambush.won', 'c7-hootlet.won', 'c7-sable.won', 'c7.choice', 'c7.done', 'moth']
const CAMP = [...C7_DONE, 'c8', 'c8-heath.won', 'c8.chase.ridden', 'c8.isolde', 'c8.isolde.morning']
const C8_PAN = [...CAMP, 'c8.form', 'c8.drills', 'fury.named', 'c8.pan', 'night']
const RAID_STOP = [...C8_PAN, 'c8.bracket', 'c8-twins.p1.won', 'c8-twins.won', 'squall', 'c8.raid', 'c8.raid.in', 'c8.raid.bikes', 'c8.raid.ask']
const DONE = [...C8_PAN, 'c8.bracket', 'c8-twins.p1.won', 'c8-twins.won', 'squall', 'c8.raid', 'c8.choice', 'c8.done']

const said = (script: string, flags: Set<string>, picks: readonly number[] = [0]): string[] => {
  const out: string[] = []
  let run: Run = start(SCRIPTS[script]!, flags)
  let n = 0
  for (let i = 0; i < 600; i++) {
    const o = next(run); run = o.run
    if (o.beat.kind === 'done') break
    if (o.beat.kind === 'choice') run = answer(run, picks[Math.min(n++, picks.length - 1)] ?? 0)
    if (o.beat.kind === 'run') run = call(run, SCRIPTS[o.beat.script]!)
    if (o.beat.kind === 'narrate' || o.beat.kind === 'say') out.push(o.beat.text)
  }
  for (const f of run.flags) flags.add(f)
  return out
}
const words = (script: string, fl: readonly string[], picks: readonly number[] = [0]) => said(script, new Set(fl), picks).join(' ')

const BRACKET = RIDES['c8.bracket']!
/** The bracket ridden second by second: `easy` between the drags, `drag(i)` in drag i (held `long` seconds past it). */
const ridden = (easy: number, drag: (i: number) => number, long = 0): number[] => {
  const spans = dragSpans(BRACKET)
  return Array.from({ length: BRACKET.minutes * 60 }, (_, s) => {
    const i = spans.findIndex(([a, b]) => s >= a && s < b + long)
    return i < 0 ? easy : drag(i)
  })
}
/** The flags the game leaves after the ride (game.ts finishRide, for a ride ridden for real). */
const flagsOf = (samples: readonly number[]): string[] => {
  const r = BRACKET, out: string[] = []
  if (rideShare(samples, r) >= r.goodShare) out.push(r.goodFlag)
  if (rodeOver(samples, r)) out.push('c8.bracket.over')
  if (rodeUnder(samples, r)) out.push('c8.bracket.under')
  if (wentOver(samples, r)) out.push('c8.bracket.ahead')
  return [...out, ...timesFlags(samples, r), ...dragFlags(samples, r)]
}
const debrief = (samples: readonly number[]) => words('c8.bracket.done', [...C8_PAN, 'c8.ivo.1', 'c8.bracket.ridden', ...flagsOf(samples)])
const FURY = 'like it was a drag', SLACK = 'nearly found out what', COLD = 'went cold', CLEAN = 'stopped smiling'

describe('the bracket: drags judged on their own', () => {
  it('the drags start on each "Go." and last 12, 15 and 20 s', () => {
    const goes = BRACKET.lines.filter((l) => l.who === 'loin' && l.text === 'Go.').map((l) => l.at)
    expect(BRACKET.drags?.map(([at]) => at)).toEqual(goes)
    expect(dragSpans(BRACKET).map(([a, b]) => b - a)).toEqual([12, 15, 20])
    expect(easyPart(ridden(0.6, () => 1.5), BRACKET)).toHaveLength(900 - 47)
    expect(easyPart(ridden(0.6, () => 1.5), BRACKET).every((s) => s === 0.6)).toBe(true)
  })
  it('p2 case 1: easy riding at 45 %, every drag at 150 %: too easy between, never the Fury line', () => {
    const f = flagsOf(ridden(0.45, () => 1.5))
    expect(f).toContain('c8.bracket.under')
    expect(f.some((x) => x.startsWith('c8.bracket.ahead'))).toBe(false)
    expect(f).not.toContain('c8.bracket.sat')
    const w = debrief(ridden(0.45, () => 1.5))
    expect(w).toContain(COLD)
    expect(w).not.toContain(FURY)
    expect(w).not.toContain(SLACK)
  })
  it('p2 case 2: flat at 60 %, never sprinting: the easy riding is in, but he sat up in every drag, and it says so', () => {
    const f = flagsOf(ridden(0.6, () => 0.6))
    expect(f).toEqual(expect.arrayContaining(['c8.bracket.won', 'c8.bracket.sat', 'c8.bracket.sat.all']))
    const w = debrief(ridden(0.6, () => 0.6))
    expect(w).toContain('He sat up in every drag')
    expect(w).toContain('beaten by a tyre')
    expect(w).not.toContain(CLEAN)
  })
  it('p2 case 3: flat at 45 %: the slack line, never the Fury line', () => {
    const w = debrief(ridden(0.45, () => 0.45))
    expect(w).toContain('He sat up in every drag')
    expect(w).not.toContain(FURY)
  })
  it('as briefed (65 % between, drags at 150 %), and drags held a few seconds long: clean', () => {
    for (const long of [0, 5]) {
      const f = flagsOf(ridden(0.65, () => 1.5, long))
      expect(f).toContain('c8.bracket.won')
      expect(f.some((x) => x.startsWith('c8.bracket.ahead') || x.startsWith('c8.bracket.sat'))).toBe(false)
      const w = debrief(ridden(0.65, () => 1.5, long))
      expect(w).toContain(CLEAN)
      for (const l of [FURY, SLACK, COLD]) expect(w).not.toContain(l)
    }
  })
  it('the easy minutes ridden over, drags sprinted: the Fury line', () => {
    expect(debrief(ridden(0.95, () => 1.5))).toContain(FURY)
  })
  it('one drag sat up in: "a drag", not "every drag"', () => {
    const w = debrief(ridden(0.65, (i) => (i === 1 ? 0.8 : 1.5)))
    expect(w).toContain('He sat up in a drag')
    expect(w).not.toContain('every drag')
  })
  it('never the opposite of how it was ridden, over a grid of ways to ride it', () => {
    for (const easy of [0.3, 0.45, 0.5, 0.6, 0.7, 0.85, 0.95, 1.1]) for (const drag of [0.5, 0.9, 1.15, 1.25, 1.5, 2]) {
      const s = ridden(easy, () => drag)
      const w = debrief(s)
      if (w.includes(FURY)) expect(easy).toBeGreaterThan(BRACKET.high)
      if (w.includes(COLD)) { expect(easy).toBeLessThan(BRACKET.low); expect(drag).toBeGreaterThanOrEqual(DRAG_SPRINT) }
      if (w.includes(SLACK)) expect(drag).toBeLessThan(DRAG_SPRINT)
      if (w.includes(CLEAN)) { expect(drag).toBeGreaterThanOrEqual(DRAG_SPRINT); expect(easy).toBeGreaterThanOrEqual(BRACKET.low) }
    }
  })
  it('a drag not reached yet is not judged; a ride with no drags has none', () => {
    expect(dragFlags(ridden(0.6, () => 0.6).slice(0, 95), BRACKET)).toEqual([])
    expect(dragFlags([0.5, 0.5], RIDES['c8.form']!)).toEqual([])
  })
})

describe('Ivo, the hold-up, the book and Isolde', () => {
  it('Ivo after the roads question: his own line, then short, and never "Ask her" again', () => {
    const fl = new Set([...RAID_STOP, 'c8.raid.roads'])
    const first = said('c8.ivo.held', fl).join(' ')
    expect(first).toContain('You asked her!')
    expect(first).not.toContain('Ask her.')
    expect(fl.has('c8.ivo.roads.heard')).toBe(true)
    expect(said('c8.ivo.held', fl).join(' ')).toBe('Nobody. Put it on a fan.')
    expect(words('c8.ivo.held', RAID_STOP)).toContain('Ask your Captain who paid for her roads.')
  })
  it('the hold-up lost too easy: "round us" only when a spin was ridden', () => {
    const base = [...C7_DONE, 'c8', 'c8-heath.lost', 'c8-heath.under']
    expect(words('c8-heath.after', [...base, 'c8-heath.spun'])).toContain('Round us, was it?')
    const plain = words('c8-heath.after', base)
    expect(plain).not.toContain('Round us')
    expect(plain).toContain('That\u2019s your best? Go round, piggy. Faster.')
  })
  it('the book, the line ridden too easy: Wren paid for the gaps', () => {
    const w = words('c8.table', [...C8_PAN, 'c8.form.under', 'c8.drills.ridden'])
    expect(w).toContain('Gaps on Wren\u2019s wheel: plenty. Wren paid for those.')
    expect(w).not.toContain('Pays for those too')
  })
  it('Isolde after the raid tags the roads question, only if it was asked', () => {
    for (const end of ['c8.twins.held', 'c8.twins.fined']) {
      expect(words('c8.isolde.after', [...DONE, end, 'c8.raid.roads'])).toContain('You asked me who pays for the roads.')
      expect(words('c8.isolde.after', [...DONE, end])).not.toContain('who pays')
    }
  })
})

describe('the Pan, drawn as it is', () => {
  const pan = MAPS['pan.flats']!
  it('Ivo\u2019s trestle is drawn bare once the twins are gone, and full till then', () => {
    const bare = (pan.decor ?? []).filter((d) => d.who.startsWith('trestle.bare'))
    expect(bare.map((d) => [d.x, d.y])).toEqual([[3, 3], [4, 3], [5, 3]])
    for (const d of bare) expect(d.when).toEqual(['c8.twins.gone'])
  })
  it('the second Warden stands clear of the crab and everyone at the raid, where his walk in ends', () => {
    const w2 = pan.npcs.find((n) => n.id === 'warden.pan2')!
    const raid = new Set(RAID_STOP)
    const holds = (when?: readonly string[]) => (when ?? []).every((f) => (f.startsWith('!') ? !raid.has(f.slice(1)) : raid.has(f)))
    for (const n of pan.npcs) if (n !== w2 && holds(n.when)) expect(Math.max(Math.abs(n.x - w2.x), Math.abs(n.y - w2.y)), n.id).toBeGreaterThanOrEqual(2)
    for (const d of pan.decor ?? []) if (d.block && d.who !== 'blank' && holds(d.when)) expect(Math.max(Math.abs(d.x - w2.x), Math.abs(d.y - w2.y)), d.who).toBeGreaterThanOrEqual(2)
    const crab = pan.npcs.find((n) => n.id === 'crab')!
    // (round 7) moved east of the line to (14,8): still two tiles clear of the crab, whichever way
    expect(Math.max(Math.abs(crab.x - w2.x), Math.abs(crab.y - w2.y))).toBeGreaterThanOrEqual(2)
    const walk = (SCRIPTS['c8.raid'] ?? []).find((s): s is Extract<Step, { walk: string }> => 'walk' in s && s.walk === 'warden.pan2' && 'path' in s)!
    const end = walk.path!.reduce<[number, number]>(([x, y], d) => [x + (d === 'right' ? 1 : d === 'left' ? -1 : 0), y + (d === 'down' ? 1 : d === 'up' ? -1 : 0)], [1, 8]) // (round 10) comes in at (1,8)
    expect(end).toEqual([w2.x, w2.y])
  })
})
