import * as THREE from 'three'
import type * as Loader from 'three/addons/loaders/GLTFLoader.js'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { resolveLook, type Look, type Outfit } from '@core/wardrobe'
import { RiderRig, type RiderMotion } from '../../rider-rig'
import { Extras3D } from '../extras-3d/frame'

// The desert outfit on the road's real rider (rider.glb, read from disk, as the Spartan's test does): whole on
// either body, light enough to ride in, and each piece worn alone.

vi.mock('three/addons/loaders/GLTFLoader.js', async (original) => {
  const real = await original<typeof Loader>()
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
  const ctx = new Proxy({}, { get: (_t, k) => (k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 10 }) : () => undefined), set: () => true })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D)
})

const OUTFIT: Partial<Outfit> = { helmet: 'helmet.desert', jersey: 'jersey.desert', pants: 'pants.desert' }
const ON_TOP = { eyewear: 'eyewear.desert', back: 'back.desert' }
const RIDING: RiderMotion = { cadence: 85, speedMps: 9, standing: false, grip: 'hoods', effort: 0.7 }

async function dressed(o: Parameters<typeof resolveLook>[0], sex: 'male' | 'female' = 'male') {
  const l = resolveLook(o, '#1e59cd')
  const look: Look = { ...l, body: { ...l.body, sex } }
  const rig = await RiderRig.create({ jersey: look.jersey.base, shorts: look.pants.base, skin: look.body.skin, helmet: look.helmet.shell, frame: look.bike.colour }, look)
  const extras = new Extras3D(rig)
  extras.wear(look)
  for (let i = 0; i < 5; i++) {
    rig.update(1 / 30, RIDING)
    extras.update(1 / 30, { speedMps: 9, effort: 0.7, gradePct: 0, moving: true, still: false })
  }
  return { rig, extras }
}
const meshes = (o: THREE.Object3D): THREE.Mesh[] => {
  const all: THREE.Mesh[] = []
  o.traverse((m) => {
    if ((m as THREE.Mesh).isMesh) all.push(m as THREE.Mesh)
  })
  return all
}
const triangles = (o: THREE.Object3D) => meshes(o).reduce((n, m) => n + (m.geometry.index?.count ?? m.geometry.getAttribute('position').count) / 3, 0)
const finite = (o: THREE.Object3D) => meshes(o).every((m) => (m.geometry.getAttribute('position').array as Float32Array).every(Number.isFinite))

describe('the desert outfit', { timeout: 30_000 }, () => {
  it('is whole, and light enough for a ride, on both bodies', async () => {
    for (const sex of ['male', 'female'] as const) {
      const { rig, extras } = await dressed({ ...OUTFIT, ...ON_TOP }, sex)
      expect(finite(rig.root), sex).toBe(true)
      expect(triangles(rig.root), sex).toBeLessThan(140_000)
      extras.dispose()
    }
  })

  it('adds something of its own for each piece worn alone', async () => {
    const bare = triangles((await dressed({})).rig.root)
    for (const o of [{ jersey: OUTFIT.jersey! }, { pants: OUTFIT.pants! }, { back: ON_TOP.back }, { eyewear: ON_TOP.eyewear }]) {
      const { rig } = await dressed(o)
      expect(finite(rig.root), JSON.stringify(o)).toBe(true)
      expect(triangles(rig.root), JSON.stringify(o)).toBeGreaterThan(bare + 500)
    }
    // the hood is in place of the helmet, cut to the head
    const { rig } = await dressed({ helmet: OUTFIT.helmet! })
    const hood = rig.bone('Head').children.filter((c) => c instanceof THREE.Group && triangles(c) > 500)
    expect(hood.length).toBeGreaterThanOrEqual(2)
    expect(Number.isFinite(rig.crownY)).toBe(true)
  })

  it('hangs the cloak from the shoulders down behind, off the ground, and takes it off again', async () => {
    for (const sex of ['male', 'female'] as const) {
      const { rig, extras } = await dressed({ back: ON_TOP.back }, sex)
      const cloth = meshes(rig.root).find((m) => (m.material as THREE.Material).customProgramCacheKey() === 'crankhog-desert-cloak')!
      const box = new THREE.Box3().setFromObject(cloth)
      expect(box.min.y, sex).toBeGreaterThan(0)
      expect(box.max.y, sex).toBeGreaterThan(1)
      const neck = rig.bone('neck_01').getWorldPosition(new THREE.Vector3())
      expect(box.min.z, sex).toBeLessThan(neck.z - 0.4)
      extras.dispose()
      expect(cloth.parent, sex).toBeNull()
    }
  })
})
