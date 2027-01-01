import * as THREE from 'three'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { pack, unpack } from '../extras-3d/pets/mould'
import { sculptTeam, takeTeam, teamReady } from './horse'

// The horses come from the pets' worker, so a chariot put on at a ride's start never holds up the page.

afterEach(() => vi.unstubAllGlobals())

describe('the war chariot’s horses', () => {
  it('asks the worker for them once, and only for the chariot', async () => {
    const asked: unknown[] = []
    class Sculptor {
      onmessage: ((e: { data: unknown }) => void) | null = null
      postMessage(m: { id: string; lite: boolean }) {
        asked.push(m)
        const { shapes, moved } = pack(sculptTeam())
        const sent = structuredClone(shapes, { transfer: moved })
        queueMicrotask(() => this.onmessage?.({ data: { ...m, shapes: sent } }))
      }
      addEventListener() {}
      terminate() {}
    }
    vi.stubGlobal('Worker', Sculptor)
    const { prepareMount } = await import('../extras-3d/pets/pour')
    await prepareMount('road')
    expect(asked).toEqual([])
    expect(teamReady()).toBe(false)
    await Promise.all([prepareMount('chariot'), prepareMount('chariot')])
    expect(teamReady()).toBe(true)
    await prepareMount('chariot')
    expect(asked).toEqual([{ id: 'team', lite: false }])
  })

  it('arrive as they were sculpted, still on their bones', () => {
    const mould = sculptTeam()
    const before = mould.map((g) => ({ at: g.getAttribute('position').array.slice(), bones: g.getAttribute('skinIndex')?.array.slice(), of: Object.keys(g.attributes).sort() }))
    // the two things a shape can have that aren't sent
    expect(mould.every((g) => !g.groups.length && Object.values(g.attributes).every((x) => !x.normalized))).toBe(true)
    const { shapes, moved } = pack(mould)
    const back = unpack(structuredClone(shapes, { transfer: moved }))
    expect(back.length).toBe(before.length)
    back.forEach((g, i) => {
      expect(g).toBeInstanceOf(THREE.BufferGeometry)
      expect(Object.keys(g.attributes).sort()).toEqual(before[i]!.of)
      expect(g.getAttribute('position').array).toEqual(before[i]!.at)
      expect(g.getAttribute('skinIndex')?.array).toEqual(before[i]!.bones)
    })
    // a set that comes late changes nothing: a chariot may already be made of the first
    expect(() => takeTeam(back)).not.toThrow()
  })
})
