import { describe, expect, it } from 'vitest'
import { HUB } from './town'
import { insideOf, WALL_BITS } from './inside'

describe('insides', () => {
  it('gives every room a kind, and the gyms their own', () => {
    const rooms = Object.values(HUB).filter((p) => p.map.indoors && !p.map.id.includes('cave') && p.map.id !== 'hub.paddock')
    for (const p of rooms) expect(insideOf(p.map.id), p.map.id).not.toBeNull()
    expect(insideOf('hub.gym.quarry')).toBe('gym.quarry')
    expect(insideOf('hub.forge')).toBe('forge')
    expect(insideOf('hub.town')).toBeNull()
  })
  it('hangs everything on a top wall of a room that exists, and what says something can be faced', () => {
    const unfaced: string[] = []
    for (const b of WALL_BITS) {
      const p = HUB[b.map]
      expect(p, b.map).toBeDefined()
      expect('#x').toContain(p!.map.rows[0]?.[b.x])
      if (b.says && !p!.things.some((t) => t.x === b.x && t.y === 0 && t.says === b.says)) unfaced.push(`${b.map} ${b.kind} ${b.x}`)
    }
    expect(unfaced).toEqual([])
  })
})
