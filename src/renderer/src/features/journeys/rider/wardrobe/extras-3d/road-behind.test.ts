import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { RoadBehind } from './road-behind'

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)

/** The follow group as Extras3D places it: at the rider, facing their heading (+Z, turned by `yaw`), pitched with the road. */
function group(at: THREE.Vector3, pitch = 0, yaw = 0): THREE.Group {
  const g = new THREE.Group()
  g.position.copy(at)
  g.rotation.set(pitch, yaw, 0, 'YXZ')
  g.updateMatrixWorld(true)
  return g
}

/** Rides `road` (where the rider is `m` metres in) from 0 to `toM`, a quarter of a metre a frame, and measures it there. */
function ride(road: (m: number) => THREE.Vector3, toM: number, pitch = 0): RoadBehind {
  const r = new RoadBehind()
  for (let m = 0; m <= toM + 1e-9; m += 0.25) r.track(road(m))
  r.measure(group(road(toM), pitch))
  return r
}

const near = (a: THREE.Vector3, b: THREE.Vector3, within: number) => expect(a.distanceTo(b), `${a.toArray().join()} vs ${b.toArray().join()}`).toBeLessThan(within)

/** Down a 10 % slope for 20 m, then on along the flat at its foot. */
const dip = (m: number) => v(0, m < 20 ? (20 - m) * 0.1 : 0, m)

