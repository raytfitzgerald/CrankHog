import { describe, expect, it } from 'vitest'
import { bandAt, EASY_SHARE, effortPct, fitsClock, livePhase, liveTarget, openedIn, rideMove, secondsUnder, LIVE_EASY_S, LIVE_LEAD_S, LIVE_PICK_S } from './live'
import { LIVE_TURN_S, playTurns, readTurn, replay, startMatch, TURN_CLOCKS } from './match'
import { askSeconds, CORE_MOVES, moveById } from './moves'

const snap = moveById('snap')!
const ftp = 250

describe('a live round', () => {
  it('goes easy, pick, ride, done', () => {
    expect(livePhase(5, false, null, null)).toEqual({ k: 'easy', left: LIVE_EASY_S - 5 })
    expect(livePhase(LIVE_EASY_S + 2, false, null, null)).toEqual({ k: 'pick', left: LIVE_PICK_S - 2 })
    expect(livePhase(LIVE_EASY_S + LIVE_PICK_S + 1, false, null, null)).toEqual({ k: 'done' })
    expect(livePhase(3, true, snap, 2)).toEqual({ k: 'ready', left: LIVE_LEAD_S - 1 })
    expect(livePhase(3 + LIVE_LEAD_S, true, snap, 2)).toMatchObject({ k: 'ride', t: 1 })
    expect(livePhase(2 + LIVE_LEAD_S + askSeconds(snap), true, snap, 2)).toEqual({ k: 'done' })
  })
  it('fits every move in a live turn, with the easy spell and the pick', () => {
    for (const m of CORE_MOVES) expect(LIVE_EASY_S + LIVE_PICK_S + LIVE_LEAD_S + askSeconds(m)).toBeLessThan(LIVE_TURN_S - 15)
    expect(TURN_CLOCKS.live).toBe(LIVE_TURN_S)
  })
  it('gives a round opened late less easy, never less time to pick, and only moves that still fit', () => {
    expect(openedIn(true, 100)).toBe(0)
    expect(openedIn(false, -2)).toBe(0)
    expect(openedIn(false, 12)).toBe(12)
    expect(openedIn(false, 150)).toBe(LIVE_EASY_S)
    expect(fitsClock(snap, 60)).toBe(true)
    expect(fitsClock(moveById('threshold-blast')!, 60)).toBe(false)
  })
  it('has the trainer hold the band, easy between moves, and a slope for a sprint', () => {
    const easy = { k: 'erg', watts: Math.round(ftp * EASY_SHARE) }
    expect(liveTarget({ k: 'pick', left: 5 }, null, ftp)).toEqual(easy)
    const drip = moveById('steady-drip')!
    expect(liveTarget({ k: 'ready', left: 2 }, drip, ftp)).toEqual({ k: 'erg', watts: Math.round((88.5 * ftp) / 100) })
    const sprint = liveTarget({ k: 'ride', t: 0, left: 8 }, snap, ftp)
    expect(sprint).toMatchObject({ k: 'slope', part: 0 })
    expect(sprint.watts).toBeGreaterThan((snap.ask[0]!.lo * ftp) / 100)
    expect(liveTarget({ k: 'ride', t: 0, left: 8 }, snap, ftp, false).k).toBe('erg')
    // a rest inside an ask is ridden easy
    expect(liveTarget({ k: 'ride', t: 12, left: 30 }, moveById('spin-up')!, ftp)).toEqual(easy)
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
      clean: 1,
      under: 9,
      overcooked: true,
    })
    expect(readTurn({ kind: 'move', moveId: 'snap' })).toEqual({ kind: 'move', moveId: 'snap' })
  })
  it('hits harder ridden clean than ridden badly, and the floor drains the pet', () => {
    const b0 = startMatch(setup)
    const moveId = b0.a.pets[0]!.moves.find((id) => !moveById(id)!.free && moveById(id)!.power > 0)!
    const clean = playTurns(b0, { kind: 'move', moveId, clean: 1 }, { kind: 'rest' }).bout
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

describe('effort for the other rider', () => {
  it('is the share of what’s asked, held to 0–250, and unknown without a reading', () => {
    expect(effortPct(300, 300)).toBe(100)
    expect(effortPct(150, 300)).toBe(50)
    expect(effortPct(2000, 300)).toBe(250)
    expect(effortPct(0, 300)).toBe(0)
    expect(effortPct(null, 300)).toBeNull()
    expect(effortPct(200, 0)).toBeNull()
  })
})
