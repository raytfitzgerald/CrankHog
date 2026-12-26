// Chapter 8's first playtest, held: the fights tuned to what their hints say (the hold-up, Wren, the dogs and the
// crab, Fenn on Ivo's fans), Squall at a level that fights, the questions saved as they start, the raid stopped at
// Isolde's question with the twins there to hear out, the camp lived in, and every line free of em dashes.
import { describe, expect, it } from 'vitest'
import { canUse, moveById } from '../../battles'
import { fightById } from '../fights'
import { FANS_FIGHT, fansOn, fightFlags, loinMoves, playStoryRound, setUpFight, storyTeam, STORY_PETS, type StoryFight } from '../story'
import { answer, call, isCheckpoint, MAPS, next, npcsShown, objective, pick, RIDES, SCRIPTS, start, type Run } from './index'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c2-hester.done', 'c3', 'c3.letter', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const C7_DONE = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.choice', 'gristle', 'c5.done', 'c6', 'c6-kidlet.won', 'c6-agathe.won', 'c6.done', 'c6.choice', 'c7', 'c7.in', 'c7-ambush.won', 'c7-hootlet.won', 'c7-sable.won', 'c7.choice', 'c7.done', 'moth']
const C8_PAN = [...C7_DONE, 'c8', 'c8-heath.won', 'c8.chase.ridden', 'c8.isolde', 'c8.isolde.morning', 'c8.form', 'c8.drills', 'fury.named', 'c8.pan', 'night', 'c8.bracket']

/** What a script says, the chosen answers taken and runs followed, fights and rides left alone. */
const said = (script: string, flags: Set<string>, choice = 0): string[] => {
  const out: string[] = []
  let run: Run = start(SCRIPTS[script]!, flags)
  for (let i = 0; i < 200; i++) {
    const o = next(run); run = o.run
    if (o.beat.kind === 'done') break
    if (o.beat.kind === 'choice') run = answer(run, choice)
    if (o.beat.kind === 'run') run = call(run, SCRIPTS[o.beat.script]!)
    if (o.beat.kind === 'narrate' || o.beat.kind === 'say') out.push(o.beat.text)
  }
  for (const f of run.flags) flags.add(f)
  return out
}
const DIESEL = ['dx.crosswind', 'long-pull', 'steady-drip', 'push-on']
type Pick = (f: StoryFight, ok: string[]) => string | null
const only = (...want: string[]): Pick => (_f, ok) => want.find((w) => ok.includes(w)) ?? null
const fenn = (pick: Pick, clean: number, flags: string[] = []) => {
  let f = setUpFight('c8-twins', 2, new Set([...C8_PAN, 'c8-twins.p1.won', 'c8-twins.down.0', 'c8-twins.down.1', ...flags]), 8) as StoryFight
  for (let i = 0; i < 80; i++) {
    const ok = f.moves.map((m) => m.moveId).filter((x) => canUse(f.bout.a, x))
    const out = playStoryRound(f, ((m) => (m ? { moveId: m, clean } : null))(pick(f, ok)))
    f = out.fight
    if (out.over) return { over: out.over, f }
  }
  return { over: 'long' as const, f }
}
const smart: Pick = (f, ok) => (fansOn(f) ? only(...DIESEL)(f, ok) : only('whirl', 'push-on')(f, ok))

