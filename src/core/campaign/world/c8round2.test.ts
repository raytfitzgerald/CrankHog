// Chapter 8's second playtest, held: one Squall, handed over at Gristle's side wherever he is, and never on the team
// before she's given; the raid's people leaving by walks or under the last fade, Isolde in one place after; the hold-up
// and Wren's bet won by the hint and lost fair; Fenn's words keyed on what went into the fans; the lines that move on.
import { describe, expect, it } from 'vitest'
import { canUse } from '../../battles'
import { fightById } from '../fights'
import { benched, fightFlags, loinMoves, playStoryRound, setUpFight, storyTeam, type StoryFight } from '../story'
import { answer, call, MAPS, next, npcsShown, pick, RIDES, SCRIPTS, start, type Run } from './index'
import type { Step } from '../../world/types'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c2-hester.done', 'c3', 'c3.letter', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const C7_DONE = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.choice', 'gristle', 'c5.done', 'c6', 'c6-kidlet.won', 'c6-agathe.won', 'c6.done', 'c6.choice', 'c7', 'c7.in', 'c7-ambush.won', 'c7-hootlet.won', 'c7-sable.won', 'c7.choice', 'c7.done', 'moth']
const C8_PAN = [...C7_DONE, 'c8', 'c8-heath.won', 'c8.chase.ridden', 'c8.isolde', 'c8.isolde.morning', 'c8.form', 'c8.drills', 'fury.named', 'c8.pan', 'night', 'c8.bracket']
const RAID_STOP = [...C8_PAN, 'c8-twins.p1.won', 'c8-twins.won', 'squall', 'c8.raid', 'c8.raid.in', 'c8.raid.ask']

/** What a script says, the chosen answers taken and runs followed, fights and rides left alone. */
const said = (script: string, flags: Set<string>, choice = 0): string[] => {
  const out: string[] = []
  let run: Run = start(SCRIPTS[script]!, flags)
  for (let i = 0; i < 300; i++) {
    const o = next(run); run = o.run
    if (o.beat.kind === 'done') break
    if (o.beat.kind === 'choice') run = answer(run, choice)
    if (o.beat.kind === 'run') run = call(run, SCRIPTS[o.beat.script]!)
    if (o.beat.kind === 'narrate' || o.beat.kind === 'say') out.push(o.beat.text)
  }
  for (const f of run.flags) flags.add(f)
  return out
}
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

/** One move picked every round it can be paid for, Keep going between, at `clean`. */
const spam = (id: string, flags: Set<string>, move: string, clean: number): string => {
  let f = setUpFight(id, 2, flags, 8) as StoryFight
  for (let r = 0; r < 40; r++) {
    const m = canUse(f.bout.a, move) ? move : 'push-on'
    const o = playStoryRound(f, { moveId: m, clean })
    f = o.fight
    if (o.over) return o.over
  }
  return 'long'
}

describe('Squall: one of her, and only once she is given', () => {
  it('she is not on the team (or the bench) from the final\u2019s win while she sits at Fenn\u2019s wheel', () => {
    const stop = new Set(RAID_STOP)
    expect(storyTeam(stop).map((p) => p.id)).not.toContain('squall')
    expect(benched(stop)).not.toContain('squall')
    expect(storyTeam(new Set([...RAID_STOP, 'c8.squall.given'])).map((p) => p.id)).toContain('squall')
  })
  it('in both branches she walks to Gristle\u2019s side wherever he is, and swaps for the follower in the same frame', () => {
    for (const i of [0, 1]) {
      const steps = branch(i)
      const w = steps.findIndex((s) => 'walk' in s && s.walk === 'squall')
      expect(w, `branch ${i}`).toBeGreaterThan(-1)
      expect((steps[w] as { near?: string }).near).toBe('pal')
      // the leave straight after the walk, with no fade, then the follower's flag: nothing that waits between them
      expect(steps[w + 1]).toEqual({ leave: 'squall', now: true })
      expect(steps.slice(w + 2, w + 4)).toEqual([{ set: 'squall' }, { set: 'c8.squall.given' }])
    }
    // and the npc is gone the moment she's given
    const squall = MAPS['pan.flats']!.npcs.find((n) => n.id === 'squall')!
    expect(squall.when).toContain('!c8.squall.given')
  })
  it('the crab keeps its head down while the call waits, and has its fight again after', () => {
    const crab = MAPS['pan.flats']!.npcs.find((n) => n.id === 'crab')!
    expect(pick(crab.talk, new Set(RAID_STOP))!.script).toBe('c8.crab.raid')
    expect(pick(crab.talk, new Set([...RAID_STOP, 'c8.choice', 'c8.done', 'c8.crab.1']))!.script).toBe('c8.crab.short')
  })
})

