import { describe, expect, it } from 'vitest'
import { bandAt, liveDesired, livePhase, rideMove, secondsUnder, LIVE_EASY_S, LIVE_PICK_S, LIVE_SPRINT_LEVEL } from './live'
import { LIVE_TURN_S, playTurns, readTurn, replay, startMatch, TURN_CLOCKS } from './match'
import { askSeconds, MOVES, moveById, type Move } from './moves'

const snap = moveById('snap')!
const ftp = 250

describe('a live round', () => {
  it('goes easy, pick, ride, done', () => {
    expect(livePhase(5, false, null, null)).toEqual({ k: 'easy', left: LIVE_EASY_S - 5 })
    expect(livePhase(LIVE_EASY_S + 2, false, null, null)).toEqual({ k: 'pick', left: LIVE_PICK_S - 2 })
    expect(livePhase(LIVE_EASY_S + LIVE_PICK_S + 1, false, null, null)).toEqual({ k: 'done' })
    expect(livePhase(3, true, snap, 2)).toMatchObject({ k: 'ride', t: 1 })
    expect(livePhase(2 + askSeconds(snap), true, snap, 2)).toEqual({ k: 'done' })
  })
  it('fits every move in a live turn, with the easy spell and the pick', () => {
    for (const m of MOVES) expect(LIVE_EASY_S + LIVE_PICK_S + askSeconds(m)).toBeLessThan(LIVE_TURN_S - 15)
    expect(TURN_CLOCKS.live).toBe(LIVE_TURN_S)
  })
  it('judges the ride and counts the floor, but not missing readings or a heart rate near max', () => {
    const len = askSeconds(snap)
    const band = bandAt(snap, 0, ftp)!
    const good = Array.from({ length: len }, () => ({ watts: band.hi ?? band.lo + 20 }))
    expect(rideMove(snap, good, ftp)).toMatchObject({ judged: true, under: 0 })
    const slack = Array.from({ length: len }, (_, i) => ({ watts: i % 2 ? 50 : null, hr: 150 }))
    expect(secondsUnder(snap, slack, ftp, null)).toBe(Math.floor(len / 2))
    expect(secondsUnder(snap, slack, ftp, 155)).toBe(0)
  })
})

describe('turns ridden on the bike', () => {
  const setup = {
    a: [
      { id: 'pet.dog', level: 30 },
      { id: 'pet.crab', level: 30 },
      { id: 'pet.pigeon', level: 30 },
    ],
    b: [
      { id: 'pet.crab', level: 30 },
      { id: 'pet.dog', level: 30 },
      { id: 'pet.pigeon', level: 30 },
    ],
    ranked: false,
  }
  it('reads Clean and the floor from the turn, and keeps them in bounds', () => {
    expect(readTurn({ kind: 'move', moveId: 'snap', clean: 3, under: 9.7, overcooked: true })).toEqual({
      kind: 'move',
      moveId: 'snap',
      clean: 1.15,
      under: 9,
      overcooked: true,
    })
    expect(readTurn({ kind: 'move', moveId: 'snap' })).toEqual({ kind: 'move', moveId: 'snap' })
  })
  it('hits harder ridden clean than ridden badly, and the floor drains the pet', () => {
    const b0 = startMatch(setup)
    const moveId = b0.a.pets[0]!.moves.find((id) => !moveById(id)!.free && moveById(id)!.power > 0)!
    const clean = playTurns(b0, { kind: 'move', moveId, clean: 1.15 }, { kind: 'rest' }).bout
    const sloppy = playTurns(b0, { kind: 'move', moveId, clean: 0.5 }, { kind: 'rest' }).bout
    expect(clean.b.pets[0]!.legs).toBeLessThan(sloppy.b.pets[0]!.legs)
    const drained = playTurns(b0, { kind: 'move', moveId, under: 10 }, { kind: 'rest' }).bout
    expect(drained.a.pets[0]!.legs).toBeLessThan(b0.a.pets[0]!.legs)
  })
  it('replays an off-bike bout exactly as before', () => {
    const r = replay(setup, [[{ kind: 'rest' }, { kind: 'rest' }]])
    expect(r.bout.round).toBe(2)
  })
})

describe('what the trainer holds in a live bout', () => {
  const ftp = 250
  it('is easy outside a move and in its breathers', () => {
    expect(liveDesired({ k: 'pick', left: 5 }, null, ftp)).toEqual({ mode: 'erg', watts: 138 })
    expect(liveDesired({ k: 'easy', left: 5 }, null, ftp)).toEqual({ mode: 'erg', watts: 138 })
  })
  it('holds the middle of each band, and hands a sprint to a level', () => {
    const steady = {
      id: 't',
      name: 't',
      type: 'diesel',
      ask: [
        { s: 10, lo: 90, hi: 110, restS: 5 },
        { s: 5, lo: 200, hi: null },
      ],
    } as unknown as Move
    expect(liveDesired({ k: 'ride', t: 2, left: 18 }, steady, ftp)).toEqual({ mode: 'erg', watts: 250 })
    expect(liveDesired({ k: 'ride', t: 12, left: 8 }, steady, ftp)).toEqual({ mode: 'erg', watts: 138 })
    expect(liveDesired({ k: 'ride', t: 16, left: 4 }, steady, ftp)).toEqual({ mode: 'resistance', pct: LIVE_SPRINT_LEVEL })
  })
})
