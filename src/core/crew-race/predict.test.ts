import { describe, expect, it } from 'vitest'
import { syntheticRoute } from '../routes/synthetic'
import { coursePieces, gradeFactor, powerForDuration, predictionSpread, predictSplit, raceBike, raceIntensity, type RiderModel } from './predict'

const rider: RiderModel = { ftpW: 250, weightKg: 75, bikeKg: 8.5, cda: 0.35 }
const flat = (km: number) => syntheticRoute({ segments: [{ kind: 'flat', lengthM: km * 1000 }], spacingM: 25 }).profile
const hilly = syntheticRoute({
  segments: [
    { kind: 'flat', lengthM: 10_000 },
    { kind: 'climb', lengthM: 8_000, gradePct: 6 },
    { kind: 'climb', lengthM: 8_000, gradePct: -6 },
    { kind: 'flat', lengthM: 10_000 },
  ],
  spacingM: 25,
}).profile

describe('predictSplit', () => {
  it('rides a flat 40 km time trial on aero bars in about an hour at 250 W', () => {
    const p = predictSplit(flat(40), rider, { kind: 'time-trial', bunch: false, tempC: 20 })!
    expect(p.seconds / 60).toBeGreaterThan(55)
    expect(p.seconds / 60).toBeLessThan(68)
    expect(p.intensity).toBeGreaterThan(0.95)
  })

  it('rides a full distance triathlon bike well under threshold, in five to six hours', () => {
    const p = predictSplit(flat(180), rider, { kind: 'tri-full', bunch: false, tempC: 28 })!
    expect(p.intensity).toBeGreaterThanOrEqual(0.62)
    expect(p.intensity).toBeLessThanOrEqual(0.8)
    expect(p.seconds / 3600).toBeGreaterThan(4.5)
    expect(p.seconds / 3600).toBeLessThan(6.2)
  })

  it('makes more FTP faster and more weight slower on a climb', () => {
    const base = predictSplit(hilly, rider, { kind: 'road', bunch: false, tempC: null })!
    expect(predictSplit(hilly, { ...rider, ftpW: 300 }, { kind: 'road', bunch: false, tempC: null })!.seconds).toBeLessThan(base.seconds)
    expect(predictSplit(hilly, { ...rider, weightKg: 90 }, { kind: 'road', bunch: false, tempC: null })!.seconds).toBeGreaterThan(base.seconds)
  })

  it('goes faster in a bunch than alone', () => {
    const alone = predictSplit(flat(100), rider, { kind: 'road', bunch: false, tempC: null })!
    const bunch = predictSplit(flat(100), rider, { kind: 'road', bunch: true, tempC: null })!
    expect(bunch.seconds).toBeLessThan(alone.seconds)
  })

  it('paces harder uphill than on the flat, and eases down the descents', () => {
    const p = predictSplit(hilly, rider, { kind: 'gran-fondo', bunch: false, tempC: null })!
    expect(p.pacing.upW!).toBeGreaterThan(p.pacing.flatW!)
    expect(p.pacing.flatW!).toBeGreaterThan(p.pacing.downW!)
  })

  it('needs a course and a rider', () => {
    expect(predictSplit([], rider, { kind: 'road', bunch: false, tempC: null })).toBeNull()
    expect(predictSplit(flat(40), { ...rider, ftpW: 0 }, { kind: 'road', bunch: false, tempC: null })).toBeNull()
  })
})

describe('the parts', () => {
  it('cuts the course into pieces of about 100 m that add up to it', () => {
    const pieces = coursePieces(flat(5))
    expect(pieces.reduce((s, p) => s + p.lengthM, 0)).toBeCloseTo(5000, -1)
    expect(Math.max(...pieces.map((p) => p.lengthM))).toBeLessThan(150)
  })

  it('holds FTP for an hour, more for less and less for longer', () => {
    expect(powerForDuration(250, 3600)).toBeCloseTo(250)
    expect(powerForDuration(250, 1200)).toBeGreaterThan(250)
    expect(powerForDuration(250, 4 * 3600)).toBeLessThan(0.85 * 250)
  })

  it('rides a 70.3 harder than a full distance', () => {
    expect(raceIntensity('tri-70.3', 250, 2.6 * 3600)).toBeGreaterThan(raceIntensity('tri-full', 250, 5.3 * 3600))
  })

  it('shapes power by grade without a jump at -2 %', () => {
    expect(gradeFactor(-1.99)).toBeCloseTo(gradeFactor(-2.01), 1)
    expect(gradeFactor(8)).toBe(1.2)
    expect(gradeFactor(-12)).toBe(0.15)
  })

  it('is less sure the further off the race is, and within 3 % to 10 %', () => {
    const near = predictionSpread(10_000, { weeksOut: 1, ftpAgeWeeks: 2, kind: 'road', bunch: false })
    const far = predictionSpread(10_000, { weeksOut: 20, ftpAgeWeeks: 2, kind: 'road', bunch: false })
    expect(far).toBeGreaterThan(near)
    expect(predictionSpread(10_000, { weeksOut: 99, ftpAgeWeeks: 99, kind: 'road', bunch: true })).toBeLessThanOrEqual(1000)
    expect(near).toBeGreaterThanOrEqual(300)
  })
})

describe('aero bars', () => {
  it('bring a road CdA down smoothly, never below a good aero position', () => {
    const at = (cda: number) => raceBike({ ftpW: 250, weightKg: 75, bikeKg: 8.5, cda }, { kind: 'tri-70.3', bunch: false, tempC: null }, 0).cda
    expect(at(0.29)).toBeCloseTo(0.24)
    expect(at(0.3)).toBeCloseTo(0.24)
    expect(at(0.4)).toBeCloseTo(0.32)
    // already aero: left as it is
    expect(at(0.22)).toBeCloseTo(0.22)
    expect(raceBike({ ftpW: 250, weightKg: 75, bikeKg: 8.5, cda: 0.3 }, { kind: 'road', bunch: false, tempC: null }, 0).cda).toBeCloseTo(0.3)
  })
})
