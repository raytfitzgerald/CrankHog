// Chapter 8, The road company: played through as the game plays it, and its fights against the engine.
import { describe, expect, it } from 'vitest'
import { activePet, BEATS, canUse, moveById, swapIn } from '../battles'
import { fightById } from './fights'
import { answer, call, companionNow, isCheckpoint, MAPS, withPlace, next, npcsShown, objective, pick, RIDES, SCRIPTS, start, timeOfDay, type Beat, type Run } from './world'
import { benched, fansOn, loinMoves, playStoryRound, setUpFight, storyTeam, type StoryFight } from './story'

/** Plays scripts as the game does: every fight won and every ride ridden well, the chosen answers, warps followed. */
function runAll(id: string, flags: Set<string>, choose: (o: readonly string[]) => number = () => 0, at: { map: string } = { map: '' }): void {
  expect(SCRIPTS[id], id).toBeDefined()
  let run: Run = start(SCRIPTS[id]!, flags)
  for (let i = 0; i < 500; i++) {
    const out = next(run)
    run = out.run
    for (const f of [...flags]) if (!run.flags.has(f)) flags.delete(f)
    for (const f of run.flags) flags.add(f)
    const b: Beat = out.beat
    if (b.kind === 'done') return
    if (b.kind === 'warp') {
      at.map = b.to.map
      const m = MAPS[b.to.map]!
      expect(m.legend[m.rows[b.to.y]![b.to.x]!]?.walk, `${id} lands on ${b.to.map} ${b.to.x},${b.to.y}`).toBe(true)
    }
    if (b.kind === 'choice') run = answer(run, choose(b.options))
    if (b.kind === 'run') run = call(run, SCRIPTS[b.script]!)
    if (b.kind === 'ride') {
      const ride = RIDES[b.ride]!
      expect(ride, b.ride).toBeDefined()
      flags.add(ride.flag).add(ride.goodFlag)
      if (SCRIPTS[`${b.ride}.done`]) runAll(`${b.ride}.done`, flags, choose, at)
      run = { ...run, flags: new Set(flags) }
    }
    if (b.kind === 'fight') {
      const fight = fightById(b.fight)!
      if (b.phase === 1 && fight.kind === 'boss') flags.add(`${b.fight}.p1.won`).add(`${b.fight}.down.0`).add(`${b.fight}.down.1`)
      else {
        flags.add(`${b.fight}.won`).add(`${b.fight}.done`)
        for (const j of fight.joins ?? []) flags.add(j)
      }
      const after = b.phase === 1 && fight.kind === 'boss' ? `${b.fight}.p1` : `${b.fight}.after`
      if (SCRIPTS[after]) runAll(after, flags, choose, at)
      run = { ...run, flags: new Set(flags) }
    }
  }
  throw new Error(`${id} never ends`)
}
const talk = (map: string, npc: string, flags: Set<string>, choose?: (o: readonly string[]) => number, at?: { map: string }) => {
  const n = MAPS[map]!.npcs.find((x) => x.id === npc)
  expect(n, npc).toBeDefined()
  expect(npcsShown(MAPS[map]!, flags).map((x) => x.id), `${npc} on ${map}`).toContain(npc)
  runAll(pick(n!.talk, flags)!.script, flags, choose, at)
}
const trigger = (map: string, x: number, y: number, flags: Set<string>, at?: { map: string }) => {
  const t = MAPS[map]!.triggers!.find((o) => o.x === x && o.y === y && pick([o], flags))
  expect(t, `${map} ${x},${y}`).toBeDefined()
  runAll(t!.script, flags, undefined, at)
}
const shown = (map: string, flags: Set<string>) => npcsShown(MAPS[map]!, flags).map((n) => n.id)

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c2-hester.done', 'c3', 'c3.letter', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const C5_DONE = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.choice', 'c5.brannock.wardens', 'c5.unclipped', 'gristle', 'c5-counting-house.won', 'c5.fell', 'c5.ledgers', 'c5.stew', 'c5.done']
const C6_DONE = [...C5_DONE, 'c6', 'c6-kidlet.won', 'c6.half', 'c6.top', 'c6.gate', 'c6.supper', 'c6.crosses', 'c6.morning', 'c6-agathe.p1.won', 'c6-agathe.won', 'c6.choice', 'c6.agathe.wardens', 'c6.done']
const C7_DONE = [...C6_DONE, 'c7', 'c7.sable.1', 'c7.in', 'c7-ambush.won', 'moth', 'c7-moth.won', 'c7-hootlet.won', 'c7.through', 'c7.shadow', 'c7-sable.p1.won', 'c7-sable.won', 'c7.choice', 'c7.sable.listened', 'c7.pip.up', 'c7.done']
const C8_PAN = [...C7_DONE, 'c8', 'c8-heath.won', 'c8.chase.ridden', 'c8.isolde', 'c8.isolde.morning', 'c8.form', 'c8.drills', 'c8.pan', 'night']

