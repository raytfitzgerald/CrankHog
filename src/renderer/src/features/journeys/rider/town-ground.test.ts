import { describe, expect, it } from 'vitest'
import type { Footprint } from './buildings'
import { builtUp, gardens, yards } from './town-ground'

const M = 111_319.49
const house = (x: number, y: number, size = 10, height = 7): Footprint => {
  const p = (a: number, b: number): [number, number] => [(x + a) / M, (y + b) / M]
  return { parts: [{ rings: [[p(0, 0), p(size, 0), p(size, size), p(0, size), p(0, 0)]] }], height, minHeight: 0, seed: x + y }
}
// a road north along x = 0
const beside = (m: number, off: number): [number, number] => [off / M, m / M]

describe('builtUp', () => {
  it('is a town between houses in a row, on their side only, and not out in the country', () => {
    const at = builtUp([0, 25, 50, 75, 100].map((y) => house(14, y)), beside)
    expect(at(50, 1)).toBe(1)
    expect(at(50, -1)).toBe(0)
    expect(at(400, 1)).toBe(0)
  })

  it("isn't a town for one house on its own", () => {
    expect(builtUp([house(20, 50, 6)], beside)(110, 1)).toBeLessThan(0.5)
  })
})

describe('gardens', () => {
  it('go round a house, not a block of flats or a hall', () => {
    const [ring, ...more] = gardens([house(14, 0), house(60, 0, 40), house(14, 40, 12, 24)])
    expect(more).toEqual([])
    const xs = ring!.map((p) => p[0] * M)
    expect(Math.min(...xs)).toBeCloseTo(8, 1)
    expect(Math.max(...xs)).toBeCloseTo(30, 1)
  })
})

describe('yards', () => {
  it('go round what has no garden, wider round something tall', () => {
    const rings = yards([house(14, 0), house(60, 0, 40), house(14, 40, 12, 24)])
    expect(rings).toHaveLength(2)
    const left = rings.map((r) => Math.min(...r.map((p) => p[0] * M)))
    expect(60 - left[0]!).toBeCloseTo(9.8, 1)
    expect(14 - left[1]!).toBeCloseTo(24, 1)
  })
})
