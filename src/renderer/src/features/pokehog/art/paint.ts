// Small pieces of pixel painting the ride and fight screens share: a sky in dithered bands rather than a smooth
// gradient, hills drawn a column of pixels at a time, and ovals that land on whole pixels. Everything here takes
// pixels on the game's grid.

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)

const rgb = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]
const hex = (c: readonly number[]): string => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`

/** A sky from `top` to `bottom` colour over rows 0 to `h`, in six bands dithered into each other; below `h` it stays `bottom`. */
export function sky(g: CanvasRenderingContext2D, top: string, bottom: string, h: number, w: number, full: number): void {
  const a = rgb(top), b = rgb(bottom)
  const BANDS = 6
  const band = (k: number) => hex(a.map((v, i) => v + ((b[i] ?? v) - v) * (k / (BANDS - 1))))
  g.fillStyle = bottom
  g.fillRect(0, 0, w, full)
  for (let y = 0; y < h; y++) {
    const t = (y / h) * (BANDS - 1)
    const k = Math.floor(t), f = t - k
    g.fillStyle = band(k)
    g.fillRect(0, y, w, 1)
    if (k + 1 < BANDS && f > 0) {
      g.fillStyle = band(k + 1)
      for (let x = 0; x < w; x++) if ((BAYER[(y & 3) * 4 + (x & 3)] ?? 1) < f) g.fillRect(x, y, 1, 1)
    }
  }
}

/** Hills: for each column of pixels, ground from `top(x)` down to `h`. */
export function hills(g: CanvasRenderingContext2D, colour: string, w: number, h: number, top: (x: number) => number): void {
  g.fillStyle = colour
  for (let x = 0; x < w; x++) {
    const y = Math.round(top(x))
    g.fillRect(x, y, 1, h - y)
  }
}

/** An oval on whole pixels: a pixel is in when its middle is. */
export function oval(g: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, colour: string): void {
  g.fillStyle = colour
  for (let Y = Math.floor(cy - ry); Y <= Math.ceil(cy + ry); Y++) {
    const dy = (Y + 0.5 - cy) / ry
    if (dy * dy > 1) continue
    const half = rx * Math.sqrt(1 - dy * dy)
    const a = Math.ceil(cx - half - 0.5), b = Math.floor(cx + half - 0.5)
    if (b >= a) g.fillRect(a, Y, b - a + 1, 1)
  }
}

/** A triangle on whole pixels, for the arrows in the boxes. */
export function tri(g: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[], colour: string): void {
  g.fillStyle = colour
  let y0 = Infinity, y1 = -Infinity
  for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]) }
  for (let Y = Math.floor(y0); Y < Math.ceil(y1); Y++) {
    const yc = Y + 0.5, xs: number[] = []
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i]!, b = pts[(i + 1) % pts.length]!
      if ((a[1] <= yc) !== (b[1] <= yc)) xs.push(a[0] + ((yc - a[1]) / (b[1] - a[1])) * (b[0] - a[0]))
    }
    xs.sort((p, q) => p - q)
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const X0 = Math.ceil(xs[k]! - 0.5), X1 = Math.floor(xs[k + 1]! - 0.5)
      if (X1 >= X0) g.fillRect(X0, Y, X1 - X0 + 1, 1)
    }
  }
}