describe('the raid: people come and go as people do', () => {
  it('Loin stands a tile off Squall, and the company are in sight off their bikes before the words', () => {
    const raid = SCRIPTS['c8.raid']!
    expect(raid.find((s) => 'warp' in s)).toEqual({ warp: { map: 'pan.flats', x: 9, y: 7, dir: 'right' } })
    const firstCome = raid.findIndex((s) => 'come' in s)
    const offBikes = raid.findIndex((s) => 'narrate' in s && s.narrate.includes('off their bikes'))
    expect(firstCome).toBeGreaterThan(-1)
    expect(offBikes).toBeGreaterThan(firstCome)
    expect(MAPS['pan.flats']!.decor!.filter((d) => d.who === 'bike.warden').length).toBeGreaterThanOrEqual(3)
  })
  it('held: the twins and the Wardens walk off west, Fenn\u2019s bike with Hask, before the fade', () => {
    const steps = branch(0)
    for (const who of ['warden.pan', 'ivo.held', 'lurcher.held', 'fenn.held', 'warden.pan2', 'fenn.bike', 'hask.pan']) {
      const w = steps.find((s): s is Extract<Step, { walk: string }> => 'walk' in s && s.walk === who && !!s.off)
      expect(w, who).toBeDefined()
      // (round 3) by a path of their own along a row, or to the west edge
      expect(w!.to ? w!.to.every(([x]) => x === 0) : w!.path!.at(-1) === 'left', who).toBe(true)
    }
  })
  it('fined: Hask goes to Ivo to untie him, and the twins and the bike walk off east', () => {
    const steps = branch(1)
    const hask = steps.find((s): s is Extract<Step, { walk: string }> => 'walk' in s && s.walk === 'hask.pan')!
    expect(hask.to!.some(([x, y]) => Math.abs(x - 4) + Math.abs(y - 4) === 1)).toBe(true)
    for (const who of ['ivo.held', 'lurcher.held', 'fenn.held', 'fenn.bike']) {
      const w = steps.find((s): s is Extract<Step, { walk: string }> => 'walk' in s && s.walk === who && !!s.off)
      expect(w!.to ? w!.to.every(([x]) => x === 27) : w!.path!.at(-1) === 'right', who).toBe(true)
    }
    const words = said('c8.raid.ask', new Set(RAID_STOP), 1).join(' ')
    expect(words).toContain('Fenn holds out the lead')
    expect(words).not.toContain('Loin holds the lead')
  })
  it('after it, the Pan is empty but for the crab: Isolde, Wren, Hask and the Wardens gone under the last fade, never in two places', () => {
    for (const i of [0, 1]) {
      const fl = new Set(RAID_STOP)
      said('c8.raid.ask', fl, i)
      expect(fl.has('c8.done') && fl.has('c8.raid.away'), `branch ${i}`).toBe(true)
      const left = npcsShown(MAPS['pan.flats']!, fl).map((n) => n.id)
      expect(left.filter((id) => id !== 'crab'), `branch ${i}`).toEqual([])
      // nothing of the raid left standing either
      const decor = (MAPS['pan.flats']!.decor ?? []).filter((d) => (d.when ?? []).every((w) => (w.startsWith('!') ? !fl.has(w.slice(1)) : fl.has(w))))
      expect(decor.some((d) => d.who === 'bike.warden' || d.who === 'banner'), `branch ${i}`).toBe(false)
    }
    // the last of them go under a fade, as round8 asks
    const done = flat(SCRIPTS['c8.raid.ask']!)
    const out = done.findIndex((s) => 'fade' in s && s.fade === 'out' && done.slice(done.indexOf(s)).some((x) => 'leave' in x && x.leave === 'isolde.pan'))
    expect(out).toBeGreaterThan(-1)
  })
  it('held, one of the fans comes back to camp as evidence, and Hask says he dragged it', () => {
    const fl = new Set([...RAID_STOP, 'c8.choice', 'c8.twins.held', 'c8.twins.gone', 'c8.done'])
    const shown = (map: string) => (MAPS[map]!.decor ?? []).filter((d) => d.who === 'fan.side' && (d.when ?? []).every((w) => (w.startsWith('!') ? !fl.has(w.slice(1)) : fl.has(w))))
    expect(shown('pan.flats').length).toBe(1)
    expect(shown('heath.camp').length).toBe(1)
    expect(said('c8.hask.done', new Set(fl)).join(' ')).toContain('drag a fan back')
  })
  it('the Warden says nobody moves at the west edge during the raid; Wren before it', () => {
    expect(said('c8.pan.west', new Set(RAID_STOP)).join(' ')).toContain('Nobody moves')
    expect(said('c8.pan.west', new Set(C8_PAN)).join(' ')).toContain('That\u2019s the job')
  })
  it('Wren sits on the salt with her cap off at the raid', () => {
    const w = MAPS['pan.flats']!.npcs.find((n) => n.id === 'wren.raid')!
    expect(w.who).toBe('wren.sat')
    expect(npcsShown(MAPS['pan.flats']!, new Set(RAID_STOP)).map((n) => n.id)).toContain('wren.raid')
    expect(npcsShown(MAPS['pan.flats']!, new Set(RAID_STOP)).map((n) => n.id)).not.toContain('wren.pan')
  })
})