describe('Fenn and the fans', () => {
  it('heat two of every three is into the fans, and only in the final', () => {
    const f = setUpFight(FANS_FIGHT, 2, new Set([...C8_PAN, 'c8-twins.p1.won']), 8) as StoryFight
    expect(fansOn({ ...f, bout: { ...f.bout, round: 2 } })).toBe(true)
    expect(fansOn({ ...f, bout: { ...f.bout, round: 0 } })).toBe(false)
    const dogs = setUpFight(FANS_FIGHT, 1, new Set(C8_PAN), 8) as StoryFight
    expect(fansOn({ ...dogs, bout: { ...dogs.bout, round: 2 } })).toBe(false)
  })
  it('Keep going alone loses, Bean Carry alone loses, a diesel move into the fans and Bean Carry otherwise wins', () => {
    expect(fenn(only('push-on'), 1).over).toBe('lost')
    expect(fenn(only('whirl'), 1).over).toBe('lost')
    const won = fenn(smart, 1)
    expect(won.over).toBe('won')
    expect(fenn(smart, 0.75).over).toBe('won')
    // and what was done in the fans goes in the flags, for Fenn's words after
    expect(fightFlags(won.f, 'won').set).toContain('c8-twins.fans.kept')
  })
  it('sprinting into the fans is written down too (round 2: a spin as a spin)', () => {
    const lost = fenn(only('whirl'), 1)
    expect(fightFlags(lost.f, 'lost').set).toContain('c8-twins.fans.spun')
    expect(fightFlags(lost.f, 'lost').set).not.toContain('c8-twins.fans.sprinted')
  })
  it('Standing Start, Wren\u2019s move, always goes first', () => {
    expect(moveById('dx.starting-block')!.effects).toContain('goesFirst')
    expect(loinMoves(new Set([...C8_PAN, 'c8-wren.won'])).map((m) => m.id)).toContain('standing-start')
  })
  it('the tip before the final says what the fans do, and (round 3) names no hitting first, with Standing Start or not', () => {
    const tip = (fl: string[]) => said('c8.fenn.tip', new Set([...C8_PAN, ...fl])).join(' ')
    expect(tip([])).toContain('into Ivo\u2019s fans')
    expect(tip([])).not.toContain('Standing Start')
    expect(tip(['c8-wren.won'])).not.toContain('Standing Start')
  })
  it('the numbers the round settled on', () => {
    expect(fightById('c8-twins')!.man!.legs).toBe(280)
    // (round 2: 235, so only the hint wins it; c8round2.test.ts)
    expect(fightById('c8-heath')!.man!.legs).toBe(235)
    expect(fightById('c8-twins')!.beasts!.map((b) => b.level)).toEqual([16, 16])
    expect(fightById('c8-crab')!.beasts![0]!.level).toBe(17)
    expect(STORY_PETS.squall!.level).toBe(14)
    expect(storyTeam(new Set([...C8_PAN, 'squall', 'c8.done'])).map((p) => p.id)).toContain('squall')
  })
})

describe('the questions and the raid', () => {
  it('every choice in the chapter that leads to a fight or a ride is a scene of its own', () => {
    for (const id of ['c8.holdup.ask', 'c8.bed.ask', 'c8.form.go', 'c8.drills.go', 'c8.brief.go', 'c8.wren.ask', 'c8.crab.ask', 'c8.bracket.ask', 'c8.dogs.ask', 'c8.raid.ask']) {
      expect(SCRIPTS[id]!.some((s) => isCheckpoint([s])), id).toBe(true)
    }
  })
  it('the raid stops at Isolde\u2019s question, with the twins, the lurcher and the company there to talk to', () => {
    const flags = new Set([...C8_PAN, 'c8-twins.p1.won', 'c8-twins.won', 'squall'])
    said('c8.raid', flags)
    expect(flags.has('c8.raid.ask') && !flags.has('c8.choice')).toBe(true)
    const pan = MAPS['pan.flats']!
    const here = npcsShown(pan, flags).map((n) => n.id)
    for (const id of ['isolde.pan', 'ivo.held', 'fenn.held', 'lurcher.held', 'hask.pan', 'warden.pan', 'warden.pan2']) {
      expect(here, id).toContain(id)
      const n = pan.npcs.find((x) => x.id === id)!
      expect(SCRIPTS[pick(n.talk, flags)!.script], id).toBeDefined()
    }
    expect(here).not.toContain('ivo')
    expect(here).not.toContain('pan.rider')
    expect(pick(pan.npcs.find((n) => n.id === 'isolde.pan')!.talk, flags)!.script).toBe('c8.raid.choose')
    expect(objective(flags, 'pan.flats')).toContain('tell Isolde')
  })
  it('fined, the fans go east with the twins; held, Fenn hands Squall over himself', () => {
    const fined = new Set([...C8_PAN, 'c8-twins.won', 'squall', 'c8.raid', 'c8.raid.in', 'c8.raid.ask'])
    said('c8.raid.ask', fined, 1)
    expect(fined.has('c8.twins.fined') && fined.has('c8.fans.gone') && fined.has('c8.done')).toBe(true)
    const fans = MAPS['pan.flats']!.decor!.filter((d) => d.who === 'fan.side')
    // (round 3) the held one in two entries, gone under the fade that takes the twins
    expect(new Set(fans.map((d) => `${d.x},${d.y}`)).size).toBe(2)
    for (const d of fans) expect(d.when?.includes('!c8.fans.gone') || d.when?.includes('!c8.twins.gone')).toBe(true)
    const held = new Set([...C8_PAN, 'c8-twins.won', 'squall', 'c8.raid', 'c8.raid.in', 'c8.raid.ask'])
    const lines = said('c8.raid.ask', held, 0).join(' ')
    expect(lines).toContain('She\u2019s no good in a cell')
    expect(held.has('c8.squall.given') && !held.has('c8.fans.gone')).toBe(true)
  })
  it('Isolde never says which was right, and says something different for each', () => {
    const a = said('c8.isolde.after', new Set([...C8_PAN, 'c8.done', 'c8.twins.held'])).join(' ')
    const b = said('c8.isolde.after', new Set([...C8_PAN, 'c8.done', 'c8.twins.fined'])).join(' ')
    expect(a).not.toEqual(b)
    expect(pick(MAPS['heath.camp']!.npcs.find((n) => n.id === 'isolde.after')!.talk, new Set([...C8_PAN, 'c8.done', 'c8.isolde.after.1']))!.script).toBe('c8.isolde.after.short')
  })
})

