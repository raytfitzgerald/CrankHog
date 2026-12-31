import * as THREE from 'three'
import { countryMaterial, type CountryUniforms } from '../country-shaders'
import type { Flag } from './masonry'

// The two houses' colours, made up for this coast: a silver fern on green for
// Fernhallow, a black tower over three waves for Wrackspire.

export type House = 'fern' | 'wave'

function fern(g: CanvasRenderingContext2D, x: number, y: number, h: number): void {
  g.lineCap = 'round'
  g.lineWidth = h * 0.022
  g.beginPath()
  g.moveTo(x, y)
  g.quadraticCurveTo(x + h * 0.05, y - h * 0.5, x, y - h)
  g.stroke()
  const fronds = 13
  for (let i = 0; i < fronds; i++) {
    const t = i / fronds
    const long = h * 0.36 * Math.pow(1 - t, 0.75) * (0.6 + 0.45 * Math.min(1, t * 5))
    const wide = h * 0.03 * (1 - t * 0.6)
    for (const s of [-1, 1]) {
      g.save()
      g.translate(x + h * 0.0475 * Math.sin(t * Math.PI), y - h * (0.12 + 0.86 * t))
      g.rotate(s * (0.95 - 0.25 * t))
      g.beginPath()
      g.moveTo(0, 0)
      g.quadraticCurveTo(-wide, -long * 0.5, 0, -long)
      g.quadraticCurveTo(wide, -long * 0.5, 0, 0)
      g.fill()
      g.restore()
    }
  }
}

function drawn(house: House): THREE.Texture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 384
  const g = c.getContext('2d')!
  g.scale(0.5, 0.5)
  g.fillStyle = house === 'fern' ? '#17452f' : '#b9b19c'
  g.fillRect(0, 0, 512, 768)
  g.fillStyle = g.strokeStyle = house === 'fern' ? '#d9ddd6' : '#17191d'
  g.lineWidth = 14
  g.strokeRect(26, 26, 460, 716)
  if (house === 'fern') fern(g, 256, 650, 500)
  else {
    g.lineWidth = 26
    for (let k = 0; k < 3; k++) {
      g.beginPath()
      for (let x = 70; x <= 442; x += 4) g.lineTo(x, 470 + k * 80 + 26 * Math.sin((x - 70) / 59))
      g.stroke()
    }
    g.beginPath()
    g.moveTo(256, 110)
    g.lineTo(330, 390)
    g.lineTo(182, 390)
    g.fill()
    g.fillRect(150, 300, 28, 90)
    g.fillRect(334, 300, 28, 90)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** Hung on a wall: its top's middle, the way it faces, and its size. */
export interface Hanging {
  x: number
  y: number
  z: number
  turn: number
  w: number
  h: number
}

export function clothMaterial(shared: CountryUniforms, seconds: { value: number }, house: House): THREE.MeshLambertMaterial {
  return countryMaterial(
    shared,
    {
      name: 'coast-cloth',
      uniforms: { seconds },
      // `loose` is how far a point is from where it's held, and `blown` the way it goes
      vertexHead: 'attribute float loose;attribute vec3 blown;uniform float seconds;',
      vertex: 'transformed+=blown*loose*(sin(loose*1.3-seconds*2.6+position.x*.7)*.22+sin(loose*2.9-seconds*4.1)*.08);',
    },
    { map: drawn(house), side: THREE.DoubleSide },
  )
}

/** Every banner and flag of a place in one mesh. */
export function cloths(hung: readonly Hanging[], flags: readonly Flag[], m: THREE.Material): THREE.Mesh {
  const at: number[] = []
  const normal: number[] = []
  const uv: number[] = []
  const loose: number[] = []
  const blown: number[] = []
  const idx: number[] = []
  const sheet = (nu: number, nv: number, spot: (u: number, v: number) => { at: [number, number, number]; uv: [number, number]; loose: number }, out: readonly [number, number, number]) => {
    const from = at.length / 3
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const s = spot(i / nu, j / nv)
        at.push(...s.at)
        uv.push(...s.uv)
        loose.push(s.loose)
        blown.push(...out)
        normal.push(...out)
        if (i === nu || j === nv) continue
        const k = from + j * (nu + 1) + i
        idx.push(k, k + nu + 1, k + 1, k + 1, k + nu + 1, k + nu + 2)
      }
    }
  }
  for (const b of hung) {
    const [c, s] = [Math.cos(b.turn), Math.sin(b.turn)]
    sheet(3, 8, (u, v) => ({ at: [b.x + (u - 0.5) * b.w * c, b.y - v * b.h, b.z - (u - 0.5) * b.w * s], uv: [u, 1 - v], loose: v * 1.4 }), [s, 0, c])
  }
  for (const f of flags) {
    const [c, s] = [Math.cos(f.turn), Math.sin(f.turn)]
    // it tapers and sags away from its pole; the picture lies on its side
    sheet(12, 1, (u, v) => ({
      at: [f.x + u * f.w * c, f.y + (0.5 - v) * f.h * (1 - 0.55 * u) - u * u * 0.9, f.z - u * f.w * s], uv: [v, 1 - u], loose: u * f.w * 0.6,
    }), [s, 0, c])
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setAttribute('loose', new THREE.Float32BufferAttribute(loose, 1))
  g.setAttribute('blown', new THREE.Float32BufferAttribute(blown, 3))
  g.setIndex(idx)
  g.computeBoundingSphere()
  return new THREE.Mesh(g, m)
}
