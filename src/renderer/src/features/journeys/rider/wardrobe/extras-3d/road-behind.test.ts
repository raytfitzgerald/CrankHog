import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { RoadBehind } from './road-behind'

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)

/** The follow group as Extras3D places it: at the rider, facing their heading (+Z), pitched with the road. */
function group(at: THREE.Vector3, pitch = 0): THREE.Group {
  const g = new THREE.Group()
  g.position.copy(at)
  g.rotation.set(pitch, 0, 0, 'YXZ')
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
