import { describe, expect, it } from 'vitest'
import { ARM_POSES, fitDistance } from './avatar-3d'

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
