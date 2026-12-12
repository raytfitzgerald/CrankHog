import { describe, expect, it } from 'vitest'
import { anyOwn, draftFor, effortFor, inputOk, inputsKey, NO_INPUTS, withEquipment, withRaceDay } from './inputs'
import type { RiderModel } from './predict'

const rider: RiderModel = { ftpW: 264, weightKg: 88.45, bikeKg: 8.5, cda: 0.35 }

describe('the rider’s own numbers', () => {
  it('leave the model’s alone until they set them', () => {
    expect(withEquipment(rider, NO_INPUTS)).toEqual(rider)
    expect(withRaceDay(rider, NO_INPUTS)).toEqual(rider)
    expect(effortFor('tri-70.3', NO_INPUTS, { factor: 0.97 })).toEqual({ factor: 0.97 })
    expect(inputsKey(NO_INPUTS)).toBe('')
    expect(anyOwn(NO_INPUTS)).toBe(false)
  })

  it('give the bike, drag and tyres to every race, and the FTP and weight only to the coming one', () => {
    const own = { ...NO_INPUTS, ftpW: 285, weightKg: 86, bikeKg: 9.2, cda: 0.3, crr: 0.0035 }
    expect(withEquipment(rider, own)).toEqual({ ...rider, bikeKg: 9.2, raceCda: 0.3, crr: 0.0035 })
    expect(withRaceDay(rider, own)).toEqual({ ...rider, ftpW: 285, weightKg: 86 })
  })

  it('ride a kind of race at the effort set for it, else at the races of that kind, else as the other races say', () => {
    const tuning = { factor: 0.97, byKind: { 'tri-70.3': { share: 0.66, weight: 1.6 } } }
    const own = { ...NO_INPUTS, effortPct: { 'tri-70.3': 72 } }
    expect(effortFor('tri-70.3', own, tuning)).toEqual({ share: 0.72 })
    expect(effortFor('tri-70.3', NO_INPUTS, tuning)).toEqual({ races: 0.66, weight: 1.6 })
    expect(effortFor('tri-full', own, tuning)).toEqual({ factor: 0.97 })
    // an effort out of bounds (an older or broken value) is the model's
    expect(effortFor('tri-full', { ...NO_INPUTS, effortPct: { 'tri-full': 300 } }, { factor: 1 })).toEqual({ factor: 1 })
  })

  it('draft only as much as the rider says, the race’s own otherwise', () => {
    expect(draftFor(NO_INPUTS)).toBeUndefined()
    expect(draftFor({ ...NO_INPUTS, draftPct: 30 })).toBe(0.3)
    expect(draftFor({ ...NO_INPUTS, draftPct: 0 })).toBe(0)
    expect(draftFor({ ...NO_INPUTS, draftPct: 90 })).toBeUndefined()
    expect(inputsKey({ ...NO_INPUTS, draftPct: 30 })).toBe('draftPct=30')
  })

  it('fingerprint leaving the race pace default, a knob turned, or one race picked', () => {
    expect(NO_INPUTS.basis).toBe('pace')
    expect(inputsKey({ ...NO_INPUTS, basis: 'model' })).toBe('basis=model')
    expect(inputsKey({ ...NO_INPUTS, pacePct: 1.5 })).toBe('pace=1.5')
    expect(inputsKey({ ...NO_INPUTS, paceFrom: 'icu-i9' })).toBe('paceFrom=icu-i9')
    // the model ignores the pace knobs
    expect(inputsKey({ ...NO_INPUTS, basis: 'model', pacePct: 2, paceFrom: 'x' })).toBe('basis=model')
  })

  it('fingerprint the pacing and what was said about rides, but not a ride said nothing about', () => {
    expect(inputsKey({ ...NO_INPUTS, pacing: 'even' })).toBe('pacing=even')
    expect(inputsKey({ ...NO_INPUTS, rides: { b: { hardness: 'hard' }, a: { off: true }, c: {} } })).toBe('rides=a:off,b:hard')
  })

  it('fingerprint what was set, the same whatever order it was set in', () => {
    const a = inputsKey({ ...NO_INPUTS, ftpW: 285, effortPct: { 'tri-full': 60, 'tri-70.3': 70 } })
    const b = inputsKey({ ...NO_INPUTS, effortPct: { 'tri-70.3': 70, 'tri-full': 60 }, ftpW: 285 })
    expect(a).toBe(b)
    expect(a).toBe('ftpW=285;effort.tri-70.3=70;effort.tri-full=60')
    expect(inputsKey({ ...NO_INPUTS, coachMoves: false })).toBe('coach=off')
  })

  it('hold each number to what makes sense', () => {
    expect(inputOk('ftpW', 285)).toBe(true)
    expect(inputOk('ftpW', 20)).toBe(false)
    expect(inputOk('cda', 0.25)).toBe(true)
    expect(inputOk('crr', 0.05)).toBe(false)
    expect(inputOk('effortPct', Number.NaN)).toBe(false)
  })
})
