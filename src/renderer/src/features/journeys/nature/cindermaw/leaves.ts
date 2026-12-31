import { pick } from '@core/nature/noise'
import * as THREE from 'three'

// The island's leaves, each drawn on a canvas once: a palm's frond, a fern's, a
// spray of broad leaves and a banana's torn blade, stem up the middle.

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
      px[o + 3] = d[i + 3]!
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

export const palmLeaf = (): THREE.DataTexture =>
  leaf(128, 512, (g) => {
    g.lineCap = 'round'
    for (let i = 0; i < 110; i++) {
      const t = i / 110
      const y = 505 - t * 490
      const long = 59 * Math.sin(Math.PI * Math.min(1, t * 0.93 + 0.07)) ** 0.55 * (1 - 0.35 * t)
      for (const s of [-1, 1]) {
        const l = long * (0.86 + 0.22 * pick(i, s + 2))
        const up = 30 + 35 * t
        const w = 3.6 * (1 - t * 0.45)
        const [x1, y1] = [64 + s * l, y - up * (l / 59) + l * 0.1]
        g.fillStyle = hsl(82 + 14 * pick(i, s + 7), 46 + 10 * pick(i, s + 8), 26 + 13 * pick(i, s + 9) + 5 * t)
        g.beginPath()
        g.moveTo(64, y + w * 0.5)
        g.quadraticCurveTo(64 + s * l * 0.5, y - up * 0.35 - w, x1, y1)
        g.quadraticCurveTo(64 + s * l * 0.5, y - up * 0.35 + w, 64, y - w * 0.5)
        g.fill()
      }
    }
    stem(g, '#a8a254', 3.5, 512)
  })

export const fernLeaf = (): THREE.DataTexture =>
  leaf(128, 512, (g) => {
    for (let i = 0; i < 40; i++) {
      const t = i / 40
      const y = 500 - t * 485
      const long = 60 * (1 - t) ** 0.75 * Math.min(1, 0.35 + t * 6) + 2
      for (const s of [-1, 1]) {
        const n = Math.max(4, Math.floor(long / 3.2))
        for (let k = 0; k < n; k++) {
          const u = k / n
          const [x, yy] = [64 + s * long * u, y - long * 0.22 * u - 3 * u]
          const l = 7.5 * (1 - u * 0.8) * (1 - t * 0.5) + 1.4
          for (const q of [-1, 1]) {
            g.fillStyle = hsl(94 + 14 * pick(i, k), 48, 24 + 13 * pick(k + 3, i) + 7 * u)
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

export const sprayLeaf = (): THREE.DataTexture =>
  leaf(256, 256, (g) => {
    for (let i = 0; i < 95; i++) {
      const a = pick(i, 1) * 6.283
      const r = 102 * Math.sqrt(pick(i, 2))
      const l = 17 + 12 * pick(i, 3)
      g.save()
      g.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r * 0.92)
      g.rotate(a + (pick(i, 4) - 0.5) * 1.6)
      const k = 22 + 17 * pick(i, 5) + 6 * (i / 95)
      const across = g.createLinearGradient(0, -l * 0.4, 0, l * 0.4)
      across.addColorStop(0, hsl(96 + 10 * pick(i, 6), 50, k + 6))
      across.addColorStop(1, hsl(104, 48, k - 5))
      g.fillStyle = across
      g.beginPath()
      g.moveTo(-l, 0)
      g.quadraticCurveTo(-l * 0.1, -l * 0.72, l, 0)
      g.quadraticCurveTo(-l * 0.1, l * 0.72, -l, 0)
      g.fill()
      g.strokeStyle = 'rgba(190,215,120,.4)'
      g.lineWidth = 1
      g.beginPath()
      g.moveTo(-l, 0)
      g.lineTo(l, 0)
      g.stroke()
      g.restore()
    }
  })

export const bladeLeaf = (): THREE.DataTexture =>
  leaf(128, 512, (g) => {
    const half = (t: number, k: number, i: number) => 56 * Math.sin(Math.PI * Math.min(1, t * 0.96 + 0.03)) ** 0.5 * (pick(i, k) > 0.86 ? 0.45 : 1)
    g.beginPath()
    g.moveTo(64, 505)
    for (let i = 0; i <= 60; i++) g.lineTo(64 + half(i / 60, 3, i), 490 - (i / 60) * 480)
    for (let i = 60; i >= 0; i--) g.lineTo(64 - half(i / 60, 9, i), 490 - (i / 60) * 480)
    g.closePath()
    const across = g.createLinearGradient(0, 0, 128, 0)
    across.addColorStop(0, '#4e7f2b')
    across.addColorStop(0.49, '#6ea038')
    across.addColorStop(0.51, '#3f7328')
    across.addColorStop(1, '#5b8f30')
    g.fillStyle = across
    g.fill()
    g.globalCompositeOperation = 'source-atop'
    g.lineWidth = 1.2
    for (let i = 0; i < 100; i++) {
      const y = 500 - i * 5
      g.strokeStyle = i % 2 ? 'rgba(20,50,10,.28)' : 'rgba(190,220,110,.22)'
      g.beginPath()
      g.moveTo(64, y)
      g.quadraticCurveTo(95, y - 9, 125, y - 23)
      g.moveTo(64, y)
      g.quadraticCurveTo(33, y - 9, 3, y - 23)
      g.stroke()
    }
    stem(g, '#c3cf79', 4, 512)
  })
