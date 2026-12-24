import { describe, expect, it } from 'vitest'
import { answerLearn, coreFor, freshMemory, knownAt, learnProblem, LIVE_ASK_MAX_S, loadout, pickProblem, waitingMoves } from './learnset'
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

describe('five moves in its head', () => {
  const fresh = freshMemory(TYPE)

  it('offers each move it levels into, oldest first', () => {
    expect(waitingMoves(PET, TYPE, 1, fresh)).toEqual([])
    const at12 = waitingMoves(PET, TYPE, 12, fresh)
    expect(at12.map((l) => l.level)).toEqual([6, 12])
  })

  it('learns by forgetting one, or lets it go for good', () => {
    const first = waitingMoves(PET, TYPE, 12, fresh)[0]!
    const forget = fresh.moves.find((id) => (moveById(id)?.power ?? 0) > 0)!
    const learned = answerLearn(PET, TYPE, 12, fresh, { forget })
    expect(learned.moves).toHaveLength(5)
    expect(learned.moves).toContain(first.moveId)
    expect(learned.moves).not.toContain(forget)
    expect(learned.offered).toBe(6)
    const gone = answerLearn(PET, TYPE, 12, fresh, { letGo: true })
    expect(gone.moves).toEqual(fresh.moves)
    expect(waitingMoves(PET, TYPE, 12, gone).map((l) => l.moveId)).not.toContain(first.moveId)
    expect(pickProblem(PET, TYPE, 12, learned.moves)).toBeNull()
  })

  it('never forgets its last move that hits for one that doesn’t', () => {
    const quiet = known100().filter((id) => (moveById(id)?.power ?? 0) === 0)
    const hit = fresh.moves.find((id) => (moveById(id)?.power ?? 0) > 0)!
    const mem = { moves: [...quiet.slice(0, 4), hit], offered: 1 }
    const next = waitingMoves(PET, TYPE, 100, mem)[0]!
    const problem = learnProblem(PET, TYPE, 100, mem, { forget: hit })
    expect(problem === null).toBe((moveById(next.moveId)?.power ?? 0) > 0)
  })
})

function known100(): string[] {
  return knownAt(PET, TYPE, 100)
}

describe('picked moves in every kind of fight', () => {
  it('reach a trainer, a gym and a wild pet, as kept and read back', async () => {
    const { startPractice } = await import('./trainers')
    const { readGyms } = await import('./gyms')
    const { readPick } = await import('./match')
    const pick = knownAt(PET, TYPE, 100).filter((id) => (moveById(id)?.power ?? 0) > 0 && moveById(id)?.kind !== 'dud').slice(-5)
    const team = [{ id: PET, level: 100, moves: pick }, { id: 'pet.crab', level: 10 }, { id: 'pet.pigeon', level: 10 }]
    expect(startPractice({ trainerId: 'tr.kit', team, turns: [] })!.a.pets[0]!.moves).toContain(pick[0])
    expect(readPick(JSON.parse(JSON.stringify(team[0])))).toEqual(team[0])
    const gyms = readGyms({ badges: [], run: { gymId: 'gym.yard', team, turns: [] } })
    expect(gyms.run?.team[0]?.moves).toEqual(pick)
  })
})
