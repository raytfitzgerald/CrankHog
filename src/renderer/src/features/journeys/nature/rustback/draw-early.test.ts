import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { drawEarly } from './draw-early'

const speck = (shadow: boolean) => {
  const mesh = new THREE.Mesh()
  mesh.castShadow = shadow
  return mesh
}
const draw = (mesh: THREE.Mesh) => mesh.visible && (mesh.onAfterRender as () => void)()
const shade = (mesh: THREE.Mesh) => mesh.visible && (mesh.onAfterShadow as () => void)()

describe('drawing with a material early', () => {
  it('waits for the scene to have its lights, then draws once', () => {
    const mesh = speck(false)
    const step = drawEarly([mesh])
    expect(mesh.visible).toBe(false)
    for (let i = 0; i < 4; i++) step()
    expect(mesh.visible).toBe(true)
    draw(mesh)
    for (let i = 0; i < 10; i++) step()
    expect(mesh.visible).toBe(false)
  })

  it('stays until its shadow has been drawn too, whichever comes first', () => {
    const [a, b] = [speck(true), speck(true)]
    const step = drawEarly([a, b])
    for (let i = 0; i < 4; i++) step()
    draw(a)
    shade(b)
    expect([a.visible, b.visible]).toEqual([true, true])
    shade(a)
    draw(b)
    expect([a.visible, b.visible]).toEqual([false, false])
  })
})
