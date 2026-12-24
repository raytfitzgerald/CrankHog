import { describe, expect, it } from 'vitest'
import { AREAS, canMeet, homeOf, HOMES, petsOf, reachable, wildLevel } from './areas'
import { grassEncounter } from './catching'
import { HUB, inGrass } from './hub/town'
import { GUARDS } from './trainers'
import { ALL_KINDS, petKind } from './pets'

describe('where pets live', () => {
  it('gives every pet a home, and every area its own pets', () => {
    expect(ALL_KINDS.filter((k) => !HOMES.has(k.id))).toEqual([])
    for (const a of AREAS) expect(petsOf(a.map).length, a.name).toBeGreaterThanOrEqual(5)
  })

  it('names only real road guards and real places, each with long grass to hide in', () => {
    const guards = new Set(GUARDS.map((g) => g.id))
    for (const a of AREAS) {
      for (const g of a.guards) expect(guards.has(g), g).toBe(true)
      const place = HUB[a.map]!
      expect(place, a.map).toBeTruthy()
      let grass = 0
      place.map.rows.forEach((r, y) => [...r].forEach((_, x) => (grass += inGrass(place, x, y) ? 1 : 0)))
      expect(grass, a.name).toBeGreaterThan(0)
    }
  })

  it('opens new pets as the guards fall', () => {
    expect(reachable(homeOf('pet.dustbunny'), [])).toBe(true)
    const top = petKind('pet.phoenix')!
    expect(canMeet(top, [])).toBe(false)
    expect(
      canMeet(
        top,
        GUARDS.map((g) => g.id),
      ),
    ).toBe(true)
  })

  it('finds in the grass only where the guards on the way are beaten', () => {
    for (const a of AREAS) for (let i = 0; i < 20; i++) expect(!!grassEncounter(a.map, [], new Set(), 0, i)).toBe(a.guards.length === 0)
  })
})

describe('wild levels', () => {
  it("spread over each area's whole range, leaning low, the top about one in twenty", () => {
    for (const a of AREAS) {
      const [lo, hi] = a.levels
      let seed = 1
      const r = () => {
        seed = (seed * 16807) % 2147483647
        return (seed - 1) / 2147483646
      }
      const got = Array.from({ length: 4000 }, () => wildLevel(a, r))
      const counts = new Map<number, number>()
      got.forEach((l) => counts.set(l, (counts.get(l) ?? 0) + 1))
      for (let l = lo; l <= hi; l++) expect(counts.get(l) ?? 0, `${a.name} level ${l}`).toBeGreaterThan(0)
      expect(Math.min(...got)).toBe(lo)
      expect(Math.max(...got)).toBe(hi)
      const mean = got.reduce((x, y) => x + y, 0) / got.length
      expect(mean, a.name).toBeLessThan((lo + hi) / 2)
      // nothing bunches: no level below the top takes more than half the finds
      for (let l = lo; l < hi; l++) expect(counts.get(l) ?? 0, `${a.name} level ${l}`).toBeLessThan(got.length / 2)
      const top = (counts.get(hi) ?? 0) / got.length
      expect(top, a.name).toBeGreaterThan(0.03)
      expect(top, a.name).toBeLessThan(0.1)
    }
  })
})
