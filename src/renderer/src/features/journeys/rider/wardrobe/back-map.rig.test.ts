import * as THREE from 'three'
import type * as Loader from 'three/addons/loaders/GLTFLoader.js'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { CAPES, CATALOG, resolveLook, type Look, type Outfit } from '@core/wardrobe'
import { RiderRig, type RiderMotion } from '../rider-rig'
import { Extras3D } from './extras-3d/frame'

// Nothing worn on the back goes through anything else worn there: every back item over the breastplate and its cape, on
// the road's real rider (rider.glb, read from disk, as the Spartan's test does). A new back item is checked by being in
// the catalogue.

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

const RIDING: RiderMotion = { cadence: 85, speedMps: 9, standing: false, grip: 'hoods', effort: 0.7 }

async function dressed(o: Partial<Outfit>, sex: 'male' | 'female' = 'male') {
  const l = resolveLook(o, '#1e59cd')
  const look: Look = { ...l, body: { ...l.body, sex } }
  const rig = await RiderRig.create({ jersey: look.jersey.base, shorts: look.pants.base, skin: look.body.skin, helmet: look.helmet.shell, frame: look.bike.colour }, look)
  const extras = new Extras3D(rig)
  return { rig, extras, look }
}
type Dressed = Awaited<ReturnType<typeof dressed>>
const ride = ({ rig, extras }: Dressed, frames: number) => {
  for (let i = 0; i < frames; i++) {
    rig.update(1 / 30, RIDING)
    extras.update(1 / 30, { speedMps: 9, effort: 0.7, gradePct: 0, moving: true, still: false })
  }
  rig.root.updateMatrixWorld(true)
}
/** What hangs off the chest, solid, and which of it the rider had on before. */
const onChest = (rig: RiderRig): Set<THREE.Mesh> => {
  const all = new Set<THREE.Mesh>()
  rig.bone('spine_03').traverseVisible((o) => {
    const m = o as THREE.Mesh
    if (m.isMesh && ![m.material].flat().some((x) => x.transparent)) all.add(m)
  })
  return all
}
/** How much of the further half of what's carried (so not its straps, which lie closer in) is lost under the cape. */
function buried(rig: RiderRig, carried: THREE.Mesh[]): number {
  const cape = rig.cape!
  const chest = (cape.between as { frame: THREE.Object3D }).frame
  const into = chest.matrixWorld.clone().invert()
  const points: { at: THREE.Vector3; z: number }[] = []
  for (const m of carried) {
    const pos = m.geometry.getAttribute('position')
    for (let i = 0; i < pos.count; i += Math.ceil(pos.count / 400)) {
      const at = new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld)
      points.push({ at, z: at.clone().applyMatrix4(into).z })
    }
  }
  const far = points.sort((a, b) => a.z - b.z).slice(0, Math.ceil(points.length / 2))
  const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, 0, -1).transformDirection(chest.matrixWorld), 0, 0.3)
  cape.mesh.geometry.computeBoundingSphere()
  return far.filter(({ at }) => (ray.ray.origin.copy(at), ray.intersectObject(cape.mesh, false).length > 0)).length / far.length
}

const BACKS = CATALOG.filter((i) => i.slot === 'back' && i.id !== 'back.none').map((i) => i.id)
const capeItem = (id: string) => (CAPES as ReadonlySet<string>).has(id.slice(5))

describe('what’s on the back, over the breastplate', { timeout: 60_000 }, () => {
  it('lies over the cape, never through it', async () => {
    const d = await dressed({ jersey: 'jersey.cuirass' })
    const bare = onChest(d.rig)
    const found: Record<string, number> = {}
    for (const id of BACKS.filter((b) => !capeItem(b) && b !== 'back.shield')) {
      d.extras.wear(resolveLook({ jersey: 'jersey.cuirass', back: id }, '#1e59cd'))
      ride(d, 25)
      const on = [...onChest(d.rig)].filter((m) => !bare.has(m))
      expect(on.length, id).toBeGreaterThan(0)
      found[id] = buried(d.rig, on)
    }
    // (the shell's rim goes round the shoulders, under the cape's pins)
    for (const [id, share] of Object.entries(found)) expect(share, id).toBeLessThan(id === 'back.shell' ? 0.1 : 0.03)
  })

  it('hides the breastplate’s cape under another cape, and brings it back', async () => {
    const d = await dressed({ jersey: 'jersey.cuirass' })
    for (const id of BACKS) {
      d.extras.wear(resolveLook({ jersey: 'jersey.cuirass', back: id }, '#1e59cd'))
      expect(d.rig.cape!.mesh.visible, id).toBe(!capeItem(id))
    }
    d.extras.wear(d.look)
    expect(d.rig.cape!.mesh.visible).toBe(true)
  })

  it('takes a costume’s own backpack off for a back item, and puts it back', async () => {
    const d = await dressed({ jersey: 'jersey.astro' })
    d.extras.wear(d.look)
    const own = onChest(d.rig).size
    d.extras.wear(resolveLook({ jersey: 'jersey.astro', back: 'back.cape' }, '#1e59cd'))
    const caped = onChest(d.rig).size
    d.extras.wear(d.look)
    expect(onChest(d.rig).size).toBe(own)
    expect(caped).toBeLessThan(own)
  })
})
