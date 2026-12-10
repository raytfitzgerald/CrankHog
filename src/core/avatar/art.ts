// A small pixel canvas for the avatar: any size, packed pixels the way a
// canvas ImageData reads them (pixel-road/color.ts), and the few ways the
// avatar draws (lines with a square brush, filled ellipses and polygons,
// an outline round everything opaque).
import { alpha, type Pixel } from '../pixel-road/color'

export class Art {
  readonly px: Uint32Array
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.px = new Uint32Array(w * h)
  }
  get(x: number, y: number): Pixel {
    const X = Math.round(x)
    const Y = Math.round(y)
    return X < 0 || Y < 0 || X >= this.w || Y >= this.h ? 0 : (this.px[Y * this.w + X] ?? 0)
  }
  dot(x: number, y: number, c: Pixel): void {
    const X = Math.round(x)
    const Y = Math.round(y)
    if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) return
    this.px[Y * this.w + X] = c >>> 0
  }
  rect(x: number, y: number, w: number, h: number, c: Pixel): void {
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) this.dot(x + xx, y + yy, c)
  }
  /** A line with a square brush `th` px across. */
  line(x0: number, y0: number, x1: number, y1: number, c: Pixel, th = 1): void {
    let X0 = Math.round(x0)
    let Y0 = Math.round(y0)
    const X1 = Math.round(x1)
    const Y1 = Math.round(y1)
    const dx = Math.abs(X1 - X0)
    const sx = X0 < X1 ? 1 : -1
    const dy = -Math.abs(Y1 - Y0)
    const sy = Y0 < Y1 ? 1 : -1
    let err = dx + dy
    const o = Math.floor((th - 1) / 2)
    for (;;) {
      this.rect(X0 - o, Y0 - o, th, th, c)
      if (X0 === X1 && Y0 === Y1) break
      const e2 = 2 * err
      if (e2 >= dy) {
        err += dy
        X0 += sx
      }
      if (e2 <= dx) {
        err += dx
        Y0 += sy
      }
    }
  }
  /** A filled ellipse; `keep` picks which of its pixels to paint. */
  ellipse(cx: number, cy: number, rx: number, ry: number, c: Pixel, keep?: (x: number, y: number) => boolean): void {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const u = (x - cx) / (rx + 0.35)
        const v = (y - cy) / (ry + 0.35)
        if (u * u + v * v <= 1 && (!keep || keep(x, y))) this.dot(x, y, c)
      }
  }
  /** A ring one pixel thick. */
  ring(cx: number, cy: number, r: number, c: Pixel, th = 1): void {
    for (let y = Math.floor(cy - r - th); y <= Math.ceil(cy + r + th); y++)
      for (let x = Math.floor(cx - r - th); x <= Math.ceil(cx + r + th); x++) {
        const d = Math.hypot(x - cx, y - cy)
        if (d <= r + 0.5 && d > r + 0.5 - th) this.dot(x, y, c)
      }
  }
  /** Fills a polygon, row by row. */
  poly(pts: readonly (readonly [number, number])[], c: Pixel): void {
    const ys = pts.map((p) => p[1])
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      const xs: number[] = []
      for (let i = 0; i < pts.length; i++) {
        const [x0, y0] = pts[i]!
        const [x1, y1] = pts[(i + 1) % pts.length]!
        if ((y0 <= y && y < y1) || (y1 <= y && y < y0)) xs.push(x0 + ((y - y0) / (y1 - y0)) * (x1 - x0))
      }
      xs.sort((a, b) => a - b)
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]!); x <= Math.round(xs[i + 1]!); x++) this.dot(x, y, c)
    }
  }
  /** Repaints the opaque pixels `where` says, with what `paint` gives (null leaves one). */
  each(where: (x: number, y: number, c: Pixel) => boolean, paint: (x: number, y: number, c: Pixel) => Pixel | null): void {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const c = this.px[y * this.w + x]!
        if (!alpha(c) || !where(x, y, c)) continue
        const n = paint(x, y, c)
        if (n !== null) this.px[y * this.w + x] = n >>> 0
      }
  }
  /** Rings every opaque pixel in `c`, on its four sides. */
  outline(c: Pixel): void {
    const src = this.px.slice()
    const { w, h } = this
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x
        if (alpha(src[i] ?? 0)) continue
        if ((x > 0 && alpha(src[i - 1] ?? 0)) || (x < w - 1 && alpha(src[i + 1] ?? 0)) || (y > 0 && alpha(src[i - w] ?? 0)) || (y < h - 1 && alpha(src[i + w] ?? 0))) this.px[i] = c >>> 0
      }
  }
  /**
   * Lays `src`'s opaque pixels over this one's, shifted by (dx, dy) and squeezed across by `sx` round column `about`
   * (a negative `sx` mirrors it): how the avatar turns round.
   */
  paste(src: Art, dx = 0, dy = 0, sx = 1, about = 0): void {
    if (Math.abs(sx) < 0.04) return
    if (sx === 1 && Number.isInteger(dx) && Number.isInteger(dy)) {
      // straight across: only the rows and columns the source covers (a racer is 18 by 17 on a 480 by 72 landscape)
      for (let fy = Math.max(0, -dy); fy < Math.min(src.h, this.h - dy); fy++)
        for (let fx = Math.max(0, -dx); fx < Math.min(src.w, this.w - dx); fx++) {
          const c = src.px[fy * src.w + fx]!
          if (alpha(c)) this.px[(fy + dy) * this.w + fx + dx] = c
        }
      return
    }
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const fx = sx === 1 ? x - dx : Math.floor((x - dx - about) / sx + about + 0.5)
        const fy = y - dy
        if (fx < 0 || fy < 0 || fx >= src.w || fy >= src.h) continue
        const c = src.px[fy * src.w + fx]!
        if (alpha(c)) this.px[y * this.w + x] = c
      }
  }
}
