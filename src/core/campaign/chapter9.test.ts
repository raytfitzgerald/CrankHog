// Chapter 9, Bridgewater: played through as the game plays it, and its fights against the engine.
import { describe, expect, it } from 'vitest'
import { activePet, BEATS, canUse, moveById, swapIn } from '../battles'
import { fightById } from './fights'
import { answer, call, companionNow, isCheckpoint, MAPS, withPlace, next, npcsShown, objective, pick, RIDES, SCRIPTS, start, timeOfDay, type Beat, type Run } from './world'
import { loinMoves, playStoryRound, setUpFight, storyTeam, type StoryFight } from './story'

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

const C8_DONE = [...C8_PAN.filter((f) => f !== 'night'), 'c8.bracket', 'c8-twins.p1.won', 'c8-twins.won', 'squall', 'c8.raid', 'c8.raid.in', 'c8.choice', 'c8.twins.fined', 'c8.twins.gone', 'c8.squall.given', 'c8.done']

describe('Chapter 9, Bridgewater', () => {
  const play = (stop: boolean) => {
    const flags = new Set(C8_DONE)
    const at = { map: 'pan.flats' }
    trigger('pan.flats', 26, 7, flags, at)
    expect(flags.has('c9') && flags.has('c9.arrived')).toBe(true)
    expect(at.map).toBe('bridgewater.square')
    expect(timeOfDay(flags)).toBe('dusk')
    expect(shown('bridgewater.square', flags)).toEqual(expect.arrayContaining(['vey.steps', 'pride.steps', 'vanity.steps', 'painter', 'gull']))
    expect(shown('bridgewater.square', flags)).not.toContain('isolde.square')
    expect(objective(flags, 'bridgewater.square')).toMatch(/Bridge One/)
    talk('bridgewater.square', 'vey.steps', flags)
    expect(flags.has('c9.vey.1')).toBe(true)
    // the painter's gull, if the pets want it
    talk('bridgewater.square', 'painter', flags)
    expect(flags.has('c9-gulls.won') && flags.has('c9.painter.told')).toBe(true)
    expect(shown('bridgewater.square', flags)).not.toContain('gull')
    // over Bridge One: the sick list
    expect(MAPS['bridgewater.square']!.warps.some((w) => w.to.map === 'bridgewater.east')).toBe(true)
    talk('bridgewater.east', 'hask.east', flags)
    expect(flags.has('c9.sick.1')).toBe(true)
    expect(objective(flags, 'bridgewater.east')).toMatch(/Edda/)
    talk('bridgewater.east', 'edda', flags)
    expect(flags.has('c9.bark')).toBe(true)
    talk('bridgewater.billet', 'sick.1', flags)
    expect(flags.has('c9.sick.done')).toBe(true)
    talk('bridgewater.east', 'wren.east', flags)
    // Isolde, then bed, then race day
    talk('bridgewater.billet', 'isolde.billet', flags, () => 0, at)
    expect(flags.has('c9.morning')).toBe(true)
    expect(timeOfDay(flags)).toBe('day')
    expect(shown('bridgewater.square', flags)).toEqual(expect.arrayContaining(['vey.race', 'pride.race', 'vanity.race', 'isolde.race', 'wren.race']))
    expect(pick(companionNow(flags)!.talk, withPlace(flags, 'bridgewater.square'))?.script).toBe('c9.gristle.with.race')
    // the birds, the six bridges, bridge seven, the last four
    talk('bridgewater.square', 'vey.race', flags, (o) => (o[0] === 'Stop for Wren' ? (stop ? 0 : 1) : 0), at)
    expect(flags.has('c9-vey.p1.won') && flags.has('c9.bridges.ridden')).toBe(true)
    expect(flags.has(stop ? 'c9.wren.stopped' : 'c9.wren.passed')).toBe(true)
    expect(flags.has('c9.pullout.ridden')).toBe(stop)
    expect(flags.has('c9-vey.won')).toBe(true)
    const ids = loinMoves(flags).map((m) => m.id)
    expect(ids).toEqual(expect.arrayContaining(['bridge-kick', 'eleven-bridges']))
    expect(ids.includes('pull-her-out')).toBe(stop)
    // the night: Pip out of the window, the roof, and back
    expect(flags.has('c9.done')).toBe(true)
    expect(flags.has('c9.pip.away') || flags.has('c9.roof') || flags.has('night') || flags.has('c9.night')).toBe(false)
    expect(timeOfDay(flags)).toBe('day')
    expect(shown('bridgewater.billet', flags)).toContain('isolde.done')
    expect(shown('bridgewater.east', flags)).toContain('wren.done')
    expect(shown('bridgewater.square', flags)).toContain('vey.after')
    expect(objective(flags, 'bridgewater.square')).toMatch(/Act II/)
    return flags
  }
  it('plays from the Pan to the end of Act II, stopping for Wren', () => { play(true) })
  it('and riding on past her', () => { play(false) })

  it('the night has Pip off Loin on the roof scene, the rider seen from behind, where nobody can walk', () => {
    const roof = (MAPS['bridgewater.east']!.decor ?? []).filter((d) => d.when?.includes('c9.roof'))
    expect(roof.map((d) => d.who).sort()).toEqual(['leader', 'pip'])
    expect(roof.find((d) => d.who === 'leader')!.dir).toBe('up')
    const night = JSON.stringify(SCRIPTS['c9.roofs'])
    // never named: he's only ever a rider with no light
    expect(night).not.toMatch(/Hogfather|Barnaby|brother/)
  })

  it('a lost last bridge comes back to the Baron at the foot of Bridge One', () => {
    const flags = new Set([...C8_DONE, 'c9', 'c9.arrived', 'c9.morning', 'c9.race.1', 'c9-vey.p1.won', 'c9.wren.passed', 'c9-vey.lost', 'c9-vey.done'])
    expect(pick(MAPS['bridgewater.square']!.npcs.find((n) => n.id === 'vey.race')!.talk, flags)?.script).toBe('c9.vey.again')
    expect(objective(flags, 'bridgewater.square')).toMatch(/again/)
  })

  it('the scenes save as they start', () => {
    for (const id of ['c9.open', 'c9.arrive', 'c9.gulls.ask', 'c9.bed.ask', 'c9.birds.ask', 'c9.seven', 'c9.last', 'c9.last.go', 'c9.finish', 'c9.night', 'c9.roofs', 'c9.end']) {
      expect(isCheckpoint(SCRIPTS[id]!), id).toBe(true)
    }
  })

  it('no em dash anywhere in the chapter, and Gristle says something everywhere, twice', () => {
    for (const [id, s] of Object.entries(SCRIPTS)) if (id.startsWith('c9')) expect(JSON.stringify(s).includes('\u2014'), id).toBe(false)
    for (const [map, extra] of [['bridgewater.square', []], ['bridgewater.east', []], ['bridgewater.billet', []], ['bridgewater.square', ['c9.morning']], ['bridgewater.square', ['c9.done']]] as const) {
      const s = pick(companionNow(new Set([...C8_DONE, 'c9', 'c9.arrived', ...extra]))!.talk, withPlace(new Set([...C8_DONE, 'c9', 'c9.arrived', ...extra]), map))!.script
      expect(s.startsWith('c9.gristle'), `${map} ${extra.join()}`).toBe(true)
      expect(SCRIPTS[`${s}.twice`], s).toBeDefined()
    }
  })

  it('the Baron\u2019s moves each play as an engine move none of Loin\u2019s others plays as', () => {
    const moves = loinMoves(new Set([...C8_DONE, 'c8-wren.won', 'c5-brannock.won', 'c7.choice', 'c6.choice', 'c6.supper', 'c9-vey.won', 'c9.wren.stopped']))
    for (const id of ['bridge-kick', 'eleven-bridges', 'pull-her-out']) {
      const m = moves.find((x) => x.id === id)!
      expect(moveById(m.moveId), id).toBeDefined()
      expect(moves.filter((x) => x.moveId === m.moveId).length, id).toBe(1)
    }
  })

  it('the bridges are ridden in the city, the Baron ahead', () => {
    expect(RIDES['c9.bridges']!.world).toBe('city')
    expect(RIDES['c9.bridges']!.ghost).toBe('vey')
    expect(RIDES['c9.pullout']!.minutes).toBe(2)
  })
})

