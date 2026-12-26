// Chapter 8's seventh playtest, held: the bracket's power tile showing each drag's own ask (120 % and up) with its
// seconds counting down, the brief naming the 120 %, auto-ride riding the easy minutes in the band, each round's line
// following its own drag (and "a drag", "two of the three", "every drag" counting right), "round us" only after a spin
// strike, the narrow loss after going round over the band, Isolde's held roads line, the drills debrief after a
// whole-heath chase, "Wren's from there" said once, no second "Well, Lowfield?", and the second Warden up on row 8.
import { describe, expect, it } from 'vitest'
import { answer, call, MAPS, next, SCRIPTS, start, type Run } from './index'
import { autoRide, DRAG_SPRINT, dragFlags, dragNow, dragSpans, isDragFlag, RIDES, rideShare, rodeOver, rodeUnder, timesFlags, wentOver } from './rides'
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
    if (o.beat.kind === 'choice') { if (n >= picks.length) break; run = answer(run, picks[n++] ?? 0) }
    if (o.beat.kind === 'run') run = call(run, SCRIPTS[o.beat.script]!)
    if (o.beat.kind === 'narrate' || o.beat.kind === 'say') out.push(o.beat.text)
    if (o.beat.kind === 'choice') out.push(`[choice]`)
  }
  for (const f of run.flags) flags.add(f)
  return out
}
const words = (script: string, fl: readonly string[], picks: readonly number[] = [0]) => said(script, new Set(fl), picks).join(' ')