describe('the road behind the rider, for the trails', () => {
  it('leaves a trail straight back until there is a metre of road behind', () => {
    const r = new RoadBehind()
    r.track(v(3, 1, 2))
    r.measure(group(v(3, 1, 2)))
    expect(r.bend(v(0.3, 0.5, -4)).toArray()).toEqual([0.3, 0.5, -4])
    const short = ride(dip, 0.75)
    expect(short.following).toBe(false)
    expect(short.bend(v(0.3, 0.5, -4)).toArray()).toEqual([0.3, 0.5, -4])
  })

  it('lays a trail as it was on a straight, even road, climbing or not', () => {
    for (const grade of [0, 0.05, -0.08]) {
      const r = ride((m) => v(0, m * grade, m), 30, -Math.atan(grade))
      expect(r.following).toBe(true)
      for (const p of [v(0.2, 0.4, -0.8), v(-0.3, 1.2, -7.5), v(0, 0.5, -14.6), v(0.1, 0.1, -20), v(0, 1, 0.5)]) near(r.bend(p.clone()), p, 1e-9)
    }
  })

  it('follows the road up behind the rider at the foot of a dip', () => {
    // 3 m along the flat: the first 3 m behind stay as they are, and 10 m back the road is about 70 cm up the slope
    const r = ride(dip, 23)
    near(r.bend(v(0.2, 0.5, -1)), v(0.2, 0.5, -1), 1e-9)
    const p = r.bend(v(0, 0.5, -10))
    expect(p.x).toBeCloseTo(0, 6)
    // the road 10 m back along it (3 flat, 7 down the slope) is 0.70 m up; 0.5 m over it, square to the slope
    expect(p.y).toBeCloseTo(0.6965 + 0.5 * 0.995, 2)
    expect(p.z).toBeCloseTo(-9.965 + 0.5 * 0.0995, 2)
  })

  it('follows the road round a bend', () => {
    // come round an arc of 20 m radius, now facing +Z at its end
    const R = 20
    const arc = (m: number) => v(R - R * Math.cos((40 - m) / R), 0, -R * Math.sin((40 - m) / R))
    const r = ride(arc, 40)
    near(r.bend(v(0, 0, -10)), v(R - R * Math.cos(0.5), 0, -R * Math.sin(0.5)), 0.03)
    // across the road there is square to it, level
    const side = r.bend(v(0.5, 0, -10)).sub(r.bend(v(0, 0, -10)))
    near(side, v(Math.cos(0.5), 0, Math.sin(0.5)).multiplyScalar(0.5), 0.01)
    // and the way it ran there, for the afterimages: half a radian round from the way the rider faces now
    expect(r.turnAt(-10)).toBeCloseTo(-0.5, 1)
    expect(r.turnAt(-0.1)).toBeCloseTo(0, 1)
    expect(new RoadBehind().turnAt(-10)).toBe(0)
  })

  it('never puts a trail in front of a rider who has turned round', () => {
    // a ride longer than its route folds back along it: 30 m out, then back the way they came, now facing -Z
    const r = new RoadBehind()
    for (let m = 0; m <= 30; m += 0.25) r.track(v(0, 0, m))
    const back = (z: number) => {
      r.track(v(0, 0, z))
      r.measure(group(v(0, 0, z), 0, Math.PI))
    }
    // just turned, no crumb since: straight back
    back(29.75)
    expect(r.following).toBe(false)
    for (let z = 29.5; z >= 27 - 1e-9; z -= 0.25) {
      back(z)
      for (const d of [0.8, 1, 3, 5, 8, 12, 15]) {
        const p = r.bend(v(0.2, 0.5, -d))
        expect(p.z, `${30 - z} m back, laid ${d} m behind`).toBeLessThan(-0.5)
        near(p, v(0.2, 0.5, -d), 1e-9)
      }
    }
    // a scrub back the other way does the same
    const s = new RoadBehind()
    for (let m = 0; m <= 20; m += 0.5) s.track(v(m, 0, 0))
    for (let m = 19.5; m >= 15; m -= 0.5) s.track(v(m, 0, 0))
    s.measure(group(v(15, 0, 0), 0, -Math.PI / 2))
    for (const d of [1, 4, 10, 15]) near(s.bend(v(0, 0.5, -d)), v(0, 0.5, -d), 1e-9)
    // and an exact fold, crumbs on crumbs, makes no NaN
    const f = new RoadBehind()
    for (let m = 0; m <= 30; m += 0.5) f.track(v(0, 0, m))
    for (let m = 29.5; m >= 26; m -= 0.5) f.track(v(0, 0, m))
    f.measure(group(v(0, 0, 26), 0, Math.PI))
    for (const d of [3, 4, 5]) expect(f.bend(v(0.3, 0.5, -d)).toArray().every(Number.isFinite)).toBe(true)
  })

  it('moves the road behind with the ground when the ground under the rider is set again', () => {
    // finer terrain comes in, or a bridge's deck takes over: 2 m up in a frame, riding on
    const r = new RoadBehind()
    for (let m = 0; m <= 30; m += 0.25) r.track(v(0, 0, m))
    r.track(v(0, 2, 30.25))
    r.track(v(0, 2, 30.5))
    r.measure(group(v(0, 2, 30.5)))
    for (const d of [0.8, 1, 1.5, 2, 3, 10]) near(r.bend(v(0, 0.6, -d)), v(0, 0.6, -d), 1e-9)
    // and standing still while it comes in, 40 cm down
    const still = ride(dip, 23)
    still.track(v(0, -0.4, 23))
    still.measure(group(v(0, -0.4, 23)))
    expect(still.bend(v(0, 0.5, -10)).y).toBeCloseTo(0.6965 + 0.5 * 0.995, 2)
    // a steep climb ridden fast is road, not a step: 25 % at 15 m/s and 20 frames a second
    const steep = new RoadBehind()
    for (let m = 0; m <= 30; m += 0.75) steep.track(v(0, m * 0.25, m))
    steep.measure(group(v(0, 30 * 0.25, 30), -Math.atan(0.25)))
    near(steep.bend(v(0, 0.5, -8)), v(0, 0.5, -8), 1e-9)
  })

  it('goes on straight back past the road ridden so far, as the trails were laid', () => {
    // a metre and a quarter in, the first crumb 3 cm high: the trail 15 m back is 3 cm off, not most of a metre
    const r = new RoadBehind()
    for (const p of [v(0, 0.03, 0), v(0, 0, 0.5), v(0, 0, 1), v(0, 0, 1.25)]) r.track(p)
    r.measure(group(v(0, 0, 1.25)))
    expect(r.following).toBe(true)
    for (const d of [5, 10, 15]) near(r.bend(v(0, 0, -d)), v(0, 0, -d), 0.031)
  })

  it('starts again after a jump, and moves over with the scene', () => {
    const r = ride(dip, 23)
    r.track(v(1000, 0, 0))
    r.measure(group(v(1000, 0, 0)))
    expect(r.following).toBe(false)
    // the map's anchor moved on: everything 600 m west and 5 m lower
    const moved = ride(dip, 23)
    moved.rebase((p) => p.set(p.x + 600, p.y - 5, p.z))
    moved.track(v(600, -5, 23))
    moved.measure(group(v(600, -5, 23)))
    expect(moved.following).toBe(true)
    expect(moved.bend(v(0, 0.5, -10)).y).toBeCloseTo(0.6965 + 0.5 * 0.995, 2)
  })
})
