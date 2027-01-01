import * as THREE from 'three'
import { place, coast } from '@core/nature/cindermaw-shape'
import { Sculpt } from '../../rider/wardrobe/extras-3d/pets/sculpt'
import { countryMaterial, type CountryUniforms } from '../country-shaders'
import { BASALT } from './basalt'

// The sea arch off the black sand, and the stacks beside it: melted together
// from a few rounded shapes, as the pets are, then cut into ledges.

/** Where round the island, how far out from the waterline, which way it's turned, and metres to one of its units. */
const ARCH = { deg: 187, offM: 150, turnDeg: 150, unitM: 50 }

const STACKS: readonly (readonly [x: number, z: number, high: number, thick: number])[] = [
  [-2, 0.35, 0.62, 0.2],
  [-2.55, -0.15, 0.36, 0.15],
  [-3.2, 0.5, 0.85, 0.17],
  [-2.2, -0.5, 0.18, 0.12],
]

/** A bump that never repeats where anyone would see it, 0 to 1. */
const lump = (x: number, y: number) => 0.5 + 0.25 * (Math.sin(x * 2.1 + 1.3 * Math.sin(y * 1.7)) + Math.sin(y * 2.7 + 1.1 * Math.sin(x * 2.3 + 2)))

function shape(): THREE.BufferGeometry {
  const s = new Sculpt(0.12, '#ffffff')
  s.ell([0, 0.35, 0], [1.15, 0.75, 0.42], { k: 0.2 })
  s.ell([-0.75, 0.2, 0.05], [0.5, 0.72, 0.45], { k: 0.2 })
  s.ell([0.95, 0.25, -0.05], [0.36, 0.72, 0.36], { k: 0.2 })
  s.ell([1.5, 0.1, 0], [0.6, 0.55, 0.5], { k: 0.25 })
  s.ell([2.2, 0.05, 0.1], [0.6, 0.38, 0.5], { k: 0.25 })
  s.ell([0.17, 0.02, 0], [0.5, 0.66, 1.2], { cut: true, k: 0.08 })
  for (const [x, z, h, r] of STACKS) {
    s.cone([x, -0.3, z], [x + 0.03, h - r * 0.5, z], r * 1.3, r * 0.8, { k: 0.08 })
    s.ell([x + 0.02, h - 0.05, z], [r * 0.95, r * 0.7, r * 0.9], { k: 0.06 })
  }
  const g = s.mesh(0.034, { ao: 0.25 }).geometry()
  const at = g.getAttribute('position')
  const n = g.getAttribute('normal')
  const inside = g.getAttribute('aocc')
  const tone = new Float32Array(at.count * 3)
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)]
    const ledge = (lump(y * 14 + lump(x * 3, z * 3) * 3, 3) - 0.5) * 0.08
    const rough = (lump(x * 7 + z * 4, y * 6 + z * 3) - 0.5) * 0.14 + (lump(x * 19 + z * 12, y * 17) - 0.5) * 0.05
    const worn = -0.07 * Math.exp(-(((y - 0.03) / 0.05) ** 2))
    const out = ledge + rough + worn
    at.setXYZ(i, x + n.getX(i) * out, y + n.getY(i) * out * 0.4, z + n.getZ(i) * out)
    tone.fill(0.35 + 0.65 * inside.getX(i), i * 3, i * 3 + 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(tone, 3))
  g.computeVertexNormals()
  return g
}

export function seaArch(shared: CountryUniforms): THREE.Mesh {
  const m = countryMaterial(shared, {
    name: 'island-arch',
    head: 'varying vec3 vTone;',
    vertexHead: 'varying vec3 vTone;attribute vec3 color;',
    vertex: 'vTone=color;',
    facing: `${BASALT}
      // green on top, where nothing washes it off
      {vec2 P=vWorld.xz-frame.xz;vec3 up=normalize(vNormal);float g=smoothstep(.62,.85,up.y+(fb(P*.12)-.5)*.5)*smoothstep(14.,20.,vWorld.y-frame.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.035,.075,.014),vec3(.12,.17,.03),fb(P*.6)),g);}`,
  })
  const mesh = new THREE.Mesh(shape(), m)
  const [x, y] = place(ARCH.deg, coast(ARCH.deg) + ARCH.offM)
  mesh.position.set(x, 0, -y)
  mesh.rotation.y = (ARCH.turnDeg * Math.PI) / 180
  mesh.scale.setScalar(ARCH.unitM)
  return mesh
}
