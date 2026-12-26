// Chapter 8's third playtest, held: the line, the drills and Isolde's book say how each was really ridden (too easy
// as well as too hard); the bracket ridden too hard pays off the Fury lesson; the hints are true (checked by riding
// them here); Wren has her own shape; Fenn's lines fit whichever heats; the raid's people ride in and leave as people
// do, Ivo and his lurcher a tile apart, Fenn wheeling his bike clear of Isolde; Isolde in character to the end; the
// held twins at camp for the night; the half-day crossings said; the heath's own heather and gorse.
import { describe, expect, it } from 'vitest'
import { canUse } from '../../battles'
import { fightById } from '../fights'
import { loinMoves, playStoryRound, setUpFight, type StoryFight } from '../story'
import { answer, call, MAPS, next, npcsShown, pick, SCRIPTS, start, tileAt, type Run } from './index'
import type { Dir, Step } from '../../world/types'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c2-hester.done', 'c3', 'c3.letter', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const C7_DONE = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.choice', 'gristle', 'c5.done', 'c6', 'c6-kidlet.won', 'c6-agathe.won', 'c6.done', 'c6.choice', 'c7', 'c7.in', 'c7-ambush.won', 'c7-hootlet.won', 'c7-sable.won', 'c7.choice', 'c7.done', 'moth']
const CAMP = [...C7_DONE, 'c8', 'c8-heath.won', 'c8.chase.ridden', 'c8.isolde', 'c8.isolde.morning']
const C8_PAN = [...CAMP, 'c8.form', 'c8.drills', 'fury.named', 'c8.pan', 'night', 'c8.bracket']
const RAID_STOP = [...C8_PAN, 'c8-twins.p1.won', 'c8-twins.won', 'squall', 'c8.raid', 'c8.raid.in', 'c8.raid.bikes', 'c8.raid.ask']

/** What a script says, the chosen answers taken and runs followed, fights and rides left alone. */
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
/** Every step of a script, into its branches, in order. */
const flat = (s: readonly Step[]): Step[] => s.flatMap((x) => {
  if ('if' in x) return [x, ...flat(x.then), ...flat(x.else ?? [])]
  if ('choice' in x) return [x, ...x.then.flatMap((b) => flat(b))]
  return [x]
})
const branch = (i: number): Step[] => {
  const c = SCRIPTS['c8.raid.ask']!.find((x): x is Extract<Step, { choice: readonly string[] }> => 'choice' in x)!
  return flat(c.then[i]!)
}
const shows = (when: readonly string[] | undefined, fl: ReadonlySet<string>) => (when ?? []).every((w) => (w.startsWith('!') ? !fl.has(w.slice(1)) : fl.has(w)))

/** A fight ridden by a plan: the move it picks each round (Keep going when it can't be paid for), at `clean`. */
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