describe('the hold-up and Wren: the hint wins, losing is fair', () => {
  const heath = new Set([...C7_DONE, 'c8'])
  it('Bean Carry, the hint, wins both, ridden clean and ridden at 70 %', () => {
    expect(spam('c8-heath', heath, 'whirl', 1)).toBe('won')
    expect(spam('c8-heath', heath, 'whirl', 0.7)).toBe('won')
    // (round 3) Wren has her own shape now, her start saved for the line: c8round3.test.ts holds her hint
  })
  it('no other one strike picked every round wins either: not Keep going, not a sprint, not a diesel', () => {
    for (const [id, fl] of [['c8-heath', heath]] as const) {
      for (const m of new Set(loinMoves(fl).map((x) => x.moveId))) {
        if (m === 'whirl') continue
        expect(spam(id, fl, m, 1), `${id} ${m}`).not.toBe('won')
      }
    }
  })
  it('the numbers', () => {
    expect(fightById('c8-heath')!.man!.legs).toBe(235)
    // (round 3) 180, with her Grit saved for the line
    expect(fightById('c8-wren')!.man!.legs).toBe(180)
  })
})

describe('Fenn and the fans, said as they are', () => {
  const pan = new Set([...C8_PAN, 'c8-twins.p1.won', 'c8-twins.down.0', 'c8-twins.down.1'])
  it('Bean Carry into the fans is a spin, and Fenn says spun, never sprinted', () => {
    let f = setUpFight('c8-twins', 2, pan, 8) as StoryFight
    let over: string | null = null
    for (let r = 0; r < 40 && !over; r++) {
      const o = playStoryRound(f, { moveId: canUse(f.bout.a, 'whirl') ? 'whirl' : 'push-on', clean: 1 })
      f = o.fight; over = o.over
    }
    const set = new Set(fightFlags(f, 'lost').set)
    expect(set.has('c8-twins.fans.spun')).toBe(true)
    expect(set.has('c8-twins.fans.sprinted')).toBe(false)
    const words = said('c8-twins.after', new Set([...pan, ...set, 'c8-twins.lost'])).join(' ')
    expect(words).toContain('spun')
    expect(words).not.toContain('sprinted')
  })
  it('no line says the fans come on for three heats, or that anything goes nowhere', () => {
    for (const [id, s] of Object.entries(SCRIPTS)) {
      if (!id.startsWith('c8')) continue
      const j = JSON.stringify(s)
      expect(j.includes('goes nowhere'), id).toBe(false)
      expect(j.includes('Three heats'), id).toBe(false)
      expect(j.includes('Heat two. Don'), id).toBe(false)
    }
    expect(said('c8.fenn.tip', new Set(pan)).join(' ')).toContain('every third heat')
  })
  it('Ivo\u2019s catchphrase opens no scene straight after his own ride line', () => {
    expect(RIDES['c8.bracket']!.goodLine!.text).not.toContain('Well')
    expect(said('c8.final.ask', new Set(pan)).join(' ')).not.toContain('Well! Well, well.')
  })
})

