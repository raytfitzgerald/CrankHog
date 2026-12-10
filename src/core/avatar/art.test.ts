import { describe, expect, it } from 'vitest'
import { Art } from './art'
import { hex } from '../pixel-road/color'

/** The paste every caller had before: over every pixel of the destination. */
function slowPaste(dst: Art, src: Art, dx: number, dy: number): void {
  for (let y = 0; y < dst.h; y++)
    for (let x = 0; x < dst.w; x++) {
      const fx = x - dx
      const fy = y - dy
      if (fx < 0 || fy < 0 || fx >= src.w || fy >= src.h) continue
      const c = src.px[fy * src.w + fx]!
      if (c >>> 24) dst.px[y * dst.w + x] = c
    }
}

describe('pasting one picture over another', () => {
  // a sprite with holes in it, so what's under its clear pixels must survive
  const sprite = new Art(7, 5)
  sprite.rect(1, 1, 5, 3, hex('#e0383b'))
  sprite.dot(0, 0, hex('#1e59cd'))
  sprite.dot(6, 4, hex('#77c3ff'))

  it('lays a sprite down exactly as before, wherever it lands, half off any edge included', () => {
    for (const [dx, dy] of [[0, 0], [10, 3], [-3, -2], [17, 8], [-7, 0], [20, 12], [5, -5]] as const) {
      const fast = new Art(20, 12)
      const slow = new Art(20, 12)
      fast.rect(0, 0, 20, 12, hex('#6aae4c'))
      slow.rect(0, 0, 20, 12, hex('#6aae4c'))
      fast.paste(sprite, dx, dy)
      slowPaste(slow, sprite, dx, dy)
      expect(Array.from(fast.px)).toEqual(Array.from(slow.px))
    }
  })
})