describe('the line, the drills and the book say how each was ridden', () => {
  it('the line ridden too easy hears it: gaps on her wheel, never surges he never made', () => {
    const under = words('c8.form.done', [...CAMP, 'c8.form.under', 'c8.form.behind.often'])
    expect(under).toContain('gap open on Wren')
    expect(under).toContain('not a lie-down')
    expect(under).toContain('passenger')
    for (const w of ['half-wheeled', 'Once,', 'chasing']) expect(under).not.toContain(w)
  })
  it('the line ridden clean, once over, twice over, or again and again: each its own', () => {
    expect(words('c8.form.done', [...CAMP, 'c8.form.easy'])).toContain('Not once did his front wheel')
    expect(words('c8.form.done', [...CAMP, 'c8.form.easy'])).toContain('You held a wheel')
    expect(words('c8.form.done', [...CAMP, 'c8.form.easy', 'c8.form.ahead.once'])).toContain('Once. She heard it.')
    expect(words('c8.form.done', [...CAMP, 'c8.form.ahead.twice'])).toContain('Twice, coming off his pull')
    expect(words('c8.form.done', [...CAMP, 'c8.form.over', 'c8.form.ahead.often'])).toContain('Again and again')
    expect(words('c8.form.done', [...CAMP, 'c8.form.over', 'c8.form.ahead.all'])).toContain('chasing nobody')
  })
  it('the drills ridden too easy: "I came past you", as many times as she did, and the heath to look at', () => {
    const fl = [...CAMP, 'c8.form', 'c8.form.easy']
    expect(words('c8.drills.done', [...fl, 'c8.drills.under', 'c8.drills.behind.twice'])).toContain('I came past you. Twice.')
    expect(words('c8.drills.done', [...fl, 'c8.drills.under', 'c8.drills.behind.once'])).toContain('I came past you. Once.')
    expect(words('c8.drills.done', [...fl, 'c8.drills.under', 'c8.drills.behind.all'])).toContain('Again and again')
    const under = words('c8.drills.done', [...fl, 'c8.drills.under'])
    expect(under).toContain('The heath')
    expect(under).not.toContain('Every time you went over')
  })
  it('the drills held after a clean line show yesterday\u2019s chase, never a surge in the line', () => {
    const held = words('c8.drills.done', [...CAMP, 'c8.form', 'c8.form.easy', 'c8.drills.held'])
    expect(held).toContain('today or in the line')
    expect(held).toContain('the chase across the heath')
    expect(held).not.toContain('In the line. Here')
    expect(words('c8.drills.done', [...CAMP, 'c8.form', 'c8.form.ahead.twice', 'c8.drills.held'])).toContain('Here, and here.')
    expect(words('c8.drills.done', [...CAMP, 'c8.form', 'c8.drills.ahead.often'])).toContain('Here. And here. And here.')
  })
  it('the book reads both rides as ridden, and is shut once Isolde has shut it', () => {
    const base = [...CAMP, 'c8.form', 'c8.drills']
    const under = words('c8.table', [...base, 'c8.form.under', 'c8.drills.under'])
    expect(under).toContain('Gaps on Wren\u2019s wheel: plenty')
    expect(under).toContain('came past him')
    expect(words('c8.table', [...base, 'c8.form.easy', 'c8.drills.held'])).toContain('Held the wheel')
    expect(words('c8.table', [...base, 'c8.form.ahead.often'])).toContain('too many to count')
    expect(words('c8.table', [...base])).toContain('open, in pencil')
    expect(words('c8.table', [...base, 'c8.done', 'c8.isolde.after.1'])).toContain('shut. He opens it')
  })
  it('the bracket ridden too hard pays off the Fury lesson; ridden well it doesn\u2019t', () => {
    expect(words('c8.bracket.done', [...C8_PAN, 'c8.bracket.over'])).toContain('the Fury bar')
    expect(words('c8.bracket.done', [...C8_PAN, 'c8.bracket.ahead.all'])).toContain('He didn\u2019t.')
    expect(words('c8.bracket.done', [...C8_PAN, 'c8.bracket.under'])).not.toContain('Fury')
    expect(words('c8.bracket.done', [...C8_PAN, 'c8.bracket.won'])).not.toContain('Fury')
  })
})

describe('the hints are true: each one ridden here', () => {
  const heath = new Set([...C7_DONE, 'c8'])
  const camp = new Set([...CAMP, 'c8.form'])
  it('the hold-up: Bean Carry every round wins at 100, 85 and 70 %, and the hint never offers Ambush', () => {
    const hint = words('c8.holdup.ask', [...heath])
    expect(hint).toContain('Bean Carry, every round you can pay for it')
    expect(hint).not.toContain('Ambush')
    for (const clean of [1, 0.85, 0.7]) expect(rideBy('c8-heath', heath, () => 'whirl', clean), `${clean}`).toBe('won')
    // trading sprints loses, as the hint says: Ambush every round it can be paid for, clean or not
    for (const clean of [1, 0.85]) expect(rideBy('c8-heath', heath, () => 'breakaway', clean), `${clean}`).not.toBe('won')
  })
  it('Wren: her start saved, taken on a guard once (Hedge Line) and then Bean Carry wins at 100, 85 and 70 %', () => {
    const hint = words('c8.wren.ask', [...camp])
    expect(hint).toContain('Hedge Line')
    expect(hint).toContain('Bean Carry')
    expect(hint).not.toContain('the first hit counts')
    for (const clean of [1, 0.85, 0.7]) expect(rideBy('c8-wren', camp, (f, r) => (r === 0 ? 'smooth-operator' : 'whirl'), clean), `${clean}`).toBe('won')
  })
  it('Wren is her own fight: Bean Carry alone, the hold-up\u2019s answer, isn\u2019t enough below clean, nor any one strike', () => {
    for (const clean of [0.85, 0.7]) expect(rideBy('c8-wren', camp, () => 'whirl', clean), `${clean}`).not.toBe('won')
    for (const m of new Set(loinMoves(camp).map((x) => x.moveId))) expect(rideBy('c8-wren', camp, () => m, 0.85), m).not.toBe('won')
    expect(fightById('c8-wren')!.man!.legs).toBe(180)
  })
  it('Fenn\u2019s tip names no hitting first, before Standing Start or after it', () => {
    for (const fl of [[], ['c8-wren.won']]) {
      const tip = words('c8.fenn.tip', [...C8_PAN, ...fl])
      expect(tip).not.toContain('Hit first')
      expect(tip).not.toContain('Standing Start')
      expect(tip).toContain('Bean Carry')
    }
  })
})

