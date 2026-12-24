// Chapter 7, Gloamwood: played through as the game plays it, and its fights against the engine.
import { describe, expect, it } from 'vitest'
import { activePet, BEATS, canUse, moveById, swapIn } from '../battles'
import { fightById, menuCursor } from './fights'
import { answer, call, pipOffLoin, companionNow, isCheckpoint, MAPS, withPlace, next, npcsShown, objective, pick, RIDES, SCRIPTS, start, timeOfDay, type Beat, type Run } from './world'
import { benched, fightFlags, loinMoves, TIMID_SHARE, playStoryRound, setUpFight, storyTeam, type StoryFight } from './story'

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

describe('Chapter 7, Gloamwood', () => {
  it('plays from the Sawtooth\u2019s east road to the far side of the wood', () => {
    const flags = new Set(C6_DONE)
    const at = { map: 'sawtooth.road' }
    trigger('sawtooth.road', 23, 6, flags, at)
    expect(flags.has('c7')).toBe(true)
    expect(at.map).toBe('gloamwood.gate')
    expect(timeOfDay(flags)).toBe('dusk')
    expect(shown('gloamwood.gate', flags)).toEqual(expect.arrayContaining(['sable.gate', 'jem.gate']))
    expect(objective(flags, 'gloamwood.gate')).toBeTruthy()
    expect(pick(companionNow(flags)!.talk, withPlace(flags, 'gloamwood.gate'))?.script).toMatch(/^c7\.gristle/)
    // the gate is shut until she opens it
    trigger('gloamwood.gate', 16, 6, flags, at)
    expect(at.map).toBe('gloamwood.gate')
    // Sable lets them in at dark: the first stretch of the wood
    talk('gloamwood.gate', 'sable.gate', flags, () => 0, at)
    expect(flags.has('c7.jem.in')).toBe(true)
    expect(flags.has('c7.in')).toBe(true)
    expect(timeOfDay(flags)).toBe('night')
    expect(at.map).toBe('gloamwood.clearing')
    expect(shown('gloamwood.gate', flags)).toEqual([])
    expect(shown('gloamwood.clearing', flags)).toEqual(expect.arrayContaining(['nightrider', 'moth', 'hootlet']))
    // the road on is blocked until the night rider's down
    const before = new Set(flags)
    trigger('gloamwood.clearing', 13, 0, before, { map: '' })
    expect(before.has('c7.through')).toBe(false)
    talk('gloamwood.clearing', 'nightrider', flags)
    expect(flags.has('c7-ambush.won')).toBe(true)
    expect(loinMoves(flags).map((m) => m.id)).toContain('ambush')
    expect(shown('gloamwood.clearing', flags)).not.toContain('nightrider')
    // the lamp moth and the owlet, the side of the clearing
    talk('gloamwood.clearing', 'moth', flags)
    expect(flags.has('moth')).toBe(true)
    talk('gloamwood.clearing', 'hootlet', flags)
    expect(flags.has('c7-hootlet.won')).toBe(true)
    expect(storyTeam(flags).map((p) => [p.id, p.level])).toEqual([['pip', 12], ['gristle', 16], ['moth', 13]])
    expect(benched(flags)).toEqual(['mouse'])
    // the second stretch, then the shadow
    trigger('gloamwood.clearing', 13, 0, flags, at)
    expect(flags.has('c7.through')).toBe(true)
    expect(flags.has('c7.shadow')).toBe(true)
    expect(at.map).toBe('gloamwood.edge')
    expect(shown('gloamwood.edge', flags)).toEqual(['sable.far'])
    // Sable at the far gate: her owls, then her
    talk('gloamwood.edge', 'sable.far', flags, () => 0, at)
    expect(flags.has('c7-sable.p1.won') && flags.has('c7-sable.won')).toBe(true)
    expect(flags.has('c7.choice') && flags.has('c7.sable.listened')).toBe(true)
    expect(flags.has('c7.done')).toBe(true)
    expect(timeOfDay(flags)).toBe('day')
    // (round 1) Jem, out on the heath ahead of him
    expect(shown('gloamwood.edge', flags)).toEqual(['jem.heath', 'jem.heath.bike'])
    expect(loinMoves(flags).map((m) => m.id)).toEqual(expect.arrayContaining(['ambush', 'the-long-dark', 'freewheel-click']))
    expect(pick(MAPS['gloamwood.edge']!.triggers!.filter((t) => t.x === 23 && t.y === 6), flags)?.script).toBe('c7.east.later')
  })

  it('lets Loin walk away from what she says', () => {
    const flags = new Set([...C6_DONE, 'c7', 'c7.sable.1', 'c7.in', 'c7-ambush.won', 'c7.through', 'c7.shadow', 'c7.sable.2', 'c7-sable.p1.won', 'c7-sable.won'])
    runAll('c7.listen', flags, (o) => o.length - 1)
    expect(flags.has('c7.sable.walked')).toBe(true)
    expect(flags.has('c7.sable.listened')).toBe(false)
    expect(flags.has('c7.done')).toBe(true)
  })

  it('sends a lost second stretch back to the clearing', () => {
    const flags = new Set([...C6_DONE, 'c7', 'c7.sable.1', 'c7.in', 'c7-ambush.won', 'c7.wood.2', 'c7.wood.2.over'])
    const at = { map: '' }
    runAll('c7.wood.2.done', flags, () => 0, at)
    expect(at.map).toBe('gloamwood.clearing')
    expect(flags.has('c7.lost.1')).toBe(true)
    expect(flags.has('c7.through')).toBe(false)
    expect(flags.has('c7.wood.2.over')).toBe(false)
  })

  it('has the lamp moth come only to Pip', () => {
    const flags = new Set([...C6_DONE, 'c7', 'c7.in', 'dead:pip'])
    runAll(pick(MAPS['gloamwood.clearing']!.npcs.find((n) => n.id === 'moth')!.talk, flags)!.script, flags)
    expect(flags.has('moth')).toBe(false)
  })

  it('never shows Sable in two places', () => {
    const stages = [[], ['c7.sable.1'], ['c7.sable.1', 'c7.in'], ['c7.sable.1', 'c7.in', 'c7.through'], ['c7.sable.1', 'c7.in', 'c7.through', 'c7.shadow'], ['c7.sable.1', 'c7.in', 'c7.through', 'c7.shadow', 'c7.choice', 'c7.done']]
    for (const s of stages) {
      const flags = new Set([...C6_DONE, 'c7', ...s])
      const all = ['gloamwood.gate', 'gloamwood.clearing', 'gloamwood.edge'].flatMap((m) => npcsShown(MAPS[m]!, flags).filter((n) => n.who === 'sable'))
      expect(all.length, s.join(',')).toBeLessThanOrEqual(1)
    }
  })
})

