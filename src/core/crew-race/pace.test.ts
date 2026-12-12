import { describe, expect, it } from 'vitest'
import { DEFAULT_BIKE } from '../physics/bike'
import { syntheticRoute } from '../routes/synthetic'
import { importFitActivity, type DecodedFit } from '../fit/import'
import { BIN_PCT, buildPaceCurve, isPaceProfile, matchesRace, movingTimeFromPace, paceAt, paceHash, predictFromPace, profileFromRecords, type PaceRecord } from './pace'

const bike = { ...DEFAULT_BIKE, riderKg: 80, bikeKg: 8.5, cda: 0.28, crr: 0.0045 }

/** A made-up race, one record a second: `legs` of a grade, a length and a steady speed. */
function ride(legs: { gradePct: number; lengthM: number; mps: number }[]): PaceRecord[] {
  const out: PaceRecord[] = [{ distance: 0, altitude: 100 }]
  let d = 0
  let h = 100
  for (const l of legs) {
    const n = Math.round(l.lengthM / l.mps)
    for (let i = 0; i < n; i++) {
      d += l.mps
      h += (l.mps * l.gradePct) / 100
      out.push({ distance: d, altitude: h })
    }
  }
  return out
}

const flatAndClimb = ride([
  { gradePct: 0, lengthM: 20_000, mps: 10 },
  { gradePct: 5, lengthM: 3000, mps: 5 },
  { gradePct: 0, lengthM: 10_000, mps: 10 },
])