describe('Chapter 8, The road company', () => {
  it('plays from the far gate of Gloamwood to the Pan and back to the camp', () => {
    const flags = new Set(C7_DONE)
    const at = { map: 'gloamwood.edge' }
    trigger('gloamwood.edge', 23, 6, flags, at)
    expect(flags.has('c8')).toBe(true)
    expect(at.map).toBe('heath.road')
    expect(timeOfDay(flags)).toBe('day')
    expect(shown('heath.road', flags)).toEqual(expect.arrayContaining(['heath.rider', 'carter']))
    expect(objective(flags, 'heath.road')).toMatch(/hold/i)
    expect(pick(companionNow(flags)!.talk, withPlace(flags, 'heath.road'))?.script).toBe('c8.gristle.with')
    // the road east is shut while the column's held up
    const before = new Set(flags)
    trigger('heath.road', 25, 6, before, { map: '' })
    expect(before.has('c8.isolde')).toBe(false)
    // the hold-up, then the chase, then Isolde in the heather, then the camp
    talk('heath.road', 'heath.rider', flags, () => 0, at)
    expect(flags.has('c8-heath.won')).toBe(true)
    expect(flags.has('c8.chase.ridden')).toBe(true)
    expect(flags.has('c8.isolde')).toBe(true)
    expect(at.map).toBe('heath.camp')
    expect(timeOfDay(flags)).toBe('dusk')
    expect(shown('heath.road', flags)).not.toContain('heath.rider')
    // (round 2) Wren sat by the fire at dusk, up for the line in the morning
    expect(shown('heath.camp', flags)).toEqual(expect.arrayContaining(['isolde.camp', 'wren.dusk', 'hask']))
    // bed, then the line in the morning
    talk('heath.camp', 'isolde.camp', flags)
    expect(flags.has('c8.isolde.morning')).toBe(true)
    expect(timeOfDay(flags)).toBe('day')
    talk('heath.camp', 'wren', flags)
    expect(flags.has('c8.wren.1')).toBe(true)
    talk('heath.camp', 'isolde.camp', flags, () => 0, at)
    expect(flags.has('c8.form')).toBe(true)
    expect(loinMoves(flags).map((m) => m.id)).toContain('pace-line')
    // Wren's bet, then the drills
    talk('heath.camp', 'wren', flags)
    expect(flags.has('c8-wren.won')).toBe(true)
    expect(loinMoves(flags).map((m) => m.id)).toContain('standing-start')
    talk('heath.camp', 'isolde.camp', flags, () => 0, at)
    expect(flags.has('c8.drills') && flags.has('fury.named')).toBe(true)
    expect(loinMoves(flags).map((m) => m.id)).toContain('warden-pull')
    // the briefing: out to the Pan at night
    talk('heath.camp', 'isolde.camp', flags, () => 0, at)
    expect(flags.has('c8.pan')).toBe(true)
    expect(at.map).toBe('pan.flats')
    expect(timeOfDay(flags)).toBe('night')
    expect(shown('pan.flats', flags)).toEqual(expect.arrayContaining(['ivo', 'fenn', 'lurcher', 'squall', 'wren.pan', 'crab']))
    // the crab, if the pets want it
    talk('pan.flats', 'crab', flags)
    expect(flags.has('c8-crab.won')).toBe(true)
    expect(flags.has('c8.crab.moth')).toBe(true)
    // Ivo's bracket, the dogs, then Fenn
    talk('pan.flats', 'ivo', flags, () => 0, at)
    expect(flags.has('c8.bracket')).toBe(true)
    expect(flags.has('c8-twins.p1.won') && flags.has('c8-twins.won')).toBe(true)
    expect(flags.has('squall')).toBe(true)
    // (round 1) the raid stops at Isolde's question; the twins can be heard out first
    expect(flags.has('c8.raid.ask') && !flags.has('c8.choice')).toBe(true)
    expect(shown('pan.flats', flags)).toEqual(expect.arrayContaining(['isolde.pan', 'ivo.held', 'fenn.held', 'lurcher.held', 'hask.pan', 'warden.pan']))
    expect(shown('pan.flats', flags)).not.toContain('ivo')
    talk('pan.flats', 'isolde.pan', flags, () => 0, at)
    expect(flags.has('c8.raid') && flags.has('c8.twins.held') && flags.has('c8.choice')).toBe(true)
    expect(flags.has('c8.done')).toBe(true)
    // (round 2) Isolde rides back to camp with the company, so she's never in two places
    expect(shown('pan.flats', flags)).toEqual([])
    expect(loinMoves(flags).map((m) => m.id)).toEqual(expect.arrayContaining(['pace-line', 'warden-pull', 'standing-start', 'drag-race', 'into-the-wind']))
    expect(storyTeam(flags).length).toBe(3)
    expect(benched(flags).length).toBe(2)
    expect(pick(MAPS['pan.flats']!.triggers!.filter((t) => t.x === 26 && t.y === 7), flags)?.script).toBe('c8.east.later') // (round 10) a tile in from the edge
    // back to the camp, and from there to the Pan again
    trigger('pan.flats', 0, 7, flags, at)
    expect(at.map).toBe('heath.camp')
    expect(shown('heath.camp', flags)).toEqual(expect.arrayContaining(['isolde.after', 'wren.after', 'hask']))
    trigger('heath.camp', 25, 7, flags, at)
    expect(at.map).toBe('pan.flats')
  })

  it('lets the twins go home, fined', () => {
    const flags = new Set([...C8_PAN, 'c8.bracket', 'c8-twins.p1.won', 'c8-twins.won', 'squall'])
    runAll('c8.raid', flags)
    runAll('c8.raid.ask', flags, () => 1)
    expect(flags.has('c8.twins.fined')).toBe(true)
    expect(flags.has('c8.fans.gone') && flags.has('c8.squall.given')).toBe(true)
    expect(flags.has('c8.twins.held')).toBe(false)
    expect(flags.has('c8.done')).toBe(true)
  })

  it('the way back west through the camp and the heath to Gloamwood stays open', () => {
    const flags = new Set([...C8_PAN, 'c8.done'])
    const at = { map: 'heath.camp' }
    // (round 2) the camp's west edge goes back through a fade, as its way in does
    const w = MAPS['heath.camp']!.triggers!.find((x) => x.x === 0 && x.y === 7)!
    expect(w.script).toBe('c8.camp.west')
    expect(JSON.stringify(SCRIPTS['c8.camp.west'])).toContain('heath.road')
    const back = MAPS['heath.road']!.warps.find((x) => x.x === 0 && x.y === 6)!
    expect(back.to.map).toBe('gloamwood.edge')
    trigger('gloamwood.edge', 23, 6, flags, at)
    expect(at.map).toBe('heath.road')
  })

  it('every question is a scene of its own, so a reload in a fight or ride comes back to it', () => {
    for (const id of ['c8.holdup.ask', 'c8.bed.ask', 'c8.form.go', 'c8.drills.go', 'c8.brief.go', 'c8.wren.ask', 'c8.crab.ask', 'c8.bracket.ask', 'c8.dogs.ask', 'c8.raid.ask']) {
      expect(SCRIPTS[id]!.some((s) => isCheckpoint([s])), id).toBe(true)
    }
  })

  it('a second talk is short, for the riders on the road and the crab', () => {
    const base = [...C7_DONE, 'c8']
    expect(pick(MAPS['heath.road']!.npcs.find((n) => n.id === 'heath.rider')!.talk, new Set([...base, 'c8.holdup.1']))?.script).toBe('c8.holdup.short')
    expect(pick(MAPS['pan.flats']!.npcs.find((n) => n.id === 'crab')!.talk, new Set([...C8_PAN, 'c8.crab.1']))?.script).toBe('c8.crab.short')
  })

  it('Gristle has a line for every place in the chapter', () => {
    const say = (fl: string[], map: string) => pick(companionNow(new Set(fl))!.talk, withPlace(new Set(fl), map))?.script
    expect(say([...C7_DONE, 'c8', 'c8-heath.won'], 'heath.road')).toBe('c8.gristle.with.heath')
    expect(say([...C7_DONE, 'c8', 'c8.isolde'], 'heath.camp')).toBe('c8.gristle.with.camp')
    expect(say(C8_PAN, 'pan.flats')).toBe('c8.gristle.with.pan')
    expect(say([...C8_PAN, 'c8.done'], 'pan.flats')).toBe('c8.gristle.with.done')
    for (const id of ['c8.gristle.with', 'c8.gristle.with.heath', 'c8.gristle.with.camp', 'c8.gristle.with.pan', 'c8.gristle.with.done']) expect(SCRIPTS[`${id}.twice`], id).toBeDefined()
  })

  it('every objective line names somewhere, and none has an em dash', () => {
    for (const [id, s] of Object.entries(SCRIPTS)) if (id.startsWith('c8')) expect(JSON.stringify(s).includes('\u2014'), id).toBe(false)
    const stages = [['c8'], ['c8', 'c8-heath.won', 'c8.chase.ridden'], ['c8', 'c8-heath.won', 'c8.chase.ridden', 'c8.isolde'], C8_PAN.slice(C7_DONE.length)]
    for (const s of stages) expect(objective(new Set([...C7_DONE, ...s]), 'heath.camp') !== undefined).toBe(true)
  })

  it('the Pan\u2019s new moves each play as an engine move none of Loin\u2019s others plays as', () => {
    const moves = loinMoves(new Set([...C8_PAN, 'c8-wren.won', 'c8.choice', 'c5-brannock.won', 'c7.choice', 'c6.choice', 'c6.supper']))
    const ids = moves.filter((m) => ['pace-line', 'warden-pull', 'standing-start', 'drag-race', 'into-the-wind'].includes(m.id)).map((m) => m.moveId)
    for (const id of ids) {
      expect(moveById(id), id).toBeDefined()
      expect(moves.filter((m) => m.moveId === id).length, id).toBe(1)
    }
  })
})

