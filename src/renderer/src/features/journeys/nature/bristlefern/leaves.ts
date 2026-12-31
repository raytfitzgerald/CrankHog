import { pick } from '@core/nature/noise'
import * as THREE from 'three'

// The coast's leaves, each drawn on a canvas once: a giant tree's bough and the
// moss that hangs from it, a fern's frond and a sprig of the heath.

/** Drawn, turned the right way up, and its colour carried out past its edges so a cut-out leaf has no dark rim. */
function leaf(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.DataTexture {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d', { willReadFrequently: true })!
  draw(g)
  const d = g.getImageData(0, 0, w, h).data
  const mean = [0, 0, 0]
  let n = 0
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3]! <= 200) continue
    for (let k = 0; k < 3; k++) mean[k]! += d[i + k]!
    n++
  }
  const px = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      const o = ((h - 1 - y) * w + x) * 4
      const a = d[i + 3]! / 255
      for (let k = 0; k < 3; k++) px[o + k] = (a > 0.03 ? d[i + k]! * a : 0) + (mean[k]! / Math.max(1, n)) * (a > 0.03 ? 1 - a : 1)
      // nothing at the very sides, or a leaf that gets there shows as a line of dots
      px[o + 3] = x < 3 || x > w - 4 ? 0 : d[i + 3]!
    }
  }
  const t = new THREE.DataTexture(px, w, h)
  t.colorSpace = THREE.SRGBColorSpace
  t.generateMipmaps = true
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}

const hsl = (h: number, s: number, l: number) => `hsl(${h.toFixed(1)},${s.toFixed(1)}%,${l.toFixed(1)}%)`

function stem(g: CanvasRenderingContext2D, colour: string, width: number, h: number): void {
  g.strokeStyle = colour
  g.lineWidth = width
  g.beginPath()
  g.moveTo(64, h)
  g.lineTo(64, 16)
  g.stroke()
}

/** A giant's bough, twigs hanging either side of it, and beside it a beard of the moss that hangs off them. */
export const boughLeaf = (): THREE.DataTexture =>
  leaf(256, 512, (g) => {
    g.lineCap = 'round'
    for (let i = 0; i < 74; i++) {
      const t = i / 74
      const y = 500 - t * 480
      const long = 88 * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.2)) ** 0.7) * (1 - 0.5 * t)
      for (const s of [-1, 1]) {
        const l = long * (0.7 + 0.45 * pick(i, s + 2))
        const x1 = 95 + s * l
        const y1 = y - l * (0.34 + 0.2 * pick(i, s + 5))
        // needles along each twig
        const n = Math.max(5, Math.floor(l / 2.6))
        for (let k = 0; k < n; k++) {
          const u = (k + 0.5) / n
          const x = 95 + s * l * u
          const yy = y + (y1 - y) * u + 7 * u * u
          const m = 8.5 * (1 - 0.45 * u)
          g.strokeStyle = hsl(84 + 26 * pick(i, k), 24 + 14 * pick(k, i), 14 + 14 * pick(i + 3, k) + 9 * u)
          g.lineWidth = 2.1
          g.beginPath()
          g.moveTo(x - s * m * 0.5, yy + m * 0.8)
          g.lineTo(x, yy)
          g.lineTo(x + s * m * 0.4, yy - m * 0.75)
          g.stroke()
        }
      }
    }
    g.strokeStyle = '#4a3a24'
    g.lineWidth = 4
    g.beginPath()
    g.moveTo(95, 510)
    g.lineTo(95, 24)
    g.stroke()
    for (let i = 0; i < 90; i++) {
      const x = 201 + 50 * pick(i, 60)
      const long = 480 * (0.35 + 0.65 * pick(i, 61)) * (1 - Math.abs(x - 226) / 60)
      g.strokeStyle = hsl(66 + 18 * pick(i, 62), 32, 27 + 18 * pick(i, 63))
      g.lineWidth = 1.5 + 1.8 * pick(i, 64)
      g.beginPath()
      g.moveTo(x, 511)
      for (let k = 1; k <= 8; k++) g.lineTo(x + (pick(i, k + 70) - 0.5) * 7, 511 - (long * k) / 8)
      g.stroke()
    }
  })

export const fernLeaf = (): THREE.DataTexture =>
  leaf(128, 512, (g) => {
    for (let i = 0; i < 40; i++) {
      const t = i / 40
      const y = 500 - t * 485
      const long = 50 * (1 - t) ** 0.75 * Math.min(1, 0.35 + t * 6) + 2
      for (const s of [-1, 1]) {
        const n = Math.max(4, Math.floor(long / 3.2))
        for (let k = 0; k < n; k++) {
          const u = k / n
          const [x, yy] = [64 + s * long * u, y - long * 0.22 * u - 3 * u]
          const l = 7.5 * (1 - u * 0.8) * (1 - t * 0.5) + 1.4
          for (const q of [-1, 1]) {
            g.fillStyle = hsl(80 + 18 * pick(i, k), 42, 23 + 13 * pick(k + 3, i) + 8 * u)
            g.beginPath()
            g.ellipse(x + s * l * 0.18, yy + q * l * 0.5, 2.1 * (1 - t * 0.4), l * 0.62, s * q * -0.35, 0, 7)
            g.fill()
          }
        }
        g.strokeStyle = '#86903f'
        g.lineWidth = 1
        g.beginPath()
        g.moveTo(64, y)
        g.lineTo(64 + s * long, y - long * 0.22 - 3)
        g.stroke()
      }
    }
    stem(g, '#6b5a30', 3, 512)
  })

/** A sprig in flower: green spines below, blossom above, tinted to gorse or heather by the plant's own colour. */
export const sprigLeaf = (): THREE.DataTexture =>
  leaf(128, 128, (g) => {
    g.lineCap = 'round'
    for (let i = 0; i < 26; i++) {
      const x0 = 64 + (pick(i, 1) - 0.5) * 30
      const x1 = 64 + (pick(i, 1) - 0.5) * 108
      const y1 = 10 + 52 * pick(i, 2)
      for (let k = 0; k < 14; k++) {
        const u = k / 14
        const x = x0 + (x1 - x0) * u
        const y = 126 + (y1 - 126) * u
        const s = k % 2 ? 1 : -1
        g.strokeStyle = hsl(92, 34, 20 + 14 * pick(i, k))
        g.lineWidth = 2
        g.beginPath()
        g.moveTo(x, y)
        g.lineTo(x + s * 6, y - 5)
        g.stroke()
        if (u > 0.42 && pick(k, i) > 0.25) {
          g.fillStyle = hsl(52, 78, 58 + 22 * pick(i, k + 9))
          g.beginPath()
          g.ellipse(x + s * 3, y - 2, 3.1, 2.4, pick(i, k) * 3, 0, 7)
          g.fill()
        }
      }
    }
  })
