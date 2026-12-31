import * as THREE from 'three'

// Cells, as cooling lava cracks and a wood's crowns stand: how far to the
// middle of the nearest (r), how much further the next one is (g), and two
// numbers of the cell's own (b, a). Worked out once, as eighteen look-ups a
// point would cost more than the rest of the ground.

const ACROSS = 32
const SIZE = 512

/** One picture of 32 by 32 cells that joins up with itself. */
export function cellPicture(): THREE.DataTexture {
  const dice = (i: number, j: number, k: number) => {
    const s = Math.sin(((i + ACROSS) % ACROSS) * 127.1 + ((j + ACROSS) % ACROSS) * 311.7 + k * 74.7) * 43758.5453
    return s - Math.floor(s)
  }
  const spot = new Float32Array(ACROSS * ACROSS * 4)
  for (let j = 0; j < ACROSS; j++) for (let i = 0; i < ACROSS; i++) spot.set([dice(i, j, 0), dice(i, j, 1), dice(i, j, 2), dice(i, j, 3)], (j * ACROSS + i) * 4)
  const px = new Uint8Array(SIZE * SIZE * 4)
  const step = ACROSS / SIZE
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const [u, v] = [(x + 0.5) * step, (y + 0.5) * step]
      const [ci, cj] = [Math.floor(u), Math.floor(v)]
      let [a, b, own] = [9, 9, 0]
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          const o = (((cj + dj + ACROSS) % ACROSS) * ACROSS + ((ci + di + ACROSS) % ACROSS)) * 4
          const dx = ci + di + spot[o]! - u
          const dy = cj + dj + spot[o + 1]! - v
          const d = dx * dx + dy * dy
          if (d < a) [b, a, own] = [a, d, o]
          else if (d < b) b = d
        }
      }
      const o = (y * SIZE + x) * 4
      px[o] = Math.min(255, Math.sqrt(a) * 200)
      px[o + 1] = Math.min(255, (Math.sqrt(b) - Math.sqrt(a)) * 320)
      px[o + 2] = spot[own + 2]! * 255
      px[o + 3] = spot[own + 3]! * 255
    }
  }
  const t = new THREE.DataTexture(px, SIZE, SIZE, THREE.RGBAFormat)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.magFilter = THREE.LinearFilter
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}

/** `cellAt(p, x, y)`: p in cells, x and y how it changes across a pixel. Distances come back in cells. */
export const CELLS = /* glsl */ `
uniform sampler2D cells;
vec4 cellAt(vec2 p,vec2 x,vec2 y){vec4 c=textureGrad(cells,p/32.,x/32.,y/32.);return vec4(c.r*1.275,c.g*.797,c.ba);}
`
