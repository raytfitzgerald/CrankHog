// Chapter 8's extras, approved by the owner: short second lines for people who repeated themselves, a Warden roping
// Fenn on a line of its own, the camera with Ivo as he's led off, a telling for a chase ridden at a crawl, and Wren's
// second refusal.
import { describe, expect, it } from 'vitest'
import { answer, call, crawled, CRAWL_SHARE, keptUp, MAPS, next, NO_POWER, pedalled, pick, RIDES, SCRIPTS, start, surgedEarly, timesFlags, type Run, type Step } from './index'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c2-hester.done', 'c3', 'c3.letter', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const C7_DONE = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.choice', 'gristle', 'c5.done', 'c6', 'c6-kidlet.won', 'c6-agathe.won', 'c6.done', 'c6.choice', 'c7', 'c7.in', 'c7-ambush.won', 'c7-hootlet.won', 'c7-sable.won', 'c7.choice', 'c7.done', 'moth']
const HEATH = [...C7_DONE, 'c8', 'c8-heath.won']
const chase = RIDES['c8.chase']!
const secs = (n: number, v: number): number[] => Array.from({ length: n }, () => v)

/** Every line a script says, answering each choice with `choice`, its `set`s kept in `flags` for the next talk. */
const said = (script: string, flags: Set<string>, choice = 0): string => {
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
  return out.join(' ')
}

/** Talked to twice at the same stage: the second time is short, and moves on from the first. */
const twice = (script: string, flags: readonly string[], choice = 0): [string, string] => {
  const f = new Set(flags)
  return [said(script, f, choice), said(script, f, choice)]
}
const movesOn = ([a, b]: [string, string]) => {
  expect(a.length).toBeGreaterThan(0)
  expect(b.length).toBeGreaterThan(0)
  expect(b).not.toBe(a)
  expect(b.length).toBeLessThan(a.length)
}

const DUSK = [...HEATH, 'c8.chase.ridden', 'c8.isolde']
const MORNING = [...DUSK, 'c8.isolde.morning']
const FORMED = [...MORNING, 'c8.form', 'c8.form.ridden']
const DONE_HELD = [...FORMED, 'c8.drills', 'c8.pan', 'c8.raid', 'c8.choice', 'c8.twins.held', 'c8.done']
const DONE_FINED = [...FORMED, 'c8.drills', 'c8.pan', 'c8.raid', 'c8.choice', 'c8.twins.fined', 'c8.done']
const PAN = [...FORMED, 'c8.drills', 'c8.pan']
const RAID = [...PAN, 'c8.bracket', 'c8-twins.won', 'c8.raid', 'c8.raid.in', 'c8.raid.ask']

