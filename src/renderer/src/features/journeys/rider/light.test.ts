import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { cloudsIn } from './clouds'
import { SHADOW_STEPS, shadowIn, ShadowPace, shadows, snapToTexels } from './light'

/** Feeds frames of `ms` each for a while, starting at `from`; when it ends. */
function run(pace: ShadowPace, from: number, frames: number, ms: number, full = true): number {
  let now = from
  for (let i = 0; i < frames; i++) pace.frame((now += ms), ms, full)
  return now
}

describe('ShadowPace', () => {
  it('keeps the shadows on a device that keeps up', () => {
    const p = new ShadowPace()
    run(p, 0, 3_000, 16)
    expect(p.px).toBe(SHADOW_STEPS[0])
  })
  it('steps them down to none on one that can’t, and never back up', () => {
    const p = new ShadowPace()
    let now = run(p, 0, 600, 40)
    expect(p.px).toBeLessThan(SHADOW_STEPS[0])
    now = run(p, now, 1_200, 40)
    expect(p.px).toBe(0)
    run(p, now, 3_000, 10)
    expect(p.px).toBe(0)
  })
  it('leaves out frames drawn slowly on purpose, and the page coming back', () => {
    const p = new ShadowPace()
    const now = run(p, 0, 1_000, 33, false)
    run(p, now, 1_000, 5_000)
    expect(p.px).toBe(SHADOW_STEPS[0])
  })
  it('starts no bigger than the most a phone gets', () => {
    expect(new ShadowPace(1024).px).toBe(1024)
  })
})

describe('snapToTexels', () => {
  it('moves a point by less than a texel, and by whole texels as it travels', () => {
    const right = new THREE.Vector3(1, 0, 0)
    const up = new THREE.Vector3(0, 0, 1)
    for (const x of [0.01, 0.26, 7.77]) {
      const v = snapToTexels(new THREE.Vector3(x, 3, -x), right, up, 0.1)
      expect(Math.abs(v.x - x)).toBeLessThanOrEqual(0.0501)
      expect(Math.abs(v.x / 0.1 - Math.round(v.x / 0.1))).toBeLessThan(1e-6)
      expect(v.y).toBe(3)
    }
  })
})

describe('the looks', () => {
  it('has crisp shadows in the sun, none in fog, and clouds only under a clear sky', () => {
    expect(shadowIn('day')).toBe(1)
    expect(shadowIn('fog')).toBe(0)
    expect(cloudsIn('day')).not.toBeNull()
    expect(cloudsIn('fog')).toBeNull()
    expect(cloudsIn('rain')).toBeNull()
  })
})

describe('shadows', () => {
  it('is for solid things, not glass or flat pictures', () => {
    const solid = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial())
    const glass = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ transparent: true }))
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial())
    const root = new THREE.Group().add(solid, glass, sign)
    shadows(root)
    expect([solid, glass, sign].map((m) => m.castShadow)).toEqual([true, false, false])
  })
})
