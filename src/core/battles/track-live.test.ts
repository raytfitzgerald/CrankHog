import { describe, expect, it } from 'vitest'
import { moveById } from './moves'
import { trackLayout, trackWorkout } from './track'
import { chargesAfter, endTraining, repVerdict, startTraining, trainingMoves, trainingSecond, type Training } from './track-live'
import { MOVES } from './moves'
import { segmentDurationS } from '../workout/edit'

const ids = MOVES.filter((m) => !m.free && m.ask.length === 1 && m.ask[0]!.hi !== null && m.ask[0]!.s <= 60)
  .slice(0, 2)
  .map((m) => m.id)

function ride(t: Training, watts: (stepIndex: number) => number | null): Training {
  const layout = trackLayout(ids, {})!
  layout.segments.forEach((seg, i) => {
    for (let s = 0; s < segmentDurationS(seg); s++) t = trainingSecond(t, i, { watts: watts(i) })
  })
  return endTraining(t)
}

describe('the training track as it is ridden', () => {
  it('lays out one step a segment', () => {
    const l = trackLayout(ids, {})!
    expect(l.steps).toHaveLength(l.segments.length)
    expect(trackWorkout(ids, {})!.segments).toEqual(l.segments)
    expect(trainingMoves(l.steps)).toEqual(ids)
  })

  it('counts a rep held in its band, and a rep ridden short as missed', () => {
    const l = trackLayout(ids, {})!
    const inBand = (i: number) => {
      const s = l.steps[i]!
      if (s.kind !== 'move') return 100
      const p = moveById(s.moveId)!.ask[s.part]!
      return ((p.lo + (p.hi ?? p.lo + 10)) / 2) * 2 // ftp 200
    }
    const good = ride(startTraining(l.steps, 200), inBand)
    expect(good.held[ids[0]!]).toBe(3)
    expect(good.held[ids[1]!]).toBe(3)
    expect(chargesAfter({ [ids[0]!]: 2 }, good, ids[0]!)).toBe(3)
    const lazy = ride(startTraining(l.steps, 200), () => 40)
    expect(lazy.held[ids[0]!] ?? 0).toBe(0)
    expect(lazy.missed[ids[0]!]).toBe(3)
  })

  it('judges nothing without readings', () => {
    expect(repVerdict({ seen: 10, read: 2, inBand: 2 }).judged).toBe(false)
    expect(repVerdict({ seen: 10, read: 10, inBand: 10 }).banking).toBe(true)
  })
})

describe('track options', () => {
  it('leaves the warm-up and cool-down out when switched off, and spins easy for as long as asked', () => {
    const ids = ['root', 'dig-in']
    const all = trackLayout(ids, {})!
    const bare = trackLayout(ids, {}, { warmup: false, cooldown: false, restS: 60 })!
    expect(all.steps[0]!.kind).toBe('warmup')
    expect(all.steps.at(-1)!.kind).toBe('cooldown')
    expect(bare.steps.some((s) => s.kind === 'warmup' || s.kind === 'cooldown')).toBe(false)
    expect(bare.segments.length).toBe(all.segments.length - 2)
    const easy = bare.segments.filter((s, i) => bare.steps[i]!.kind === 'easy')
    expect(easy.every((s) => s.kind === 'steady' && s.durationS === 60)).toBe(true)
  })
})
