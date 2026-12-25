// Chapter 8's fifth playtest, held: Wren's guarded loss lines follow Hedge Line, the guard her hint names, played
// through the real fight; Fenn offers the rematch; the bracket ridden too easy says why; the twins sit by the cart;
// the line and the drills speak to a rider dawdling all the way; Wren quotes Ivo; Hask says his piece once; Isolde
// answers who pays for the roads, and sees the even chase; the Wardens stand clear of Wren and Gristle.
import { describe, expect, it } from 'vitest'
import { canUse } from '../../battles'
import { guardedHits, playStoryRound, setUpFight, type StoryFight } from '../story'
import { answer, call, MAPS, next, SCRIPTS, start, type Run } from './index'
import { linesBetween, RIDES } from './rides'
import type { Step } from '../../world/types'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c2-hester.done', 'c3', 'c3.letter', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const C7_DONE = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.choice', 'gristle', 'c5.done', 'c6', 'c6-kidlet.won', 'c6-agathe.won', 'c6.done', 'c6.choice', 'c7', 'c7.in', 'c7-ambush.won', 'c7-hootlet.won', 'c7-sable.won', 'c7.choice', 'c7.done', 'moth']
const CAMP = [...C7_DONE, 'c8', 'c8-heath.won', 'c8.chase.ridden', 'c8.isolde', 'c8.isolde.morning']
const C8_PAN = [...CAMP, 'c8.form', 'c8.drills', 'fury.named', 'c8.pan', 'night', 'c8.bracket']
const RAID_STOP = [...C8_PAN, 'c8-twins.p1.won', 'c8-twins.won', 'squall', 'c8.raid', 'c8.raid.in', 'c8.raid.bikes', 'c8.raid.ask']
const DONE = [...C8_PAN, 'c8-twins.p1.won', 'c8-twins.won', 'squall', 'c8.raid', 'c8.choice', 'c8.done']

/** What a script says, the choices answered in turn from `picks` (the last one again once they run out). */
const said = (script: string, flags: Set<string>, picks: readonly number[] = [0]): { out: string[]; choices: string[][] } => {
  const out: string[] = [], choices: string[][] = []
  let run: Run = start(SCRIPTS[script]!, flags)
  let n = 0
  for (let i = 0; i < 600; i++) {
    const o = next(run); run = o.run
    if (o.beat.kind === 'done') break
    if (o.beat.kind === 'choice') { choices.push([...o.beat.options]); run = answer(run, picks[Math.min(n++, picks.length - 1)] ?? 0) }
    if (o.beat.kind === 'run') run = call(run, SCRIPTS[o.beat.script]!)
    if (o.beat.kind === 'narrate' || o.beat.kind === 'say') out.push(o.beat.text)
  }
  for (const f of run.flags) flags.add(f)
  return { out, choices }
}
const words = (script: string, fl: readonly string[], picks: readonly number[] = [0]) => said(script, new Set(fl), picks).out.join(' ')

/** Wren raced by a plan, at `clean`: how it ended, and how many of her hits landed on a guard of his. */
const raceWren = (plan: (f: StoryFight, round: number) => string, clean: number): { over: string; guarded: number; hits: number[] } => {
  let f = setUpFight('c8-wren', 2, new Set(CAMP), 8) as StoryFight
  let guarded = 0
  const hits: number[] = []
  for (let r = 0; r < 60; r++) {
    const want = plan(f, r)
    const o = playStoryRound(f, { moveId: canUse(f.bout.a, want) ? want : 'push-on', clean })
    guarded += guardedHits(o.log)
    for (const e of o.log) if (e.k === 'hit' && e.side === 'b') hits.push(e.damage)
    f = o.fight
    if (o.over) return { over: o.over, guarded, hits }
  }
  return { over: 'long', guarded, hits }
}
/** The loss line's flags as the fight screen leaves them: `.guarded` for a guarded hit, `.under` ridden under. */
const lossFlags = (guarded: number, under: boolean) => [...CAMP, 'c8.form', 'c8-wren.lost', ...(guarded > 0 ? ['c8-wren.guarded'] : []), ...(under ? ['c8-wren.under'] : [])]