const BRACKET = RIDES['c8.bracket']!
const ridden = (easy: number, drag: (i: number) => number, lag = 0): number[] => {
  const spans = dragSpans(BRACKET)
  return Array.from({ length: BRACKET.minutes * 60 }, (_, s) => {
    const i = spans.findIndex(([a, b]) => s >= a + lag && s < b + lag)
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
const debrief = (samples: readonly number[]) => said('c8.bracket.done', new Set([...C8_PAN, 'c8.ivo.1', 'c8.bracket.ridden', ...flagsOf(samples)]), [])
const R1_CLEAN = 'was a length down before he looked back', R2_CLEAN = 'who swore the whole way', R3_CLEAN = 'stopped smiling halfway down the strip'
const R1_SAT = 'beaten by a tyre', R2_SAT = 'beaten by a hair', R3_SAT = 'beaten on the line by the width of the chalk'
const has = (lines: readonly string[], s: string) => lines.some((l) => l.includes(s))

describe('the bracket\u2019s power tile during a drag', () => {
  const [d1, d2, d3] = dragSpans(BRACKET) as [readonly [number, number], readonly [number, number], readonly [number, number]]
  it('at the go: drag 1, all 12 seconds to come, and the ask from 120 %', () => {
    expect(dragNow(BRACKET, d1[0], 1.5)).toEqual({ n: 1, left: 12, sprinting: true, fresh: true })
    expect(dragNow(BRACKET, d1[0], 0.65)).toEqual({ n: 1, left: 12, sprinting: false, fresh: true })
  })
  it('mid-drag: counting down, sprinting at 150 % and 120 %, sitting up at 115 % and 65 %', () => {
    expect(dragNow(BRACKET, d2[0] + 7.4, 1.5)).toEqual({ n: 2, left: 8, sprinting: true, fresh: false })
    expect(dragNow(BRACKET, d2[0] + 7.4, DRAG_SPRINT)?.sprinting).toBe(true)
    expect(dragNow(BRACKET, d3[0] + 19.5, 1.15)).toEqual({ n: 3, left: 1, sprinting: false, fresh: false })
    expect(dragNow(BRACKET, d3[0] + 10, 0.65)?.sprinting).toBe(false)
  })
  it('between drags and on rides with none: the easy band\u2019s tile', () => {
    expect(dragNow(BRACKET, d1[0] - 1, 1.5)).toBeNull()
    expect(dragNow(BRACKET, d1[1], 1.5)).toBeNull()
    expect(dragNow(RIDES['c8.form']!, 100, 1.5)).toBeNull()
  })
  it('the brief names the 120 %', () => {
    expect(BRACKET.brief).toContain('flat out (120 % and up)')
    expect(Math.round(DRAG_SPRINT * 100)).toBe(120)
  })
})

describe('auto-ride on the bracket', () => {
  it('rides the easy minutes in the band and sprints the drags: the clean win', () => {
    const s = Array.from({ length: BRACKET.minutes * 60 }, (_, n) => autoRide(BRACKET, n))
    const f = flagsOf(s)
    expect(f).toContain('c8.bracket.won')
    expect(f.some((x) => x.startsWith('c8.bracket.sat') || x.startsWith('c8.bracket.ahead') || x === 'c8.bracket.mixed')).toBe(false)
    expect(has(debrief(s), R3_CLEAN)).toBe(true)
  })
  it('the other Fury rides still swing wide (the chase, the drills)', () => {
    const fury = Object.values(RIDES).filter((r) => r.fury && !r.drags && !(r.world === 'gloamwood' && !r.open))
    for (const r of fury) {
      const s = Array.from({ length: 200 }, (_, n) => autoRide(r, n))
      expect(Math.max(...s) - Math.min(...s), r.id).toBeGreaterThan(0.5)
    }
  })
})

describe('the bracket\u2019s rounds, drag by drag', () => {
  it('leaves a flag per drag sat up in, and the count, all cleared together', () => {
    expect(flagsOf(ridden(0.65, (i) => (i === 0 ? 0.8 : 1.5)))).toEqual(expect.arrayContaining(['c8.bracket.sat', 'c8.bracket.sat.1']))
    expect(flagsOf(ridden(0.65, (i) => (i === 0 ? 0.8 : 1.5)))).not.toContain('c8.bracket.sat.most')
    expect(flagsOf(ridden(0.65, (i) => (i === 2 ? 1.5 : 0.8)))).toEqual(expect.arrayContaining(['c8.bracket.sat.1', 'c8.bracket.sat.2', 'c8.bracket.sat.most']))
    for (const f of ['c8.bracket.sat', 'c8.bracket.sat.all', 'c8.bracket.sat.most', 'c8.bracket.sat.1', 'c8.bracket.sat.3']) expect(isDragFlag(BRACKET, f), f).toBe(true)
    expect(isDragFlag(BRACKET, 'c8.bracket.won')).toBe(false)
  })
  it('p1-2: drag one sat up, two and three sprinted: round one a squeaker, the others clean, "one", "a drag"', () => {
    const w = debrief(ridden(0.68, (i) => (i === 0 ? 0.8 : 1.5)))
    expect(has(w, R1_SAT)).toBe(true)
    expect(has(w, R2_CLEAN)).toBe(true)
    expect(has(w, R3_CLEAN)).toBe(true)
    expect(has(w, 'three times')).toBe(false)
    expect(has(w, 'nearly lose one he\u2019d already won')).toBe(true)
    expect(has(w, 'He sat up in a drag')).toBe(true)
  })
  it('drag two sat up: only round two is close', () => {
    const w = debrief(ridden(0.65, (i) => (i === 1 ? 0.7 : 1.5)))
    expect([has(w, R1_CLEAN), has(w, R2_SAT), has(w, R3_CLEAN)]).toEqual([true, true, true])
    expect([has(w, R1_SAT), has(w, R2_CLEAN), has(w, R3_SAT)]).toEqual([false, false, false])
  })
  it('p2-5: two drags sat up (started 6 s late): "two of the three", "two he\u2019d already won"', () => {
    const s = ridden(0.65, () => 1.5, 6)
    const f = flagsOf(s)
    expect(f).toContain('c8.bracket.sat.most')
    expect(f).not.toContain('c8.bracket.sat.all')
    const w = debrief(s)
    expect(has(w, 'He sat up in two of the three drags')).toBe(true)
    expect(has(w, 'nearly lose two he\u2019d already won')).toBe(true)
    expect(has(w, 'three times')).toBe(false)
  })
  it('every drag sat up, or the easy minutes ridden wrong: every round close, "three times"', () => {
    for (const s of [ridden(0.6, () => 0.6), ridden(0.65, () => 1.15), ridden(0.95, () => 1.5), ridden(0.45, () => 1.5)]) {
      const w = debrief(s)
      expect([has(w, R1_SAT), has(w, 'beaten by less'), has(w, R3_SAT)]).toEqual([true, true, true])
      expect(has(w, 'win so badly, three times')).toBe(true)
    }
  })
  it('as briefed: all three clean, no Ivo "so badly"', () => {
    const w = debrief(ridden(0.65, () => 1.5))
    expect([has(w, R1_CLEAN), has(w, R2_CLEAN), has(w, R3_CLEAN)]).toEqual([true, true, true])
    expect(has(w, 'so badly')).toBe(false)
  })
  it('never a round told the opposite of its drag, over a grid of ways to ride them', () => {
    const ways = [0.7, 1.0, 1.25, 1.6]
    for (const a of ways) for (const b of ways) for (const c of ways) {
      const per = [a, b, c]
      const w = debrief(ridden(0.65, (i) => per[i]!))
      const clean = [R1_CLEAN, R2_CLEAN, R3_CLEAN], sat = [R1_SAT, R2_SAT, R3_SAT]
      per.forEach((p, i) => {
        if (has(w, clean[i]!)) expect(p, `round ${i + 1}`).toBeGreaterThanOrEqual(DRAG_SPRINT)
        if (has(w, sat[i]!)) expect(p, `round ${i + 1}`).toBeLessThan(DRAG_SPRINT)
      })
      const n = per.filter((p) => p < DRAG_SPRINT).length
      if (has(w, 'three times')) expect(n).toBe(3)
      if (has(w, 'two of the three') || has(w, 'lose two')) expect(n).toBe(2)
      if (has(w, 'He sat up in a drag') || has(w, 'lose one')) expect(n).toBe(1)
    }
  })
})

describe('the hold-up\u2019s loss lines', () => {
  const base = [...C7_DONE, 'c8', 'c8-heath.lost']
  it('"Round us" only with a spin strike ridden (a Hedge Line guard leaves no `spun`)', () => {
    expect(words('c8-heath.after', [...base, 'c8-heath.under', 'c8-heath.guarded'])).toContain('That\u2019s your best? Go round, piggy. Faster.')
    expect(words('c8-heath.after', [...base, 'c8-heath.under', 'c8-heath.spun'])).toContain('Round us, was it?')
  })
  it('lost close having gone round every round over the band: he did go round, and blew up doing it', () => {
    const w = words('c8-heath.after', [...base, 'c8-heath.close', 'c8-heath.spun', 'c8-heath.spun.over'])
    expect(w).toContain('Nearly. You went round, piggy. Then you blew up doing it.')
    expect(w).not.toContain('Nobody out-sprints')
    expect(words('c8-heath.after', [...base, 'c8-heath.close'])).toContain('Nobody out-sprints the Family')
  })
})

describe('the camp after the raid', () => {
  it('held, the roads tag is Ivo\u2019s: "Ivo did. Now nobody will."', () => {
    const held = words('c8.isolde.after', [...DONE, 'c8.twins.held', 'c8.raid.roads'])
    expect(held).toContain('You asked me who pays for the roads. Ivo did. Now nobody will.')
    expect(held).not.toContain('Now you know one answer')
    const fined = words('c8.isolde.after', [...DONE, 'c8.twins.fined', 'c8.raid.roads'])
    expect(fined).toContain('Now you know one answer')
    expect(words('c8.isolde.after', [...DONE, 'c8.twins.held'])).not.toContain('who pays')
  })
  it('"Wren\u2019s from there" said on the salt, not again at camp', () => {
    for (const end of ['c8.twins.held', 'c8.twins.fined']) expect(words('c8.isolde.after', [...DONE, end])).not.toContain('Wren\u2019s from there')
    expect(JSON.stringify(SCRIPTS['c8.raid.ask'])).toContain('Wren\u2019s from there')
  })
})

// (round 9) kept up to the end, `c8.chase.kept`, as well as ridden the whole heath
describe('the drills debrief after a whole-heath chase', () => {
  const ALL = 'out over the top from the first turn of the pedals and kept there, the whole heath of it'
  it('clean drills, the chase ridden to the end: its own heath, never "the hole after it he fell into"', () => {
    const w = words('c8.drills.done', [...CAMP, 'c8.form', 'c8.drills.ridden', 'c8.drills.held', 'c8.chase.all', 'c8.chase.kept'])
    expect(w).toContain(ALL)
    expect(w).not.toContain('the hole after it he fell into')
  })
  it('drills sat in, the chase ridden to the end: the same', () => {
    const w = words('c8.drills.done', [...CAMP, 'c8.form', 'c8.drills.ridden', 'c8.drills.under', 'c8.chase.all', 'c8.chase.kept'])
    expect(w).toContain(ALL)
    expect(w).not.toContain('the hole after it he fell into')
  })
  it('a chase that blew up early still gets the hole', () => {
    expect(words('c8.drills.done', [...CAMP, 'c8.form', 'c8.drills.ridden', 'c8.drills.held'])).toContain('the hole after it he fell into')
  })
})

describe('the roads question asked twice', () => {
  it('"Your call, Lowfield." then the call, with no "Well, Lowfield?" between', () => {
    const fl = new Set([...RAID_STOP, 'c8.raid.roads'])
    const out = said('c8.raid.ask', fl, [2, 3])
    const i = out.indexOf('I told you. Nobody. Your call, Lowfield.')
    expect(i).toBeGreaterThan(0)
    expect(out[i + 1]).toBe('[choice]')
    expect(fl.has('c8.raid.roads.again')).toBe(false)
  })
  it('the first time, "Well, Lowfield?" opens the call', () => {
    expect(said('c8.raid.ask', new Set(RAID_STOP), [])[0]).toBe('Well, Lowfield?')
  })
})

describe('the second Warden at the raid', () => {
  const pan = MAPS['pan.flats']!
  const w2 = pan.npcs.find((n) => n.id === 'warden.pan2')!
  const raid = new Set(RAID_STOP)
  const holds = (when?: readonly string[]) => (when ?? []).every((f) => (f.startsWith('!') ? !raid.has(f.slice(1)) : raid.has(f)))
  const walks = (SCRIPTS['c8.raid'] ?? []).filter((s): s is Extract<Step, { walk: string }> => 'walk' in s && 'path' in s && !!s.path)
  const comes = Object.fromEntries((SCRIPTS['c8.raid'] ?? []).filter((s): s is Extract<Step, { come: string }> => 'come' in s).map((s) => [s.come, s.at]))
  const trail = (who: string): [number, number][] => {
    const w = walks.find((s) => s.walk === who)!
    const out: [number, number][] = [[...comes[who]!] as [number, number]]
    for (const d of w.path!) { const [x, y] = out[out.length - 1]!; out.push([x + (d === 'right' ? 1 : d === 'left' ? -1 : 0), y + (d === 'down' ? 1 : d === 'up' ? -1 : 0)]) }
    return out
  }
  it('stands on row 10 or higher, above the dialogue box, where his walk in ends', () => {
    expect(w2.y).toBeLessThanOrEqual(10)
    expect(trail('warden.pan2').at(-1)).toEqual([w2.x, w2.y])
  })
  it('two tiles clear of everyone, Loin and his companion included, and of every blocking prop', () => {
    for (const n of pan.npcs) if (n !== w2 && holds(n.when)) expect(Math.max(Math.abs(n.x - w2.x), Math.abs(n.y - w2.y)), n.id).toBeGreaterThanOrEqual(2)
    for (const d of pan.decor ?? []) if (d.block && holds(d.when)) expect(Math.max(Math.abs(d.x - w2.x), Math.abs(d.y - w2.y)), d.who).toBeGreaterThanOrEqual(2)
    // Loin at (9,7) after the warp, his companion beside him
    expect(Math.max(Math.abs(9 - w2.x), Math.abs(7 - w2.y))).toBeGreaterThanOrEqual(3)
  })
  it('off every other walk in (Isolde\u2019s, Hask\u2019s and the first Warden\u2019s)', () => {
    for (const who of ['isolde.pan', 'hask.pan', 'warden.pan']) expect(trail(who).some(([x, y]) => x === w2.x && y === w2.y), who).toBe(false)
  })
})