describe('the fights\u2019 words fit how they went', () => {
  it('Fenn\u2019s win and close loss name no heat by number', () => {
    for (const fl of [['c8-twins.fans.kept'], []]) {
      const w = words('c8-twins.after', [...C8_PAN, 'c8-twins.won', ...fl])
      expect(w).not.toContain('Heat one')
      expect(w).toContain('Heat after heat')
    }
    expect(words('c8-twins.after', [...C8_PAN, 'c8-twins.lost', 'c8-twins.close', 'c8-twins.fans.kept'])).toContain('You had me into the fans')
    const close = words('c8-twins.after', [...C8_PAN, 'c8-twins.lost', 'c8-twins.close'])
    expect(close).toContain('a heat or two')
    expect(close).not.toContain('heat two')
  })
  it('the hold-up lost: words by how it was ridden', () => {
    const base = [...C7_DONE, 'c8', 'c8-heath.lost']
    // (round 6) "round us" only once he did go round
    expect(words('c8-heath.after', [...base, 'c8-heath.under', 'c8-heath.spun'])).toContain('go round faster')
    expect(words('c8-heath.after', [...base, 'c8-heath.close'])).toContain('Nearly')
    expect(words('c8-heath.after', [...base, 'c8-heath.timid'])).toContain('That it?')
    expect(words('c8-heath.after', base)).toContain('Told you. Go round.')
  })
  it('Wren lost: her start named; won: the plates said in the week to come', () => {
    expect(words('c8-wren.after', [...CAMP, 'c8.form', 'c8-wren.lost'])).toContain('You took my start full in the face')
    expect(words('c8.wren.after', [...CAMP, 'c8.form', 'c8-wren.won'])).toContain('going to be very clean this week')
  })
})

