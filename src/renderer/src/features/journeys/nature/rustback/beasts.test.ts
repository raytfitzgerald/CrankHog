import { describe, expect, it } from 'vitest'
import { beast, BEASTS } from './beast-shapes'

describe("the canyon's animals", () => {
  it.each(BEASTS)('%s is whole, stands on the ground and is light enough to draw', (kind) => {
    const [near, far] = [beast(kind, true), beast(kind, false)]
    if (process.env.SAY) console.log(kind, near.index.length / 3, far.index.length / 3)
    for (const s of [near, far]) {
      const points = s.pos.length / 3
      expect(s.pos.every(Number.isFinite)).toBe(true)
      expect(s.index.every((i) => i < points)).toBe(true)
      expect(s.bend.length).toBe(points * 4)
    }
    expect(near.index.length / 3).toBeLessThan(24_000)
    expect(far.index.length / 3).toBeLessThan(5_800)
    if (kind === 'condor' || kind === 'flyingHeron') return
    let low = Infinity
    for (let i = 1; i < near.pos.length; i += 3) low = Math.min(low, near.pos[i]!)
    expect(Math.abs(low)).toBeLessThan(0.06)
  })
})