describe('past race pace by grade', () => {
  it('sums each moving second into the bucket of its grade, measured over 150 m', () => {
    const p = profileFromRecords(flatAndClimb, 'intervals', 1)!
    expect(isPaceProfile(p)).toBe(true)
    expect(p.distanceM).toBeGreaterThan(32_000)
    const at = (g: number) => p.bins.filter(([k]) => Math.abs(k * BIN_PCT - g) < 0.6).reduce((t, [, s, m]) => [t[0]! + s, t[1]! + m], [0, 0])
    // flat road at 10 m/s, the climb at 5
    expect(at(0)[1]! / at(0)[0]!).toBeCloseTo(10, 0)
    expect(at(5)[1]! / at(5)[0]!).toBeCloseTo(5, 0)
  })

  it('reads the true speed from a device that records every few seconds (smart recording), through the FIT import', () => {
    for (const every of [1, 3, 8]) {
      const t0 = Date.UTC(2026, 11, 6, 16)
      const records = Array.from({ length: Math.floor(3000 / every) + 1 }, (_, i) => ({ timestamp: new Date(t0 + i * every * 1000), distance: i * every * 10, altitude: 50, speed: 10 }))
      const fit: DecodedFit = { records, sessions: [{ sport: 'cycling', start_time: new Date(t0) }] }
      const imported = importFitActivity(fit).records
      const p = profileFromRecords(imported, 'intervals', 1)!
      expect(p.distanceM / p.movingS).toBeCloseTo(10, 1)
    }
  })

  it('leaves out GPS jumps', () => {
    const jumpy = ride([{ gradePct: 0, lengthM: 20_000, mps: 10 }])
    jumpy[1000] = { ...jumpy[1000]!, distance: jumpy[1000]!.distance + 400 }
    for (let i = 1001; i < jumpy.length; i++) jumpy[i] = { ...jumpy[i]!, distance: jumpy[i]!.distance + 400 }
    const p = profileFromRecords(jumpy, 'fit', 1)!
    expect(p.distanceM / p.movingS).toBeCloseTo(10, 1)
  })

  it('keeps a summary only when it matches its race, and signs it by what’s in it', () => {
    const p = profileFromRecords(flatAndClimb, 'intervals', 1)!
    expect(matchesRace(p, { distanceM: p.distanceM * 1.05, movingS: p.movingS * 0.95 })).toBe(true)
    expect(matchesRace(p, { distanceM: p.distanceM * 1.3 })).toBe(false)
    expect(matchesRace(p, { distanceM: p.distanceM, movingS: p.movingS / 3 })).toBe(false)
    // read on two devices at different times: the same
    expect(paceHash(p)).toBe(paceHash(profileFromRecords(flatAndClimb, 'intervals', 999)!))
    expect(paceHash(p)).not.toBe(paceHash(profileFromRecords(ride([{ gradePct: 0, lengthM: 30_000, mps: 9 }]), 'intervals', 1)!))
  })

  it('leaves out stops, and says nothing for a ride with no heights or too short', () => {
    const stopped = [...flatAndClimb, ...Array.from({ length: 300 }, () => ({ ...flatAndClimb.at(-1)! }))]
    expect(profileFromRecords(stopped, 'fit', 1)!.movingS).toBe(profileFromRecords(flatAndClimb, 'fit', 1)!.movingS)
    expect(profileFromRecords(flatAndClimb.map((r) => ({ ...r, altitude: null })), 'fit', 1)).toBeNull()
    expect(profileFromRecords(flatAndClimb.slice(0, 200), 'fit', 1)).toBeNull()
  })

  it('takes the rider’s own pace where they rode, and says where it extrapolated', () => {
    const p = profileFromRecords(flatAndClimb, 'intervals', 1)!
    const curve = buildPaceCurve([{ id: 'a', profile: p, weight: 1 }], bike)!
    expect(1 / paceAt(curve, 0).paceSPerM).toBeCloseTo(10, 0)
    expect(paceAt(curve, 0).observed).toBe(true)
    expect(paceAt(curve, 5).observed).toBe(true)
    expect(1 / paceAt(curve, 5).paceSPerM).toBeCloseTo(5, 0)
    // steeper than they rode: extrapolated, and slower still
    const steep = paceAt(curve, 9)
    expect(steep.observed).toBe(false)
    expect(1 / steep.paceSPerM).toBeLessThan(5)
    expect(1 / steep.paceSPerM).toBeGreaterThan(2)
    // a descent they never rode: faster than the flat, coasting as the road's physics says (no braking cap from a
    // race with no real descents)
    expect(paceAt(curve, -5).observed).toBe(false)
    expect(1 / paceAt(curve, -5).paceSPerM).toBeGreaterThan(12)
    // a 20 % pitch is ridden as 20 %, not held to the curve's old end
    expect(paceAt(curve, 20).gradePct).toBe(20)
    expect(curve.observedFrom).toBeLessThanOrEqual(0)
    expect(curve.observedTo).toBeGreaterThanOrEqual(5)
  })

  it('rides a course like the race at the race’s own time, and a percent faster when asked', () => {
    const p = profileFromRecords(flatAndClimb, 'intervals', 1)!
    const curve = buildPaceCurve([{ id: 'a', profile: p, weight: 1 }], bike)!
    const course = syntheticRoute({ segments: [{ kind: 'flat', lengthM: 20_000 }, { kind: 'climb', lengthM: 3000, gradePct: 5 }, { kind: 'flat', lengthM: 10_000 }], spacingM: 25 }).profile
    const pred = predictFromPace(course, curve)!
    const moving = 2000 + 600 + 1000
    // no overhead on top: the race's own pace already has its turnarounds in it
    expect(Math.abs(pred.seconds / moving - 1)).toBeLessThan(0.03)
    expect(pred.coverage).toBeGreaterThan(0.95)
    expect(pred.pieces.every((x) => x.observed)).toBe(true)
    const quicker = predictFromPace(course, buildPaceCurve([{ id: 'a', profile: p, weight: 1 }], bike, { faster: 0.01 })!)!
    expect(quicker.seconds / pred.seconds).toBeCloseTo(1 / 1.01, 3)
    // its own grades at its own pace come back to its own moving time
    expect(Math.abs(movingTimeFromPace(p, curve) / p.movingS - 1)).toBeLessThan(0.03)
  })

  it('marks the stretches of a hillier course it had to extrapolate', () => {
    const p = profileFromRecords(flatAndClimb, 'intervals', 1)!
    const curve = buildPaceCurve([{ id: 'a', profile: p, weight: 1 }], bike)!
    const hilly = syntheticRoute({ segments: [{ kind: 'flat', lengthM: 10_000 }, { kind: 'climb', lengthM: 4000, gradePct: 9 }, { kind: 'flat', lengthM: 10_000 }], spacingM: 25 }).profile
    const pred = predictFromPace(hilly, curve)!
    expect(pred.coverage).toBeLessThan(0.9)
    expect(pred.pieces.some((x) => !x.observed)).toBe(true)
  })

  it('never takes a steeper descent than they rode faster than the fastest they went downhill (they brake)', () => {
    const rolling = profileFromRecords(ride([{ gradePct: 0, lengthM: 15_000, mps: 10 }, { gradePct: -4, lengthM: 3000, mps: 14 }, { gradePct: 0, lengthM: 15_000, mps: 10 }]), 'fit', 1)!
    const curve = buildPaceCurve([{ id: 'r', profile: rolling, weight: 1 }], bike)!
    expect(paceAt(curve, -4).observed).toBe(true)
    expect(paceAt(curve, -9).observed).toBe(false)
    expect(1 / paceAt(curve, -9).paceSPerM).toBeLessThanOrEqual(14.6)
    expect(1 / paceAt(curve, -9).paceSPerM).toBeGreaterThan(12)
  })

  it('weighs a race by its weight, and rides harder everywhere with a scale over 1', () => {
    const slow = profileFromRecords(ride([{ gradePct: 0, lengthM: 30_000, mps: 8 }]), 'fit', 1)!
    const fast = profileFromRecords(ride([{ gradePct: 0, lengthM: 30_000, mps: 12 }]), 'fit', 1)!
    const mostlyFast = buildPaceCurve([{ id: 's', profile: slow, weight: 0.2 }, { id: 'f', profile: fast, weight: 1 }], bike)!
    expect(1 / paceAt(mostlyFast, 0).paceSPerM).toBeGreaterThan(10)
    const plain = buildPaceCurve([{ id: 'f', profile: fast, weight: 1 }], bike)!
    const harder = buildPaceCurve([{ id: 'f', profile: fast, weight: 1 }], bike, { scale: 1.2 })!
    expect(1 / paceAt(harder, 0).paceSPerM).toBeGreaterThan(1 / paceAt(plain, 0).paceSPerM)
    expect(buildPaceCurve([], bike)).toBeNull()
  })

  it('scales the curve smoothly for another kind of race, keeping the rider’s braking', () => {
    const rolling = profileFromRecords(ride([{ gradePct: 0, lengthM: 15_000, mps: 10 }, { gradePct: -4, lengthM: 3000, mps: 14 }, { gradePct: 0, lengthM: 15_000, mps: 10 }]), 'fit', 1)!
    const easier = buildPaceCurve([{ id: 'r', profile: rolling, weight: 1 }], bike, { scale: 0.85 })!
    const speeds = easier.points.filter((p) => p.gradePct >= -10 && p.gradePct <= 0).map((p) => 1 / p.paceSPerM)
    // no jump anywhere down the descents: each grade within a little of the next
    for (let i = 1; i < speeds.length; i++) expect(Math.abs(speeds[i]! - speeds[i - 1]!)).toBeLessThan(1.2)
    expect(1 / paceAt(easier, 0).paceSPerM).toBeLessThan(10)
  })
})
