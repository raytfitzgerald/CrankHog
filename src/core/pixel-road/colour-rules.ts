import { hex, type Pixel } from './color'
import { BRAND } from './palettes'

// The colour rules for whoever rides beside you (BRAND.md, "The Pixel Road"):
// Sir Loin is the only pink thing on the road, and nobody else wears the
// rider's own Stayer Blue. Shared by the tests of the coach's hue jerseys
// (sprites.ts coachJersey) and of the coaches drawn as avatars
// (core/avatar/coaches.ts).

/** Hue (degrees), saturation and lightness of a pixel. */
export function hslOf(c: Pixel): { h: number; s: number; l: number } {
  const [r, g, b] = [c & 255, (c >>> 8) & 255, (c >>> 16) & 255].map((v) => v / 255) as [number, number, number]
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const s = max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1))
  const h = max === min ? 0 : max === r ? (60 * ((g - b) / (max - min)) + 360) % 360 : max === g ? 60 * ((b - r) / (max - min)) + 120 : 60 * ((r - g) / (max - min)) + 240
  return { h, s, l }
}

/** Anything a rider could wear that reads as pink beside him: rose, magenta or hot pink, at any lightness that shows. */
export function pinkJersey(c: Pixel): boolean {
  const { h, s, l } = hslOf(c)
  return s >= 0.3 && l >= 0.35 && (h >= 290 || h <= 15)
}

/** The rider's own Stayer Blue, or near it (within 15°), in a colour that shows as a colour at all (not a grey or a black). */
export function riderBlue(c: Pixel): boolean {
  const { h, s, l } = hslOf(c)
  const blue = hslOf(hex(BRAND.stayer)).h
  return s >= 0.2 && l >= 0.15 && l <= 0.85 && Math.abs(h - blue) <= 15
}
