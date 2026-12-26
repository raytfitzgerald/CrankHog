import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { leanBody, type LeanBody } from './lean'
import { tailor, type Piece } from './tailor'

/** A tube standing 1 m tall along Y on two bones, the lower half on `pelvis`, the upper on `spine_03`. */
function tube(): THREE.SkinnedMesh {
  const g = new THREE.CylinderGeometry(0.2, 0.2, 1, 12, 10, true)
  g.translate(0, 0.5, 0)
  const n = g.getAttribute('position').count
  const si = new Uint16Array(n * 4)
  const sw = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) {
    si[i * 4] = g.getAttribute('position').getY(i) > 0.5 ? 1 : 0
    sw[i * 4] = 1
  }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4))
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4))
  const bones = ['pelvis', 'spine_03'].map((name) => Object.assign(new THREE.Bone(), { name }))
  const m = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial())
  m.bind(new THREE.Skeleton(bones))
  return m
}
const joint = (b: string) => new THREE.Vector3(0, b === 'neck_01' || b === 'Head' ? 1 : b === 'spine_01' ? 0.4 : 0, 0)
const frameOf = (b: LeanBody) => ({ skin: b.skin, drape: b.drape })
const piece = (p: Partial<Piece>): Piece => ({ from: 'skin', hems: [], off: () => 0, lip: 0, part: 1, jersey: false, colour: () => new THREE.Color('#ff0000'), ...p })

describe('leanBody', () => {
  it('has each place once, slims the chest and leaves the model alone', () => {
    const m = tube()
    const before = m.geometry.getAttribute('position').array.slice()
    const b = leanBody(m, joint)
    // the seam's doubled corners are one
    expect(b.count).toBe(12 * 11)
    expect(m.geometry.getAttribute('position').array).toEqual(before)
    const width = (y: number) => Math.max(...Array.from({ length: b.count }, (_, i) => (Math.abs(b.rest[i * 3 + 1]! - y) < 0.01 ? Math.abs(b.skin[i * 3]!) : 0)))
    expect(width(0.9)).toBeLessThan(width(0.1) * 0.95)
    // worked out once
    expect(leanBody(m, joint)).toBe(b)
  })
})

describe('tailor', () => {
  const body = leanBody(tube(), joint)

  it('cuts clean along a hem, and stands the piece off the body', () => {
    const g = tailor(body, frameOf(body), [piece({ hems: [(p) => p.y - 0.33], off: () => 0.01 })])
    const rest = g.getAttribute('rest')
    const ys = Array.from({ length: rest.count }, (_, i) => rest.getY(i))
    expect(Math.min(...ys)).toBeCloseTo(0.33, 5)
    // an edge all the way round lands on the line, not on the model's own rows
    expect(ys.filter((y) => Math.abs(y - 0.33) < 1e-5).length).toBeGreaterThanOrEqual(12)
    const p = g.getAttribute('position')
    const r = Math.hypot(p.getX(0), p.getZ(0))
    expect(r).toBeGreaterThan(Math.hypot(rest.getX(0), rest.getZ(0)))
  })

  it('turns every edge under when it has a lip, and keeps the bones’ weights whole', () => {
    const open = tailor(body, frameOf(body), [piece({ hems: [(p) => 0.7 - p.y, (p) => p.y - 0.33] })])
    const sewn = tailor(body, frameOf(body), [piece({ hems: [(p) => 0.7 - p.y, (p) => p.y - 0.33], lip: 0.005 })])
    expect(sewn.index!.count).toBeGreaterThan(open.index!.count)
    const w = sewn.getAttribute('skinWeight')
    for (let i = 0; i < w.count; i++) expect(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i)).toBeCloseTo(1, 5)
  })

  it('covers the body once between two pieces cut by the same line', () => {
    const area = (g: THREE.BufferGeometry) => {
      const [p, ix] = [g.getAttribute('rest'), g.index!]
      const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
      let sum = 0
      for (let i = 0; i < ix.count; i += 3) sum += new THREE.Triangle(a.fromBufferAttribute(p, ix.getX(i)), b.fromBufferAttribute(p, ix.getX(i + 1)), c.fromBufferAttribute(p, ix.getX(i + 2))).getArea()
      return sum
    }
    const whole = area(tailor(body, frameOf(body), [piece({})]))
    const halves = area(tailor(body, frameOf(body), [piece({ hems: [(p) => p.y - 0.42] }), piece({ hems: [(p) => 0.42 - p.y] })]))
    expect(halves).toBeCloseTo(whole, 4)
  })
})