describe('the road and the camp', () => {
  it('the chase only counts as ridden well past ten minutes, on the heath; the line has riders in it', () => {
    expect(RIDES['c8.chase']!.goodAfter).toBe(10)
    expect(RIDES['c8.chase']!.world).toBe('heath')
    // (round 2: three, so six ride with Isolde behind)
    expect(RIDES['c8.form']!.line?.length).toBe(3)
    expect(RIDES['c8.bracket']!.world).toBe('pan')
  })
  it('Isolde remembers what Loin did before he met her', () => {
    const found = said('c8.isolde.found', new Set([...C7_DONE, 'c8', 'c8-heath.won', 'c5.brannock.wardens'])).join(' ')
    expect(found).toContain('Brannock')
    expect(said('c8.isolde.found', new Set([...C7_DONE, 'c8', 'c8-heath.won'])).join(' ')).not.toContain('Brannock')
  })
  it('a second time at Isolde is short, at every stage of the day', () => {
    const isolde = MAPS['heath.camp']!.npcs.find((n) => n.id === 'isolde.camp')!
    const at = (fl: string[]) => pick(isolde.talk, new Set([...C7_DONE, 'c8', 'c8.isolde', ...fl]))!.script
    expect(at(['c8.isolde.morning', 'c8.form.told'])).toBe('c8.form.short')
    expect(at(['c8.isolde.morning', 'c8.form', 'c8.drills.told'])).toBe('c8.drills.short')
    expect(at(['c8.isolde.morning', 'c8.form', 'c8.drills', 'c8.brief.told'])).toBe('c8.brief.short')
  })
  it('the briefing only points at Wren while her bet is still to be had', () => {
    const brief = (fl: string[]) => said('c8.brief', new Set([...C8_PAN, ...fl]), 1).join(' ')
    expect(brief([])).toContain('been wanting a word')
    expect(brief(['c8-wren.won'])).not.toContain('been wanting a word')
    expect(brief(['c8.wren.declined'])).not.toContain('been wanting a word')
  })
  it('double or nothing, won, and they\u2019re square', () => {
    const fl = new Set([...C8_PAN, 'c8-wren.won', 'c8.wren.owed'])
    expect(said('c8-wren.after', fl).join(' ')).toContain('We\u2019re even')
    expect(fl.has('c8.wren.even')).toBe(true)
  })
  it('the company lives in the camp: two Wardens to talk to, the rack, the fire, the table', () => {
    const camp = MAPS['heath.camp']!
    const fl = new Set([...C8_PAN])
    const here = npcsShown(camp, fl).map((n) => n.id)
    expect(here).toEqual(expect.arrayContaining(['warden.rack', 'warden.fire']))
    for (const s of ['c8.warden.rack', 'c8.warden.fire', 'c8.table', 'c8.fans', 'c8.heath.bike', 'c8.carter.lost', 'c8.gristle.with.edge']) expect(SCRIPTS[s], s).toBeDefined()
    expect((camp.decor ?? []).some((d) => d.who === 'cookfire')).toBe(true)
  })
  it('every script the chapter\u2019s maps name is there', () => {
    for (const id of ['heath.road', 'heath.camp', 'pan.flats']) {
      const m = MAPS[id]!
      for (const n of m.npcs) for (const t of n.talk) expect(SCRIPTS[t.script], `${id} ${n.id} ${t.script}`).toBeDefined()
      for (const t of m.things ?? []) for (const r of t.talk) expect(SCRIPTS[r.script], `${id} ${r.script}`).toBeDefined()
      for (const t of m.triggers ?? []) expect(SCRIPTS[t.script], `${id} ${t.script}`).toBeDefined()
    }
  })
  it('Jem has left the heath once Chapter 8 starts', () => {
    const edge = Object.values(MAPS).flatMap((m) => m.npcs).filter((n) => n.id.startsWith('jem.heath'))
    expect(edge.length).toBeGreaterThan(0)
    for (const n of edge) expect(n.when).toContain('!c8')
  })
})

describe('the words', () => {
  it('no line in Chapter 8 has an em dash', () => {
    for (const [id, s] of Object.entries(SCRIPTS)) if (id.startsWith('c8')) expect(JSON.stringify(s).includes('\u2014'), id).toBe(false)
  })
})
