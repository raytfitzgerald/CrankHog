import { describe, expect, it } from 'vitest'
import { AREAS, canMeet, homeOf, HOMES, petsOf, reachable } from './areas'
import { encounterFor } from './catching'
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

  it('brings only pets the rider can reach home from a ride', () => {
    const team = [{ id: 'pet.dog', level: 20 }]
    for (let i = 0; i < 300; i++) {
      const e = encounterFor({ id: `a${i}`, km: 40, endedAt: 0, real: true }, 200_000, new Set(), team, [])
      if (e) expect(homeOf(e.kind).guards).toEqual([])
    }
  })
})
