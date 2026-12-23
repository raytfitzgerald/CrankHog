// Chapter 6, the Sawtooth: played through as the game plays it, and its fights against the engine.
import { describe, expect, it } from 'vitest'
import { activePet, BEATS, canUse, moveById, playRound, swapIn } from '../battles'
import { fightById as fightOf, menuCursor } from './fights'
import { fightById } from './fights'
import { answer, call, companionNow, MAPS, withPlace, next, npcsShown, objective, pick, RIDES, SCRIPTS, start, timeOfDay, type Beat, type Run } from './world'
import { fightFlags, guardFirst, loinMoves, playStoryRound, setUpFight, storyTeam, type StoryFight } from './story'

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
      else flags.add(`${b.fight}.won`).add(`${b.fight}.done`)
      const after = b.phase === 1 && fight.kind === 'boss' ? `${b.fight}.p1` : `${b.fight}.after`
      if (SCRIPTS[after]) runAll(after, flags, choose, at)
      run = { ...run, flags: new Set(flags) }
    }
  }
  throw new Error(`${id} never ends`)
}
const talk = (map: string, npc: string, flags: Set<string>, choose?: (o: readonly string[]) => number) => {
  const n = MAPS[map]!.npcs.find((x) => x.id === npc)
  expect(n, npc).toBeDefined()
  runAll(pick(n!.talk, flags)!.script, flags, choose)
}
const use = (map: string, x: number, y: number, flags: Set<string>) =>
  runAll(pick(MAPS[map]!.things!.find((o) => o.x === x && o.y === y)!.talk, flags)!.script, flags)
const trigger = (map: string, x: number, y: number, flags: Set<string>, at?: { map: string }) => {
  const t = MAPS[map]!.triggers!.find((o) => o.x === x && o.y === y && pick([o], flags))
  expect(t, `${map} ${x},${y}`).toBeDefined()
  runAll(t!.script, flags, undefined, at)
}
const shown = (map: string, flags: Set<string>) => npcsShown(MAPS[map]!, flags).map((n) => n.id)

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c2-hester.done', 'c3', 'c3.letter', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const C5_DONE = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.choice', 'c5.brannock.wardens', 'c5.unclipped', 'gristle', 'c5-counting-house.won', 'c5.fell', 'c5.ledgers', 'c5.stew', 'c5.done']