describe('1: second talks move on', () => {
  it('the camp Warden at the rack, at every stage', () => {
    for (const f of [DUSK, MORNING, FORMED, DONE_HELD, DONE_FINED]) movesOn(twice('c8.warden.rack', f))
    // after the raid, held: both his lines the first time, one short one after
    const [a, b] = twice('c8.warden.rack', DONE_HELD)
    expect(a).toContain('pool on which of your two bites Hask first')
    expect(a).toContain('Fenn asked after the dog')
    expect(b).toBe('Pool\u2019s still open. My money\u2019s on the pig.')
  })
  it('the Warden by the fire, at every stage', () => {
    for (const f of [DUSK, MORNING, DONE_HELD]) movesOn(twice('c8.warden.fire', f))
    expect(twice('c8.warden.fire', DUSK)[0]).toBe('Oats. Take them and sit over there.')
    expect(twice('c8.warden.fire', DONE_HELD)[1]).toBe('That was the bottom. The dog had it.')
  })
  it('a stage\u2019s short line never stands in for the next stage\u2019s first', () => {
    const f = new Set(DUSK)
    said('c8.warden.rack', f); said('c8.warden.fire', f)
    for (const x of ['c8.isolde.morning', 'c8.form', 'c8.form.ridden']) f.add(x)
    expect(said('c8.warden.rack', f)).toContain('Wren put me in a ditch my first week')
    expect(said('c8.warden.fire', f)).toContain('Captain says it\u2019s an order')
  })
  it('the Warden with the twins\u2019 rope at camp', () => movesOn(twice('c8.warden.cart', DONE_HELD)))
  it('Hask in the morning has a line of his own, not dusk\u2019s again', () => {
    const dusk = new Set([...DUSK, 'c8.hask.1'])
    expect(said('c8.hask.again', dusk)).toBe('It\u2019s still looking at me.')
    expect(said('c8.hask.again', new Set([...MORNING, 'c8.hask.1']))).toBe('It looked at me all night. Through the tent.')
  })
  it('Ivo and Fenn held on the Pan, before the roads are asked', () => {
    movesOn(twice('c8.ivo.held', RAID))
    movesOn(twice('c8.fenn.held', RAID))
    // and once the roads are asked, Ivo's lines are the roads' as before
    const f = new Set([...RAID, 'c8.ivo.held.1', 'c8.raid.roads'])
    expect(said('c8.ivo.held', f)).toContain('Nobody, she said')
  })
  it('Fenn and Wren on the Pan before the final', () => {
    movesOn(twice('c8.fenn', PAN))
    movesOn(twice('c8.wren.pan', PAN))
    expect(twice('c8.wren.pan', PAN)[1]).toBe('Still don\u2019t know you.')
  })
  it('the new flags are only new ones, ending .1', () => {
    const sets = (steps: readonly Step[]): string[] => steps.flatMap((s) => [
      ...('set' in s ? [s.set] : []),
      ...('if' in s ? [...sets(s.then), ...sets(s.else ?? [])] : []),
      ...('choice' in s ? s.then.flatMap((t) => sets(t)) : []),
    ])
    const all = ['c8.warden.rack', 'c8.warden.fire', 'c8.warden.cart', 'c8.ivo.held', 'c8.fenn.held', 'c8.fenn', 'c8.wren.pan'].flatMap((id) => sets(SCRIPTS[id]!))
    for (const f of ['c8.warden.rack.1', 'c8.warden.rack.form.1', 'c8.warden.rack.done.1', 'c8.warden.fire.1', 'c8.warden.fire.morning.1', 'c8.warden.fire.done.1', 'c8.warden.cart.1', 'c8.ivo.held.1', 'c8.fenn.held.1', 'c8.fenn.1', 'c8.wren.pan.1']) expect(all).toContain(f)
  })
})

describe('3: a Warden ropes Fenn, on a line of its own', () => {
  const held = (): readonly Step[] => {
    const ask = SCRIPTS['c8.raid.ask']!
    const c = ask.find((s) => 'choice' in s)
    return c && 'choice' in c ? c.then[0]! : []
  }
  it('the tied looks land on the roping line, after Hask\u2019s "Evidence"', () => {
    const h = held()
    const evidence = h.findIndex((s) => 'say' in s && s.text.includes('Evidence'))
    const rope = h.findIndex((s) => 'narrate' in s && s.narrate === 'A Warden ropes Fenn\u2019s wrists. He lets them.')
    const fenn = h.findIndex((s) => 'look' in s && s.look === 'fenn.held' && s.as === 'fenn.tied')
    expect(evidence).toBeGreaterThan(-1)
    expect(fenn).toBeGreaterThan(evidence)
    expect(rope).toBeGreaterThan(fenn)
    // nothing that shows a box between the switch and the line, so the switch is seen on it
    expect(h.slice(fenn + 1, rope).some((s) => 'say' in s || 'narrate' in s || 'walk' in s)).toBe(false)
  })
  it('only in the Held branch', () => {
    const ask = SCRIPTS['c8.raid.ask']!
    const c = ask.find((s) => 'choice' in s)
    const fined = c && 'choice' in c ? c.then[1]! : []
    expect(JSON.stringify(fined)).not.toContain('ropes Fenn')
  })
})

describe('4: the camera goes with Ivo as he\u2019s led off', () => {
  const branch = (i: number): readonly Step[] => {
    const c = SCRIPTS['c8.raid.ask']!.find((s) => 'choice' in s)
    return c && 'choice' in c ? c.then[i]! : []
  }
  for (const [name, i] of [['held', 0], ['fined', 1]] as const) {
    it(`${name}: on Ivo for his walk off, then back to Loin`, () => {
      const b = branch(i)
      const walk = b.findIndex((s) => 'walk' in s && s.walk === 'ivo.held' && s.off)
      const cams = b.map((s, k) => ['camera' in s ? s.camera : undefined, k] as const).filter(([c]) => c !== undefined)
      const before = cams.filter(([, k]) => k < walk).pop()
      const after = cams.find(([, k]) => k > walk)
      // (c8x1) held, on the pair, so the shot comes along with Fenn once Ivo's off the edge
      expect(before?.[0]).toBe(i === 0 ? 'ivo.held+fenn.held' : 'ivo.held+lurcher.held')
      expect(after?.[0]).toBeNull()
      // back to Loin only once the walks are done
      const wait = b.findIndex((s, k) => k > walk && 'wait' in s)
      expect(after![1]).toBeGreaterThan(wait)
    })
  }
})

