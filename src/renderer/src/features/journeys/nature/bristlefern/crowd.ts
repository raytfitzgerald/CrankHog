import { pick } from '@core/nature'
import { FIGURES, streetAt, townsfolk, walkers, type Person } from '@core/nature/bristlefern-city'
import { CASTLE, CITY } from '@core/nature/bristlefern-shape'
import * as THREE from 'three'
import type { ShapeMaker } from './shape-client'
import { castleFolk } from './yards'

// The people of the city and the castle. All of them would be a lot to draw, so
// only those near the rider are: a few figures, each drawn many times at once
// in robes of their own. They shift from foot to foot in the shader (stone.ts),
// and some walk up and down the street.

/** How far off someone's still drawn, and how far the rider goes before that's looked at again. */
export const NEAR_M = 150
const AGAIN_M = 8
/** The most of one figure drawn at once. */
export const MOST = 64

const M = new THREE.Matrix4()
const E = new THREE.Euler()
const Q = new THREE.Quaternion()
const P = new THREE.Vector3()
const S = new THREE.Vector3()

export class Crowd {
  readonly group = new THREE.Group()
  private readonly standing: Person[] = [...townsfolk(), ...castleFolk()]
  private readonly walking = walkers()
  private readonly meshes: THREE.InstancedMesh[] = []
  /** Which walker each mesh's places are for, after those standing. */
  private readonly onFoot: { mesh: THREE.InstancedMesh; slot: number; who: number }[] = []
  private asked = false
  private at = { x: Infinity, y: Infinity }

  constructor(private readonly shapes: ShapeMaker, private readonly robes: THREE.Material) {
    this.group.visible = false
  }

  private make(): void {
    this.asked = true
    for (let f = 0; f < FIGURES; f++) {
      this.shapes.ask(({ pieces }) => {
        const g = pieces[0]!
        g.setAttribute('life', new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3), 3))
        const m = new THREE.InstancedMesh(g, this.robes, MOST)
        m.count = 0
        m.castShadow = m.receiveShadow = true
        m.boundingSphere = new THREE.Sphere()
        m.userData.figure = f
        this.meshes.push(m)
        this.group.add(m)
        m.updateMatrixWorld(true)
        this.at.x = Infinity
      }, 'figure', [f])
    }
  }

  private walker(i: number, seconds: number): { x: number; y: number; z: number; turn: number } {
    const w = this.walking[i]!
    const [from, long] = [CITY.from + 22, CITY.to - CITY.from - 44]
    const gone = (((w.m - from + w.speed * seconds) % long) + long) % long
    const s = streetAt(from + gone, w.right)
    return { x: s.x, y: s.y, z: s.z - 0.04, turn: Math.PI - s.heading + (w.speed < 0 ? Math.PI : 0) }
  }

  private choose(x: number, y: number, seconds: number): void {
    this.onFoot.length = 0
    for (const mesh of this.meshes) {
      const life = mesh.geometry.getAttribute('life') as THREE.InstancedBufferAttribute
      const f = mesh.userData.figure as number
      let n = 0
      this.standing.forEach((p, i) => {
        if (p.figure !== f || n >= MOST || Math.hypot(p.x - x, p.y - y) > NEAR_M) return
        mesh.setMatrixAt(n, M.compose(P.set(p.x, p.z, -p.y), Q.setFromEuler(E.set(0, p.turn, 0)), S.setScalar(p.size)))
        life.setXYZ(n++, pick(i, 91) * 6.28, p.robe, 0)
      })
      this.walking.forEach((w, who) => {
        if (w.figure !== f || n >= MOST) return
        const at = this.walker(who, seconds)
        if (Math.hypot(at.x - x, at.y - y) > NEAR_M) return
        this.onFoot.push({ mesh, slot: n, who })
        life.setXYZ(n++, pick(who, 92) * 6.28, w.robe, Math.abs(w.speed))
      })
      mesh.count = n
      mesh.boundingSphere!.center.set(x, CASTLE.z - 12, -y)
      mesh.boundingSphere!.radius = NEAR_M + 60
      mesh.instanceMatrix.needsUpdate = life.needsUpdate = true
    }
  }

  update(x: number, y: number, seconds: number): void {
    // the middle of the city and the castle together
    const near = Math.hypot(x + 3500, y + 3050) < 1_250
    if (near && !this.asked) this.make()
    this.group.visible = near
    if (!near || !this.meshes.length) return
    if (Math.hypot(x - this.at.x, y - this.at.y) > AGAIN_M) {
      this.at = { x, y }
      this.choose(x, y, seconds)
    }
    for (const { mesh, slot, who } of this.onFoot) {
      const at = this.walker(who, seconds)
      mesh.setMatrixAt(slot, M.compose(P.set(at.x, at.z, -at.y), Q.setFromEuler(E.set(0, at.turn, 0)), S.setScalar(this.walking[who]!.size)))
      mesh.instanceMatrix.needsUpdate = true
    }
  }
}
