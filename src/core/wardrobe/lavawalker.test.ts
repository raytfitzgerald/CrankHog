import { describe, expect, it } from 'vitest'
import { lavaHeat } from './lavawalker'

describe('the Lavawalker’s glow', () => {
  it('climbs with the effort, about 1 at a steady ride, and never goes out or runs away', () => {
    const at = [0, 0.3, 0.6, 0.75, 1, 1.25].map(lavaHeat)
    for (let i = 1; i < at.length; i++) expect(at[i]!).toBeGreaterThan(at[i - 1]!)
    expect(at[0]).toBeGreaterThan(0.1)
    expect(lavaHeat(0.75)).toBeCloseTo(0.98, 1)
    expect(lavaHeat(9)).toBe(lavaHeat(1.25))
    expect(lavaHeat(9)).toBeLessThan(2)
    expect(lavaHeat(-1)).toBe(at[0])
  })
})
