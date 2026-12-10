import { beforeAll, describe, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import { CATALOG, EXTRA_SLOTS, resolveLook } from '@core/wardrobe'
import { extraIds, type Kx, type Ride3D } from './frame'
import { ITEMS } from './items'

// A 2D context that takes any drawing (happy-dom has none), for the items painted on canvases.
const anything: ProxyHandler<object> = {
  get: (_t, key) => (key === 'canvas' ? document.createElement('canvas') : typeof key === 'string' && /^create/.test(key) ? () => ({ addColorStop: () => undefined }) : () => undefined),
  set: () => true,
}
beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => new Proxy({}, anything) as unknown as CanvasRenderingContext2D)
})

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
/** What a rider gives an item to build on, without the model: frames, the bike's points and two wheels. */
function kx(ride: Partial<Ride3D> = {}): Kx {
  const scene = new THREE.Group()
  const wheels = [new THREE.Group(), new THREE.Group()]
  wheels[0]!.position.set(0, 0.34, -0.5)
  wheels[1]!.position.set(0, 0.34, 0.5)
  const bike = new THREE.Group()
  bike.add(...wheels)
  const helmet = new THREE.Group()
  return {
    rig: {} as Kx['rig'],
    scene,
    head: new THREE.Group(),
    back: new THREE.Group(),
    pelvis: new THREE.Group(),
    bike,
    eyes: v(0.033, 0.03, 0.08),
    helmTop: 0.105,
    helmet,
    backZ: -0.12,
    saddle: v(0, 0.9, -0.2),
    bar: v(0, 0.98, 0.42),
    rear: wheels[0]!.position.clone(),
    front: wheels[1]!.position.clone(),
    wheels,
    ride: { speedMps: 8, effort: 0.7, gradePct: 0, moving: true, still: false, ...ride },
    toRider: (obj, p) => scene.worldToLocal(obj.localToWorld(p)),
  }
}

const extras = CATALOG.filter((i) => (EXTRA_SLOTS as readonly string[]).includes(i.slot) && !i.id.endsWith('.none'))

describe('the extras in 3D', () => {
  it('has a model for every extra on the minutes ladder, and nothing else', () => {
    expect(Object.keys(ITEMS).sort()).toEqual(extras.map((i) => i.id).sort())
  })

  it('wears only what a look has in the extra slots', () => {
    expect(extraIds(resolveLook({}, '#1e59cd'))).toEqual([])
    expect(extraIds(resolveLook({ hat: 'hat.crown', pet: 'pet.dragon', jersey: 'jersey.tux' }, '#1e59cd'))).toEqual(['hat.crown', 'pet.dragon'])
  })

  it('builds every model onto the rider, and moves it on in any ride without breaking', () => {
    for (const item of extras) {
      const k = kx()
      const built = ITEMS[item.id]!.build(k)
      // the afterimages are the rider drawn again (Extras3D.drawPasses), with nothing of their own
      expect(built.objs.length > 0 || built.ghosts === true, item.id).toBe(true)
      for (const o of built.objs) expect(o.parent, item.id).not.toBeNull()
      built.show?.()
      for (const ride of [{}, { effort: 1.3, gradePct: 6 }, { moving: false, speedMps: 0, effort: 0 }, { preview: true }]) {
        Object.assign(k.ride, ride)
        for (const t of [0, 0.4, 2.7]) built.update?.(t, 1 / 30)
      }
      built.hide?.()
      for (const o of built.objs)
        o.traverse((x) => {
          const m = x as THREE.Mesh
          if (m.geometry) {
            const pos = m.geometry.getAttribute('position')
            if (pos) for (let i = 0; i < pos.count * pos.itemSize; i++) expect(Number.isFinite(pos.array[i]), `${item.id} ${x.name || x.type}`).toBe(true)
          }
        })
    }
  })

  it('breathes the dragon’s fire over FTP, and the elder’s on a climb', () => {
    const fireOf = (id: string, ride: Partial<Ride3D>) => {
      const k = kx(ride)
      const built = ITEMS[id]!.build(k)
      built.update?.(0.5, 1 / 30)
      const points = built.objs.find((o) => (o as THREE.Points).isPoints)
      return points?.visible
    }
    expect(fireOf('pet.dragon', { effort: 1.1 })).toBe(true)
    expect(fireOf('pet.dragon', { effort: 0.8 })).toBe(false)
    expect(fireOf('pet.elder', { gradePct: 4 })).toBe(true)
    expect(fireOf('pet.elder', { gradePct: 1 })).toBe(false)
  })
})
