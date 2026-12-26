import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// The trees of the 3D view: broadleaves in clumps of painted leaves on a branching trunk, and
// spruces in whorls of drooping branches. Each is one mesh a unit tall, a few hundred triangles,
// its leaves cards of a picture painted here in code. Their colours carry how deep in the crown a leaf
// is, so a tree has a dark heart and a bright edge without any light being worked out for it.

/** A repeatable run of random numbers from a seed. */
export function randoms(seed: number): () => number {
  let s = (seed * 9301 + 7) % 2_147_483_647
  return () => {
    s = (s * 16_807) % 2_147_483_647
    return s / 2_147_483_647
  }
}

const PICTURE_PX = 512
/** Under each leaf picture is a strip of solid bark, which the trunk and branches are cut from. */
const BARK_PX = 64
const BARK_V = BARK_PX / 2 / (PICTURE_PX + BARK_PX)
/** How far up the whole picture `v` of the leaves' part is. */
const leafV = (v: number) => (BARK_PX + v * PICTURE_PX) / (BARK_PX + PICTURE_PX)

function picture(bark: string, draw: (c: CanvasRenderingContext2D, r: () => number) => void, seed: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = PICTURE_PX
  canvas.height = PICTURE_PX + BARK_PX
  const c = canvas.getContext('2d')!
  draw(c, randoms(seed))
  c.fillStyle = bark
  c.fillRect(0, PICTURE_PX, PICTURE_PX, BARK_PX)
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** A round spray of leaves, the ones in front lighter. */
export const leafPicture = () =>
  picture(
    '#6b5443',
    (c, r) => {
      const leaves = 300
      for (let k = 0; k < leaves; k++) {
        const a = r() * Math.PI * 2
        const d = Math.sqrt(r()) * 205
        const l = 21 + r() * 18
        const front = k / leaves
        c.save()
        c.translate(256 + Math.cos(a) * d, 250 + Math.sin(a) * d * 0.94)
        c.rotate(a + (r() - 0.5) * 1.7)
        c.fillStyle = `hsl(${88 + (r() - 0.5) * 22 + front * 4}, ${42 + r() * 10}%, ${22 + front * 21 + r() * 9}%)`
        c.beginPath()
        c.moveTo(-l, 0)
        c.quadraticCurveTo(-l * 0.1, -l * 0.62, l, 0)
        c.quadraticCurveTo(-l * 0.1, l * 0.62, -l, 0)
        c.fill()
        c.restore()
      }
    },
    11,
  )

/** One drooping branch of a spruce, its stem at the bottom in the middle. */
export const branchPicture = () =>
  picture(
    '#5c4737',
    (c, r) => {
      c.lineWidth = 3.6
      const needle = (x: number, y: number, a: number, l: number, light: number) => {
        c.strokeStyle = `hsl(${98 + r() * 26}, ${32 + r() * 12}%, ${light}%)`
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l)
        c.stroke()
      }
      const twig = (x: number, y: number, a: number, length: number) => {
        for (let s = 0; s < length; s += 3) {
          const px = x + Math.cos(a) * s
          const py = y + Math.sin(a) * s
          const l = 27 * (1 - (s / length) * 0.55)
          const light = 14 + (s / length) * 17 + r() * 8
          needle(px, py, a + 0.75 + r() * 0.3, l, light)
          needle(px, py, a - 0.75 - r() * 0.3, l, light)
          needle(px, py, a + (r() - 0.5) * 0.8, l * 0.8, light + 3)
        }
      }
      for (let k = 0; k < 12; k++) {
        const t = k / 12
        for (const side of [1, -1]) twig(256, 500 - t * 440, -Math.PI / 2 + side, 225 * (1 - t * 0.75))
      }
      twig(256, 505, -Math.PI / 2, 480)
    },
    5,
  )

/** Cards and limbs collected into one mesh. */
class Growth {
  readonly pos: number[] = []
  readonly nor: number[] = []
  readonly uv: number[] = []
  readonly shade: number[] = []
  readonly index: number[] = []
  readonly limbs: THREE.BufferGeometry[] = []

  point(p: THREE.Vector3, n: THREE.Vector3, u: number, v: number, shade: number): void {
    this.pos.push(p.x, p.y, p.z)
    this.nor.push(n.x, n.y, n.z)
    this.uv.push(u, leafV(v))
    this.shade.push(shade, shade, shade)
  }

  get count(): number {
    return this.pos.length / 3
  }

  limb(a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, sides = 6): void {
    const d = b.clone().sub(a)
    const g = new THREE.CylinderGeometry(r1, r0, d.length(), sides, 1, true)
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()))
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
    const uv = g.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, BARK_V)
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(uv.count * 3).fill(0.85), 3))
    this.limbs.push(g)
  }

  done(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.shade, 3))
    g.setIndex(this.index)
    const whole = mergeGeometries([g, ...this.limbs])!
    for (const p of [g, ...this.limbs]) p.dispose()
    return whole
  }
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))