/** The chase's flags as finishRide sets them (an open ride that asks for time), crawl included. */
const chaseFlags = (samples: readonly number[]): string[] => {
  const { judged, seconds, pushed } = pedalled(samples)
  const any = pushed.some((s) => s >= NO_POWER)
  return [
    'c8.chase.ridden',
    ...(seconds >= chase.goodAfter! * 60 ? ['c8.chase.all'] : []),
    ...(any && !surgedEarly(pushed) ? ['c8.chase.even'] : []),
    ...(keptUp(judged, chase) ? ['c8.chase.kept'] : []),
    ...(any ? [] : [chase.stillFlag!]),
    ...(crawled(pushed, chase) ? [chase.crawlFlag!] : []),
    ...timesFlags(judged, chase),
  ]
}
const CAMP = ['c8.isolde', 'c8.isolde.morning']
const found = (f: string[]) => said('c8.chase.done', new Set([...HEATH, ...f]))
const ask = (f: string[]) => said('c8.form.ask', new Set([...HEATH, ...f, ...CAMP]))
const heldDrills = (f: string[]) => said('c8.drills.done', new Set([...HEATH, ...f, ...CAMP, 'c8.form', 'c8.drills.ridden', 'c8.drills.good']))
const underDrills = (f: string[]) => said('c8.drills.done', new Set([...HEATH, ...f, ...CAMP, 'c8.form', 'c8.drills.ridden', 'c8.drills.under', 'c8.drills.behind.often']))

const CRAWL_FOUND = 'at about the pace of a man walking a dog'
const CRAWL_ISOLDE = 'and then after them at a walk. You didn\u2019t catch one. You weren\u2019t going to.'
const CRAWL_ASK = 'Yesterday on the heath you went after them at a walk. So I don\u2019t know how you ride yet.'
const CRAWL_HELD = 'And yesterday you went after them at a walk. So this is what one looks like.'

const tellsCrawl = (f: string[]) => {
  expect(f).toContain('c8.chase.crawl')
  expect(f).not.toContain('c8.chase.still')
  const fs = found(f)
  expect(fs).toContain(CRAWL_FOUND)
  expect(fs).toContain(CRAWL_ISOLDE)
  expect(fs).toContain('over the bars into the heather')
  expect(fs).not.toContain('the whole heath')
  expect(fs).not.toContain('after one of them and then another')
  expect(fs).not.toContain('flat out')
  const a = ask(f)
  expect(a).toContain(CRAWL_ASK)
  expect(a).not.toContain('with sense')
  expect(a).not.toContain('man on fire')
  const h = heldDrills(f)
  expect(h).toContain(CRAWL_HELD)
  expect(h).not.toContain('Good.')
  expect(h).not.toContain('The heath.')
  const u = underDrills(f)
  expect(u).toContain('Nobody\u2019s going to wait for you')
  expect(u).not.toContain('The heath.')
}

