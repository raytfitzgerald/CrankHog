import { describe, expect, it } from 'vitest'
import { ARM_POSES, facing, fitDistance } from './avatar-3d'

describe('the avatar’s camera', () => {
  it('stands far enough back to fit the box both ways', () => {
    const t = Math.tan(((24 / 2) * Math.PI) / 180)
    // tall and narrow: the height decides
    const d = fitDistance(24, 0.75, 2, 1)
    expect(2 * t * d).toBeCloseTo(2, 6)
    expect(2 * t * d * 0.75).toBeGreaterThanOrEqual(1)
    // a wide box in a narrow picture: the width decides
    const w = fitDistance(24, 0.75, 1, 3)
    expect(2 * t * w * 0.75).toBeCloseTo(3, 6)
  })
})

describe('the avatar’s arm poses', () => {
  it('keeps every hand within an arm’s reach of its shoulder, so no pose snaps straight', () => {
    for (const [name, p] of Object.entries(ARM_POSES)) expect(Math.hypot(...p.hand), name).toBeLessThan(0.4945 * 1.02)
  })

  it('bends every elbow away from where the hand goes', () => {
    for (const [name, p] of Object.entries(ARM_POSES)) {
      const [hx, hy, hz] = p.hand
      const [ex, ey, ez] = p.elbow
      const len = Math.hypot(hx, hy, hz)
      // the elbow's hint can't lie along the reach, or the bend is undefined
      const along = Math.abs(hx * ex + hy * ey + hz * ez) / (len * Math.hypot(ex, ey, ez))
      expect(along, name).toBeLessThan(0.95)
    }
  })
})

describe('the 3D avatar turning round', () => {
  it('spins right round once and ends facing out', () => {
    expect(facing(0, true, 0, 0.03)).toBe(0)
    expect(facing(0, true, 0.5, 0.03)).toBeCloseTo(Math.PI, 0)
    const end = facing(0, true, 0.97, 0.03)
    expect(Math.cos(end)).toBeCloseTo(1, 6)
    // and once it's over, stays that way
    expect(facing(end, false, 0, 0.03)).toBe(0)
  })

  it('comes back to facing out the short way when a spin is cut short, never stuck looking away', () => {
    for (const cut of [0.3, 0.5, 0.7, 0.9]) {
      let turn = facing(0, true, cut, 0.03)
      for (let i = 0; i < 120; i++) turn = facing(turn, false, 0, 1 / 30)
      expect(turn).toBe(0)
    }
    // three quarters of the way round, it finishes the turn rather than unwinding it
    const next = facing(facing(0, true, 0.75, 0.03), false, 0, 1 / 30)
    expect(next).toBeLessThan(0)
    expect(next).toBeGreaterThan(-Math.PI / 2)
  })
})
