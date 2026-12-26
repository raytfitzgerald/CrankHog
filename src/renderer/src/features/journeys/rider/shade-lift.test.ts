import { describe, expect, it } from 'vitest'
import { LIFT, lifted, STAYS, STRENGTH } from './shade-lift'

const all = (photo: readonly number[], k: number) => photo.map((p, i) => lifted(p, LIFT[i]!, k))

describe('the lift on the photo ground’s darks', () => {
  it('brings near-black forest floor up, and takes the blue out of it', () => {
    const floor = [0.07, 0.09, 0.17]
    const [r, g, b] = all(floor, STRENGTH.wood) as [number, number, number]
    expect(Math.min(r, g)).toBeGreaterThan(0.2)
    expect(g).toBeGreaterThan(b)
  })

  it('leaves ground at its middle tone alone, and hardly moves what’s brighter', () => {
    all(STAYS, 1).forEach((v, i) => expect(v).toBeCloseTo(STAYS[i]!, 6))
    for (const lift of LIFT) expect(Math.abs(lifted(0.75, lift, 1) - 0.75)).toBeLessThan(0.1)
  })

  it('never turns a darker spot brighter than a lighter one, and does nothing at no strength', () => {
    for (const lift of LIFT) {
      expect(lifted(0.1, lift, 1)).toBeLessThan(lifted(0.2, lift, 1))
      expect(lifted(0.1, lift, 0)).toBeCloseTo(0.1, 9)
    }
  })
})
