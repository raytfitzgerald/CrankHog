// Chapter 8's fourth playtest, held: the line ridden clean has its own ending; the drills count who came past, once or
// twice; easy riding is spoken to on the line and the drills; the chase's surge is only cited when there was one;
// Ivo's book, Isolde's fine and Squall after the raid; the held twins look held; Wren's hint and her loss lines by how
// she was ridden; the Wardens ride in in an arc; nobody sidesteps a face to face; the fans' sails answer Z.
import { describe, expect, it } from 'vitest'
import { canUse } from '../../battles'
import { playStoryRound, setUpFight, type StoryFight } from '../story'
import { answer, call, MAPS, next, npcsShown, SCRIPTS, start, type Run } from './index'
import { RIDES, surgedEarly } from './rides'
import { apart } from './apart'
import type { Step } from '../../world/types'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c2-hester.done', 'c3', 'c3.letter', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const C7_DONE = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.choice', 'gristle', 'c5.done', 'c6', 'c6-kidlet.won', 'c6-agathe.won', 'c6.done', 'c6.choice', 'c7', 'c7.in', 'c7-ambush.won', 'c7-hootlet.won', 'c7-sable.won', 'c7.choice', 'c7.done', 'moth']
const CAMP = [...C7_DONE, 'c8', 'c8-heath.won', 'c8.chase.ridden', 'c8.isolde', 'c8.isolde.morning']
const C8_PAN = [...CAMP, 'c8.form', 'c8.drills', 'fury.named', 'c8.pan', 'night', 'c8.bracket']
const DONE = [...C8_PAN, 'c8-twins.p1.won', 'c8-twins.won', 'squall', 'c8.raid', 'c8.done']

const said = (script: string, flags: Set<string>, choice = 0): string[] => {
  const out: string[] = []
  let run: Run = start(SCRIPTS[script]!, flags)
  for (let i = 0; i < 400; i++) {
    const o = next(run); run = o.run
    if (o.beat.kind === 'done') break
    if (o.beat.kind === 'choice') run = answer(run, choice)
    if (o.beat.kind === 'run') run = call(run, SCRIPTS[o.beat.script]!)
    if (o.beat.kind === 'narrate' || o.beat.kind === 'say') out.push(o.beat.text)
  }
  for (const f of run.flags) flags.add(f)
  return out
}
const words = (script: string, fl: string[], choice = 0) => said(script, new Set(fl), choice).join(' ')
const flat = (s: readonly Step[]): Step[] => s.flatMap((x) => {
  if ('if' in x) return [x, ...flat(x.then), ...flat(x.else ?? [])]
  if ('choice' in x) return [x, ...x.then.flatMap((b) => flat(b))]
  return [x]
})
const rideBy = (id: string, flags: Set<string>, plan: (f: StoryFight, round: number) => string, clean: number): string => {
  let f = setUpFight(id, 2, flags, 8) as StoryFight
  for (let r = 0; r < 60; r++) {
    const want = plan(f, r)
    const o = playStoryRound(f, { moveId: canUse(f.bout.a, want) ? want : 'push-on', clean })
    f = o.fight
    if (o.over) return o.over
  }
  return 'long'
}
const lines = (id: string, when?: string) => RIDES[id]!.lines.filter((l) => !when || l.when === when).map((l) => l.text)

describe('the rides say how they were ridden', () => {
  it('the line ridden clean gets its own ending, never the one for a rider who couldn\u2019t hold it', () => {
    const clean = words('c8.form.done', [...CAMP])
    expect(clean).toContain('held a wheel, once')
    for (const t of ['c8.form.under', 'c8.form.ahead.once']) expect(words('c8.form.done', [...CAMP, t])).not.toContain('held a wheel, once')
  })
  it('the drills count who came past: once, twice, or nobody', () => {
    const base = [...CAMP, 'c8.form']
    expect(words('c8.drills.done', [...base, 'c8.drills.behind.twice'])).toContain('Nearly, twice')
    expect(words('c8.drills.done', [...base, 'c8.drills.behind.once'])).toContain('Once I came up level with you')
    expect(words('c8.table', [...base, 'c8.drills', 'c8.drills.behind.twice'])).toContain('nobody past. Nearly, twice.')
    expect(words('c8.table', [...base, 'c8.drills', 'c8.drills.behind.once'])).toContain('Nearly, once.')
  })
  it('easy riding hears it on the line and the drills, and Wren\u2019s last word on the Pan fits how hard he\u2019s going', () => {
    expect(lines('c8.form', 'easy').length).toBeGreaterThanOrEqual(2)
    expect(lines('c8.drills', 'easy').length).toBeGreaterThanOrEqual(2)
    const late = RIDES['c8.bracket']!.lines.filter((l) => l.at === 0.9 && l.who === 'wren')
    expect(new Set(late.map((l) => l.when))).toEqual(new Set(['hard', 'in', 'easy']))
    expect(late.find((l) => l.when === 'easy')!.text).not.toContain('Easy now')
  })
  it('the chase\u2019s surge is cited only when there was one', () => {
    expect(RIDES['c8.chase']!.evenFlag).toBe('c8.chase.even')
    expect(surgedEarly(Array(300).fill(1.2))).toBe(true)
    expect(surgedEarly(Array(300).fill(0.9))).toBe(false)
    const even = words('c8.drills.done', [...CAMP, 'c8.form', 'c8.drills.under', 'c8.chase.even'])
    expect(even).not.toContain('heath')
    expect(words('c8.chase.done', [...C7_DONE, 'c8', 'c8-heath.won', 'c8.chase.even'])).toContain('a few minutes of it')
  })
  it('milestone and Wren\u2019s small words', () => {
    const all = JSON.stringify(SCRIPTS)
    expect(all).toContain('THE PAN, HALF A DAY')
    expect(all).toContain('asked to watch')
  })
})

