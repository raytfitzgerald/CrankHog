import { describe, expect, it } from 'vitest'
import { EMPTY_PEN, mergePens, readPen, type Caught, type Pen } from './catching'
import { evolve, evolutionAt, knownStages, lineFrom, markSeen, notNow, pendingEvolutions, readyToEvolve, seenKinds, standInStages } from './evolution'
import { EVERY_KIND, petKind } from './pets'
import { lineOf } from './evolve'
import { xpForLevel } from './xp'

const pet = (over: Partial<Caught> = {}): Caught => ({
  uid: 'u1',
  kind: 'pet.hatchling',
  name: 'Biscuit',
  look: 'bow',
  xp: xpForLevel(30),
  caughtAt: 1,
  ...over,
})
const pen = (...pets: Caught[]): Pen => ({ ...EMPTY_PEN, pets })

describe('evolving', () => {
  it('asks once a pet reaches its next stage', () => {
    expect(readyToEvolve(pet({ xp: xpForLevel(29) }), standInStages)).toBeNull()
    expect(readyToEvolve(pet(), standInStages)).toBe('pet.drake')
    expect(pendingEvolutions(pen(pet(), pet({ uid: 'u2', kind: 'pet.pigeon' })), standInStages).map((e) => e.pet.uid)).toEqual(['u1'])
  })

  it('keeps the name, look, level and XP, and counts the new stage as seen', () => {
    const after = evolve(pen(pet()), 'u1', standInStages, 99)
    const p = after.pets[0]!
    expect(p).toMatchObject({ uid: 'u1', kind: 'pet.drake', name: 'Biscuit', look: 'bow', xp: xpForLevel(30), evolvedAt: 99 })
    expect(seenKinds(after).has('pet.drake')).toBe(true)
    // nothing to do for a pet that isn't ready
    const young = pen(pet({ xp: xpForLevel(10) }))
    expect(evolve(young, 'u1', standInStages, 1)).toBe(young)
  })

  it('not now asks again only after its next level', () => {
    const said = notNow(pen(pet()), 'u1')
    expect(pendingEvolutions(said, standInStages)).toEqual([])
    const levelled = { ...said, pets: said.pets.map((p) => ({ ...p, xp: xpForLevel(31) })) }
    expect(pendingEvolutions(levelled, standInStages)).toHaveLength(1)
  })

  it('keeps the later stage and the most XP when two devices differ', () => {
    const a = pen(pet({ kind: 'pet.drake', evolvedAt: 50 }))
    const b = pen(pet({ xp: xpForLevel(33) }))
    const m = mergePens(a, b).pets[0]!
    expect(m.kind).toBe('pet.drake')
    expect(m.xp).toBe(xpForLevel(33))
    expect(mergePens(b, a).pets[0]!.kind).toBe('pet.drake')
  })

  it('reads its new fields back', () => {
    const p = readPen(JSON.parse(JSON.stringify(markSeen(notNow(pen(pet()), 'u1'), 'pet.dragon'))))
    expect(p.pets[0]!.notNowAt).toBe(30)
    expect(p.seen).toEqual(['pet.dragon'])
  })

  it('follows the lines that have landed, every stage a Hoggeymon with stats', () => {
    expect(evolutionAt(knownStages, 'pet.sogsprat', 30)).toBe('pet.dreadpike')
    expect(evolutionAt(knownStages, 'pet.sogsprat', 29)).toBeNull()
    expect(lineFrom(knownStages, 'pet.hatchling').map((s) => s.into)).toEqual(['pet.drake', 'pet.dragon', 'pet.elder'])
    for (const id of ['pet.sogsprat', 'pet.hatchling', 'pet.drake']) for (const s of lineFrom(knownStages, id)) expect(petKind(s.into), s.into).toBeDefined()
  })
})

describe('the real lines', () => {
  it('give nearly every Hoggeymon somewhere to grow, only some legendaries staying as they are', () => {
    const firsts = EVERY_KIND.filter((k) => lineOf(k.id).length === 1)
    const grow = firsts.filter((k) => knownStages(k.id).length > 0)
    expect(grow.length / firsts.length).toBeGreaterThan(0.85)
    for (const k of grow) for (const s of lineFrom(knownStages, k.id)) expect(petKind(s.into), s.into).toBeDefined()
  })
})
