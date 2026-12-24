import { describe, expect, it } from 'vitest'
import { CHECKED_FEATS, featsOfHistory, featsOfRide, sightingChance, type Clock, type FeatRide } from './feats'
import { encounterFor } from './catching'
import { FEAT_PETS } from './dex/text-feats'
import { ALL_KINDS, FEAT_KINDS, petKind } from './pets'

const at = (y: number, mo: number, d: number, h: number): Clock => ({ y, mo, d, h, dow: new Date(Date.UTC(y, mo - 1, d)).getUTCDay() })

function ride(over: Partial<FeatRide> = {}): FeatRide {
  return {
    id: 'r1',
    startedAt: Date.UTC(2026, 5, 3, 9),
    movingS: 3600,
    elapsedS: 3700,
    distanceM: 30_000,
    elevationGainM: 200,
    avgPower: 180,
    maxPower: 600,
    np: 200,
    intensityFactor: 0.7,
    tss: 55,
    avgCadence: 85,
    avgSpeed: 8,
    maxSpeed: 12,
    powerZonesS: [600, 2000, 800, 200, 0, 0, 0],
    mmp: [
      { durationS: 5, watts: 600 },
      { durationS: 60, watts: 400 },
    ],
    weightKg: 75,
    kind: 'free',
    workout: false,
    ftpRaised: false,
    notes: '',
    start: at(2026, 6, 3, 9),
    end: at(2026, 6, 3, 10),
    ...over,
  }
}

describe('feat pets', () => {
  it('are pets that fight, kept off the minutes ladder', () => {
    expect(FEAT_KINDS).toHaveLength(FEAT_PETS.length)
    FEAT_KINDS.forEach((k) => expect(petKind(k.id)).toBe(k))
    const ladder = new Set(ALL_KINDS.map((k) => k.id))
    FEAT_KINDS.forEach((k) => expect(ladder.has(k.id)).toBe(false))
    CHECKED_FEATS.forEach((id) => expect(FEAT_PETS.some((p) => p.id === id)).toBe(true))
  })

  it('unlock from what a ride did', () => {
    expect(featsOfRide(ride({ start: at(2026, 12, 25, 9) }), [], new Set())).toContain('pet.festivefir')
    expect(featsOfRide(ride({ start: at(2026, 6, 3, 23) }), [], new Set())).toContain('pet.moonmoth')
    expect(featsOfRide(ride({ maxPower: 1100 }), [], new Set())).toContain('pet.jetjerboa')
    expect(featsOfRide(ride({ notes: 'Stopped for coffee' }), [], new Set())).toContain('pet.espressoeel')
    expect(featsOfRide(ride({ distanceM: 42_010 }), [], new Set())).toContain('pet.toastertoucan')
    expect(featsOfRide(ride({ distanceM: 12_210 }), [], new Set())).toContain('pet.palindromepig')
    expect(featsOfRide(ride(), [], new Set())).toEqual([])
  })

  it('needs the rides before it for a best, and never unlocks one twice', () => {
    const before = [ride({ id: 'a', startedAt: 1 })]
    const better = ride({ mmp: [{ durationS: 5, watts: 700 }] })
    expect(featsOfRide(better, [], new Set())).not.toContain('pet.peakpowerpika')
    expect(featsOfRide(better, before, new Set())).toContain('pet.peakpowerpika')
    expect(featsOfRide(better, before, new Set(['pet.peakpowerpika']))).not.toContain('pet.peakpowerpika')
  })

  it('reads a whole history, in order', () => {
    const rides = Array.from({ length: 10 }, (_, i) => ride({ id: `m${i}`, startedAt: i, start: at(2026, 4, i + 1, 7) }))
    const got = featsOfHistory(rides)
    expect(got).toContain('pet.springlamb')
    expect(got).toContain('pet.porridgepug')
  })

  it('turns up on a real ride at its rarity once unlocked', () => {
    expect(sightingChance('pet.festivefir', 0)).toBe(0)
    expect(sightingChance('pet.moonmoth', 600)).toBeGreaterThan(sightingChance('pet.meteorite', 600))
    let met = 0
    for (let i = 0; i < 300; i++) {
      const e = encounterFor({ id: `ride${i}`, km: 40, endedAt: 0, real: true, movingMin: 90 }, 0, new Set(), [], [], ['pet.moonmoth'])
      if (e?.kind === 'pet.moonmoth') met++
    }
    // about 1 − e^(−90/60), 78 %, of rides
    expect(met).toBeGreaterThan(190)
    expect(met).toBeLessThan(270)
  })
})
