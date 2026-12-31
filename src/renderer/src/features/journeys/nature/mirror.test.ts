import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { partSeen } from './country-scene'
import { fenceRound } from './sky-and-water'

describe('the fence round a lake', () => {
  it('has its outermost corners and none inside or along a side', () => {
    const f = fenceRound([[0, 0], [2, 1], [4, 0], [4, 4], [0, 4], [2, 0], [1, 3]])
    expect(f).toHaveLength(4)
    expect(new Set(f.map(String))).toEqual(new Set(['0,0', '4,0', '4,4', '0,4']))
  })
})

describe('the part of the picture a lake is in', () => {
  const cam = new THREE.PerspectiveCamera(55, 2, 0.8, 46_000)
  cam.position.set(0, 3, 0)
  cam.lookAt(0, 3, -100)
  cam.updateMatrixWorld()
  const through = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
  const square = (x: number, z: number, half: number) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE.Vector3(x + a! * half, 0, z + b! * half))

  it('is a small part for a lake far off, and shows it where the whole picture would', () => {
    const lake = square(-100, -400, 50)
    const part = partSeen(through, lake, 400, 200)!
    expect(part.w * part.h).toBeLessThan((400 * 200) / 8)
    for (const p of lake) {
      const whole = p.clone().applyMatrix4(through)
      const cut = p.clone().applyMatrix4(part.through)
      expect(part.x + ((cut.x + 1) / 2) * part.w).toBeCloseTo(((whole.x + 1) / 2) * 400, 3)
      expect(part.y + ((cut.y + 1) / 2) * part.h).toBeCloseTo(((whole.y + 1) / 2) * 200, 3)
      expect(Math.abs(cut.x)).toBeLessThanOrEqual(1)
      expect(Math.abs(cut.y)).toBeLessThanOrEqual(1)
    }
  })

  it('is everything below the horizon for one the rider stands in, and nothing for one behind', () => {
    const part = partSeen(through, square(0, 0, 500), 400, 200)!
    expect([part.x, part.y, part.w]).toEqual([0, 0, 400])
    expect(part.h).toBeLessThan(120)
    expect(partSeen(through, square(0, 400, 50), 400, 200)).toBeNull()
  })
})
