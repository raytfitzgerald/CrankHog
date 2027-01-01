import { describe, expect, it } from 'vitest'
import { BOARS_M, FLOCK, poseOf, type Pose } from './cindermaw-herds'
import { PLACES } from './cindermaw-places'

const pose = (): Pose => ({ x: 0, y: 0, up: 0, dir: 0, pitch: 0, roll: 0, phase: 0, going: 0 })

describe('the animals of Cindermaw Island', () => {
  it('has all eight kinds somewhere on the lap', () => {
    expect(new Set(PLACES.herds.map((h) => h.kind)).size).toBe(8)
    for (const h of PLACES.herds) expect(h.homes.length, `${h.kind} at ${h.m}`).toBeGreaterThan(0)
  })

  it('puts each of them where the clock says, every time', () => {
    for (const { kind, homes } of PLACES.herds) {
      expect(poseOf(kind, homes[0]!, 1, 77.5, pose())).toEqual(poseOf(kind, homes[0]!, 1, 77.5, pose()))
    }
  })

  it('keeps them by their homes, and moving without a jump', () => {
    const reach = { crab: 2.5, turtle: 0.5, iguana: 0.1, boar: 1.6, piglet: 1.9, macaw: 40, frigate: 110, dolphin: 36 }
    for (const { kind, homes } of PLACES.herds) {
      const all = FLOCK[kind] ?? homes.length
      for (let i = 0; i < all; i++) {
        const home = homes[FLOCK[kind] ? 0 : i]!
        let was = poseOf(kind, home, i, 0, pose())
        // the furthest of every frame, looked at once: an expect a frame is slow enough to time out on a busy machine
        let far = 0
        let jump = 0
        for (let t = 1 / 30; t < 40; t += 1 / 30) {
          const now = poseOf(kind, home, i, t, pose())
          // a NaN has to fail too, and Math.max passes one on
          far = Math.max(far, Math.hypot(now.x - home[0], now.y - home[1]))
          jump = Math.max(jump, Math.hypot(now.x - was.x, now.y - was.y, now.up - was.up))
          was = now
        }
        expect(far, `${kind} ${i} from home`).toBeLessThan(reach[kind])
        expect(jump, `${kind} ${i} in a frame`).toBeLessThan(0.75)
      }
    }
  })

  it('keeps the boars on the ground cleared for them', () => {
    for (const h of PLACES.herds.filter((k) => k.kind === 'boar' || k.kind === 'piglet')) {
      const x = h.homes.reduce((s, q) => s + q[0], 0) / h.homes.length
      const y = h.homes.reduce((s, q) => s + q[1], 0) / h.homes.length
      for (const q of h.homes) expect(Math.hypot(q[0] - x, q[1] - y)).toBeLessThan(BOARS_M)
    }
  })
})
