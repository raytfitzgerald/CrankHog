import { describe, expect, it } from 'vitest'
import { coreFor, knownAt, LIVE_ASK_MAX_S, loadout, pickProblem } from './learnset'
import { askSeconds, moveById, PUSH_ON } from './moves'
import { replay, startMatch } from './match'

const PET = 'pet.dog'
const TYPE = 'sprint' as const

describe('picking moves', () => {
  const known = knownAt(PET, TYPE, 100)
  const hits = known.filter((id) => (moveById(id)?.power ?? 0) > 0 && moveById(id)?.kind !== 'dud')

  it('takes five moves it knows with one that hits', () => {
    const pick = hits.slice(-5)
    expect(pickProblem(PET, TYPE, 100, pick)).toBeNull()
    expect(loadout(PET, TYPE, 100, pick)).toEqual([...pick, PUSH_ON])
  })

  it('refuses a move it has not learned yet, too many, or none', () => {
    const late = hits[hits.length - 1]!
    expect(pickProblem(PET, TYPE, 1, [late])).toMatch(/know/)
    expect(pickProblem(PET, TYPE, 100, hits.slice(0, 6))).toMatch(/Five/)
    expect(pickProblem(PET, TYPE, 100, [])).toMatch(/at least/)
    expect(loadout(PET, TYPE, 1, [late])).toEqual([...coreFor(TYPE), PUSH_ON])
  })

  it('sends a pet in with its core moves on the bike when a pick runs too long there', () => {
    const long = known.find((id) => {
      const m = moveById(id)
      return !!m && m.ask.length > 0 && m.power > 0 && askSeconds(m) > LIVE_ASK_MAX_S
    })
    expect(long).toBeTruthy()
    if (!long) return
    expect(pickProblem(PET, TYPE, 100, [long])).toBeNull()
    expect(pickProblem(PET, TYPE, 100, [long], { live: true })).toMatch(/too long/)
    const a = [{ id: PET, level: 100, moves: [long] }, { id: 'pet.crab', level: 10 }, { id: 'pet.pigeon', level: 10 }]
    const b = [{ id: 'pet.crab', level: 10 }, { id: 'pet.pigeon', level: 10 }, { id: PET, level: 10 }]
    expect(startMatch({ a, b, ranked: false }).a.pets[0]!.moves).toContain(long)
    expect(startMatch({ a, b, ranked: false, live: true }).a.pets[0]!.moves).not.toContain(long)
    expect(replay({ a, b, ranked: false }, []).bout.a.pets[0]!.moves).toContain(long)
  })
})
