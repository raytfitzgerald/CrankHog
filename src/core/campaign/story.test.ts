import { describe, expect, it } from 'vitest'
import { activePet, canUse } from '../battles'
import { fightById } from './fights'
import { actOneSummary, answer, call, companionNow, COMPANIONS, MAPS, next, npcsShown, objective, pick, RIDES, SCRIPTS, start, type Beat, type Run } from './world'
import { cleanAt, fightFlags, joinsOn, loinMoves, LOIN_MOVES, playStoryRound, setUpFight, storyTeam, type StoryFight } from './story'

/** Plays a fight with a picker until it ends. */
function play(f: StoryFight, pickMove: (f: StoryFight) => string | null) {
  for (let i = 0; i < 60; i++) {
    const m = pickMove(f)
    const out = playStoryRound(f, m ? { moveId: m, clean: 1 } : null)
    f = out.fight
    if (out.over) return { f, over: out.over, rounds: i + 1 }
  }
  throw new Error('fight never ended')
}
const first = (...ids: string[]) => (f: StoryFight) => ids.find((id) => canUse(f.bout.a, id)) ?? null

describe('the story fighters', () => {
  it('give Loin his moves as the story teaches them', () => {
    expect(loinMoves(new Set()).map((m) => m.id)).toEqual(['keep-going'])
    expect(loinMoves(new Set(['c1.haul', 'c1.told', 'c2.lane'])).map((m) => m.id)).toContain('lane-drop')
    for (const m of LOIN_MOVES) expect(m.seconds).toBeGreaterThan(0)
  })
  it('judge an ask by its band, never paying for going over it', () => {
    const haul = LOIN_MOVES.find((m) => m.id === 'market-haul')!
    expect(cleanAt(haul, 0.8)).toBe(1)
    expect(cleanAt(haul, 1.2)).toBeLessThan(1)
    expect(cleanAt(haul, 0.3)).toBe(0.5)
    expect(cleanAt({ lo: 1.5, hi: null }, 3)).toBe(1)
  })
  it('lend Pip, then the mouse, and drop the dead', () => {
    expect(storyTeam(new Set(['pip', 'mouse'])).map((p) => p.id)).toEqual(['pip', 'mouse'])
    expect(storyTeam(new Set(['pip', 'dead:pip']))).toEqual([])
  })
  it('need a team for a pet fight', () => {
    expect(setUpFight('c2-badger', 1, new Set(), 2)).toBe('no-team')
  })
})

describe('the badger (the first pet fight)', () => {
  const badger = () => setUpFight('c2-badger', 1, new Set(['pip']), 2) as StoryFight
  it('is won by keeping on pushing, which is what the story tells you', () => {
    const { f, over } = play(badger(), first('push-on'))
    expect(over).toBe('won')
    expect(joinsOn(f, over)).toEqual(['mouse'])
    expect(fightFlags(f, over).set).toContain('c2-badger.won')
  })
  it('is lost by spinning at it (Spin into Climb)', () => {
    expect(play(badger(), first('cyclone', 'whirl', 'push-on')).over).toBe('lost')
  })
})

describe('Hester\u2019s race (the first Loin fight)', () => {
  const flags = new Set(['c1.haul', 'c1.told', 'c2.lane'])
  it('is won by hitting short and hard every heat (Bean Carry), as the race says, and lost by only keeping going', () => {
    const race = () => setUpFight('c2-hester', 2, flags, 2) as StoryFight
    const won = play(race(), first('whirl', 'push-on'))
    expect(won.over).toBe('won')
    // five heats to her, the sixth to Loin: the script after it says so
    expect(won.rounds).toBeGreaterThanOrEqual(5)
    expect(play(race(), first('push-on')).over).toBe('lost')
    // spending the big sprint first leaves nothing for the heats
    expect(play(race(), first('snap', 'steady-drip', 'push-on')).over).toBe('lost')
  })
})

describe('the sheepdog trial (the Fair, phase 1)', () => {
  const trial = () => setUpFight('c3-fair', 1, new Set(['pip', 'mouse', 'c2-badger.won']), 3) as StoryFight
  it('is won by spinning, which Barnaby\u2019s hint says Bracken can\u2019t stand', () => {
    expect(play(trial(), first('cyclone', 'whirl', 'push-on')).over).toBe('won')
    expect(play(trial(), first('whirl', 'push-on')).over).toBe('won')
  })
  it('is lost by only pushing on', () => {
    expect(play(trial(), first('push-on')).over).toBe('lost')
  })
})

