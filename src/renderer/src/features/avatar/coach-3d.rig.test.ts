import * as THREE from 'three'
import type * as Loader from 'three/addons/loaders/GLTFLoader.js'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { coachAvatar, type CoachFace } from '@core/avatar/coaches'
import type { Look } from '@core/wardrobe'
import { EYES, RiderRig } from '../journeys/rider/rider-rig'
import { BELLY, bareHeadFor, bellyAt, dressCoach } from './coach-3d'

// The coaches on the road's real rider (rider.glb, read from disk): what
// coach-3d.ts does to the body has to hold on its tilted spine, which a
// stand-in skeleton can't show.

vi.mock('three/addons/loaders/GLTFLoader.js', async (original) => {
  const real = await original<typeof Loader>()
  // the models read from disk in place of a fetch (the tests run in Node, from the repository's root; the page's
  // TypeScript has no Node types, hence the untyped import)
  const fs = (await import(/* @vite-ignore */ ['node', 'fs'].join(':'))) as { readFileSync(path: string): Uint8Array }
  const root = (globalThis as unknown as { process: { cwd(): string } }).process.cwd()
  const bytes = (name: string): ArrayBuffer => {
    const b = fs.readFileSync(`${root}/src/renderer/src/features/journeys/rider/${name}`)
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer
  }
  class FromDisk extends real.GLTFLoader {
    override loadAsync(url: string): Promise<Loader.GLTF> {
      return new Promise((done, fail) => this.parse(bytes(String(url).includes('female') ? 'rider-female.glb' : 'rider.glb'), '', done, fail))
    }
  }
  return { ...real, GLTFLoader: FromDisk }
})

beforeAll(() => {
  // the back patch is painted on a canvas; nothing here looks at it
  const ctx = new Proxy({}, { get: (_t, k) => (k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 10 }) : () => undefined), set: () => true })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D)
})

const kitOf = (l: Look) => ({ jersey: l.jersey.base, shorts: l.pants.base, skin: l.body.skin, helmet: l.helmet.shell, frame: l.bike.colour })
/** A coach standing as the avatar builds them, with `face` changed as given. */
async function build(id: string, face: Partial<CoachFace> = {}): Promise<RiderRig> {
  const c = coachAvatar(id)!
  const wear: Look = { ...c.look, eyewear: { ...c.look.eyewear, shape: 'none' } }
  const f = { ...c.face, ...face }
  const rig = await RiderRig.create(kitOf(wear), wear, { closeUp: true, bareHead: bareHeadFor(f) })
  dressCoach(rig, f, wear)
  return rig
}
const skinned = (rig: RiderRig): THREE.SkinnedMesh => {
  let m: THREE.SkinnedMesh | null = null
  rig.model.traverse((o) => {
    if ((o as THREE.SkinnedMesh).isSkinnedMesh) m = o as THREE.SkinnedMesh
  })
  return m!
}
/** A bone's place and turn in the rig, as a matrix. */
const frame = (rig: RiderRig, n: string) => {
  rig.root.updateMatrixWorld(true)
  return new THREE.Matrix4().copy(rig.root.matrixWorld).invert().multiply(rig.bone(n).matrixWorld)
}
/** The widest the body is across at height `y`, standing as modelled. */
function across(rig: RiderRig, y: number): number {
  const m = skinned(rig)
  let w = 0
  rig.posed(() => {
    rig.toRest()
    const pos = m.geometry.getAttribute('position')
    const v = new THREE.Vector3()
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld)
      if (Math.abs(v.y - y) < 0.01 && Math.abs(v.x) < 0.3) w = Math.max(w, Math.abs(v.x))
    }
  })
  return w
}

describe('a wide coach on the real rider', () => {
  it('grows a belly, low on the waist, and nothing at the hips or the chest', () => {
    expect(bellyAt(0.9, 1, 1.4)).toBe(0)
    expect(bellyAt(1.4, 1, 1.4)).toBe(0)
    expect(bellyAt(1.18, 1, 1.4)).toBeGreaterThan(0.95)
    expect(bellyAt(1.18, 1, 1.4)).toBeGreaterThan(bellyAt(1.3, 1, 1.4))
  })

  it('is wider at the waist and the same everywhere else, with every bone, the head and the arms where they were', async () => {
    const [wide, plain] = await Promise.all([build('fat-guy'), build('fat-guy', { wide: false })])
    const waist = wide.bone('spine_01').getWorldPosition(new THREE.Vector3()).y + 0.04
    expect(across(wide, waist)).toBeGreaterThan(across(plain, waist) * (1 + BELLY.across * 0.5))
    const chest = plain.bone('spine_03').getWorldPosition(new THREE.Vector3()).y + 0.06
    expect(across(wide, chest)).toBeCloseTo(across(plain, chest), 4)
    for (const n of ['spine_02', 'spine_03', 'neck_01', 'Head', 'clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l'])
      expect(frame(wide, n).toArray().map((x) => x.toFixed(6)), n).toEqual(frame(plain, n).toArray().map((x) => x.toFixed(6)))
    wide.dispose()
    plain.dispose()
  })

  it('keeps its face on its head: the eyes on the skin, as without the belly', async () => {
    for (const id of ['fat-guy', 'shrek']) {
      const rig = await build(id)
      // where an eye goes (avatar-3d.ts's Face puts them on the head bone, on EYES), and the nearest skin in front of it
      const eyes = EYES[rig.sex]
      const m = skinned(rig)
      let gap = Infinity
      rig.posed(() => {
        rig.toRest()
        const eye = new THREE.Vector3(eyes.x, eyes.y, eyes.z)
        const pos = m.geometry.getAttribute('position')
        const v = new THREE.Vector3()
        for (let i = 0; i < pos.count; i++) gap = Math.min(gap, v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).distanceTo(eye))
      })
      expect(gap * 1000, `${id}: mm from the eye to the skin`).toBeLessThan(20)
      rig.dispose()
    }
  })
})
