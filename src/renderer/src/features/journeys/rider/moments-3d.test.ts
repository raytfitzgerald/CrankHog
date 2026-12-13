import { beforeAll, describe, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import type { Moment, MomentKind } from '@core/hogbucks/moments'
import { Moments3D, type MomentsFrame } from './moments-3d'

// A 2D context that takes any drawing (happy-dom has none), for the fog's painted texture.
const anything: ProxyHandler<object> = {
  get: (_t, key) => (key === 'canvas' ? document.createElement('canvas') : typeof key === 'string' && /^create/.test(key) ? () => ({ addColorStop: () => undefined }) : () => undefined),
  set: () => true,
}
beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => new Proxy({}, anything) as unknown as CanvasRenderingContext2D)
})

const T0 = 1_000_000
const m = (kind: MomentKind, at = T0, more: Partial<Moment> = {}): Moment => ({ id: `${kind}-${at}`, kind, from: 'dana', at, ...more })
const frame = (list: Moment[], now: number, more: Partial<MomentsFrame> = {}): MomentsFrame => ({ list, now, dt: 1 / 30, still: false, speedMps: 8, rider: null, coach: null, ...more })
/** Everything visible under a group, counted. */
const shown = (g: THREE.Object3D): number => {
  let n = 0
  g.traverseVisible((o) => {
    if (o !== g && (o instanceof THREE.Mesh || o instanceof THREE.Points)) n++
  })
  return n
}

describe('the watch moments in 3D', () => {
  it('fishtails the bike only while the peel is under the wheel, and never under Reduce Motion', () => {
    const fx = new Moments3D()
    const peel = m('banana')
    fx.update(frame([peel], T0 + 500))
    expect(fx.fish.yaw).toBe(0)
    // a little into the slip (drop 1 s, roll 0.6 s)
    fx.update(frame([peel], T0 + 1_700))
    expect(Math.abs(fx.fish.yaw)).toBeGreaterThan(0.01)
    fx.update(frame([peel], T0 + 1_700, { still: true }))
    expect(fx.fish.yaw).toBe(0)
    fx.dispose()
  })

  it('drops a peel where the sky aims, just ahead of the front wheel and nearer when slower', () => {
    const fx = new Moments3D()
    fx.update(frame([m('banana')], T0 + 200, { speedMps: 8 }))
    const fast = fx.aheadZ
    fx.update(frame([m('banana')], T0 + 200, { speedMps: 1 }))
    expect(fx.aheadZ).toBeLessThan(fast)
    expect(fx.aheadZ).toBeGreaterThan(0.6)
    fx.dispose()
  })

  it('rolls fog in and out, standing its banks across the road only while it lasts', () => {
    const fx = new Moments3D()
    const eye = new THREE.Vector3(0, 3, -6)
    const fog = m('fog')
    fx.update(frame([fog], T0 + 1_000))
    fx.faceCamera(eye)
    expect(fx.fog).toBeCloseTo(0.5, 1)
    expect(shown(fx.world)).toBeGreaterThan(3)
    fx.update(frame([fog], T0 + 30_000))
    expect(fx.fog).toBe(1)
    // Reduce Motion: in whole at once, no rolling
    fx.update(frame([fog], T0 + 500, { still: true }))
    expect(fx.fog).toBe(1)
    fx.update(frame([], T0 + 61_000))
    fx.faceCamera(eye)
    expect(fx.fog).toBe(0)
    expect(shown(fx.world)).toBe(0)
    fx.dispose()
  })

  it('makes each moment’s props once, and frees them when it’s over', () => {
    const fx = new Moments3D()
    const cow = m('cowbell')
    const disco = m('disco')
    fx.update(frame([cow, disco], T0 + 1_000))
    const during = fx.follow.children.length
    fx.update(frame([cow, disco], T0 + 1_100))
    expect(fx.follow.children.length).toBe(during)
    // the cowbell's 2.2 s are over; the disco plays on
    fx.update(frame([cow, disco], T0 + 3_000))
    expect(fx.follow.children.length).toBeLessThan(during)
    fx.update(frame([], T0 + 70_000))
    expect(shown(fx.follow)).toBe(0)
    fx.dispose()
  })

  it('holds the disco’s spots still and in one colour each under Reduce Motion', () => {
    const fx = new Moments3D()
    const disco = m('disco')
    const spots = () => fx.follow.children.filter((o): o is THREE.Mesh => o instanceof THREE.Mesh && (o.material as THREE.MeshBasicMaterial).blending === THREE.AdditiveBlending && o.renderOrder === 3 && o.visible)
    fx.update(frame([disco], T0 + 5_000, { still: true }))
    const where = spots().map((s) => s.position.clone())
    const colour = spots().map((s) => (s.material as THREE.MeshBasicMaterial).color.getHex())
    expect(where.length).toBe(14)
    fx.update(frame([disco], T0 + 9_000, { still: true }))
    expect(spots().map((s) => s.position)).toEqual(where)
    expect(spots().map((s) => (s.material as THREE.MeshBasicMaterial).color.getHex())).toEqual(colour)
    fx.dispose()
  })
})
