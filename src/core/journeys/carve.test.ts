import { describe, expect, it } from 'vitest'
import { CARVE, carveHeights, heightsToTerrarium, terrariumToHeights, type CarvePoint } from './carve'

// a zoom-14 tile in Sydney (about 2 km across, 256 heights a side: ~7.7 m a pixel)
const Z = 14
const X = 15073
const Y = 9831
const SIZE = 256
const lon = (fx: number) => ((X + fx) / 2 ** Z) * 360 - 180
const lat = (fy: number) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * (Y + fy)) / 2 ** Z))) * 180) / Math.PI
const at = (h: Float32Array, fx: number, fy: number) => h[Math.floor(fy * SIZE) * SIZE + Math.floor(fx * SIZE)]!

/** Rooftop humps: 50 m of ground with a 25 m block every 8 pixels. */
const humpy = () => {
  const h = new Float32Array(SIZE * SIZE)
  for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) h[j * SIZE + i] = 50 + ((i >> 3) % 2 === 0 && (j >> 3) % 2 === 0 ? 25 : 0)
  return h
}
// a road straight down the middle, west to east, its profile rising from 40 m to 44 m
const road: CarvePoint[] = Array.from({ length: 41 }, (_, k) => ({ lon: lon(k / 40), lat: lat(0.5), ele: 40 + (4 * k) / 40 }))

describe('carveHeights', () => {
  it('lays the ground under the road at the profile, humps and all gone', () => {
    const h = humpy()
    expect(carveHeights(h, SIZE, Z, X, Y, road)).toBe(true)
    for (const fx of [0.1, 0.3, 0.5, 0.7, 0.9]) expect(at(h, fx, 0.5)).toBeCloseTo(40 + 4 * fx, 0)
  })

  it('eases back to the map further out, and leaves it alone past the edge', () => {
    const h = humpy()
    const before = humpy()
    carveHeights(h, SIZE, Z, X, Y, road)
    const metresPerRow = (lat(0) - lat(1)) * 111_319.49
    const rowsOut = (m: number) => 0.5 + m / metresPerRow
    // past the edge: as the map has it
    expect(at(h, 0.3, rowsOut(CARVE.edgeM + 20))).toBe(at(before, 0.3, rowsOut(CARVE.edgeM + 20)))
    // between: somewhere between the road and the map
    const mid = at(h, 0.3, rowsOut((CARVE.coreM + CARVE.edgeM) / 2))
    expect(mid).toBeGreaterThan(41)
    expect(mid).toBeLessThanOrEqual(75)
  })

  it('changes nothing in a tile the road misses', () => {
    const h = humpy()
    const far = road.map((p) => ({ ...p, lat: p.lat + 0.1 }))
    expect(carveHeights(h, SIZE, Z, X, Y, far)).toBe(false)
    expect(h).toEqual(humpy())
  })
})

describe('terrarium', () => {
  it('reads and writes heights to within 1/256 m', () => {
    const heights = new Float32Array([0, -10.5, 1234.567, 8848.86])
    const rgba = new Uint8ClampedArray(heights.length * 4)
    heightsToTerrarium(heights, rgba)
    const back = new Float32Array(heights.length)
    terrariumToHeights(rgba, back)
    for (let n = 0; n < heights.length; n++) expect(Math.abs(back[n]! - heights[n]!)).toBeLessThan(1 / 256 + 1e-6)
  })
})
