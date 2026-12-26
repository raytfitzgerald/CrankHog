import { describe, expect, it } from 'vitest'
import { EMPTY_PEN, mergePens, type Encounter } from '../catching'
import { keepSeen, markSeen, seenKinds } from '../evolution'
import { grownAs, lineOf } from '../evolve'
import { GYMS } from '../gyms'
import { EVERY_KIND, petKind } from '../pets'
import { GUARDS, startPractice, TRAINERS } from '../trainers'
import { cameOut, INDEX, INDEX_GROUPS, metFromSave, whereToLook } from './index-list'

const NOTHING = { guards: [], badges: {}, wins: [], topLevel: 1 }

describe('the index', () => {
  it('lists every kind once', () => {
    expect(INDEX.map((e) => e.id).sort()).toEqual(EVERY_KIND.map((k) => k.id).sort())
  })
  it('keeps a group, and a line in it, together', () => {
    const groups = INDEX.map((e) => e.group)
    expect(groups.filter((g, i) => g !== groups[i - 1])).toEqual([...INDEX_GROUPS])
    INDEX.forEach((e, i) => {
      const before = lineOf(e.id).at(-2)
      if (before) expect(lineOf(INDEX[i - 1]!.id)[0]).toBe(lineOf(e.id)[0])
    })
  })
  it('never names one not met yet', () => {
    for (const e of INDEX) expect(whereToLook(e)).not.toContain(e.name)
  })
})

describe('who counts as met', () => {
  const found: Encounter = { rideId: 'r', kind: 'pet.crab', level: 5, atKm: 1, endsAt: 1, turns: [], team: [], state: 'open' }
  it('is anyone found, and stays so once the find is gone', () => {
    const pen = { ...EMPTY_PEN, encounters: [found] }
    expect(seenKinds(pen).has('pet.crab')).toBe(true)
    expect(seenKinds({ ...keepSeen(pen), encounters: [] }).has('pet.crab')).toBe(true)
  })
  it('writes nothing when everyone is down already, or the pen would sync for ever', () => {
    const pen = keepSeen({ ...EMPTY_PEN, encounters: [found] })
    expect(keepSeen(pen)).toBe(pen)
    expect(markSeen(EMPTY_PEN)).toBe(EMPTY_PEN)
  })
  it('keeps what either device met', () => {
    expect([...seenKinds(mergePens(markSeen(EMPTY_PEN, 'pet.dog'), markSeen(EMPTY_PEN, 'pet.ufo')))].sort()).toEqual(['pet.dog', 'pet.ufo'])
  })
  it('is only those who came out in a fight', () => {
    const bout = startPractice({ trainerId: 'tr.vee', team: ['pet.dog', 'pet.dog', 'pet.dog'].map((id) => ({ id, level: 5 })), turns: [] })!
    expect(cameOut(bout, 'b')).toEqual([bout.b.pets[0]!.id])
    expect(cameOut({ ...bout, b: { ...bout.b, active: 2 } }, 'b')).toEqual(bout.b.pets.map((p) => p.id))
  })
})

describe('a save from before the index', () => {
  it('shows nobody met when nothing was won', () => {
    expect(metFromSave(NOTHING)).toEqual([])
    expect(metFromSave({ ...NOTHING, guards: ['tr.guard.nobody'], wins: ['2026-12-20|wild:x', '2026-12-20|bout:y'] })).toEqual([])
  })
  it('has the guards and leaders beaten, as grown as they fought', () => {
    const g = GUARDS[0]!
    expect(metFromSave({ ...NOTHING, guards: [g.id] }).sort()).toEqual([...new Set(g.team.map((p) => grownAs(p, g.level!)))].sort())
    const gym = GYMS.at(-1)!
    const met = metFromSave({ ...NOTHING, badges: { [gym.id]: 1 } })
    expect(met.sort()).toEqual([...new Set(gym.team.map((p) => grownAs(p, gym.level)))].sort())
    expect(met.every((id) => petKind(id))).toBe(true)
  })
  it('has a trainer’s only where they can’t have been grown', () => {
    const t = TRAINERS.find((x) => x.id === 'tr.kit')!
    const wins = [`2026-12-20|trainer:${t.id}`]
    expect(metFromSave({ ...NOTHING, wins }).sort()).toEqual([...new Set(t.team)].sort())
    const late = metFromSave({ ...NOTHING, wins, topLevel: 100 })
    expect(late).toEqual([...new Set(t.team)].filter((id) => grownAs(id, 100) === id))
  })
})