describe('the Fair (the first boss)', () => {
  it('sends the beasts left standing into the race, and can\u2019t be won', () => {
    const p1 = setUpFight('c3-fair', 1, new Set(['pip', 'mouse']), 3) as StoryFight
    const one = play(p1, first('push-on'))
    const set = new Set(fightFlags(one.f, one.over).set)
    const p2 = setUpFight('c3-fair', 2, new Set([...set, 'c1.haul', 'c1.told', 'c2.lane', 'c2-hester.done', 'c3.letter']), 3) as StoryFight
    expect(p2.joined.length).toBe(set.has('c3-fair.down.0') ? 0 : 1)
    const two = play(p2, first('double-kick', 'snap', 'steady-drip', 'push-on'))
    expect(two.over).not.toBe('won')
    expect(fightFlags(two.f, two.over).set).toContain('c3-fair.done')
    expect(activePet(two.f.bout.b).legs).toBeGreaterThan(0)
  })
})

/** Plays scripts the way the game does: every ride ridden well, every fight won where it can be, the first answer. */
function runAll(id: string, flags: Set<string>, choose: (options: readonly string[]) => number = () => 0): void {
  const script = SCRIPTS[id]
  expect(script, id).toBeDefined()
  let run: Run = start(script!, flags)
  for (let i = 0; i < 500; i++) {
    const out = next(run)
    run = out.run
    for (const f of [...flags]) if (!run.flags.has(f)) flags.delete(f)
    for (const f of run.flags) flags.add(f)
    const b: Beat = out.beat
    if (b.kind === 'done') return
    if (b.kind === 'choice') run = answer(run, choose(b.options))
    if (b.kind === 'run') { expect(SCRIPTS[b.script], b.script).toBeDefined(); run = call(run, SCRIPTS[b.script]!) }
    if (b.kind === 'ride') {
      const r = RIDES[b.ride]!
      flags.add(r.flag)
      flags.add(r.goodFlag)
      if (SCRIPTS[`${b.ride}.done`]) runAll(`${b.ride}.done`, flags, choose)
      run = { ...run, flags: new Set(flags) }
    }
    if (b.kind === 'fight') {
      const fight = fightById(b.fight)!
      expect(fight, b.fight).toBeDefined()
      if (b.phase === 1 && fight.kind === 'boss') flags.add(`${b.fight}.p1.won`).add(`${b.fight}.down.0`)
      else if (fight.man?.legs === null) flags.add(`${b.fight}.done`).add(`${b.fight}.close`)
      else flags.add(`${b.fight}.won`).add(`${b.fight}.done`)
      for (const j of fight.joins ?? []) flags.add(j)
      const after = b.phase === 1 && fight.kind === 'boss' ? `${b.fight}.p1` : `${b.fight}.after`
      if (SCRIPTS[after]) runAll(after, flags, choose)
      run = { ...run, flags: new Set(flags) }
    }
  }
  throw new Error(`${id} never ends`)
}

const talk = (map: string, npc: string, flags: Set<string>, choose?: (o: readonly string[]) => number) => {
  const n = MAPS[map]!.npcs.find((x) => x.id === npc)!
  expect(n, npc).toBeDefined()
  const rule = pick(n.talk, flags)!
  runAll(rule.script, flags, choose)
}
const use = (map: string, x: number, y: number, flags: Set<string>, choose?: (o: readonly string[]) => number) => {
  const t = MAPS[map]!.things!.find((o) => o.x === x && o.y === y)!
  runAll(pick(t.talk, flags)!.script, flags, choose)
}

/** The people (not the riders, the graves or the hens) shown on more than one map, or twice on one, with these flags. */
const PROPS = new Set(['rider', 'grave', 'hens', 'badger'])
function doubles(flags: ReadonlySet<string>): string[] {
  const seen = new Map<string, string>()
  const out: string[] = []
  const pal = companionNow(flags)
  if (pal) seen.set(pal.who, `with Loin (${pal.id})`)
  for (const m of Object.values(MAPS)) for (const n of npcsShown(m, flags)) {
    if (PROPS.has(n.who)) continue
    const at = `${m.id} (${n.id})`
    const before = seen.get(n.who)
    if (before) out.push(`${n.who}: ${before} and ${at}`)
    else seen.set(n.who, at)
  }
  return out
}

