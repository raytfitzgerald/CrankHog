import { describe, expect, it } from 'vitest'
import { AT_EASE, between, HELD_STILL_S, strike, type HeldPose } from './held-pose'

const up: HeldPose = { ...AT_EASE, crouch: 1, turn: 40, l: { hand: [0.14, 0.44, 0.06], elbow: [1, 0, -0.3], fingers: [0.1, 1, 0] }, mouth: 'grin' }

describe('a held pose', () => {
  it('goes from one pose to another, the ends exactly', () => {
    expect(between(AT_EASE, up, 0)).toEqual(AT_EASE)
    expect(between(AT_EASE, up, 1)).toEqual(up)
    expect(between(AT_EASE, up, 0.5).turn).toBe(20)
  })

  it('strikes each pose in turn, holds it, and keeps the last one', () => {
    const at = strike([{ pose: up, over: 1, hold: 2 }, { pose: AT_EASE, over: 1 }])
    expect(at(0).turn).toBe(0)
    expect(at(1).turn).toBe(40)
    expect(at(2.9).turn).toBe(40)
    expect(at(3.5).turn).toBeCloseTo(20)
    expect(at(9).turn).toBe(0)
    // Reduce Motion's one still picture: the last pose with nothing moving in it
    expect(at(HELD_STILL_S)).toEqual(AT_EASE)
  })

  it('never jumps', () => {
    const at = strike([{ pose: up, over: 0.8, hold: 1 }, { pose: { ...up, turn: -20, lift: 0.1 }, over: 0.6 }])
    for (let t = 0; t < 5; t += 0.02) expect(Math.abs(at(t + 0.02).turn - at(t).turn)).toBeLessThan(4)
  })
})