/** A broadleaf a unit tall, its crown `wide` times as broad as an oak's. */
export function broadleaf(seed: number, wide = 1): THREE.BufferGeometry {
  const r = randoms(seed)
  const g = new Growth()
  const middle = new THREE.Vector3(0, 0.62, 0)
  const clumps = [{ at: middle.clone(), r: 0.23 }]
  for (let k = 0; k < 11; k++) {
    const a = k * 2.4 + r()
    const y = -0.2 + (k / 10) * 0.46
    const d = Math.sqrt(Math.max(0.02, 1 - (y / 0.34) ** 2)) * 0.22 * wide
    clumps.push({ at: new THREE.Vector3(Math.cos(a) * d, 0.62 + y, Math.sin(a) * d), r: 0.115 + r() * 0.055 })
  }
  const n = new THREE.Vector3()
  const t = new THREE.Vector3()
  const b = new THREE.Vector3()
  const p = new THREE.Vector3()
  const q = new THREE.Vector3()
  const out = new THREE.Vector3()
  for (const cl of clumps) {
    const cards = Math.round(620 * cl.r * cl.r) + 9
    for (let k = 0; k < cards; k++) {
      const y = 1 - (2 * (k + 0.5)) / cards
      const a = k * 2.39996
      const flat = Math.sqrt(1 - y * y)
      n.set(Math.cos(a) * flat, y, Math.sin(a) * flat)
      p.copy(cl.at).addScaledVector(n, cl.r * (0.66 + r() * 0.3))
      // each card faces roughly out of its clump, turned any way
      const face = n
        .clone()
        .add(new THREE.Vector3(r() - 0.5, r() - 0.2, r() - 0.5).multiplyScalar(1.3))
        .normalize()
      t.set(r() - 0.5, r() - 0.5, r() - 0.5)
        .cross(face)
        .normalize()
      b.crossVectors(face, t)
      const s = 0.08 + r() * 0.035
      const o = g.count
      for (const [u, v] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as const) {
        q.copy(p)
          .addScaledVector(t, u * s)
          .addScaledVector(b, v * s)
        // lit by the crown's shape and its clump's, whichever way the card faces
        out.copy(q).sub(cl.at).normalize().multiplyScalar(0.55).add(face.copy(q).sub(middle).normalize().multiplyScalar(0.6)).normalize()
        const far = Math.min(1, q.distanceTo(middle) / (0.36 * wide))
        g.point(q, out, u * 0.5 + 0.5, v * 0.5 + 0.5, (0.45 + 0.6 * far * far) * (0.76 + 0.36 * clamp01((q.y - 0.3) / 0.6)))
      }
      g.index.push(o, o + 1, o + 2, o, o + 2, o + 3)
    }
  }
  g.limb(new THREE.Vector3(0, -0.06, 0), new THREE.Vector3(0.01, 0.42, 0), 0.034, 0.019, 7)
  for (const cl of clumps.slice(1)) g.limb(new THREE.Vector3(0.005, 0.28 + r() * 0.14, 0), cl.at, 0.013, 0.004, 4)
  return g.done()
}

/** A spruce a unit tall. */
export function spruce(seed: number, slim = 1): THREE.BufferGeometry {
  const r = randoms(seed)
  const g = new Growth()
  const p = new THREE.Vector3()
  const n = new THREE.Vector3()
  const TIERS = 19
  for (let i = 0; i < TIERS; i++) {
    const t = i / (TIERS - 1)
    const y0 = 0.1 + t * 0.83
    const reach = (0.215 * (1 - t) ** 0.82 + 0.03) * (0.9 + r() * 0.2) * slim
    const around = Math.round(8 - 3 * t)
    const turn = r() * Math.PI * 2
    for (let k = 0; k < around; k++) {
      const a = turn + (k / around) * Math.PI * 2 + (r() - 0.5) * 0.3
      const ca = Math.cos(a)
      const sa = Math.sin(a)
      const w = reach * 0.7
      const l = reach * (0.88 + r() * 0.24)
      const o = g.count
      // out and then down, its sides hanging
      for (let v = 0; v <= 2; v++)
        for (let u = -1; u <= 1; u++) {
          const f = v / 2
          p.set(ca * f * l - sa * u * w, y0 + l * 0.16 * f - l * 0.62 * f * f - Math.abs(u) * w * 0.34, sa * f * l + ca * u * w)
          n.set(ca * (0.35 + f * 0.5) - sa * u * 0.4, 0.85, sa * (0.35 + f * 0.5) + ca * u * 0.4).normalize()
          g.point(p, n, u * 0.5 + 0.5, f * 0.97 + 0.015, (0.4 + 0.75 * f) * (0.82 + 0.3 * t))
        }
      for (let v = 0; v < 2; v++)
        for (let u = 0; u < 2; u++) {
          const q = o + v * 3 + u
          g.index.push(q, q + 1, q + 3, q + 1, q + 4, q + 3)
        }
    }
  }
  // its tip, three cards crossed
  for (let k = 0; k < 3; k++) {
    const a = k * 2.1
    const o = g.count
    for (const [u, v] of [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 1],
    ] as const)
      g.point(p.set(Math.cos(a) * u * 0.03, 0.88 + v * 0.13, Math.sin(a) * u * 0.03), n.set(0, 0.8, 0.5).normalize(), u * 0.5 + 0.5, 0.02 + v * 0.98, 1.05)
    g.index.push(o, o + 1, o + 2, o, o + 2, o + 3)
  }
  g.limb(new THREE.Vector3(0, -0.06, 0), new THREE.Vector3(0, 0.95, 0), 0.02, 0.003, 6)
  return g.done()
}