describe('Act I from the end of Chapter 1 to the road out', () => {
  it('plays through', () => {
    const flags = new Set(['c1.awake', 'c1.told', 'c1.tusker', 'c1.haul', 'c1.haul.steady', 'c1.toll', 'c1.home', 'c1.slice'])
    const check = () => {
      expect(doubles(flags), [...flags].join(' ')).toEqual([])
      if (!flags.has('act1.done') && !flags.has('c4.lights')) expect(objective(flags), [...flags].join(' ')).toBeTruthy()
    }
    const origTalk = talk, origUse = use
    const talk2 = (...a: Parameters<typeof talk>) => { origTalk(...a); check() }
    const use2 = (...a: Parameters<typeof use>) => { origUse(...a); check() }
    check()
    playThrough(flags, talk2, use2)
    const sum = actOneSummary(flags)
    expect(sum.minutes).toBeGreaterThan(100)
    expect(sum.lines.length).toBeGreaterThan(4)
  })
  it('never shows anyone in two places at the stages Chapter 1 leaves behind', () => {
    // each stage's flags, as the story builds them up (a scene's middle, where the cast is frozen, isn't a stage)
    const stages = [
      ['c1.awake'], ['c1.told'], ['c1.haul', 'c1.toll'], ['c1.home', 'c1.slice'],
      ['c2'], ['c2.lane', 'c2.collector'], ['c2-hester.done', 'pip'], ['c2-badger.won', 'mouse'],
      ['c3'], ['c3.letter', 'away'], ['c3-fair.done', 'c1.barn', 'dusk'], ['c3.packet'],
      ['c4', 'night'], ['c4.lights'], ['c4.dawn'], ['c4.road', 'act1.done'],
    ]
    const now = new Set<string>()
    for (const f of stages) {
      f.forEach((x) => now.add(x))
      if (f.includes('c3-fair.done')) now.delete('away')
      if (f.includes('c4.dawn')) now.delete('night')
      expect(doubles(now), [...now].join(' ')).toEqual([])
    }
  })
  it('gives every companion lines that exist', () => {
    for (const c of COMPANIONS) for (const t of c.talk) expect(SCRIPTS[t.script], t.script).toBeDefined()
  })
})

function playThrough(flags: Set<string>, talk: (map: string, npc: string, flags: Set<string>, choose?: (o: readonly string[]) => number) => void, use: (map: string, x: number, y: number, flags: Set<string>, choose?: (o: readonly string[]) => number) => void): void {
  {
    use('lowfield.house', 1, 1, flags)
    expect(flags.has('c2')).toBe(true)
    talk('lowfield.lane', 'tusker.bend', flags)
    expect(flags.has('c2.collector')).toBe(true)
    expect(flags.has('c2.waystone')).toBe(true)
    talk('lowfield.yard', 'hester.race', flags)
    expect(flags.has('pip')).toBe(true)
    expect(flags.has('night')).toBe(false)
    talk('lowfield.lane', 'badger', flags)
    expect(flags.has('mouse')).toBe(true)
    use('lowfield.house', 1, 1, flags)
    expect(flags.has('c3')).toBe(true)
    talk('lowfield.house', 'barnaby.letter', flags)
    expect(flags.has('away')).toBe(true)
    talk('lowfield.green', 'coyle.fair', flags)
    expect(flags.has('c3.coyle')).toBe(true)
    talk('lowfield.green', 'ebb', flags)
    expect(flags.has('c3-fair.done')).toBe(true)
    expect(flags.has('away')).toBe(false)
    talk('lowfield.barn', 'marjoram.barn', flags)
    expect(flags.has('c3.packet')).toBe(true)
    use('lowfield.house', 1, 1, flags)
    expect(flags.has('night')).toBe(true)
    talk('lowfield.yard', 'tusker.mid', flags, (o) => o.length - 1)
    expect(flags.has('c4.dawn')).toBe(true)
    expect(flags.has('night')).toBe(false)
    use('lowfield.yard', 9, 6, flags)
    expect(flags.has('act1.done')).toBe(true)
    expect(loinMoves(flags).map((m) => m.id)).toContain('barn-door')
  }
}

