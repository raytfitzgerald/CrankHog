import { beforeAll, describe, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import { curlUp, hasCurl, posedBox } from './curl'
import { MAKERS, type PetId } from './makers'
import { cast } from './mould'

// A 2D context that takes any drawing (happy-dom has none), for the hides and feathers painted on canvases.
const anything: ProxyHandler<object> = {
  get: (_t, key) => (key === 'canvas' ? document.createElement('canvas') : typeof key === 'string' && /^create/.test(key) ? () => ({ addColorStop: () => undefined }) : () => undefined),
  set: () => true,
}
beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => new Proxy({}, anything) as unknown as CanvasRenderingContext2D)
})

const ids = Object.keys(MAKERS) as PetId[]
const make = (id: PetId) => cast(null, true, MAKERS[id]).made
const lengthOf = (o: THREE.Object3D): number => {
  const d = posedBox(o).getSize(new THREE.Vector3())
  return Math.max(d.x, d.z)
}

describe('the pets asleep on the rug', { timeout: 60_000 }, () => {
  it('has a way to sleep for every pet there is', () => {
    expect(ids.filter((id) => !hasCurl(id))).toEqual([])
  })

  it('lies each one on the floor, over its own middle', () => {
    for (const id of ids) {
      const b = posedBox(curlUp(id, make(id)).obj)
      const mid = b.getCenter(new THREE.Vector3())
      expect(b.min.y, id).toBeCloseTo(0, 2)
      expect(Math.abs(mid.x) + Math.abs(mid.z), id).toBeLessThan(0.02)
      expect(lengthOf(curlUp(id, make(id)).obj), id).toBeGreaterThan(0.1)
    }
  })

  it('curls the long ones up shorter than they stand', () => {
    for (const id of ['pet.dog', 'pet.hatchling', 'pet.drake', 'pet.dragon', 'pet.elder', 'pet.phoenix', 'pet.shark'] as PetId[]) {
      const up = make(id)
      up.update(0, 0)
      const was = lengthOf(up.obj)
      expect(lengthOf(curlUp(id, make(id)).obj), id).toBeLessThan(was * 0.85)
    }
  })

  it('breathes, but for the ones that are switched off', () => {
    for (const id of ids) {
      const c = curlUp(id, make(id))
      const was = posedBox(c.obj).max.y
      c.breathe(1)
      const now = posedBox(c.obj).max.y
      if (id === 'pet.drone' || id === 'pet.ufo') expect(now, id).toBe(was)
      else expect(now, id).not.toBe(was)
    }
  })

  it('lies a pet it has never met down as it is', () => {
    const b = posedBox(curlUp('pet.new', make('pet.dog')).obj)
    expect(hasCurl('pet.new')).toBe(false)
    expect(b.min.y).toBeCloseTo(0, 2)
    expect(b.isEmpty()).toBe(false)
  })
})
