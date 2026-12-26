import { describe, expect, it } from 'vitest'
import { activePet } from './bout'
import { BATTLE_RULES, boutView, oldRulesBout, MAX_ROUNDS, onPoints, readBoutRows, playTurns, readTurn, replay, startMatch, teamProblem, turnProblem, type MatchSetup, type Turn } from './match'
import { movesForType, PET_KINDS, petDef } from './pets'

const setup: MatchSetup = {
  a: [{ id: 'pet.dragon', level: 30 }, { id: 'pet.ufo', level: 30 }, { id: 'pet.dog', level: 30 }],
  b: [{ id: 'pet.ghost', level: 30 }, { id: 'pet.crab', level: 30 }, { id: 'pet.goose', level: 30 }],
  ranked: false,
}
const rest: Turn = { kind: 'rest' }
const push: Turn = { kind: 'move', moveId: 'push-on' }

describe('pets that fight', () => {
  it('knows the Locker’s pets, each with its type’s moves and power skill', () => {
    expect(PET_KINDS).toHaveLength(14)
    expect(petDef('pet.dragon', 10)?.moves).toEqual(movesForType('climb'))
    expect(petDef('pet.nope', 10)).toBeNull()
  })
})

describe('head-to-head bouts', () => {
  it('checks a team', () => {
    expect(teamProblem(setup.a)).toBeNull()
    expect(teamProblem(setup.a.slice(0, 2))).toMatch(/three/)
    expect(teamProblem([...setup.a.slice(0, 2), { id: 'pet.future', level: 1 }])).toMatch(/newer/)
  })
  it('replays the same bout from the same turns, every time', () => {
    const turns: [Turn, Turn][] = Array.from({ length: 30 }, (_, i) => [i % 3 ? push : rest, i % 2 ? push : { kind: 'move', moveId: 'steady-drip' }])
    const one = replay(setup, turns)
    const two = replay(setup, turns)
    expect(two.bout).toEqual(one.bout)
    expect(two.logs).toEqual(one.logs)
  })
  it('levels everyone to 50 in a ranked bout', () => {
    const b = startMatch({ ...setup, ranked: true })
    expect(b.a.pets.every((p) => p.level === 50) && b.b.pets.every((p) => p.level === 50)).toBe(true)
  })
  it('says why a turn cannot be taken, and plays one that cannot as a rest', () => {
    const b = startMatch(setup)
    expect(turnProblem(b, 'a', { kind: 'move', moveId: 'snap' })).toMatch(/know/)
    expect(turnProblem(b, 'a', { kind: 'move', moveId: 'root' }, {})).toMatch(/charge/)
    expect(turnProblem(b, 'a', { kind: 'move', moveId: 'root' }, { root: 1 })).toBeNull()
    expect(turnProblem(b, 'a', push, {})).toBeNull()
    expect(turnProblem(b, 'a', { kind: 'swap', to: 0 })).toMatch(/Already/)
    const bad = playTurns(b, { kind: 'move', moveId: 'snap' }, rest)
    expect(bad.log.some((e) => e.k === 'move')).toBe(false)
  })
  it('swaps a pet in, which rests that round', () => {
    const r = playTurns(startMatch(setup), { kind: 'swap', to: 2 }, rest)
    expect(activePet(r.bout.a).id).toBe('pet.dog')
    expect(r.log.some((e) => e.k === 'move' && e.side === 'a')).toBe(false)
  })
  it('ends on points after the last round', () => {
    const r = replay(setup, Array.from({ length: MAX_ROUNDS + 5 }, () => [rest, rest] as const))
    expect(r.logs).toHaveLength(MAX_ROUNDS)
    expect(r.bout.winner).toBe(onPoints(r.bout))
  })
  it('reads turns back, and nothing else', () => {
    expect(readTurn({ kind: 'move', moveId: 'root' })).toEqual({ kind: 'move', moveId: 'root' })
    expect(readTurn({ kind: 'swap', to: 1 })).toEqual({ kind: 'swap', to: 1 })
    expect(readTurn({ kind: 'swap', to: 'x' })).toBeNull()
    expect(readTurn('rest')).toBeNull()
  })
})