describe('5: a chase pedalled throughout at a crawl', () => {
  it('crawled: four fifths of the pedalled seconds under the band\u2019s floor', () => {
    expect(CRAWL_SHARE).toBe(0.8)
    expect(crawled([], chase)).toBe(false)
    expect(crawled(secs(100, 0.1), chase)).toBe(true)
    expect(crawled([...secs(80, 0.1), ...secs(20, 1)], chase)).toBe(true)
    expect(crawled([...secs(79, 0.1), ...secs(21, 1)], chase)).toBe(false)
    expect(crawled(secs(100, chase.low), chase)).toBe(false)
  })
  it('10 % of FTP the whole 20 minutes (round 15\u2019s M5)', () => tellsCrawl(chaseFlags(secs(1200, 0.1))))
  it('just under the band\u2019s floor the whole way', () => tellsCrawl(chaseFlags(secs(1200, chase.low - 0.01))))
  it('a crawl for three minutes, then stopped to the clock', () => tellsCrawl(chaseFlags([...secs(180, 0.12), ...secs(1020, 0)])))
  it('a crawl with short freewheels', () => tellsCrawl(chaseFlags(Array.from({ length: 1200 }, (_, i) => (i % 60 < 45 ? 0.1 : 0)))))
  it('never pedalled is still, not a crawl, and told as before', () => {
    for (const f of [chaseFlags(secs(1200, 0)), chaseFlags(secs(600, NO_POWER / 2))]) {
      expect(f).toContain('c8.chase.still')
      expect(f).not.toContain('c8.chase.crawl')
      expect(found(f)).toContain('never really gets going')
    }
  })
  it('pedalled rides are told as before (rounds 13 to 17\u2019s mixes)', () => {
    // A: paced, with a stop: the whole heath, with sense, not one surge
    const a = chaseFlags([...secs(286, 1), ...secs(71, 0), ...secs(833, 1)])
    expect(a).not.toContain('c8.chase.crawl')
    expect(found(a)).toContain('after one of them and then another')
    expect(ask(a)).toContain('with sense')
    expect(heldDrills(a)).toContain('Not one surge, today, in the line, or yesterday on the heath. Good.')
    // M4: all out then faded
    const m4 = chaseFlags([...secs(591, 1.3), ...secs(599, 0.3)])
    expect(m4).not.toContain('c8.chase.crawl')
    expect(ask(m4)).toContain('man on fire')
    expect(heldDrills(m4)).toContain('all of it out in the first minutes')
    // M6: over the band the whole way
    const m6 = chaseFlags(secs(1190, 2.3))
    expect(m6).not.toContain('c8.chase.crawl')
    // bursts with long freewheels (C1 to C3): hard when pedalled, never a crawl
    const c1 = chaseFlags(Array.from({ length: 1200 }, (_, i) => (i % 60 < 10 ? 1.5 : 0)))
    expect(c1).not.toContain('c8.chase.crawl')
    // 90 %, all and even: the whole heath, with sense
    const steady = chaseFlags(secs(1200, 0.9))
    expect(steady).not.toContain('c8.chase.crawl')
    expect(ask(steady)).toContain('with sense')
  })
  it('c8x1 K6: 200 s at 150 %, then a crawl, is the surge it was, never a walk', () => {
    const k6 = chaseFlags([...secs(200, 1.5), ...secs(1000, 0.1)])
    expect(k6).not.toContain('c8.chase.crawl')
    expect(k6).not.toContain('c8.chase.even')
    const fs = found(k6), a = ask(k6), h = heldDrills(k6)
    for (const t of [fs, a, h]) expect(t).not.toContain('at a walk')
    expect(fs).not.toContain(CRAWL_FOUND)
    expect(a).toContain('man on fire')
    expect(h).toContain('all of it out in the first minutes')
    expect(h).toContain('So look at yesterday. The heath.')
    // and a hard start under a minute, then a crawl, the same
    expect(chaseFlags([...secs(45, 1.5), ...secs(1155, 0.1)])).not.toContain('c8.chase.crawl')
    expect(crawled([...secs(200, 1.5), ...secs(1000, 0.1)], chase)).toBe(false)
  })
  it('the chase ride carries the crawl flag', () => expect(chase.crawlFlag).toBe('c8.chase.crawl'))
})

describe('6: Wren turned down twice', () => {
  const BET = [...FORMED]
  it('the first no is "Thought not.", the second a line of her own', () => {
    const f = new Set(BET)
    const first = said('c8.wren.ask', f, 1)
    expect(first).toContain('Thought not.')
    expect(f.has('c8.wren.declined')).toBe(true)
    const second = said('c8.wren.ask', f, 1)
    expect(second).toContain('Thought not. Twice now.')
    expect(second).toContain('She shrugs and goes back to her bag.')
    // (c8x1) the third and every time after, a short line of their own
    for (let n = 0; n < 3; n++) {
      const later = said('c8.wren.ask', f, 1)
      expect(later).toContain('Course not.')
      expect(later).not.toContain('Twice now')
      expect(later).not.toContain('shrugs')
    }
  })
  it('c8x1: the bet\u2019s how-to the first time only; asked again, "Still want that bet?"', () => {
    const f = new Set(BET)
    const first = said('c8.wren.bet', f, 1)
    expect(first).toContain('she rides easy a round, saving it')
    const again = said('c8.wren.bet', f, 1)
    expect(again.startsWith('Still want that bet? ')).toBe(true)
    expect(again).not.toContain('Loop gate')
    expect(again).not.toContain('she rides easy a round')
  })
  it('the bet is still offered after', () => {
    const wren = MAPS['heath.camp']!.npcs.find((n) => n.id === 'wren')!
    expect(pick(wren.talk, new Set([...BET, 'c8.wren.declined']))!.script).toBe('c8.wren.bet')
  })
})

describe('the house rules', () => {
  it('no em dashes in Chapter 8\u2019s lines', () => {
    expect(JSON.stringify(Object.entries(SCRIPTS).filter(([k]) => k.startsWith('c8')))).not.toContain('\u2014')
  })
})