describe('the raid', () => {
  it('the company ride in under a fade and are by their bikes when it lifts; no bike on the salt before', () => {
    const raid = SCRIPTS['c8.raid']!
    const horns = raid.findIndex((s) => 'narrate' in s && s.narrate.includes('flat out'))
    const bikes = raid.findIndex((s) => 'set' in s && s.set === 'c8.raid.bikes')
    const come = raid.findIndex((s) => 'come' in s)
    expect(horns).toBeGreaterThan(-1)
    expect(raid.slice(horns, bikes).some((s) => 'fade' in s && s.fade === 'out')).toBe(true)
    expect(come).toBeGreaterThan(bikes)
    expect(raid.slice(come).findIndex((s) => 'fade' in s && s.fade === 'in')).toBeGreaterThan(-1)
    expect(JSON.stringify(raid)).not.toContain('gallop')
    const pan = MAPS['pan.flats']!
    const before = new Set([...C8_PAN, 'c8-twins.won', 'c8.raid'])
    expect((pan.decor ?? []).some((d) => d.who === 'bike.warden' && shows(d.when, before))).toBe(false)
    expect((pan.decor ?? []).filter((d) => d.who === 'bike.warden' && shows(d.when, new Set(RAID_STOP))).length).toBe(4)
    // a save from before the bikes' flag still has them while the Wardens are there
    const old = new Set([...C8_PAN, 'c8-twins.won', 'c8.raid', 'c8.raid.in', 'c8.raid.ask'])
    expect((pan.decor ?? []).filter((d) => d.who === 'bike.warden' && shows(d.when, old)).length).toBe(4)
  })
  it('held, the three who take the twins away take their bikes under that fade; Isolde\u2019s stays till the end', () => {
    const pan = MAPS['pan.flats']!
    const gone = new Set([...RAID_STOP, 'c8.choice', 'c8.twins.held', 'c8.twins.gone'])
    expect((pan.decor ?? []).filter((d) => d.who === 'bike.warden' && shows(d.when, gone)).length).toBe(1)
    const fined = new Set([...RAID_STOP, 'c8.choice', 'c8.twins.fined', 'c8.twins.gone', 'c8.fans.gone'])
    expect((pan.decor ?? []).filter((d) => d.who === 'bike.warden' && shows(d.when, fined)).length).toBe(4)
  })
  it('Ivo and his lurcher never share a tile as they go, nor Fenn and his bike, and Fenn\u2019s way is clear of Isolde', () => {
    const step: Record<Dir, [number, number]> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }
    const trail = (x: number, y: number, path: readonly Dir[]) => {
      const out: [number, number][] = [[x, y]]
      for (const d of path) { x += step[d][0]; y += step[d][1]; out.push([x, y]) }
      return out
    }
    const pathOf = (steps: Step[], who: string) => (steps.find((s): s is Extract<Step, { walk: string }> => 'walk' in s && s.walk === who && !!s.off)!.path ?? [])
    for (const i of [0, 1]) {
      const steps = branch(i)
      const ivo = trail(4, 4, pathOf(steps, 'ivo.held')), dog = trail(5, 5, pathOf(steps, 'lurcher.held'))
      for (let k = 0; k < Math.max(ivo.length, dog.length); k++) {
        const a = ivo[Math.min(k, ivo.length - 1)]!, b = dog[Math.min(k, dog.length - 1)]!
        if (k < ivo.length && k < dog.length) expect(a.join(), `branch ${i} step ${k}`).not.toBe(b.join())
      }
    }
    const fined = branch(1)
    const fenn = trail(10, 5, pathOf(fined, 'fenn.held')), bike = trail(11, 5, pathOf(fined, 'fenn.bike'))
    for (let k = 1; k < Math.min(fenn.length, bike.length); k++) {
      const [fx, fy] = fenn[k]!, [bx, by] = bike[k]!
      expect(Math.abs(fx - bx) + Math.abs(fy - by), `step ${k}`).toBe(1)
      expect(fy).not.toBe(7)
    }
  })
  it('the camera goes to the untying, and back', () => {
    const fined = branch(1)
    const cam = fined.findIndex((s) => 'camera' in s && s.camera === 'ivo.held')
    const untie = fined.findIndex((s) => 'narrate' in s && s.narrate.startsWith('Hask unties'))
    const back = fined.findIndex((s) => 'camera' in s && s.camera === null)
    expect(cam).toBeGreaterThan(-1)
    expect(untie).toBeGreaterThan(cam)
    expect(back).toBeGreaterThan(untie)
  })
  it('Isolde turns to Loin when he talks to her, and faces the twins after her walk in', () => {
    const isolde = MAPS['pan.flats']!.npcs.find((n) => n.id === 'isolde.pan')!
    expect(isolde.keepsFacing).toBeFalsy()
    const walk = SCRIPTS['c8.raid']!.find((s): s is Extract<Step, { walk: string }> => 'walk' in s && s.walk === 'isolde.pan')!
    expect(walk.facing).toBe('left')
  })
  it('the company give Loin the salt; the crab is in the last line only while it\u2019s there', () => {
    expect(words('c8.raid.ask', RAID_STOP, 0)).toContain('Isolde leaves him the salt')
    expect(words('c8.raid.ask', RAID_STOP, 1)).toContain('and a crab')
    expect(words('c8.raid.ask', [...RAID_STOP, 'c8-crab.won'], 1)).not.toContain('crab')
  })
  it('the sails block the tile above each fan, and the held one goes only under the fade', () => {
    const pan = MAPS['pan.flats']!
    const blocks = (fl: Set<string>, x: number, y: number) => (pan.decor ?? []).some((d) => d.block && d.x === x && d.y === y && shows(d.when, fl))
    const free = new Set(C8_PAN)
    for (const [x, y] of [[24, 5], [24, 9], [24, 6], [24, 10]] as const) expect(blocks(free, x, y), `${x},${y}`).toBe(true)
    const held = new Set([...RAID_STOP, 'c8.choice', 'c8.twins.held'])
    expect(blocks(held, 24, 10)).toBe(true)
    expect(blocks(new Set([...held, 'c8.twins.gone']), 24, 10)).toBe(false)
    expect(blocks(new Set([...held, 'c8.twins.gone']), 24, 9)).toBe(false)
    const camp = MAPS['heath.camp']!
    expect((camp.decor ?? []).some((d) => d.block && d.x === 23 && d.y === 4 && shows(d.when, new Set([...held, 'c8.done'])))).toBe(true)
  })
})

