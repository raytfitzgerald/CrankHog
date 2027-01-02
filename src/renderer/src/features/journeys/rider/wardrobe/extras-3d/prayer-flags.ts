import * as THREE from 'three'
import { SUMMIT } from '@core/wardrobe'
import type { Built, Kx } from './frame'

// The prayer flags, earned for Everest and back in one ride: two strings off the back of the saddle, streaming out
// behind once the bike rolls and hanging down when it stops. One mesh for the cloth and one for the strings, their
// corners moved each frame.

const STRINGS = 2
const FLAGS = 9
/** A flag's corners: along the string and down it. */
const ALONG = 3
const DOWN = 4
const SIZE = { wide: 0.15, tall: 0.17, gap: 0.03 }
const BEADS = 28
const LENGTH = FLAGS * (SIZE.wide + SIZE.gap) + 0.12

export function prayerFlags(k: Kx): Built {
  const per = ALONG * DOWN
  const count = STRINGS * FLAGS * per
  const pos = new Float32Array(count * 3)
  const col = new Float32Array(count * 3)
  const index: number[] = []
  const c = new THREE.Color()
  for (let s = 0; s < STRINGS; s++)
    for (let f = 0; f < FLAGS; f++) {
      const at = (s * FLAGS + f) * per
      for (let i = 0; i < per; i++) {
        // a little darker down by the hem, and sun-faded unevenly from flag to flag
        c.set(SUMMIT.flags[(f + s * 2) % SUMMIT.flags.length]!).multiplyScalar(0.96 - 0.05 * Math.floor(i / ALONG) + 0.04 * ((f * 7 + s * 3) % 3))
        c.toArray(col, (at + i) * 3)
      }
      for (let d = 0; d < DOWN - 1; d++)
        for (let a = 0; a < ALONG - 1; a++) {
          const o = at + d * ALONG + a
          index.push(o, o + ALONG, o + 1, o + 1, o + ALONG, o + ALONG + 1)
        }
    }
  const cloth = new THREE.BufferGeometry()
  cloth.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  cloth.setAttribute('color', new THREE.BufferAttribute(col, 3))
  cloth.setIndex(index)
  const line = new Float32Array(STRINGS * (BEADS - 1) * 2 * 3)
  const cords = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(line, 3))
  const flags = new THREE.Mesh(cloth, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 }))
  const cord = new THREE.LineSegments(cords, new THREE.LineBasicMaterial({ color: SUMMIT.string }))
  flags.frustumCulled = cord.frustumCulled = false
  const g = new THREE.Group()
  g.position.copy(k.saddle).add(new THREE.Vector3(0, -0.03, -0.12))
  g.add(flags, cord)
  k.bike.add(g)

  /** How far out the strings stream, 0 hanging to 1 straight behind. */
  let out = 0
  const p = new THREE.Vector3()
  /** The string `s` at `u` metres along it. */
  const on = (s: number, u: number, t: number): THREE.Vector3 => {
    const side = s ? -1 : 1
    const loose = Math.min(1, u / 0.5)
    const flap = Math.sin(t * 7.5 - u * 5.2 + s * 2.1) * 0.055 + Math.sin(t * 12.3 - u * 9 + s) * 0.02
    // hanging, a string drapes down from the saddle and lies back along the wheel
    const lean = 0.35 + 0.65 * out
    return p.set(side * (0.03 + u * (0.1 + 0.07 * out)) + flap * loose * (0.15 + out), -u * (0.5 * (1 - out)) - 0.05 * Math.sin((u / LENGTH) * Math.PI) + s * -0.05 + flap * 0.5 * loose * out, -u * lean)
  }
  const lay = (t: number) => {
    for (let s = 0; s < STRINGS; s++) {
      for (let f = 0; f < FLAGS; f++)
        for (let i = 0; i < per; i++) {
          const [a, d] = [(i % ALONG) / (ALONG - 1), Math.floor(i / ALONG) / (DOWN - 1)]
          const u = 0.1 + f * (SIZE.wide + SIZE.gap) + a * SIZE.wide
          const at = on(s, u, t)
          const blow = Math.sin(t * 9 - u * 8 - d * 2.2 + s) * d
          at.x += blow * (0.012 + 0.035 * out)
          at.y -= d * SIZE.tall * (1 - 0.1 * out)
          at.z -= d * 0.06 * out + blow * 0.01
          at.toArray(pos, ((s * FLAGS + f) * per + i) * 3)
        }
      for (let b = 0; b < BEADS - 1; b++)
        for (const e of [0, 1]) on(s, ((b + e) / (BEADS - 1)) * LENGTH, t).toArray(line, (s * (BEADS - 1) * 2 + b * 2 + e) * 3)
    }
    cloth.getAttribute('position').needsUpdate = true
    cords.getAttribute('position').needsUpdate = true
    cloth.computeVertexNormals()
  }
  lay(0)
  return {
    objs: [g],
    update(t, dt) {
      // beside a bike that's standing still they hang, or they'd stream out of the picture
      const want = k.ride.preview ? (k.ride.speedMps > 0 ? 1 : 0.12) : k.ride.moving ? Math.min(1, k.ride.speedMps / 6) : 0
      out = k.ride.still ? want : out + (want - out) * Math.min(1, dt * 1.6)
      lay(t)
    },
  }
}
