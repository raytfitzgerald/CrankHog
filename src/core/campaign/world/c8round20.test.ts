// Chapter 8's twentieth playtest: on the Pan, held Ivo sat beside Loin with the lurcher under him, the crowd nudge never
// pushes Loin sideways into the sat man's tile.
import { describe, expect, it } from 'vitest'
import { apart } from './apart'

describe('Chapter 8 round 20: nobody is nudged into someone sat on the ground', () => {
  it('steps Loin away from held Ivo on (5,4), not into him', () => {
    const ivo = { x: 4, y: 4, low: true, sits: true }, lurcher = { x: 5, y: 5 }
    const out = apart({ x: 5, y: 4, dir: 'left' }, [ivo, lurcher])
    expect(out.me).toBeGreaterThanOrEqual(0)
    expect(out.spots[0]).toBe(0)
  })
  it('stays put when both sides are taken', () => {
    const out = apart({ x: 5, y: 4 }, [{ x: 4, y: 4, low: true, sits: true }, { x: 6, y: 4 }, { x: 5, y: 5 }])
    expect(out.me).toBe(0)
  })
  it('still steps into a tile beside someone lying flat (not sat)', () => {
    const out = apart({ x: 5, y: 4 }, [{ x: 4, y: 4, low: true }, { x: 5, y: 5 }])
    expect(out.me).toBe(-12)
  })
  it('never steps a neighbour beside Loin into a sat person past them', () => {
    const out = apart({ x: 5, y: 4 }, [{ x: 6, y: 4 }, { x: 7, y: 4, low: true, sits: true }])
    expect(out.spots[0]).toBe(0)
  })
})