describe('bouts as the database lists them', () => {
  const row = {
    id: 'x', a: 'me', b: 'sam', a_team: setup.a, b_team: setup.b, ranked: false, turn_s: 60, rules: BATTLE_RULES, status: 'on', round: 2,
    due_at: '2026-12-18T22:00:00Z', winner: null, ended: null, rounds: [[{ kind: 'rest' }, { kind: 'move', moveId: 'push-on' }]], mine: null, theirs_in: true,
  }
  it('reads rows, leaving out one it cannot', () => {
    const rows = readBoutRows([row, { id: 1 }])
    expect(rows).toHaveLength(1)
    expect(rows[0]?.turnS).toBe(60)
    expect(readBoutRows([{ ...row, turn_s: 5 }])[0]?.turnS).toBe(86400)
    expect(rows[0]?.rounds).toEqual([[{ kind: 'rest' }, { kind: 'move', moveId: 'push-on' }]])
  })
  it('says whose turn it is', () => {
    const [r] = readBoutRows([row])
    expect(boutView(r!, 'me')?.next).toBe('go')
    expect(boutView({ ...r!, mine: { kind: 'rest' } }, 'me')?.next).toBe('wait')
    expect(boutView({ ...r!, status: 'asked', bTeam: null }, 'sam')?.next).toBe('answer')
    expect(boutView(r!, 'stranger')).toBeNull()
    expect(boutView(r!, 'me')?.bout?.round).toBe(2)
  })
  it('leaves a bout alone when the other app plays by other rules, or has a pet this one doesn’t know', () => {
    const [r] = readBoutRows([row])
    expect(boutView({ ...r!, rules: 99 }, 'me')?.next).toBe('update')
    expect(boutView({ ...r!, aTeam: [{ id: 'pet.unknown', level: 1 }, ...r!.aTeam.slice(1)] }, 'me')?.next).toBe('update')
  })
  it('closes a bout asked under rules too old to play out, for both, with no result', () => {
    const [r] = readBoutRows([{ ...row, rules: 4 }])
    expect(oldRulesBout(r!)).toBe(true)
    expect(boutView(r!, 'me')?.next).toBe('done')
    expect(boutView(r!, 'sam')?.next).toBe('done')
    expect(oldRulesBout({ ...r!, status: 'over' })).toBe(false)
    expect(oldRulesBout({ ...r!, rules: BATTLE_RULES })).toBe(false)
  })
  it('reads the clock against the database’s, so a phone with the wrong time still has the right time left', () => {
    const [r] = readBoutRows([{ ...row, now_at: '2026-12-18T21:59:30Z' }], 1_000_000)
    expect(r!.dueAt).toBe(1_030_000)
  })
})

describe('the multiplayer playtest’s bouts', () => {
  const a = [{ id: 'pet.dog', level: 10 }, { id: 'pet.goose', level: 20 }, { id: 'pet.dragon', level: 30 }]
  const b = [{ id: 'pet.crab', level: 40 }, { id: 'pet.goose', level: 50 }, { id: 'pet.dog', level: 60 }]
  it('fights one Hoggeymon each in a short bout, the first of each team', () => {
    const m = startMatch({ a, b, ranked: false, size: 1 })
    expect(m.a.pets.map((p) => p.id)).toEqual(['pet.dog'])
    expect(m.b.pets.map((p) => p.id)).toEqual(['pet.crab'])
  })
  it('puts every Hoggeymon at the middle of both teams’ levels in an even bout', async () => {
    const { evenLevel } = await import('./match')
    expect(evenLevel(a, b)).toBe(35)
    const m = startMatch({ a, b, ranked: false, even: true })
    expect([...m.a.pets, ...m.b.pets].every((p) => p.level === 35)).toBe(true)
  })
  it('reads a missed turn and tells it in the log, playing it as a rest', () => {
    expect(readTurn({ kind: 'rest', missed: true })).toEqual({ kind: 'rest', missed: true })
    const setup: MatchSetup = { a, b, ranked: false }
    const plain = replay(setup, [[{ kind: 'rest' }, { kind: 'rest' }]])
    const missed = replay(setup, [[{ kind: 'rest' }, { kind: 'rest', missed: true }]])
    expect(missed.logs[0]).toEqual([{ k: 'missed', side: 'b' }, ...plain.logs[0]!])
    expect(missed.bout).toEqual(plain.bout)
  })
  it('reads the new columns, and an older database’s rows as before', () => {
    const base = { id: 'x', a: 'me', b: 'jo', a_team: a, b_team: b, status: 'on' }
    const [old] = readBoutRows([base])
    expect([old!.aIn, old!.bIn, old!.size, old!.even, old!.swing]).toEqual([true, true, 3, false, null])
    const [now] = readBoutRows([{ ...base, a_in: false, b_missed: 1, size: 1, even: true, swing: 16 }])
    expect([now!.aIn, now!.missed.b, now!.size, now!.even, now!.swing]).toEqual([false, 1, 1, true, 16])
  })
})
