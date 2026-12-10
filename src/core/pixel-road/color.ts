// Colours as packed 32-bit pixels, laid out the way a canvas ImageData reads
// them on every platform CrankHog runs on (little-endian: 0xAABBGGRR).

export type Pixel = number

export function hex(h: string): Pixel {
  const n = parseInt(h.slice(1), 16)
  return pack((n >> 16) & 255, (n >> 8) & 255, n & 255)
}

export function pack(r: number, g: number, b: number, a = 255): Pixel {
  return ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255)
}

export function red(p: Pixel): number {
  return p & 255
}
export function green(p: Pixel): number {
  return (p >>> 8) & 255
}
export function blue(p: Pixel): number {
  return (p >>> 16) & 255
}
export function alpha(p: Pixel): number {
  return (p >>> 24) & 255
}

/** a eased toward b by t (0..1), opaque. */
export function mix(a: Pixel, b: Pixel, t: number): Pixel {
  const u = 1 - t
  return pack(Math.round(red(a) * u + red(b) * t), Math.round(green(a) * u + green(b) * t), Math.round(blue(a) * u + blue(b) * t))
}

export function toHex(p: Pixel): string {
  return '#' + [red(p), green(p), blue(p)].map((v) => v.toString(16).padStart(2, '0')).join('')
}

/** Distance between two colours in RGB, 0..441. */
export function distance(a: Pixel, b: Pixel): number {
  return Math.hypot(red(a) - red(b), green(a) - green(b), blue(a) - blue(b))
}

/** A colour from hue (degrees), saturation and lightness (0..1). */
export function hsl(h: number, s: number, l: number): Pixel {
  const k = (n: number) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return pack(Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255))
}

/** Scratch space for commonColour: the distinct colours it has met, and how often. */
const SEEN = new Uint32Array(8)
const TIMES = new Uint32Array(8)

/**
 * The most common colour among `count` pixels from `from`: the sky along the art's top row, whatever cloud or raindrop
 * crosses it. Only the first eight colours it meets are counted, which is plenty for a row of sky; it allocates
 * nothing, so it can run every frame.
 */
export function commonColour(px: Uint32Array, from: number, count: number): Pixel {
  let kinds = 0
  const end = Math.min(px.length, from + count)
  for (let i = Math.max(0, from); i < end; i++) {
    const p = px[i]!
    let k = 0
    while (k < kinds && SEEN[k] !== p) k++
    if (k < kinds) TIMES[k]!++
    else if (kinds < SEEN.length) {
      SEEN[kinds] = p
      TIMES[kinds] = 1
      kinds++
    }
  }
  let best = 0
  for (let k = 1; k < kinds; k++) if (TIMES[k]! > TIMES[best]!) best = k
  return kinds === 0 ? 0 : SEEN[best]!
}