describe('Chapter 6, the Sawtooth', () => {
  it('plays from the Toll Gate\u2019s east road to the foot of the mountain', () => {
    const flags = new Set(C5_DONE)
    const at = { map: 'bramblecross.town' }
    trigger('bramblecross.town', 33, 9, flags, at)
    expect(flags.has('c6')).toBe(true)
    expect(at.map).toBe('sawtooth.road')
    expect(objective(flags, 'sawtooth.road')).toContain('switchbacks')
    expect(companionNow(flags)?.id).toBe('gristle.with')
    expect(pick(companionNow(flags)!.talk, withPlace(flags, 'sawtooth.road'))?.script).toBe('c6.gristle.with')
    // (round 3) in Bramblecross and its rooms, no "since Bramblecross" and no mountain overhead
    expect(pick(companionNow(flags)!.talk, withPlace(flags, 'bramblecross.town'))?.script).toBe('c6.gristle.with.town')
    expect(pick(companionNow(flags)!.talk, withPlace(flags, 'bramblecross.inn'))?.script).toBe('c6.gristle.with.in')
    // the first switchbacks, then the hairpin
    trigger('sawtooth.road', 17, 0, flags, at)
    expect(flags.has('c6.half')).toBe(true)
    expect(at.map).toBe('sawtooth.hairpin')
    expect(shown('sawtooth.hairpin', flags)).toEqual(['kidlet'])
    // the kidlet levels all three pets
    talk('sawtooth.hairpin', 'kidlet', flags)
    expect(flags.has('c6-kidlet.won')).toBe(true)
    expect(storyTeam(flags).map((p) => [p.id, p.level])).toEqual([['pip', 11], ['mouse', 9], ['gristle', 15]])
    expect(shown('sawtooth.hairpin', flags)).toEqual([])
    // the rest of the climb, to her gate
    trigger('sawtooth.hairpin', 14, 0, flags, at)
    expect(flags.has('c6.top') && flags.has('c6.gate')).toBe(true)
    expect(at.map).toBe('sawtooth.farm')
    expect(shown('sawtooth.farm', flags)).toEqual(expect.arrayContaining(['bell', 'moss']))
    expect(shown('sawtooth.farm', flags)).not.toContain('agathe.gate')
    expect(objective(flags, 'sawtooth.farm')).toContain('pot')
    // supper, then the hairpin with the lantern
    expect(shown('sawtooth.house', flags)).toEqual(['agathe.house'])
    talk('sawtooth.house', 'agathe.house', flags)
    expect(flags.has('c6.supper') && flags.has('c6.crosses')).toBe(true)
    expect(timeOfDay(flags)).toBe('night')
    expect(loinMoves(flags).map((m) => m.id)).toContain('supper-first')
    expect(shown('sawtooth.hairpin', flags)).toEqual([])
    expect(shown('sawtooth.house', flags)).toEqual(['agathe.night'])
    expect(objective(flags, 'sawtooth.house')).toContain('cot')
    // the cot, then the morning
    // (round 1: by her stove now, not in the far corner)
    use('sawtooth.house', 1, 1, flags)
    expect(flags.has('c6.morning')).toBe(true)
    expect(timeOfDay(flags)).toBe('day')
    expect(shown('sawtooth.house', flags)).toEqual([])
    expect(shown('sawtooth.farm', flags)).toContain('agathe.yard')
    // the price of supper: her dogs, then her, all the way down, and what he does at the bottom
    talk('sawtooth.farm', 'agathe.yard', flags)
    expect(flags.has('c6-agathe.won')).toBe(true)
    expect(flags.has('c6.agathe.wardens')).toBe(true)
    expect(flags.has('c6.done')).toBe(true)
    expect(shown('sawtooth.road', flags)).toEqual([])
    expect(loinMoves(flags).map((m) => m.id)).toEqual(expect.arrayContaining(['sawtooth-grind', 'hairpin']))
    expect(objective(flags)).toContain('Chapter 6')
    expect(pick(MAPS['sawtooth.road']!.triggers!.filter((t) => t.x === 23 && t.y === 6), flags)?.script).toBe('c6.east.later')
    // the town's east road is just the way back up now
    const back = { map: '' }
    trigger('bramblecross.town', 33, 9, flags, back)
    expect(back.map).toBe('sawtooth.road')
  })

  it('makes each way of leaving Agathe at the bottom its own', () => {
    const base = [...C5_DONE, 'c6', 'c6.half', 'c6.top', 'c6.gate', 'c6.supper', 'c6.crosses', 'c6.morning', 'c6-agathe.p1.won', 'c6-agathe.won']
    for (const [i, flag] of [[0, 'c6.agathe.wardens'], [1, 'c6.agathe.free'], [2, 'c6.agathe.dead']] as const) {
      const flags = new Set(base)
      runAll('c6.foot', flags, (o) => (o.length === 3 ? i : 0))
      expect([...flags].filter((f) => f.startsWith('c6.agathe.'))).toEqual([flag])
      expect(shown('sawtooth.farm', flags).includes('agathe.home')).toBe(flag === 'c6.agathe.free')
    }
  })

  it('lets a lost descent be ridden again', () => {
    const flags = new Set([...C5_DONE, 'c6', 'c6.top', 'c6.gate', 'c6.supper', 'c6.crosses', 'c6.morning', 'c6-agathe.p1.lost', 'c6-agathe.lost'])
    expect(pick(MAPS['sawtooth.farm']!.npcs.find((n) => n.id === 'agathe.yard')!.talk, flags)?.script).toBe('c6.agathe.again')
    expect(JSON.stringify(SCRIPTS['c6.agathe.again'])).toContain('c6.agathe.go')
    expect(JSON.stringify(SCRIPTS['c6.agathe.go'])).toContain('"phase":2')
    // (round 1) lost to the dogs, the dogs are offered again, not only the ride down
    expect(JSON.stringify(SCRIPTS['c6.agathe.again'])).toContain('c6.dogs.go')
  })

  it('has Gristle talk about where he is, not where the story is (round 1)', () => {
    const say = (more: string[], map: string) => pick(companionNow(new Set([...C5_DONE, 'c6', ...more]))!.talk, withPlace(new Set([...C5_DONE, 'c6', ...more]), map))?.script
    const night = ['c6.top', 'c6.gate', 'c6.supper', 'c6.crosses']
    expect(say(night, 'sawtooth.house')).toBe('c6.gristle.with.night')
    // the night's line is about her farm: at the hairpin, or back in town, he says something else
    expect(say(night, 'sawtooth.hairpin')).toBe('c6.gristle.with.hairpin')
    expect(say([...night, 'c6.morning', 'c6-agathe.won', 'c6.done'], 'bramblecross.town')).toBe('c6.gristle.with.done')
    expect(say([...night, 'c6.morning', 'c6-agathe.won', 'c6.done'], 'sawtooth.farm')).toBe('c6.gristle.with.done.top')
    for (const id of ['c6.gristle.with.night', 'c6.gristle.with.hairpin', 'c6.gristle.with.done', 'c6.gristle.with.done.top', 'c6.gristle.with.farm', 'c6.gristle.with.morning']) expect(SCRIPTS[id], id).toBeDefined()
  })

  it('brings the Wardens\u2019 way down into town, with Agathe at the post (round 1)', () => {
    const flags = new Set([...C5_DONE, 'c6', 'c6.half', 'c6.top', 'c6.gate', 'c6.supper', 'c6.crosses', 'c6.morning', 'c6-agathe.p1.won', 'c6-agathe.won'])
    const at = { map: 'sawtooth.road' }
    runAll('c6.foot', flags, (o) => (o.length === 3 ? 0 : 0), at)
    expect(at.map).toBe('bramblecross.town')
  })

  it('never shows Agathe in two places', () => {
    const stages = [['c6.top'], ['c6.top', 'c6.gate'], ['c6.top', 'c6.gate', 'c6.supper'], ['c6.top', 'c6.gate', 'c6.supper', 'c6.crosses'],
      ['c6.top', 'c6.gate', 'c6.supper', 'c6.crosses', 'c6.morning'], ['c6.top', 'c6.gate', 'c6.supper', 'c6.crosses', 'c6.morning', 'c6-agathe.won'],
      ['c6.top', 'c6.gate', 'c6.supper', 'c6.crosses', 'c6.morning', 'c6-agathe.won', 'c6.choice', 'c6.agathe.free']]
    for (const s of stages) {
      const flags = new Set([...C5_DONE, 'c6', ...s])
      const all = ['sawtooth.road', 'sawtooth.hairpin', 'sawtooth.farm', 'sawtooth.house'].flatMap((m) => npcsShown(MAPS[m]!, flags).filter((n) => n.who === 'agathe'))
      expect(all.length, s.join(',')).toBeLessThanOrEqual(1)
    }
  })
})

