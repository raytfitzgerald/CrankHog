import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import type { BikeLook } from '@core/wardrobe'
import { barClamp, barCurve, dropsGrip, gripHalfWidth, hasDrops, isFlatBar, TUBE_SCALE } from './bikes'

const FRAMES: BikeLook['frame'][] = ['road', 'steel', 'aero', 'track', 'tt', 'gravel', 'chariot', 'mtb']
const bar = new THREE.Vector3(0, 1, 0.5)

describe('the bars', () => {
  it('has drops on every bike but the bullhorned track and TT bikes, the flat-barred mountain bike and the chariot, which has reins', () => {
    expect(FRAMES.filter((f) => !hasDrops(f))).toEqual(['track', 'tt', 'chariot', 'mtb'])
    expect(dropsGrip('track', 1, bar)).toBeNull()
    expect(dropsGrip('tt', -1, bar)).toBeNull()
    expect(dropsGrip('mtb', 1, bar)).toBeNull()
  })

  it('knows every frame’s tubes', () => {
    for (const f of FRAMES) expect(TUBE_SCALE[f], f).toBeGreaterThan(0)
  })

  it('runs a flat bar out wide to the grips, under the hands, with no drop below the clamp', () => {
    expect(FRAMES.filter(isFlatBar)).toEqual(['mtb'])
    for (const sx of [-1, 1]) {
      const pts = barCurve('mtb', sx, bar)
      const end = pts[pts.length - 1]!
      expect(Math.abs(end.x)).toBeGreaterThan(gripHalfWidth('mtb') + 0.03)
      for (const p of pts) expect(p.y).toBeGreaterThanOrEqual(bar.y)
    }
    // the hands rest on the bar: the grip under the wrist is a few centimetres ahead of it and just below
    const hood = new THREE.Vector3(0.31, 1, 0.4)
    const clamp = barClamp('mtb', hood)
    const grip = barCurve('mtb', 1, clamp).reduce((a, b) => (Math.abs(b.x - 0.31) < Math.abs(a.x - 0.31) ? b : a))
    expect(grip.z - hood.z).toBeGreaterThan(0.03)
    expect(grip.z - hood.z).toBeLessThan(0.09)
    expect(hood.y - grip.y).toBeGreaterThan(0)
    expect(hood.y - grip.y).toBeLessThan(0.04)
  })

  it('puts a hand in the drops on the bar, flared out with a gravel bar', () => {
    for (const frame of FRAMES.filter(hasDrops)) {
      for (const sx of [-1, 1]) {
        const grip = dropsGrip(frame, sx, bar)!
        // the drop's bend, between its points at 12 and 14 cm below the clamp
        const [, , , bend, end] = barCurve(frame, sx, bar)
        const nearest = new THREE.Line3(bend!, end!).closestPointToPoint(grip, true, new THREE.Vector3())
        expect(grip.distanceTo(nearest), `${frame} ${sx}`).toBeLessThan(0.02)
        expect(Math.abs(grip.x - bend!.x), `${frame} ${sx}`).toBeLessThan(0.01)
      }
    }
  })
})
