import { describe, expect, it } from 'vitest'
import { BANKABLE } from './bank'
import { GYMS, NO_GYMS, enterGym, gymOpen, openRunAt, leaderPets, readGyms, replayGym, takeGymTurn, type Gyms } from './gyms'
import { petKind } from './pets'

const team = [{ id: 'pet.crab', level: 12 }, { id: 'pet.dog', level: 12 }, { id: 'pet.pigeon', level: 12 }]

describe('gym leaders', () => {
  it('are known pets, at rising levels, with unique ids', () => {
    expect(new Set(GYMS.map((g) => g.id)).size).toBe(GYMS.length)
    for (const g of GYMS) for (const id of g.team) expect(petKind(id)).toBeTruthy()
    for (let i = 1; i < GYMS.length; i++) expect(GYMS[i]!.level).toBeGreaterThan(GYMS[i - 1]!.level)
    expect(leaderPets(GYMS[0]!)!.every((p) => p.level === 5)).toBe(true)
  })

  it('open one after another', () => {
    expect(gymOpen(NO_GYMS, GYMS[0]!.id)).toBe(true)
    expect(gymOpen(NO_GYMS, GYMS[1]!.id)).toBe(false)
    expect(enterGym(NO_GYMS, GYMS[1]!.id, team).problem).toMatch(/before it/)
    expect(gymOpen({ badges: { [GYMS[0]!.id]: 1 }, run: null }, GYMS[1]!.id)).toBe(true)
  })

  it('earns the badge for a win, and ends the run either way', () => {
    const bank: Record<string, number> = Object.fromEntries(BANKABLE.map((id) => [id, 3]))
    let gyms: Gyms = enterGym(NO_GYMS, GYMS[0]!.id, team).gyms
    let result: string | null = null
    for (let i = 0; i < 60 && gyms.run; i++) {
      const moves = replayGym(gyms.run)!.bout
      const pet = moves.a.pets[moves.a.active]!
      const move = pet.moves.find((id) => id !== 'push-on' && takeGymTurn(gyms, { kind: 'move', moveId: id }, bank, 7).problem === null)
      const r = takeGymTurn(gyms, move ? { kind: 'move', moveId: move } : { kind: 'rest' }, bank, 7)
      gyms = r.gyms
      result = r.result
    }
    expect(result).toBe('won')
    expect(gyms.badges[GYMS[0]!.id]).toBe(7)
    expect(gyms.run).toBeNull()
    expect(readGyms(JSON.parse(JSON.stringify(gyms)))).toEqual(gyms)
  })

  it('reads back only what it knows', () => {
    const run = enterGym(NO_GYMS, GYMS[0]!.id, team).gyms.run
    expect(readGyms({ badges: { 'gym.nope': 1, [GYMS[0]!.id]: 'x' }, run })).toEqual({ badges: {}, run })
    expect(readGyms(null)).toBe(NO_GYMS)
  })

  it('ends a run half fought under older rules cleanly when read, badges kept (Mac test, 25 Dec 2026)', () => {
    const run = enterGym(NO_GYMS, GYMS[0]!.id, team).gyms.run!
    const { rules: _r, ...old } = { ...run, turns: [{ kind: 'rest' }] }
    expect(readGyms({ badges: { [GYMS[0]!.id]: 5 }, run: old })).toEqual({ badges: { [GYMS[0]!.id]: 5 }, run: null })
    expect(readGyms({ badges: {}, run: { ...old, rules: 4 } }).run).toBeNull()
    // one just walked into, with no turns yet, plays on
    const { rules: _q, ...fresh } = run
    expect(readGyms({ badges: {}, run: fresh }).run?.gymId).toBe(GYMS[0]!.id)
    expect(readGyms({ badges: {}, run: { ...run, turns: [{ kind: 'rest' }] } }).run?.turns).toHaveLength(1)
  })

  it('lets a rematch left open at a beaten gym go when the rider walks into the next one (the players’ test)', () => {
    const [nell, rook, mags] = [GYMS[0]!.id, GYMS[1]!.id, GYMS[2]!.id]
    // Nell beaten, a rematch started and left with Run, then a word with Rook
    const beaten: Gyms = { badges: { [nell]: 1 }, run: null }
    const rematch = enterGym(beaten, nell, team).gyms
    expect(openRunAt(rematch, nell)).toBe('here')
    expect(openRunAt(rematch, rook)).toBeNull()
    const atRook = enterGym(rematch, rook, team)
    expect(atRook.problem).toBeNull()
    expect(atRook.gyms.run?.gymId).toBe(rook)
    expect(atRook.gyms.badges).toEqual({ [nell]: 1 })
    // a first try under way at Rook's is another thing: Mags names it, it's not dropped
    expect(openRunAt(atRook.gyms, mags)).toBe('elsewhere')
    expect(openRunAt(NO_GYMS, nell)).toBeNull()
  })
})