describe('after the Pan', () => {
  it('Isolde stays in character: no chapter that isn\u2019t built, in anything she says', () => {
    for (const [id, s] of Object.entries(SCRIPTS)) {
      if (!id.startsWith('c8')) continue
      for (const st of flat(s)) if ('say' in st && st.say === 'isolde') expect(st.text, id).not.toMatch(/chapter/i)
    }
  })
  it('held, the twins are in a cart at camp for the night: Ivo talks, Fenn asks after the dog', () => {
    const camp = MAPS['heath.camp']!
    const held = new Set([...C8_PAN, 'c8.done', 'c8.twins.held', 'squall', 'c8.squall.given'])
    const ids = npcsShown(camp, held).map((n) => n.id)
    expect(ids).toContain('ivo.cart')
    expect(ids).toContain('fenn.cart')
    expect(npcsShown(camp, new Set([...C8_PAN, 'c8.done', 'c8.twins.fined'])).map((n) => n.id)).not.toContain('ivo.cart')
    expect(words('c8.fenn.cart', [...held])).toContain('Is she eating?')
    expect(words('c8.warden.rack', [...held])).toContain('The twins are by the cart')
    expect(words('c8.hask.done', [...held])).toContain('Half the night')
    expect(words('c8.fan.camp', [...held])).toContain('camp\u2019s edge')
    expect(words('c8.raid.ask', RAID_STOP, 0)).toContain('to the camp for the night and Halden after')
  })
  it('the crossings are said under their fades', () => {
    for (const id of ['c8.to.pan', 'c8.back.camp', 'c8.to.camp']) {
      const s = SCRIPTS[id]!
      const out = s.findIndex((x) => 'fade' in x && x.fade === 'out'), into = s.findIndex((x) => 'fade' in x && x.fade === 'in')
      expect(s.slice(out, into).some((x) => 'narrate' in x), id).toBe(true)
    }
    expect(words('c8.to.pan', C8_PAN)).toContain('half the night')
  })
  it('Gristle at dusk will lie across the tent door, not lies there already', () => {
    // (round 13: at dusk, before the night; CAMP is the morning after)
    expect(words('c8.gristle.with.camp', CAMP.filter((f) => f !== 'c8.isolde.morning'))).toContain('He\u2019ll lie down')
  })
})

describe('the heath looks like a heath', () => {
  it('heather and gorse on both heath maps, heather where he goes over the bars', () => {
    for (const id of ['heath.road', 'heath.camp']) {
      const m = MAPS[id]!
      const arts = new Set(m.rows.flatMap((row, y) => [...row].map((_, x) => tileAt(m, x, y)?.art)))
      expect(arts.has('heather'), id).toBe(true)
      expect(arts.has('gorse'), id).toBe(true)
    }
    expect(tileAt(MAPS['heath.road']!, 20, 9)?.art).toBe('heather')
    expect(tileAt(MAPS['heath.road']!, 20, 9)?.walk).toBe(true)
  })
  it('the fans have six sails, as drawn, and the fight\u2019s lurcher is named with a curly apostrophe', () => {
    expect(words('c8.fans', C8_PAN)).toContain('six sails')
    expect(fightById('c8-twins')!.beasts![0]!.name).toBe('Ivo\u2019s lurcher')
  })
})

// keep `pick` in use for the npcs' talk rules (held twins' first line)
describe('talk rules', () => {
  it('the held twins at camp each have a line', () => {
    const camp = MAPS['heath.camp']!
    const held = new Set([...C8_PAN, 'c8.done', 'c8.twins.held'])
    for (const id of ['ivo.cart', 'fenn.cart']) expect(SCRIPTS[pick(camp.npcs.find((n) => n.id === id)!.talk, held)!.script], id).toBeDefined()
  })
})