describe('Chapter 7, round 1', () => {
  it('names Sable only once the story has', () => {
    const flags = new Set([...C6_DONE, 'c7', 'dusk'])
    expect(objective(flags, 'gloamwood.gate')).not.toMatch(/Sable/)
    expect(objective(new Set([...flags, 'c7.sable.1']), 'gloamwood.gate')).toMatch(/Sable/)
  })
  it('keeps the gate and the far gate as scenes of their own, so a reload mid-ride or mid-fight keeps what she said', () => {
    for (const id of ['c7.gate.ready', 'c7.owls.ask', 'c7.owls.again', 'c7.sable.go']) expect(isCheckpoint(SCRIPTS[id]!), id).toBe(true)
    expect(SCRIPTS['c7.gate.ready.resumed']).toBeDefined()
  })
  it('shuts the road north with the rider and his bike: oaks either side of it', () => {
    const m = MAPS['gloamwood.clearing']!
    for (let y = 1; y <= 5; y++) for (const x of [12, 15]) expect(m.legend[m.rows[y]![x]!]?.walk, `${x},${y}`).toBe(false)
    expect(m.npcs.map((n) => n.id)).toEqual(expect.arrayContaining(['nightrider', 'nightrider.bike']))
  })
  it('a second talk is short, for every one in the wood', () => {
    const base = [...C6_DONE, 'c7', 'c7.in', 'night']
    for (const [id, f, s] of [['nightrider', 'c7.ambush.1', 'c7.ambush.short'], ['moth', 'c7.moth.1', 'c7.moth.short'], ['hootlet', 'c7.hootlet.1', 'c7.hootlet.short']] as const) {
      expect(pick(MAPS['gloamwood.clearing']!.npcs.find((n) => n.id === id)!.talk, new Set([...base, f]))?.script).toBe(s)
    }
    expect(pick(MAPS['gloamwood.gate']!.npcs.find((n) => n.id === 'sable.gate.lit')!.talk, new Set([...base, 'c7.sable.1', 'c7.sable.wheel']))?.script).toBe('c7.gate.again')
  })
  it('the owl that flies on with her comes back to its post, and both go with her', () => {
    const flags = new Set([...C6_DONE, 'c7', 'c7.in', 'c7.through', 'c7.shadow', 'c7.sable.2', 'c7-sable.p1.lost', 'c7-sable.down.0'])
    runAll('c7-sable.p1', flags)
    expect(flags.has('c7.owl.1.away')).toBe(false)
    const lost = new Set([...C6_DONE, 'c7', 'c7.in', 'c7.through', 'c7.shadow', 'c7.sable.2', 'c7-sable.p1.lost', 'c7-sable.down.0', 'c7.owl.1.away', 'c7-sable.lost'])
    runAll('c7-sable.after', lost)
    expect(lost.has('c7.owl.1.away')).toBe(false)
    const owls = (MAPS['gloamwood.edge']!.decor ?? []).filter((d) => d.who === 'owl')
    expect(owls.every((o) => o.when?.includes('!c7.dawn'))).toBe(true)
  })
  it('the moth gets the owlet\u2019s level only if it was there for it', () => {
    const after = new Set([...C6_DONE, 'c7', 'c7.in', 'c7-hootlet.won', 'moth', 'c7-moth.won'])
    expect(storyTeam(after).find((p) => p.id === 'moth')?.level).toBe(12)
    const before = new Set([...C6_DONE, 'c7', 'c7.in', 'moth', 'c7-moth.won', 'c7-hootlet.won'])
    runAll('c7-hootlet.after', before)
    expect(storyTeam(before).find((p) => p.id === 'moth')?.level).toBe(13)
  })
  it('after it\u2019s done the wood can be walked back through, both ways', () => {
    const flags = new Set([...C6_DONE, 'c7', 'c7.in', 'c7.through', 'c7.shadow', 'c7.choice', 'c7.done'])
    const at = { map: 'gloamwood.edge' }
    trigger('gloamwood.edge', 0, 6, flags, at)
    expect(at.map).toBe('gloamwood.gate')
    trigger('gloamwood.gate', 16, 6, flags, at)
    expect(at.map).toBe('gloamwood.edge')
  })
  it('Don\u2019t walks Loin out through the gate', () => {
    const flags = new Set([...C6_DONE, 'c7', 'c7.in', 'c7.through', 'c7.shadow', 'c7.sable.2', 'c7-sable.p1.won', 'c7-sable.won', 'c7.far.up'])
    const walks: string[] = []
    let run: Run = start(SCRIPTS['c7.listen']!, flags)
    for (let i = 0; i < 100; i++) {
      const out = next(run)
      run = out.run
      if (out.beat.kind === 'done') break
      if (out.beat.kind === 'choice') run = answer(run, 1)
      if (out.beat.kind === 'walk') walks.push(`${out.beat.who}:${JSON.stringify(out.beat.to)}`)
    }
    expect(walks).toContain('loin:[[22,7]]')
  })
  it('the Ambush is a sprinter\u2019s move, and Sable\u2019s two a diesel\u2019s', () => {
    const moves = loinMoves(new Set([...C6_DONE, 'c7', 'c7-ambush.won', 'c7.choice']))
    const type = (id: string) => moveById(moves.find((m) => m.id === id)!.moveId)?.type
    expect(type('ambush')).toBe('sprint')
    expect(type('the-long-dark')).toBe('diesel')
    expect(type('freewheel-click')).toBe('diesel')
  })
})

