import { describe, expect, it } from 'vitest'
import { AREAS } from './areas'
import { grassEncounter } from './catching'
import { findIn, livingAt, MAP_HABITATS, RARITY_WEIGHT } from './habitats'
import { ALL_KINDS, WILD_KINDS } from './pets'
import { ROAMERS } from './roamers'

const rng = (seed: number) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32

describe('habitats', () => {
  it('gives every roaming Hoggeymon a habitat, rarity and levels, once', () => {
    expect(ROAMERS.map((r) => r.id).sort()).toEqual([...ALL_KINDS, ...WILD_KINDS].map((k) => k.id).sort())
  })

  it('gives every roaming Hoggeymon somewhere it can be found', () => {
    const found = new Set(AREAS.flatMap((a) => (MAP_HABITATS[a.map] ?? []).flatMap((h) => livingAt(ROAMERS, a, h).map((x) => x.r.id))))
    expect(ROAMERS.filter((r) => !found.has(r.id)).map((r) => r.id)).toEqual([])
  })

  it('has something living in every habitat of every map', () => {
    for (const a of AREAS) for (const h of MAP_HABITATS[a.map] ?? []) expect(livingAt(ROAMERS, a, h).length, `${a.name} ${h}`).toBeGreaterThanOrEqual(1)
    for (const a of AREAS) expect(MAP_HABITATS[a.map], a.name).toBeTruthy()
  })

  it('turns up each plain one far more often than each rare one', () => {
    const town = AREAS[0]!
    const seen = new Map<string, number>()
    const r = rng(7)
    for (let i = 0; i < 6000; i++) {
      const f = findIn(ROAMERS, town, 'grass', new Set(), 0.5, r)!
      seen.set(f.id, (seen.get(f.id) ?? 0) + 1)
      expect(f.level).toBeGreaterThanOrEqual(town.levels[0])
      expect(f.level).toBeLessThanOrEqual(town.levels[1])
    }
    const each = (rarity: string) => {
      const ids = livingAt(ROAMERS, town, 'grass')
        .filter((x) => x.r.rarity === rarity)
        .map((x) => x.r.id)
      return ids.length ? ids.reduce((a, id) => a + (seen.get(id) ?? 0), 0) / ids.length : null
    }
    expect(each('c')!).toBeGreaterThan(2 * each('u')!)
    if (each('r') != null) expect(each('u')!).toBeGreaterThan(2 * each('r')!)
  })

  it('makes the legendary ones the rarest of all', () => {
    expect(RARITY_WEIGHT.l).toBeLessThan(RARITY_WEIGHT.e)
    for (const id of ['pet.elder', 'pet.phoenix']) expect(ROAMERS.find((r) => r.id === id)!.rarity).toBe('l')
  })

  it('finds in water only where the map has water', () => {
    expect(grassEncounter('hub.crag', ['tr.guard.pines', 'tr.guard.crag'], new Set(), 0, 1, 'water')).toBeNull()
    const e = grassEncounter('hub.quay', ['tr.guard.gravel'], new Set(), 0, 1, 'water')!
    expect(ROAMERS.find((r) => r.id === e.kind)!.habitat).toBe('water')
    expect(e.habitat).toBe('water')
  })
})

describe('hiding places in the world', () => {
  it('paints every habitat a map has somewhere on it, walkable', async () => {
    const { HUB, hideAt } = await import('./hub/town')
    for (const [map, habitats] of Object.entries(MAP_HABITATS)) {
      const place = HUB[map]!
      const found = new Set<string>()
      place.map.rows.forEach((row, y) =>
        [...row].forEach((_, x) => {
          const h = hideAt(place, x, y)
          if (h) found.add(h)
        }),
      )
      for (const h of habitats) expect(found.has(h), `${map} ${h}`).toBe(true)
    }
  })
})