describe('after the raid', () => {
  it('Ivo\u2019s book is gone from the trestle, taken by the Wardens or by Ivo', () => {
    expect(words('c8.book', [...DONE, 'c8.twins.held'])).toContain('The Wardens took the book')
    expect(words('c8.book', [...DONE])).toContain('Ivo took his book with him')
  })
  it('Isolde on the fine, and Squall watching Fenn', () => {
    expect(JSON.stringify(SCRIPTS)).toContain('Not one crown of it comes back to a road')
    expect(words('c8.squall', [...C8_PAN, 'c8.raid'])).toContain('watching Fenn now')
  })
  it('the held twins look held: the lurcher at the cart and a Warden on the rope; Ivo\u2019s cart line goes short', () => {
    const camp = MAPS['heath.camp']!
    const held = new Set([...DONE, 'c8.twins.held'])
    const ids = npcsShown(camp, held).map((n) => n.id)
    expect(ids).toContain('lurcher.cart')
    expect(ids).toContain('warden.cart')
    const fined = npcsShown(camp, new Set(DONE)).map((n) => n.id)
    expect(fined).not.toContain('lurcher.cart')
    const fl = new Set([...held])
    said('c8.ivo.cart', fl)
    expect(words('c8.ivo.cart', [...fl])).toContain('The wheel isn\u2019t arguing')
  })
  it('the Wardens ride in in an arc, nobody on anybody\u2019s tile', () => {
    const steps = flat(SCRIPTS['c8.raid.ask'] ?? []).concat(Object.values(SCRIPTS).flatMap((s) => flat(s)))
    const comes = steps.filter((s): s is Extract<Step, { come: string }> => 'come' in s && ['warden.pan', 'warden.pan2', 'isolde.pan', 'hask.pan'].includes(s.come))
    const at = comes.slice(0, 4).map((c) => `${c.at?.[0]},${c.at?.[1]}`)
    expect(new Set(at).size).toBe(4)
  })
})

describe('Wren', () => {
  it('her hint: open on Hedge Line, or put it up as she goes, then Bean Carry; both win at 85 %', () => {
    const hint = words('c8.wren.ask', [...CAMP])
    expect(hint).toContain('Hedge Line holds two rounds')
    for (const clean of [1, 0.85]) expect(rideBy('c8-wren', new Set(CAMP), (f, r) => (r === 0 ? 'smooth-operator' : 'whirl'), clean), `${clean}`).toBe('won')
  })
  it('her loss line says how she was ridden', () => {
    const lost = [...CAMP, 'c8.form', 'c8-wren.lost']
    expect(words('c8-wren.after', [...lost, 'c8-wren.guarded', 'c8-wren.under'])).toContain('You saw it coming')
    expect(words('c8-wren.after', [...lost, 'c8-wren.guarded'])).toContain('You had my start covered')
    expect(words('c8-wren.after', [...lost, 'c8-wren.under'])).toContain('and then you sat up')
  })
})

describe('standing and things', () => {
  it('face to face across a tile, up and down, nobody steps aside', () => {
    const r = apart({ x: 5, y: 5, dir: 'up' }, [{ x: 5, y: 4, dir: 'down' }])
    expect(r.me).toBe(0)
    expect(r.spots[0]).toBe(0)
  })
  it('the fans\u2019 sails answer Z, on the Pan and at camp', () => {
    const pan = MAPS['pan.flats']!.things ?? []
    for (const [x, y] of [[24, 5], [24, 6], [24, 9], [24, 10]]) expect(pan.some((t) => t.x === x && t.y === y), `${x},${y}`).toBe(true)
    const camp = MAPS['heath.camp']!.things ?? []
    for (const [x, y] of [[23, 4], [23, 5]]) expect(camp.some((t) => t.x === x && t.y === y), `${x},${y}`).toBe(true)
  })
})
