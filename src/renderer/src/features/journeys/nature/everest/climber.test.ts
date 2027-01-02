import { describe, expect, it } from 'vitest'
import { bootAt } from './climber'

describe('a climber’s stride', () => {
  it('goes back along the ground while it’s down, and swings ahead through the air', () => {
    let was = bootAt(0, 0.6)
    expect(was.up).toBe(0)
    for (let u = 0.01; u < 1; u += 0.01) {
      const b = bootAt(u, 0.6)
      expect(Math.abs(b.ahead - was.ahead), `jump at ${u}`).toBeLessThan(0.04)
      expect(b.up).toBeGreaterThanOrEqual(0)
      if (b.up > 0) expect(b.ahead).toBeGreaterThanOrEqual(was.ahead - 0.01)
      else expect(b.ahead).toBeLessThan(was.ahead)
      was = b
    }
    // and comes round to where it began
    expect(bootAt(0.999, 0.6).ahead).toBeCloseTo(bootAt(0, 0.6).ahead, 2)
  })

  it('always has a boot on the snow', () => {
    for (let u = 0; u < 1; u += 0.02) expect(Math.min(bootAt(u, 0.6).up, bootAt((u + 0.5) % 1, 0.6).up)).toBe(0)
  })
})
