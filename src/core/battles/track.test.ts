import { describe, expect, it } from 'vitest'
import { bankRide, MAX_CHARGES } from './bank'
import type { Sample } from './clean'
import { MOVES } from './moves'
import { onTrack, repsFor, roomFor, trackLayout, trackProblem, trackSeconds, trackTimes, trackWorkout, TRACK_DEFAULTS, TRACK_MAX_MOVES } from './track'
import type { Segment } from '../workout/model'

const FTP = 250

/** The session ridden as ERG would ride it: each target reached over three seconds, sprints a tenth over their floor. */
function ride(segments: readonly Segment[]): Sample[] {
  const out: Sample[] = []
  let was = FTP * 0.45
  for (const s of segments) {
    if (s.kind === 'intervals') continue
    const rpm = s.cadence
      ? s.cadence.low !== undefined && s.cadence.high !== undefined
        ? (s.cadence.low + s.cadence.high) / 2
        : s.cadence.low !== undefined
          ? s.cadence.low + 5
          : s.cadence.high! - 5
      : 90
    for (let t = 0; t < s.durationS; t++) {
      let want: number
      if (s.kind === 'steady') want = s.power.value * FTP
      else if (s.kind === 'ramp') want = (s.from.value + ((s.to.value - s.from.value) * t) / s.durationS) * FTP
      else want = FTP * 2.4 // flat out
      const w = t < 3 ? was + ((want - was) * (t + 1)) / 3 : want
      out.push({ watts: Math.round(w), rpm, erg: s.kind !== 'maxeffort' })
    }
    const last = out.at(-1)?.watts
    if (typeof last === 'number') was = last
  }
  return out
}

describe('the training track', () => {
  const trackable = MOVES.filter(onTrack)

  it('banks every move it sets, a rep for each charge with room, when it is ridden as set', () => {
    // a spread of moves: short and long, sprints and steady, with cadence asks, a few at a time
    const step = Math.max(1, Math.floor(trackable.length / 60))
    for (let i = 0; i + 3 <= trackable.length; i += step * 3) {
      const ids = trackable.slice(i, i + 3).map((m) => m.id)
      const bank = { [ids[0]!]: 1 }
      const w = trackWorkout(ids, bank)!
      expect(w).toBeTruthy()
      const { banked } = bankRide(bank, ride(w.segments), FTP, ids)
      for (const id of ids) expect(banked.filter((b) => b.moveId === id).length, id).toBe(repsFor(bank, id))
    }
  })

  it('gives a full move one rep, and a move with room as many reps as it has room', () => {
    const id = trackable[0]!.id
    expect(repsFor({}, id)).toBe(MAX_CHARGES)
    expect(repsFor({ [id]: MAX_CHARGES }, id)).toBe(1)
  })

  it('refuses no moves, too many, twice the same and moves with nothing to ride', () => {
    const ids = trackable.map((m) => m.id)
    expect(trackProblem([])).toMatch(/Pick/)
    expect(trackProblem(ids.slice(0, TRACK_MAX_MOVES + 1))).toMatch(/Six/)
    expect(trackProblem([ids[0]!, ids[0]!])).toMatch(/twice/)
    expect(trackProblem(['push-on'])).toMatch(/can’t/)
    expect(trackWorkout([], {})).toBeNull()
    expect(trackSeconds(ids.slice(0, 2), {})).toBeGreaterThan(13 * 60)
  })
})

describe('reps the rider picks', () => {
  it('ride as many as asked, never past the charges a move has room for', () => {
    const id = MOVES.find((m) => onTrack(m))!.id
    const count = (bank: Record<string, number>, want: number) =>
      trackLayout([id], bank, { ...TRACK_DEFAULTS, reps: { [id]: want } })!.steps.filter((s) => s.kind === 'move' && s.part === 0).length
    expect(count({}, 1)).toBe(1)
    expect(count({}, 2)).toBe(2)
    expect(count({}, 9)).toBe(MAX_CHARGES)
    expect(count({ [id]: MAX_CHARGES - 1 }, 3)).toBe(1)
    expect(roomFor({ [id]: MAX_CHARGES }, id)).toBe(0)
  })
})

describe('the session times the rider sets', () => {
  it('uses the defaults until the rider sets a time', () => {
    expect(trackTimes(TRACK_DEFAULTS)).toEqual({ warmupS: 8 * 60, cooldownS: 5 * 60, restS: 2 * 60 })
  })
  it('keeps each time inside its range, on its steps', () => {
    expect(trackTimes({ ...TRACK_DEFAULTS, warmupS: 99 * 60, cooldownS: -5, restS: 10 })).toEqual({ warmupS: 20 * 60, cooldownS: 0, restS: 30 })
    expect(trackTimes({ ...TRACK_DEFAULTS, warmupS: 125 }).warmupS).toBe(120)
  })
  it('a switched-off warm-up or cool-down is no time at all', () => {
    expect(trackTimes({ ...TRACK_DEFAULTS, warmup: false, warmupS: 600, cooldown: false })).toMatchObject({ warmupS: 0, cooldownS: 0 })
  })
})