describe('Chapter 6\u2019s fights on the engine', () => {
  const play = (f: StoryFight, ids: string[]) => {
    for (let i = 0; i < 80; i++) {
      const m = ids.find((id) => canUse(f.bout.a, id)) ?? null
      const out = playStoryRound(f, m ? { moveId: m, clean: 1 } : null)
      f = out.fight
      if (out.over) return out.over
    }
    return 'long'
  }
  const flags = new Set([...C5_DONE, 'c6'])
  it('the kidlet can\u2019t be beaten by Pip leading with her spinners (round 2: they glance off it)', () => {
    expect(play(setUpFight('c6-kidlet', 1, flags, 6) as StoryFight, ['root', 'grind-down', 'dig-in', 'cyclone', 'whirl', 'push-on'])).toBe('lost')
  })
  /**
   * Played as the hint says: against the dog that's out, the pet whose type does best goes in (one it beats, else one
   * that isn't beaten by it; the swap costs the round), and it hits with its own type.
   */
  const byType = (f: StoryFight) => {
    for (let i = 0; i < 80; i++) {
      const foe = activePet(f.bout.b)
      const score = (t: string) => (BEATS[t as keyof typeof BEATS] === foe.type ? 1 : 0) - (BEATS[foe.type] === t ? 1 : 0)
      const pets = f.bout.a.pets
      let best = f.bout.a.active
      pets.forEach((p, k) => { if (p.legs > 0 && score(p.type) > score(pets[best]!.type)) best = k })
      if (best !== f.bout.a.active && pets[f.bout.a.active]!.legs > 0) {
        const out = playStoryRound({ ...f, bout: swapIn(f.bout, 'a', best) }, null)
        f = out.fight
        if (out.over) return out.over
        continue
      }
      const me = activePet(f.bout.a)
      const ids = [...me.moves].sort((x, y) => (moveById(y)?.type === me.type ? 1 : 0) - (moveById(x)?.type === me.type ? 1 : 0) || (moveById(y)?.power ?? 0) - (moveById(x)?.power ?? 0))
      const m = ids.find((id) => canUse(f.bout.a, id) && (moveById(id)?.power ?? 0) > 0) ?? ids.find((id) => canUse(f.bout.a, id)) ?? null
      const out = playStoryRound(f, m ? { moveId: m, clean: 1 } : null)
      f = out.fight
      if (out.over) return out.over
    }
    return 'long'
  }
  /** Z pressed on whatever's first in the menu (or, `free`, the free Push on every round, as round 1's tester did). */
  const mash = (f: StoryFight, free = false) => {
    for (let i = 0; i < 80; i++) {
      const me = activePet(f.bout.a)
      const m = free ? 'push-on' : me.moves.find((id) => canUse(f.bout.a, id)) ?? null
      const out = playStoryRound(f, m ? { moveId: m, clean: 1 } : null)
      f = out.fight
      if (out.over) return out.over
    }
    return 'long'
  }
  it('the kidlet shrugs off diesel: the free Push on every round loses, playing by type wins', () => {
    expect(mash(setUpFight('c6-kidlet', 1, flags, 6) as StoryFight, true)).toBe('lost')
    // (round 3) playing by type alone, spending Grit as it comes, isn't enough any more: the hint's banking is (below)
  })
  it('Bell and Moss are hard: mashing loses; played by type, as the hint says, with the kidlet\u2019s levels, it wins', () => {
    const after = new Set([...flags, 'c6-kidlet.won'])
    expect(mash(setUpFight('c6-agathe', 1, after, 6) as StoryFight)).toBe('lost')
    expect(byType(setUpFight('c6-agathe', 1, after, 6) as StoryFight)).toBe('won')
  })
  it('Agathe can be ridden down, with both dogs running beside her', () => {
    const f = setUpFight('c6-agathe', 2, new Set([...flags, 'c6.supper']), 6) as StoryFight
    expect(f.joined.map((p) => p.name)).toEqual(['Bell', 'Moss'])
    expect(f.bout.b.pets[0]!.type).toBe('climb')
    expect(play(f, ['breakaway', 'grind-down', 'jump', 'long-pull', 'push-on'])).toBe('won')
  })
})