describe('Wren\u2019s guard', () => {
  it('Hedge Line, as her hint says, then ridden under: lost on a guard, and she says so', () => {
    const r = raceWren((_, round) => (round === 0 ? 'smooth-operator' : 'whirl'), 0.5)
    expect(r.over).toBe('lost')
    expect(r.guarded).toBeGreaterThan(0)
    expect(words('c8-wren.after', lossFlags(r.guarded, true))).toContain('You saw it coming. Then you rode like it hadn\u2019t.')
  })
  it('Hedge Line put up as she looks ready (round two) counts too', () => {
    const r = raceWren((_, round) => (round === 1 ? 'smooth-operator' : 'push-on'), 1)
    expect(r.over).toBe('lost')
    expect(r.guarded).toBeGreaterThan(0)
    expect(words('c8-wren.after', lossFlags(r.guarded, false))).toContain('You had my start covered')
  })
  it('no guard at all: no guarded hits, and "full in the face"', () => {
    const r = raceWren(() => 'push-on', 1)
    expect(r.over).toBe('lost')
    expect(r.guarded).toBe(0)
    expect(words('c8-wren.after', lossFlags(r.guarded, true))).toContain('Everybody falls for the first bit.')
  })
  it('Hedge Line\u2019s numbers are as they were: her Breakaway 160 into it, 195 without', () => {
    expect(raceWren((_, round) => (round === 0 ? 'smooth-operator' : 'push-on'), 1).hits.slice(0, 2)).toEqual([20, 160])
    expect(raceWren(() => 'push-on', 1).hits.slice(0, 2)).toEqual([25, 195])
  })
  it('her hint: she rides easy a round first, and the plan still wins at 85 %', () => {
    expect(words('c8.wren.ask', [...CAMP])).toContain('she rides easy a round, saving it')
    for (const clean of [1, 0.85]) expect(raceWren((_, round) => (round === 0 ? 'smooth-operator' : 'whirl'), clean).over).toBe('won')
  })
})

describe('the Pan', () => {
  it('Fenn, after a lost final, puts the rematch to Ivo and it\u2019s offered', () => {
    const r = said('c8.fenn.again', new Set([...C8_PAN, 'c8-twins.p1.won', 'c8-twins.lost']), [1])
    expect(r.out.join(' ')).toContain('He wants another go')
    expect(r.choices[0]).toContain('The final again (Fenn, live on the bike)')
  })
  it('the bracket ridden too easy says why he only just won; ridden clean or hard, it doesn\u2019t', () => {
    const base = [...C8_PAN.filter((f) => f !== 'c8.bracket'), 'c8.ivo.1']
    // (round 6) the slack line is the drags' own now (`c8.bracket.sat`); the easy minutes too easy get theirs
    // (round 8) cold easy minutes with only some drags sat up in are the cold line's (c8round8); every drag, the slack line
    for (const t of ['c8.bracket.under', 'c8.bracket.behind.all', 'c8.bracket.behind.often']) expect(words('c8.bracket.done', [...base, t, 'c8.bracket.sat', 'c8.bracket.sat.all'])).toContain('nearly found out what')
    expect(words('c8.bracket.done', [...base, 'c8.bracket.behind.often', 'c8.bracket.sat'])).toContain('nearly found out what')
    for (const t of ['c8.bracket.under', 'c8.bracket.behind.all']) expect(words('c8.bracket.done', [...base, t, 'c8.bracket.sat'])).toContain('went cold')
    expect(words('c8.bracket.done', [...base, 'c8.bracket.over'])).not.toContain('nearly found out what')
    expect(words('c8.bracket.done', [...base, 'c8.bracket.won'])).not.toContain('nearly found out what')
  })
  it('every drag is called with the lamp up', () => {
    expect(RIDES['c8.bracket']!.lines.filter((l) => l.who === 'ivo' && l.text.startsWith('Round')).every((l) => l.text.endsWith('Lamp\u2019s up!'))).toBe(true)
  })
  it('the Wardens stand clear of Wren at the raid, and the first out from behind where Gristle comes to rest', () => {
    const pan = MAPS['pan.flats']!
    const at = (id: string) => pan.npcs.find((n) => n.id === id)!
    const wren = at('wren.raid'), w2 = at('warden.pan2'), w1 = at('warden.pan')
    expect(Math.abs(w2.x - wren.x) >= 2 || w2.y !== wren.y).toBe(true)
    expect([w1.x, w1.y]).toEqual([7, 5])
    // and the walks in end where the map stands them, so a save mid-raid agrees with the scene
    const walk = (id: string) => (SCRIPTS['c8.raid'] ?? []).find((s): s is Extract<Step, { walk: string }> => 'walk' in s && s.walk === id && 'path' in s)
    const end = (from: [number, number], path: readonly string[]) => path.reduce<[number, number]>(([x, y], d) => [x + (d === 'right' ? 1 : d === 'left' ? -1 : 0), y + (d === 'down' ? 1 : d === 'up' ? -1 : 0)], from)
    expect(end([3, 10], walk('warden.pan2')!.path!)).toEqual([w2.x, w2.y])
    expect(end([4, 6], walk('warden.pan')!.path!)).toEqual([w1.x, w1.y])
  })
})