describe('Chapter 7\u2019s fights: mashing loses, the hint wins', () => {
  type Act = { m: string | null; sw?: number }
  const pw = (id: string) => moveById(id)?.power ?? 0
  const at = (f: StoryFight, id: string) => f.bout.a.pets.findIndex((p) => p.id === id)
  const up = (f: StoryFight, id: string) => (f.bout.a.pets[at(f, id)]?.legs ?? 0) > 0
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
  const mash = (f: StoryFight, mem: { picked?: string }): Act => {
    const s = f.bout.a
    const opts = activePet(s).moves.map((id) => ({ label: moveById(id)?.name ?? id, ok: canUse(s, id), a: { m: id } as Act }))
    s.pets.forEach((p, i) => { if (i !== s.active && p.legs > 0) opts.push({ label: `Swap to ${p.name}`, ok: true, a: { m: null, sw: i } }) })
    const i = menuCursor(opts, mem.picked ?? null)
    mem.picked = opts[i]!.label
    return opts[i]!.a
  }
  const best = (f: StoryFight): Act => {
    const me = activePet(f.bout.a)
    const ok = me.moves.filter((id) => canUse(f.bout.a, id) && pw(id) > 0).sort((x, y) => (moveById(y)?.type === me.type ? 1 : 0) - (moveById(x)?.type === me.type ? 1 : 0) || pw(y) - pw(x))
    return { m: ok[0] ?? 'push-on' }
  }
  /** As the hint says: the climber, Gristle, in against a spinner. */
  const hint = (f: StoryFight): Act => {
    const foe = activePet(f.bout.b), me = activePet(f.bout.a)
    if (foe.type === 'spin' && me.id !== 'gristle' && up(f, 'gristle')) return { m: null, sw: at(f, 'gristle') }
    return best(f)
  }
  const teams = [[], ['moth'], ['moth', 'c7-hootlet.won'], ['c7-hootlet.won']]
  it('Sable\u2019s owls: mashing Z loses, and the free Push on, with any team; Gristle on them, as the hint says, wins', () => {
    for (const t of teams) {
      const flags = new Set([...C6_DONE, 'c7', 'c7.in', 'c7-ambush.won', ...t])
      const owls = () => setUpFight('c7-sable', 1, flags, 7) as StoryFight
      expect(play(owls(), mash), t.join('+')).toBe('lost')
      expect(play(owls(), () => ({ m: 'push-on' })), t.join('+')).toBe('lost')
      expect(play(owls(), hint), t.join('+')).toBe('won')
    }
  })
  it('the owlet and the moth are side fights a team can take', () => {
    const flags = new Set([...C6_DONE, 'c7', 'c7.in'])
    for (const id of ['c7-hootlet', 'c7-moth']) expect(play(setUpFight(id, 1, flags, 7) as StoryFight, hint)).toBe('won')
  })
  it('the moth joins at a level that puts it on the team over the field mouse', () => {
    const flags = new Set([...C6_DONE, 'c7', 'moth'])
    expect(storyTeam(flags).map((p) => p.id)).toEqual(['pip', 'gristle', 'moth'])
    expect(benched(flags)).toEqual(['mouse'])
  })
  it('the moth flies down every pet\u2019s rides to come: it rides in Gloamwood with Pip', () => {
    expect(RIDES['c7.wood.1']!.world).toBe('gloamwood')
    expect(RIDES['c7.shadow']!.ghost).toBeDefined()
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
  it('the night rider takes more than one ride, and Sable more than three; both can be ridden down at 70 %', () => {
    const flags = new Set([...C6_DONE, 'c7', 'c7.in'])
    const ids = loinMoves(flags).map((m) => m.moveId)
    expect(ride(setUpFight('c7-ambush', 2, flags, 7) as StoryFight, ids, 1).rounds).toBeGreaterThan(1)
    expect(ride(setUpFight('c7-ambush', 2, flags, 7) as StoryFight, ids, 0.7).over).toBe('won')
    const later = new Set([...flags, 'c7-ambush.won'])
    const more = loinMoves(later).map((m) => m.moveId)
    expect(ride(setUpFight('c7-sable', 2, later, 7) as StoryFight, more, 1).rounds).toBeGreaterThan(3)
    expect(ride(setUpFight('c7-sable', 2, later, 7) as StoryFight, more, 0.7).over).toBe('won')
    expect(ride(setUpFight('c7-sable', 2, later, 7) as StoryFight, ['push-on'], 1).over).toBe('lost')
  })
})

describe('Chapter 7, round 2', () => {
  it('the gate brought back after the lantern is lit shows her lit', () => {
    const s = SCRIPTS['c7.gate.ready.resumed']!
    expect(s[0]).toEqual({ look: 'sable.gate', as: 'sable' })
  })
  it('the ambush, the moth and the owlet are each saved as their question opens', () => {
    for (const id of ['c7.ambush.ask', 'c7.moth.ask', 'c7.hootlet.ask']) expect(SCRIPTS[id]![0], id).toEqual({ checkpoint: true })
  })
  it('the owls come back to their posts, and say so once for both', () => {
    for (const both of [true, false]) {
      const flags = new Set<string>(both ? ['c7.owl.0.away', 'c7.owl.1.away'] : ['c7.owl.1.away'])
      const said: string[] = []
      let run: Run = start(SCRIPTS['c7.owls.back']!, flags)
      for (let i = 0; i < 20; i++) {
        const out = next(run); run = out.run
        if (out.beat.kind === 'done') break
        if (out.beat.kind === 'narrate') said.push(out.beat.text)
      }
      expect(said.length).toBe(1)
      expect(run.flags.has('c7.owl.0.away') || run.flags.has('c7.owl.1.away')).toBe(false)
    }
  })
  it('Gristle\u2019s heath lines are only for the far side of the wood', () => {
    expect(SCRIPTS['c7.gristle.with.done.gate']).toBeDefined()
  })
  it('no line in Chapter 7 has an em dash', () => {
    for (const [id, s] of Object.entries(SCRIPTS)) if (id.startsWith('c7')) expect(JSON.stringify(s).includes('\u2014'), id).toBe(false)
  })
})

describe('Chapter 7, round 3', () => {
  const said = (script: string, flags: Set<string>, choice = 0) => {
    const out: string[] = []
    let run: Run = start(SCRIPTS[script]!, flags)
    for (let i = 0; i < 60; i++) {
      const o = next(run); run = o.run
      if (o.beat.kind === 'done') break
      if (o.beat.kind === 'choice') run = answer(run, choice)
      if (o.beat.kind === 'narrate' || o.beat.kind === 'say') out.push(o.beat.text)
    }
    return out
  }
  it('after Chapter 7, Gristle\u2019s wood and edge lines stay in the wood; the old maps get their own', () => {
    const done = new Set([...C6_DONE, 'c7', 'c7.in', 'c7-ambush.won', 'c7.through', 'c7.shadow', 'c7.choice', 'c7.done'])
    const say = (map: string) => pick(companionNow(done)!.talk, withPlace(done, map))?.script
    expect(say('sawtooth.road')).toBe('c7.gristle.with.done.west')
    expect(say('bramblecross.town')).toBe('c7.gristle.with.done.west')
    expect(say('gloamwood.edge')).toBe('c7.gristle.with.done')
    expect(say('gloamwood.gate')).toBe('c7.gristle.with.done.gate')
    const wood = new Set([...C6_DONE, 'c7', 'c7.in', 'c7-ambush.won'])
    expect(pick(companionNow(wood)!.talk, withPlace(wood, 'gloamwood.clearing'))?.script).toBe('c7.gristle.with.wood')
  })
  it('walking back west by day doesn\u2019t say the grey', () => {
    expect(said('c7.back.through', new Set(['c7.done', 'c7.dawn'])).join(' ')).toContain('in the grey')
    expect(said('c7.back.through', new Set(['c7.done'])).join(' ')).not.toContain('grey')
  })
  it('the edge\u2019s stump is \u201cthe same number\u201d only once the first one\u2019s been read', () => {
    const stump = MAPS['gloamwood.edge']!.things!.find((t) => t.x === 13 && t.y === 4)!
    expect(pick(stump.talk, new Set())?.script).toBe('c7.stump.edge')
    expect(pick(stump.talk, new Set(['c7.stump.read']))?.script).toBe('c7.stump.again')
  })
  it('walked out past her, the heath is ahead of him, not past the gate', () => {
    const flags = new Set([...C6_DONE, 'c7', 'c7.in', 'c7.through', 'c7.shadow', 'c7-sable.won', 'c7.far.up'])
    const walked = said('c7.listen', new Set(flags), 1).join(' ')
    expect(walked).toContain('Ahead of him, the heath')
    expect(walked).not.toContain('Past the gate, the heath')
    expect(objective(new Set([...flags, 'c7.done']), 'gloamwood.edge')).not.toContain('past')
  })
  it('the owlet and the lamp moth don\u2019t fight the same fight', () => {
    const flags = new Set([...C6_DONE, 'c7', 'c7.in'])
    const owlet = fightById('c7-hootlet')!.beasts![0]!, moth = fightById('c7-moth')!.beasts![0]!
    expect(owlet.level === moth.level && JSON.stringify(owlet.moves) === JSON.stringify(moth.moves)).toBe(false)
    const bestOf = (f: StoryFight) => {
      const me = activePet(f.bout.a), pw = (id: string) => moveById(id)?.power ?? 0
      return me.moves.filter((id) => canUse(f.bout.a, id) && pw(id) > 0).sort((x, y) => (moveById(y)?.type === me.type ? 1 : 0) - (moveById(x)?.type === me.type ? 1 : 0) || pw(y) - pw(x))[0] ?? 'push-on'
    }
    const foeMoves = (id: string, fl: Set<string> = flags) => {
      let f = setUpFight(id, 1, fl, 7) as StoryFight
      const used: string[] = []
      for (let i = 0; i < 30; i++) {
        const gi = f.bout.a.pets.findIndex((p) => p.id === 'gristle')
        const out = activePet(f.bout.a).id !== 'gristle' && gi >= 0 && f.bout.a.pets[gi]!.legs > 0 ? playStoryRound({ ...f, bout: swapIn(f.bout, 'a', gi) }, null) : playStoryRound(f, { moveId: bestOf(f), clean: 1 })
        f = out.fight
        for (const e of out.log) if (e.k === 'move' && e.side === 'b') used.push(e.move)
        if (out.over) { used.push(out.over); break }
      }
      return used
    }
    expect(foeMoves('c7-hootlet')).not.toEqual(foeMoves('c7-moth'))
    // and Gristle on it still takes it, with the moth in the team or not
    expect(foeMoves('c7-hootlet').at(-1)).toBe('won')
    expect(foeMoves('c7-hootlet', new Set([...flags, 'moth', 'c7-moth.won'])).at(-1)).toBe('won')
  })
})

describe('Chapter 7, round 4', () => {
  const said = (script: string, flags: Set<string>, choice = 0) => {
    const out: string[] = []
    let run: Run = start(SCRIPTS[script]!, flags)
    for (let i = 0; i < 80; i++) {
      const o = next(run); run = o.run
      for (const f of run.flags) flags.add(f)
      for (const f of [...flags]) if (!run.flags.has(f)) flags.delete(f)
      if (o.beat.kind === 'done') break
      if (o.beat.kind === 'choice') run = answer(run, choice)
      if (o.beat.kind === 'run') run = call(run, SCRIPTS[o.beat.script]!)
      if (o.beat.kind === 'narrate' || o.beat.kind === 'say') out.push(o.beat.text)
    }
    return out
  }
  const lookAt = (map: string, x: number, y: number, flags: Set<string>) =>
    said(pick(MAPS[map]!.things!.find((t) => t.x === x && t.y === y)!.talk, flags)!.script, flags).join(' ')
  it('after the knife Pip is off his shoulder till she goes back up at Sable\u2019s gate', () => {
    const knife = new Set([...C5_DONE, 'c6', 'c6.choice', 'c6.agathe.dead', 'c6.done'])
    expect(pipOffLoin(knife)).toBe(true)
    expect(pipOffLoin(new Set([...C6_DONE]))).toBe(false)
    const flags = new Set([...knife, 'c7', 'c7.jem.in', 'c7.sable.1'])
    const lines = said('c7.gate.ready', flags, 1)
    expect(lines.join(' ')).toContain('off Gristle\u2019s back and up onto Loin\u2019s shoulder')
    expect(pipOffLoin(flags)).toBe(false)
    // a save from before the flag, past the gate, has her back up too
    expect(pipOffLoin(new Set([...knife, 'c7.sable.wheel']))).toBe(false)
  })
  it('the edge\u2019s stump read on its own never calls itself another stump', () => {
    const flags = new Set<string>()
    expect(lookAt('gloamwood.edge', 13, 4, flags)).toContain('A stump, cut clean')
    expect(flags.has('c7.stump.read')).toBe(false)
    const again = lookAt('gloamwood.edge', 13, 4, flags)
    expect(again).not.toContain('Another')
    expect(again).toContain('212')
    // read in the clearing first, the edge's is "another", and after that its own repeat
    const both = new Set<string>()
    lookAt('gloamwood.clearing', 19, 4, both)
    expect(lookAt('gloamwood.edge', 13, 4, both)).toContain('Another stump')
    expect(lookAt('gloamwood.edge', 13, 4, both)).not.toContain('Another')
  })
  it('a lost man ride with hardly a hit on him is timid, and Sable says so', () => {
    const flags = new Set([...C6_DONE, 'c7', 'c7.in', 'c7.through', 'c7.shadow', 'c7.sable.2', 'c7-sable.p1.won'])
    const f = setUpFight('c7-sable', 2, flags, 7) as StoryFight
    const legs = f.fight.man!.legs!
    const timid = fightFlags({ ...f, dealt: Math.floor(legs * TIMID_SHARE) - 1 }, 'lost')
    expect(timid.set).toContain('c7-sable.timid')
    const some = fightFlags({ ...f, dealt: Math.ceil(legs * TIMID_SHARE) + 1 }, 'lost')
    expect(some.set).not.toContain('c7-sable.timid')
    expect(some.unset).toContain('c7-sable.timid')
    expect(fightFlags(f, 'won').unset).toContain('c7-sable.timid')
    const sable = said('c7-sable.after', new Set([...flags, 'c7-sable.lost', 'c7-sable.timid'])).join(' ')
    expect(sable).toContain('never once had a go')
    expect(sable).not.toContain('owed you money')
    expect(said('c7-sable.after', new Set([...flags, 'c7-sable.lost'])).join(' ')).toContain('owed you money')
  })
  it('lines: the owlet without the moth, the night rider\u2019s counter, the barred gate, Gristle', () => {
    const wood = new Set([...C6_DONE, 'c7', 'c7.in'])
    const owl = said('c7.hootlet', new Set(wood), 1).join(' ')
    expect(owl).toContain('stops on the crate')
    expect(owl).not.toContain('stops on the field mouse')
    expect(said('c7.ambush.ask', new Set(wood), 1).join(' ')).toContain('Bean Carry')
    const gate = new Set([...C6_DONE, 'c7'])
    expect(said('c7.gate.shut', new Set(gate)).join(' ')).toContain('The woman with the lantern')
    expect(said('c7.gate.shut', new Set([...gate, 'c7.jem.1'])).join(' ')).toContain('Sable watches him')
    const g = new Set(wood)
    expect(said('c7.gristle.with.wood.twice', g).join(' ')).toContain('never once done before')
    expect(said('c7.gristle.with.wood.twice', g).join(' ')).not.toContain('never once done before')
    expect(SCRIPTS['c7.gristle.with.done.west.twice']).toBeDefined()
    expect(said('c7.gristle.with.done.west.twice', new Set()).join(' ')).not.toContain('doesn\u2019t like it')
  })
  it('the downed rider\u2019s bike stands side on, and Sable turns after Loin in Don\u2019t', () => {
    const after = JSON.stringify(SCRIPTS['c7-ambush.after'])
    expect(after.indexOf('"face":"nightrider.bike"')).toBeGreaterThan(-1)
    expect(after.indexOf('"face":"nightrider.bike"')).toBeLessThan(after.indexOf('"as":"bike.dark"}'))
    expect(JSON.stringify(SCRIPTS['c7.listen'])).toContain('{"face":"sable.far","dir":"right"}')
  })
})

describe('Chapter 7, round 5', () => {
  const said = (script: string, flags: Set<string>, choice = 0) => {
    const out: string[] = []
    let run: Run = start(SCRIPTS[script]!, flags)
    for (let i = 0; i < 80; i++) {
      const o = next(run); run = o.run
      for (const f of run.flags) flags.add(f)
      for (const f of [...flags]) if (!run.flags.has(f)) flags.delete(f)
      if (o.beat.kind === 'done') break
      if (o.beat.kind === 'choice') run = answer(run, choice)
      if (o.beat.kind === 'run') run = call(run, SCRIPTS[o.beat.script]!)
      if (o.beat.kind === 'narrate' || o.beat.kind === 'say') out.push(o.beat.text)
    }
    return out
  }
  const lookAt = (map: string, x: number, y: number, flags: Set<string>) =>
    said(pick(MAPS[map]!.things!.find((t) => t.x === x && t.y === y)!.talk, flags)!.script, flags).join(' ')
  const knife = [...C5_DONE, 'c6', 'c6.choice', 'c6.agathe.dead', 'c6.done']
  it('a reload in the wheel scene after the knife still puts Pip back up, once', () => {
    const flags = new Set([...knife, 'c7', 'c7.jem.in', 'c7.sable.1'])
    const lines = said('c7.gate.ready.resumed', flags, 1).join(' ')
    expect(lines).toContain('off Gristle\u2019s back and up onto Loin\u2019s shoulder')
    expect(flags.has('c7.pip.up')).toBe(true)
    expect(pipOffLoin(flags)).toBe(false)
    // already up: not again; and never without the knife
    expect(said('c7.gate.ready.resumed', flags, 1).join(' ')).not.toContain('off Gristle\u2019s back')
    expect(said('c7.gate.ready.resumed', new Set([...C6_DONE, 'c7', 'c7.sable.1']), 1).join(' ')).not.toContain('off Gristle\u2019s back')
  })
  it('the knife line puts her on Gristle\u2019s back; the fence by day; the clearing stump\u2019s repeat; Listen even', () => {
    expect(JSON.stringify(SCRIPTS)).toContain('Pip goes up on the waystone, and from there onto Gristle\u2019s back')
    expect(lookAt('gloamwood.gate', 16, 4, new Set(['c7']))).toContain('into the dark')
    expect(lookAt('gloamwood.gate', 16, 4, new Set(['c7', 'c7.done']))).toContain('by day, it\u2019s only trees')
    const s = new Set<string>()
    expect(lookAt('gloamwood.clearing', 19, 4, s)).toContain('Someone counted them')
    expect(lookAt('gloamwood.clearing', 19, 4, s)).toBe('212, scratched in the top. He doesn\u2019t look at it again.')
    const all = JSON.stringify(SCRIPTS)
    expect(all).not.toContain('because Loin put him there')
    expect(all).not.toContain('She lifts the bar and he goes through')
  })
  it('the night rider and his bike go off together, and Pip turns back west in Don\u2019t', () => {
    const after = JSON.stringify(SCRIPTS['c7-ambush.after'])
    expect(after).toContain('{"walk":"nightrider","path":["up","left","left"],"off":true,"together":true}')
    expect(after).toContain('{"walk":"nightrider.bike","path":["up","left","left"],"off":true,"together":true}')
    expect(JSON.stringify(SCRIPTS)).toContain('{"face":"pip","dir":"left"}')
  })
})

describe('Chapter 7, round 6', () => {
  const said = (script: string, flags: Set<string>, choice = 0) => {
    const out: string[] = []
    let run: Run = start(SCRIPTS[script]!, flags)
    for (let i = 0; i < 80; i++) {
      const o = next(run); run = o.run
      for (const f of run.flags) flags.add(f)
      for (const f of [...flags]) if (!run.flags.has(f)) flags.delete(f)
      if (o.beat.kind === 'done') break
      if (o.beat.kind === 'choice') run = answer(run, choice)
      if (o.beat.kind === 'run') run = call(run, SCRIPTS[o.beat.script]!)
      if (o.beat.kind === 'narrate' || o.beat.kind === 'say') out.push(o.beat.text)
    }
    return out
  }
  it('a reload in the wheel scene keeps the rest of what she says, once', () => {
    for (const knife of [true, false]) {
      const flags = new Set(['c7', 'c7.jem.in', 'c7.sable.1', ...(knife ? ['c6.agathe.dead'] : [])])
      const lines = said('c7.gate.ready.resumed', flags, 1)
      expect(lines).toContain('Hm. The bird I know.')
      expect(lines.join(' ')).toContain('Hester\u2019s bird')
      expect(lines.join(' ')).not.toContain('Wheel\u2019s heard')
      expect(lines.filter((l) => l.includes('in pigeon'))).toHaveLength(1)
      expect(flags.has('c7.sable.wheel')).toBe(true)
    }
    // she's heard it already: the short line
    expect(said('c7.gate.ready.resumed', new Set(['c7', 'c7.sable.1', 'c7.sable.wheel']), 1).join(' ')).toContain('Wheel\u2019s heard')
  })
  it('the far gate, the moth, the rider\u2019s cap and Sable\u2019s bike', () => {
    const all = JSON.stringify(SCRIPTS)
    expect(all).toContain('and the bar\u2019s still down.')
    expect(all).not.toContain('hasn\u2019t lifted it yet')
    expect(all).toContain('The lamp moth comes with him.')
    const after = JSON.stringify(SCRIPTS['c7-ambush.after'])
    expect(after).toContain('{"look":"nightrider","as":"nightrider.capless.lying"}')
    expect(after).toContain('{"look":"nightrider","as":"nightrider.capless"}')
    expect(after).not.toContain('{"look":"nightrider","as":"nightrider"}')
    const bike = MAPS['gloamwood.edge']!.decor!.find((d) => d.who === 'bike.dark')!
    expect(bike).toMatchObject({ x: 18, y: 3 })
    expect(bike.when).toEqual(['c7.shadow', '!c7.dawn', '!c7.done'])
  })
})

describe('Chapter 7, round 7', () => {
  const said = (script: string, flags: Set<string>, choice = 0) => {
    const out: string[] = []
    let run: Run = start(SCRIPTS[script]!, flags)
    for (let i = 0; i < 80; i++) {
      const o = next(run); run = o.run
      for (const f of run.flags) flags.add(f)
      for (const f of [...flags]) if (!run.flags.has(f)) flags.delete(f)
      if (o.beat.kind === 'done') break
      if (o.beat.kind === 'choice') run = answer(run, choice)
      if (o.beat.kind === 'run') run = call(run, SCRIPTS[o.beat.script]!)
      if (o.beat.kind === 'narrate' || o.beat.kind === 'say') out.push(o.beat.text)
    }
    return out
  }
  const SPIN = 'Loin spins his back wheel. The freewheel ticks. She listens, and her face does nothing at all.'
  it('a reload in the wheel scene spins the wheel again, once, before what she says to it', () => {
    for (const knife of [true, false]) {
      const lines = said('c7.gate.ready.resumed', new Set(['c7', 'c7.jem.in', 'c7.sable.1', ...(knife ? ['c6.agathe.dead'] : [])]), 1)
      expect(lines.filter((l) => l === SPIN)).toHaveLength(1)
      expect(lines.indexOf(SPIN)).toBeLessThan(lines.findIndex((l) => l.includes('in pigeon')))
    }
    expect(said('c7.gate.ready.resumed', new Set(['c7', 'c7.sable.1', 'c7.sable.wheel']), 1)).not.toContain(SPIN)
  })
  it('no lamp moths past their line at the edge; Sable\u2019s bike can be looked at; the rider steps over his cap', () => {
    const edge = MAPS['gloamwood.edge']!
    expect(edge.decor!.some((d) => d.who === 'moths')).toBe(false)
    const look = edge.things!.find((t) => t.x === 18 && t.y === 3)!
    expect(look.talk[0]).toMatchObject({ when: ['c7.shadow', '!c7.dawn', '!c7.done'], script: 'c7.sable.bike' })
    expect(JSON.stringify(SCRIPTS['c7.sable.bike'])).toContain('the same as the rider\u2019s in the clearing')
    expect(JSON.stringify(SCRIPTS['c7-ambush.after'])).toContain('He steps over his cap without picking it up')
  })
})