describe('Chapter 9\u2019s fights: the hint wins', () => {
  type Act = { m: string | null; sw?: number }
  const pw = (id: string) => moveById(id)?.power ?? 0
  const step = (f: StoryFight, a: Act) => (a.sw !== undefined ? playStoryRound({ ...f, bout: swapIn(f.bout, 'a', a.sw) }, null) : playStoryRound(f, a.m ? { moveId: a.m, clean: 1 } : null))
  const play = (f: StoryFight, how: (f: StoryFight) => Act) => {
    for (let i = 0; i < 80; i++) {
      const out = step(f, how(f))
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
  const hint = (want: 'sprint' | 'climb') => (f: StoryFight): Act => {
    const me = activePet(f.bout.a)
    if (me.type !== want) {
      const i = f.bout.a.pets.findIndex((p) => p.type === want && p.legs > 0)
      if (i >= 0) return { m: null, sw: i }
    }
    return best(f)
  }
  /** Whichever pet beats the bird in the ring: Squall on Pride, Gristle on Vanity. */
  const counter = (f: StoryFight): Act => {
    const foe = activePet(f.bout.b).type
    const want = (Object.keys(BEATS) as (keyof typeof BEATS)[]).find((k) => BEATS[k] === foe)
    const me = activePet(f.bout.a)
    if (me.type !== want) {
      const i = f.bout.a.pets.findIndex((p) => p.type === want && p.legs > 0)
      if (i >= 0) return { m: null, sw: i }
    }
    return best(f)
  }
  const teams = [[], ['c9-gulls.won']]
  it('the peacocks: the free Push on loses, mashing loses, Squall first as the hint says wins, and so does each bird\u2019s own counter', () => {
    for (const t of teams) {
      const flags = new Set([...C8_DONE, 'c9', ...t])
      expect(storyTeam(flags).map((p) => p.id)).toContain('squall')
      const birds = () => setUpFight('c9-vey', 1, flags, 9) as StoryFight
      expect(play(birds(), () => ({ m: 'push-on' })), t.join('+')).toBe('lost')
      expect(play(birds(), best), t.join('+')).toBe('lost')
      expect(play(birds(), hint('sprint')), t.join('+')).toBe('won')
      expect(play(birds(), counter), t.join('+')).toBe('won')
    }
  })
  it('the gull: Gristle on it wins', () => {
    const flags = new Set([...C8_DONE, 'c9'])
    expect(play(setUpFight('c9-gulls', 1, flags, 9) as StoryFight, hint('climb'))).toBe('won')
  })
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
  it('the Baron takes more than three rides, can be ridden down at 70 %, and Push on alone loses', () => {
    const flags = new Set([...C8_DONE, 'c9', 'c9-vey.p1.won', 'c9-vey.down.0', 'c9-vey.down.1', 'c9.wren.passed'])
    const ids = loinMoves(flags).map((m) => m.moveId)
    expect(ride(setUpFight('c9-vey', 2, flags, 9) as StoryFight, ids, 1).rounds).toBeGreaterThan(3)
    expect(ride(setUpFight('c9-vey', 2, flags, 9) as StoryFight, ids, 0.7).over).toBe('won')
    expect(ride(setUpFight('c9-vey', 2, flags, 9) as StoryFight, ['push-on'], 1).over).toBe('lost')
  })
})