describe('the raid: who pays for the roads', () => {
  it('asked, Isolde answers once and puts the call again; asked twice, short', () => {
    const fl = new Set(RAID_STOP)
    said('c8.ivo.held', fl)
    expect(fl.has('c8.ivo.roads')).toBe(true)
    const r = said('c8.raid.ask', fl, [2, 2, 1])
    const all = r.out.join(' ')
    expect(r.choices[0]).toEqual(['Have them held', 'Fine them and let them go', 'Who pays for the roads?', 'Not yet'])
    expect(all).toContain('Halden, once. Now nobody.')
    expect(all).toContain('Ask me again when you\u2019ve seen Bridgewater.')
    expect(all).toContain('I told you. Nobody.')
    expect(r.choices.length).toBe(3)
    expect(fl.has('c8.twins.fined') && fl.has('c8.done')).toBe(true)
    // the Learns line once, however many times the call came round
    expect(r.out.filter((t) => t.startsWith('Loin learns Drag Race')).length).toBe(1)
  })
  it('"Not yet" is still the last answer, and still stops the call', () => {
    const fl = new Set(RAID_STOP)
    said('c8.raid.ask', fl, [3])
    expect(fl.has('c8.choice')).toBe(false)
  })
})

describe('the rides speak to a rider dawdling', () => {
  const easy = Array(30).fill(0.5)
  const inBand = Array(30).fill(0.82)
  const says = (id: string, a: number, b: number, s: number[]) => linesBetween(RIDES[id]!, a, b, s).map((l) => l.text).join(' ')
  it('the line', () => {
    expect(says('c8.form', 0.49, 0.5, easy)).toContain('Where\u2019s her wheel')
    expect(says('c8.form', 0.49, 0.5, easy)).not.toContain('Don\u2019t touch')
    expect(says('c8.form', 0.49, 0.5, inBand)).toContain('Don\u2019t touch her wheel')
    expect(says('c8.form', 0.84, 0.85, easy)).toContain('Make it a pull this time')
    expect(says('c8.form', 0.84, 0.85, Array(30).fill(1.2))).toContain('not a fight')
  })
  it('the drills', () => {
    expect(says('c8.drills', 0.91, 0.92, easy)).toContain('Everything you were saving')
    expect(says('c8.drills', 0.91, 0.92, Array(30).fill(0.95))).toContain('Not one watt more')
  })
})

describe('camp lines', () => {
  it('the twins sit by the cart', () => {
    expect(words('c8.warden.rack', [...DONE, 'c8.twins.held'])).toContain('The twins are by the cart')
  })
  it('Wren quotes Ivo on purpose', () => {
    expect(words('c8.wren.done', [...DONE, 'c8.twins.fined'])).toContain('You heard him. Next moon. Bigger fans.')
  })
  it('Hask says his piece once, then only what he\u2019s doing', () => {
    for (const end of ['c8.twins.held', 'c8.twins.fined']) {
      const fl = new Set([...DONE, end])
      const first = said('c8.hask.done', fl).out.join(' ')
      const again = said('c8.hask.done', fl).out.join(' ')
      expect(first).toMatch(/drag a fan back|untied Ivo/)
      expect(again).not.toMatch(/drag a fan back|untied Ivo/)
      expect(again).toContain('Hask is still not looking at the bowl.')
    }
  })
  it('Isolde, the morning after an even chase, has seen him ride with sense', () => {
    expect(words('c8.form.ask', [...CAMP, 'c8.chase.even'])).toContain('rode like one with sense')
    expect(words('c8.form.ask', [...CAMP])).not.toContain('with sense')
  })
})