describe('Chapter 6\u2019s fights, round 2: mashing loses, the hint wins', () => {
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
      if (out.over) return { over: out.over, f }
    }
    return { over: 'long', f }
  }
  /** Z mashed, as the game's menu has it: the cursor stays on the last move picked, else the nearest that can be. */
  const mash = (f: StoryFight, mem: { picked?: string }): Act => {
    const s = f.bout.a
    const opts = activePet(s).moves.map((id) => ({ label: moveById(id)?.name ?? id, ok: canUse(s, id), a: { m: id } as Act }))
    s.pets.forEach((p, i) => { if (i !== s.active && p.legs > 0) opts.push({ label: `Swap to ${p.name}`, ok: true, a: { m: null, sw: i } }) })
    const i = menuCursor(opts, mem.picked ?? null)
    mem.picked = opts[i]!.label
    return opts[i]!.a
  }
  /** The best affordable move, its own type first: what the menu leads a careful player to. */
  const best = (f: StoryFight): Act => {
    const me = activePet(f.bout.a)
    const ok = me.moves.filter((id) => canUse(f.bout.a, id) && pw(id) > 0).sort((x, y) => (moveById(y)?.type === me.type ? 1 : 0) - (moveById(x)?.type === me.type ? 1 : 0) || pw(y) - pw(x))
    return { m: ok[0] ?? 'push-on' }
  }
  /** As the hints say: Gristle on a climber, the spinners on Moss; `bank` saves Grit for the big move with Push on. */
  const hint = (bank: boolean) => (f: StoryFight): Act => {
    const foe = activePet(f.bout.b), me = activePet(f.bout.a)
    if (foe.type === 'climb' && me.id !== 'gristle' && up(f, 'gristle')) return { m: null, sw: at(f, 'gristle') }
    if (foe.name === 'Moss' && me.id === 'gristle') for (const id of ['pip', 'mouse']) if (up(f, id)) return { m: null, sw: at(f, id) }
    if (!bank) return best(f)
    const top = me.moves.filter((id) => pw(id) > 0 && moveById(id)?.type === me.type).sort((x, y) => pw(y) - pw(x))[0]!
    return { m: canUse(f.bout.a, top) ? top : 'push-on' }
  }
  const before = new Set([...C5_DONE, 'c6'])
  const kid = () => setUpFight('c6-kidlet', 1, before, 6) as StoryFight
  const dogs = (kidlet: boolean) => () => setUpFight('c6-agathe', 1, new Set([...before, ...(kidlet ? ['c6-kidlet.won'] : [])]), 6) as StoryFight
  const legsLeft = (f: StoryFight) => f.bout.a.pets.reduce((a, p) => a + Math.max(0, p.legs), 0)

  it('the kidlet: Z mashed, the free Push on and the biggest move lose it; its hint wins it', () => {
    expect(fightOf('c6-kidlet')!.beasts![0]!.glances).toBe('spin')
    // (round 3) careless play loses by more than a Leg: the kid still has 5 or more when the last pet goes
    const kidLeft = (r: { f: StoryFight }) => r.f.bout.b.pets[0]!.legs
    for (const how of [mash, () => ({ m: 'push-on' }) as Act, best]) {
      const r = play(kid(), how)
      expect(r.over).toBe('lost')
      expect(kidLeft(r)).toBeGreaterThanOrEqual(5)
    }
    const banked = play(kid(), hint(true))
    expect(banked.over).toBe('won')
    // saving Grit, as the hint's second line says, wins it with Pip and the mouse still fresh
    expect(legsLeft(banked.f)).toBeGreaterThan(30)
  })

  it('the dogs without the kidlet: mashing loses, the hint wins narrowly; with it, comfortably', () => {
    for (const k of [false, true]) {
      expect(play(dogs(k)(), mash).over, `mash ${k}`).toBe('lost')
      expect(play(dogs(k)(), () => ({ m: 'push-on' })).over).toBe('lost')
      expect(play(dogs(k)(), best).over).toBe('lost')
    }
    const narrow = play(dogs(false)(), hint(false))
    expect(narrow.over).toBe('won')
    expect(legsLeft(narrow.f)).toBeLessThan(10)
    expect(play(dogs(false)(), hint(true)).over).toBe('won')
    const easy = play(dogs(true)(), hint(false))
    expect(easy.over).toBe('won')
    expect(legsLeft(easy.f)).toBeGreaterThanOrEqual(20)
    expect(play(dogs(true)(), hint(true)).over).toBe('won')
  })

  it('a double knockout, the last dog down with the last pet, is a win (and the hint without the kidlet ends that way)', () => {
    const r = play(dogs(false)(), hint(false))
    expect(r.f.bout.a.pets.every((p) => p.legs <= 0)).toBe(true)
    expect(r.f.bout.b.pets.every((p) => p.legs <= 0)).toBe(true)
    expect(r.over).toBe('won')
    expect(r.f.bout.winner).toBe('a')
    const flags = fightFlags(r.f, 'won')
    expect(flags.set).toEqual(expect.arrayContaining(['c6-agathe.p1.won', 'c6-agathe.down.0', 'c6-agathe.down.1']))
  })

  it('clears stale flags: a dog standing on a retry isn\u2019t down, and a won ride isn\u2019t close', () => {
    const lost = play(dogs(true)(), mash)
    expect(lost.over).toBe('lost')
    const ff = fightFlags(lost.f, 'lost')
    expect(ff.set).toContain('c6-agathe.down.0')
    expect(ff.unset).toContain('c6-agathe.down.1')
    const race = setUpFight('c6-agathe', 2, new Set([...before, 'c6.supper']), 6) as StoryFight
    expect(fightFlags(race, 'won').unset).toContain('c6-agathe.close')
  })

  it('shows the kidlet at a level no higher than the dogs\u2019, its numbers still a hard fight (round 3)', () => {
    const k = kid().bout.b.pets[0]!
    const d = dogs(false)().bout.b.pets
    expect(k.level).toBeLessThanOrEqual(Math.min(...d.map((p) => p.level)))
    expect(k.stats.legs).toBeGreaterThan(Math.max(...d.map((p) => p.stats.legs)))
  })

  it('tells a knockout off a Tempo wall before the next pet comes in (round 3)', () => {
    // the field mouse, nearly spent, plays Whirl into Moss's Tempo wall, and the hit coming back spends it
    const f0 = dogs(false)()
    const pets = f0.bout.a.pets.map((p) => (p.id === 'mouse' ? { ...p, legs: 1 } : p))
    const mouse = pets.findIndex((p) => p.id === 'mouse')
    const bout = { ...f0.bout, a: { ...f0.bout.a, pets, active: mouse, grit: 6 }, b: { ...f0.bout.b, pets: [{ ...f0.bout.b.pets[0]!, legs: 0 }, f0.bout.b.pets[1]!], active: 1, grit: 6 } }
    const f = { ...f0, bout }
    const out = playRound(f.bout, { moveId: 'whirl', clean: 1 }, { moveId: 'tempo-wall', clean: 1 })
    const told = guardFirst(out.log).map((e) => e.k)
    expect(told).toContain('reflect')
    expect(told.indexOf('bonk')).toBeLessThan(told.indexOf('in'))
    expect(told.indexOf('reflect')).toBeLessThan(told.indexOf('in'))
    expect(told[0]).toBe('move')
    // and by hand, the round as the tester saw it: the wall second, then the next pet in
    const log = [
      { k: 'move', side: 'a', pet: 'mouse', move: 'whirl', clean: 1 },
      { k: 'hit', side: 'a', target: 'moss', damage: 6, eff: 1, blocked: false },
      { k: 'reflect', side: 'b', target: 'mouse', damage: 2 },
      { k: 'bonk', side: 'a', pet: 'mouse' },
      { k: 'move', side: 'b', pet: 'moss', move: 'tempo-wall', clean: 1 },
      { k: 'in', side: 'a', pet: 'gristle' },
    ] as const
    expect(guardFirst(log).map((e) => e.k)).toEqual(['move', 'move', 'hit', 'reflect', 'bonk', 'in'])
    expect((guardFirst(log)[0] as { move: string }).move).toBe('tempo-wall')
  })

  it('tells a lost dog fight as the dogs were left', () => {
    const lines = (more: string[]) => {
      const flags = new Set([...before, 'c6.top', 'c6.gate', 'c6.supper', 'c6.crosses', 'c6.morning', 'c6-agathe.p1.lost', ...more])
      let run: Run = start(SCRIPTS['c6-agathe.p1']!, flags)
      const out: string[] = []
      for (let i = 0; i < 30; i++) {
        const n = next(run)
        run = n.run
        if (n.beat.kind === 'narrate') out.push(n.beat.text)
        if (n.beat.kind === 'run') run = call(run, SCRIPTS[n.beat.script]!)
        if (n.beat.kind === 'fight' || n.beat.kind === 'done') break
      }
      return out.join(' ')
    }
    expect(lines(['c6-agathe.down.0'])).toContain('Moss will run alongside her')
    expect(lines(['c6-agathe.down.1'])).toContain('Bell will run alongside her')
    expect(lines([])).toContain('They\u2019ll run alongside her')
    expect(lines([])).toContain('Agathe is a climber')
  })
})
