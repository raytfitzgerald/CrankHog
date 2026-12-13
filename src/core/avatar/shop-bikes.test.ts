import { describe, expect, it } from 'vitest'
import { resolveLook, SHOP_FRAMES } from '../wardrobe'
import { alpha, hex } from '../pixel-road/color'
import { drawBike, FIGURE_GROUND } from './figure'
import type { Art } from './art'

const bike = (frame: string) => resolveLook({ bike: `bike.${frame}` }, '#1e59cd').bike
/** The lowest row with anything in it. */
function lowest(a: Art): number {
  for (let y = a.h - 1; y >= 0; y--) for (let x = 0; x < a.w; x++) if (alpha(a.px[y * a.w + x] ?? 0)) return y
  return -1
}

describe('the shop’s bikes beside the avatar', () => {
  it('stands every one on the grass where the road bike stands, each drawn its own way', () => {
    const road = drawBike(bike('road'), FIGURE_GROUND)
    const drawings = new Set<string>([road.px.join()])
    for (const f of SHOP_FRAMES) {
      const a = drawBike(bike(f), FIGURE_GROUND)
      expect(Math.abs(lowest(a) - lowest(road)), f).toBeLessThanOrEqual(1)
      drawings.add(a.px.join())
    }
    expect(drawings.size).toBe(SHOP_FRAMES.length + 1)
  })

  it('puts the baguette in the cruiser’s basket only when no pet rides in it', () => {
    const bread = hex('#d9a44a') >>> 0
    expect(drawBike(bike('cruiser'), FIGURE_GROUND, { kind: 'none' }).px.includes(bread)).toBe(true)
    expect(drawBike(bike('cruiser'), FIGURE_GROUND, { kind: 'dog' }).px.includes(bread)).toBe(false)
  })
})