describe('the lines move on', () => {
  it('Wren after the Pan: the whole of it once, then short', () => {
    const fl = new Set([...RAID_STOP, 'c8.choice', 'c8.twins.fined', 'c8.done'])
    const first = said('c8.wren.done', fl).join(' ')
    expect(first).toContain('bigger fans')
    const again = said('c8.wren.done', fl).join(' ')
    expect(again).not.toContain('I wrote down')
  })
  it('Hask\u2019s bowl is found once, by Gristle, and drawn by the tent', () => {
    const fl = new Set([...RAID_STOP, 'c8.choice', 'c8.twins.fined', 'c8.done'])
    expect(said('c8.hask.done', fl).join(' ')).toContain('Gristle has already found it')
    expect(said('c8.hask.done', fl).join(' ')).toContain('still not looking at the bowl')
    expect((MAPS['heath.camp']!.decor ?? []).some((d) => d.who === 'bowl' && (d.when ?? []).includes('c8.done'))).toBe(true)
  })
  it('the bet, turned down, is asked short; the plates are his', () => {
    expect(said('c8.wren.bet', new Set([...C8_PAN, 'c8.wren.declined']), 1).join(' ')).not.toContain('washing-up for a week')
    expect(said('c8.wren.after', new Set([...C8_PAN, 'c8-wren.won'])).join(' ')).toContain('Your plates')
  })
  it('the fined line has no dangling too, and the little book says what he rode', () => {
    expect(said('c8.isolde.after', new Set([...C8_PAN, 'c8.done', 'c8.twins.fined'])).join(' ')).not.toContain('that too')
    // (round 3) by the ride's own counts: the line with one surge in it, the drills held
    const easy = said('c8.drills.done', new Set([...C8_PAN, 'c8.form.easy', 'c8.form.ahead.once', 'c8.drills.held'])).join(' ')
    expect(easy).toContain('Once')
    expect(easy).not.toContain('every time he went over')
    expect(said('c8.table', new Set([...C8_PAN, 'c8.form.easy', 'c8.form.ahead.once', 'c8.drills.held'])).join(' ')).toContain('one surge')
    expect(said('c8.table', new Set([...C8_PAN, 'c8.done', 'c8.twins.held'])).join(' ')).toContain('THE PAN. Held.')
  })
  it('the chase stopped early is a blow-up, not the whole heath', () => {
    const short = said('c8.chase.done', new Set([...C7_DONE, 'c8', 'c8-heath.won'])).join(' ')
    expect(short).toContain('his legs just go')
    expect(short).not.toContain('chasing nothing')
    expect(said('c8.chase.done', new Set([...C7_DONE, 'c8', 'c8-heath.won', 'c8.chase.all'])).join(' ')).toContain('chasing nothing')
  })
  it('the dusk Wardens are wary: no warm talk before the line', () => {
    const dusk = new Set([...C7_DONE, 'c8', 'c8.isolde'])
    expect(said('c8.warden.fire', new Set(dusk)).join(' ')).toBe('Oats. Take them and sit over there.')
    expect(said('c8.hask', new Set(dusk)).join(' ')).not.toContain('I\u2019m Hask')
  })
})

describe('the pictures match the words', () => {
  it('Wren sits by the fire at dusk with her bag and boots by her, and stands for the line', () => {
    const camp = MAPS['heath.camp']!
    const dusk = new Set([...C7_DONE, 'c8', 'c8.isolde'])
    expect(npcsShown(camp, dusk).find((n) => n.id === 'wren.dusk')?.who).toBe('wren.sat')
    expect(npcsShown(camp, new Set([...dusk, 'c8.isolde.morning'])).find((n) => n.id === 'wren')?.who).toBe('wren')
    expect((camp.decor ?? []).some((d) => d.who === 'bag')).toBe(true)
  })
  it('Loin\u2019s own bike is the one down in the heather', () => {
    expect((MAPS['heath.road']!.decor ?? []).some((d) => d.who === 'bike.loin.down')).toBe(true)
  })
  it('after the hold-up Gristle goes out on the road, and the riders walk off the map round the carters', () => {
    const steps = flat(SCRIPTS['c8-heath.after']!)
    expect(steps.some((s) => 'walk' in s && s.walk === 'pal')).toBe(true)
    for (const who of ['heath.rider', 'heath.rider2', 'heath.rider3']) {
      const w = steps.find((s): s is Extract<Step, { walk: string }> => 'walk' in s && s.walk === who)!
      expect(w.off).toBe(true)
      expect(w.to!.every(([x]) => x === 25), who).toBe(true)
    }
  })
  it('the line has six in it and Loin takes his two pulls; the bracket names its riders and shows the Fury bar', () => {
    const form = RIDES['c8.form']!
    expect(1 + 1 + (form.line?.length ?? 0) + (form.also ? 1 : 0)).toBe(6)
    expect(form.pulls).toEqual([[0.2, 0.3], [0.85, 0.95]])
    for (const l of form.lines.filter((x) => x.text.includes('pull'))) expect(form.pulls!.some(([a, b]) => l.at >= a && l.at < b), l.text).toBe(true)
    const br = RIDES['c8.bracket']!
    expect(br.fury).toBeDefined()
    expect(br.ghosts!.map(([, who]) => who)).toEqual(['pan.boy', 'tollrider', 'pan.woman'])
  })
  it('Wren and the third rider stand clear of the Pan\u2019s foot, where the hint box goes', () => {
    const pan = MAPS['pan.flats']!
    for (const id of ['wren.pan', 'pan.rider3']) expect(pan.npcs.find((n) => n.id === id)!.y, id).toBeLessThanOrEqual(9)
  })
})
