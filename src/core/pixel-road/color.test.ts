import { describe, expect, it } from 'vitest'
import { commonColour, hex, toHex } from './color'

describe('the sky’s colour along a row', () => {
  const SKY = hex('#2b3a67')
  const CLOUD = hex('#e8ecf4')
  const SHADE = hex('#c4cad6')

  it('is the most common colour, whatever cloud or raindrop crosses it', () => {
    const row = new Uint32Array(400).fill(SKY)
    row.fill(CLOUD, 0, 120)
    row.fill(SHADE, 120, 150)
    // the top-left pixel is cloud: the row is still sky
    expect(toHex(commonColour(row, 0, 400))).toBe('#2b3a67')
  })

  it('reads only the stretch it’s given, and nothing past the end', () => {
    const px = new Uint32Array(20).fill(CLOUD)
    px.fill(SKY, 10)
    expect(toHex(commonColour(px, 10, 100))).toBe(toHex(SKY))
    expect(toHex(commonColour(px, 0, 10))).toBe(toHex(CLOUD))
    expect(commonColour(px, 30, 5)).toBe(0)
  })

  it('picks the larger of two skies dissolving into each other, and doesn’t carry one row into the next', () => {
    const OTHER = hex('#40507e')
    const row = new Uint32Array(100)
    for (let i = 0; i < 100; i++) row[i] = i % 3 === 0 ? OTHER : SKY
    expect(toHex(commonColour(row, 0, 100))).toBe(toHex(SKY))
    expect(toHex(commonColour(new Uint32Array(50).fill(OTHER), 0, 50))).toBe(toHex(OTHER))
  })
})