describe('Chapter 8\u2019s fights: the hint wins', () => {
  type Act = { m: string | null; sw?: number }
  const pw = (id: string) => moveById(id)?.power ?? 0
  const step = (f: StoryFight, a: Act) => (a.sw !== undefined ? playStoryRound({ ...f, bout: swapIn(f.bout, 'a', a.sw) }, null) : playStoryRound(f, a.m ? { moveId: a.m, clean: 1 } : null))
  const play = (f: StoryFight, how: (f: StoryFight, mem: { picked?: string }) => Act) => {
    const mem = {}
    for (let i = 0; i < 80; i++) {
      const out = step(f, how(f, mem))
      f = out.fight
      if (out.over) return out.over
    }
    return 'long'
  }
  const best = (f: StoryFight): Act => {
    const me = activePet(f.bout.a)
    const ok = me.moves.filter((id) => canUse(f.bout.a, id) && pw(id) > 0).sort((x, y) => (moveById(y)?.type === me.type ? 1 : 0) - (moveById(x)?.type === me.type ? 1 : 0) || pw(y) - pw(x))
    return { m: ok[0] ?? 'push-on' }
  }
  /** As the hint says: a spinner against a sprinter, the climber against the crab. */
  const hint = (want: 'spin' | 'climb') => (f: StoryFight): Act => {
    const me = activePet(f.bout.a)
    if (me.type !== want) {
      const i = f.bout.a.pets.findIndex((p) => p.type === want && p.legs > 0)
      if (i >= 0) return { m: null, sw: i }
    }
    return best(f)
  }
  const teams = [[], ['c8-crab.won', 'c8.crab.moth'], ['c8-wren.won']]
  // (round 1) Pip leads and is a spinner, so mashing Z is the hint's own play; what loses is the free Push on
  it('the twins\u2019 dogs: the free Push on loses; spinners on them, as the hint says, win', () => {
    for (const t of teams) {
      const flags = new Set([...C8_PAN, ...t])
      const dogs = () => setUpFight('c8-twins', 1, flags, 8) as StoryFight
      expect(play(dogs(), () => ({ m: 'push-on' })), t.join('+')).toBe('lost')
      expect(play(dogs(), hint('spin')), t.join('+')).toBe('won')
    }
  })
  it('the crab: Gristle on it wins', () => {
    const flags = new Set(C8_PAN)
    expect(play(setUpFight('c8-crab', 1, flags, 8) as StoryFight, hint('climb'))).toBe('won')
  })
  /** Loin's men, ridden: his biggest move each round, the one that does best against the man's type, ridden at `clean`. */
  const ride = (f: StoryFight, ids: readonly string[], clean: number) => {
    for (let i = 0; i < 80; i++) {
      const foe = activePet(f.bout.b).type
      const sc = (x: string) => (moveById(x)?.power ?? 0) * (BEATS[moveById(x)!.type as keyof typeof BEATS] === foe ? 2 : BEATS[foe] === moveById(x)!.type ? 0.5 : 1)
      const m = ids.filter((x) => canUse(f.bout.a, x)).sort((a, b) => sc(b) - sc(a))[0] ?? null
      const out = playStoryRound(f, m ? { moveId: m, clean } : null)
      f = out.fight
      if (out.over) return { over: out.over, rounds: i + 1 }
    }
    return { over: 'long', rounds: 80 }
  }
  it('the hold-up and Wren each take more than one ride and can be ridden down at 70 %; Fenn takes more than three, and the fans', () => {
    const flags = new Set([...C7_DONE, 'c8'])
    const ids = loinMoves(flags).map((m) => m.moveId)
    expect(ride(setUpFight('c8-heath', 2, flags, 8) as StoryFight, ids, 1).rounds).toBeGreaterThan(1)
    // (round 2) ridden down at 70 % by the hint, Bean Carry; c8round2.test.ts holds that nothing else wins it
    expect(ride(setUpFight('c8-heath', 2, flags, 8) as StoryFight, ['whirl', 'push-on'], 0.7).over).toBe('won')
    const camp = new Set([...flags, 'c8-heath.won', 'c8.form'])
    const more = loinMoves(camp).map((m) => m.moveId)
    expect(ride(setUpFight('c8-wren', 2, camp, 8) as StoryFight, more, 1).rounds).toBeGreaterThan(1)
    // (Chapter 8 round 3) Wren's own shape: her saved start taken on a guard (Hedge Line, once), then Bean Carry
    const first = (f: StoryFight, ids: readonly string[], clean: number) => {
      for (let i = 0; i < 80; i++) {
        const m = (i === 0 ? ids : ids.slice(1)).find((x) => canUse(f.bout.a, x)) ?? null
        const out = playStoryRound(f, m ? { moveId: m, clean } : null)
        f = out.fight
        if (out.over) return out.over
      }
      return 'long'
    }
    expect(first(setUpFight('c8-wren', 2, camp, 8) as StoryFight, ['smooth-operator', 'whirl', 'push-on'], 0.7)).toBe('won')
    const pan = new Set([...C8_PAN, 'c8-twins.p1.won', 'c8-twins.down.0', 'c8-twins.down.1'])
    const all = loinMoves(pan).map((m) => m.moveId)
    expect(ride(setUpFight('c8-twins', 2, pan, 8) as StoryFight, all, 1).rounds).toBeGreaterThan(3)
    // (round 1) Fenn on the fans: biggest-move riding loses him, a diesel move into the fans and Bean Carry otherwise wins
    expect(ride(setUpFight('c8-twins', 2, pan, 8) as StoryFight, all, 0.75).over).toBe('lost')
    const smart = (f: StoryFight, clean: number) => {
      for (let i = 0; i < 80; i++) {
        const ok = f.moves.map((m) => m.moveId).filter((x) => canUse(f.bout.a, x))
        const m = fansOn(f) ? (['dx.crosswind', 'long-pull', 'steady-drip', 'push-on'].find((w) => ok.includes(w)) ?? null) : (['whirl', 'push-on'].find((w) => ok.includes(w)) ?? null)
        const out = playStoryRound(f, m ? { moveId: m, clean } : null)
        f = out.fight
        if (out.over) return out.over
      }
      return 'long'
    }
    expect(smart(setUpFight('c8-twins', 2, pan, 8) as StoryFight, 1)).toBe('won')
    expect(smart(setUpFight('c8-twins', 2, pan, 8) as StoryFight, 0.75)).toBe('won')
    expect(ride(setUpFight('c8-twins', 2, pan, 8) as StoryFight, ['push-on'], 1).over).toBe('lost')
  })
  it('Squall joins at a level that puts her on the team', () => {
    // (round 2) once she's given over at the raid, never while she's still at Fenn's wheel
    const flags = new Set([...C8_PAN, 'squall', 'c8.squall.given'])
    expect(storyTeam(flags).map((p) => p.id)).toContain('squall')
  })
  it('the bracket is ridden on the Pan, the line and drills at the camp', () => {
    expect(RIDES['c8.form']!.ghost).toBe('wren')
    expect(RIDES['c8.drills']!.ghost).toBe('isolde')
    expect(RIDES['c8.chase']!.open).toBeDefined()
  })
})
