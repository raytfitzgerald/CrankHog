// Chapter 8's seventeenth playtest: after the salt crab is won, the line about who goes up a level takes in Gristle,
// who walks beside the bike rather than riding in the crate, since he levels with the rest.
import { describe, expect, it } from 'vitest'
import { storyTeam } from '../story'
import { answer, call, next, SCRIPTS, start, type Run } from './index'

const ACT_ONE = ['c1.awake', 'c1.told', 'c1.haul', 'c1.toll', 'c1.home', 'c1.slice', 'c2', 'c2.lane', 'pip', 'mouse', 'c2-badger.won', 'c2-hester.done', 'c3', 'c3.letter', 'c3-fair.done', 'c4', 'c4.dawn', 'c4.road', 'act1.done']
const C7_DONE = [...ACT_ONE, 'c5', 'c5-toll-dogs.won', 'c5-toll-riders.won', 'c5-brannock.won', 'c5.choice', 'gristle', 'c5.done', 'c6', 'c6-kidlet.won', 'c6-agathe.won', 'c6.done', 'c6.choice', 'c7', 'c7.in', 'c7-ambush.won', 'c7-hootlet.won', 'c7-sable.won', 'c7.choice', 'c7.done']
const PAN = [...C7_DONE, 'c8', 'c8-heath.won', 'c8.pan']

const said = (script: string, flags: Iterable<string>): string => {
  const out: string[] = []
  let run: Run = start(SCRIPTS[script]!, new Set(flags))
  for (let i = 0; i < 200; i++) {
    const o = next(run); run = o.run
    if (o.beat.kind === 'done') break
    if (o.beat.kind === 'choice') run = answer(run, 0)
    if (o.beat.kind === 'run') run = call(run, SCRIPTS[o.beat.script]!)
    if (o.beat.kind === 'narrate' || o.beat.kind === 'say') out.push(o.beat.text)
  }
  return out.join(' ')
}

describe('Chapter 8 round 17: the crab level-up line', () => {
  it('names Gristle with the pets in the crate', () => {
    const t = said('c8-crab.after', [...PAN, 'c8-crab.won'])
    expect(t).toContain('Every one of them goes up a level, Gristle too.')
    expect(t).not.toContain('Every pet in the crate')
  })

  it('Gristle does go up a level from the crab', () => {
    const before = storyTeam(new Set(PAN)).find((p) => p.id === 'gristle')!
    const after = storyTeam(new Set([...PAN, 'c8-crab.won'])).find((p) => p.id === 'gristle')!
    expect(after.level).toBe(before.level + 1)
  })

  it('a lost crab says nothing about levels', () => {
    const t = said('c8-crab.after', [...PAN, 'c8-crab.lost'])
    expect(t).not.toContain('level')
  })
})
