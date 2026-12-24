import { describe, expect, it } from 'vitest'
import { CHECKED_FEATS, UNCHECKED_FEATS, featsOfCounts, featsOfHistory, featsOfRide, sightingChance, type Clock, type FeatRide } from './feats'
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
    ftpW: 250,
    climbs: [],
    exported: false,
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
    // every feat is either checked or says why it can't be yet
    FEAT_PETS.forEach((p) => expect(CHECKED_FEATS.has(p.id) !== p.id in UNCHECKED_FEATS).toBe(true))
  })

  it('unlock from what a ride did', () => {
    expect(featsOfRide(ride({ start: at(2026, 12, 25, 9) }), [], new Set())).toContain('pet.festivefir')
    expect(featsOfRide(ride({ start: at(2026, 6, 3, 23) }), [], new Set())).toContain('pet.moonmoth')
    expect(featsOfRide(ride({ maxPower: 1100 }), [], new Set())).toContain('pet.jetjerboa')
    expect(featsOfRide(ride({ notes: 'Stopped for coffee' }), [], new Set())).toContain('pet.espressoeel')
    expect(featsOfRide(ride({ distanceM: 42_010 }), [], new Set())).toContain('pet.toastertoucan')
    expect(featsOfRide(ride({ distanceM: 12_210 }), [], new Set())).toContain('pet.palindromepig')
    // an everyday hour unlocks nothing but whatever the Pixel Road's weather did on it
    const weather = new Set(['pet.drizzlenewt', 'pet.fogmoth', 'pet.snowangel', 'pet.gustgull', 'pet.rainbowcarp'])
    expect(featsOfRide(ride(), [], new Set()).filter((id) => !weather.has(id))).toEqual([])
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

  it("reads the ride's own seconds for the ones that need them", () => {
    const n = 4000
    const arr = (f: (i: number) => number) => Float64Array.from({ length: n }, (_, i) => f(i))
    const st = {
      ts: arr((i) => 1000 * (i + 1) + (i >= 2000 ? 400_000 : 0)),
      power: arr((i) => (i % 400 < 6 ? 500 : 180)),
      cadence: arr(() => 100),
      hr: arr(() => 140),
      distance: arr((i) => i * 8),
      altitude: arr((i) => 1900 + i * 0.1),
      grade: arr((i) => (i > 100 && i < 130 ? 16 : 2)),
    }
    const got = featsOfRide(ride({ movingS: n, stream: st }), [], new Set())
    expect(got).toEqual(
      expect.arrayContaining(['pet.gradientgnome', 'pet.summitpuffin', 'pet.rocketroo', 'pet.spareboxbat', 'pet.cosmiccyclops', 'pet.crestcrest']),
    )
    expect(featsOfRide(ride({ movingS: n }), [], new Set())).not.toContain('pet.gradientgnome')
  })

  it('reads kudos, duels and a week of good sleep from what the cloud and the watch know', () => {
    expect(featsOfCounts({ kudosGiven: 120, duelsWon: 2 }, new Set())).toEqual(['pet.kudoskangaroo'])
    const week = Array.from({ length: 7 }, (_, i) => ({ day: `2026-12-${String(10 + i).padStart(2, '0')}`, sleepS: 8 * 3600, sleepScore: 80 }))
    expect(featsOfCounts({ nights: [week] }, new Set())).toEqual(['pet.hrvhamster'])
    expect(featsOfCounts({ nights: [week.slice(0, 6)] }, new Set())).toEqual([])
    const race = (mine: number | null, other: number) => ({
      myBook: false,
      results: [
        { me: true, status: mine == null ? 'dnf' : 'finished', seconds: mine },
        { me: false, status: 'finished', seconds: other },
      ],
    })
    expect(featsOfCounts({ races: [race(3600, 4000)] }, new Set())).toEqual(['pet.podiumpeacock'])
    expect(featsOfCounts({ races: [race(4100, 4000)] }, new Set())).toEqual(['pet.beardedvulture'])
    expect(featsOfCounts({ races: [race(null, 4000)] }, new Set())).toEqual([])
    expect(featsOfCounts({ races: [{ myBook: true, results: [] }], postsByMe: 50 }, new Set())).toEqual(['pet.crewcrow', 'pet.bettingbeaver'])
    expect(featsOfCounts({ nights: [week.map((n, i) => (i === 3 ? { ...n, sleepS: 5 * 3600 } : n))] }, new Set())).toEqual([])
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
