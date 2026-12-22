import { describe, expect, it } from 'vitest'
import { DEFAULT_OUTFIT, resolveLook } from '../wardrobe'
import { FIGURE_CX, FIGURE_GROUND } from './figure'
import { drawSideFigure, drawsSideOn } from './side'

const look = resolveLook(DEFAULT_OUTFIT, '#1e59cd')
const cols = (px: Uint32Array, w: number, row: number) => [...Array(w).keys()].filter((x) => px[row * w + x])

describe('the avatar side on', () => {
  it('stands on the ground, facing right: the face is right of the middle, the back of the head left', () => {
    const a = drawSideFigure(look, { stride: 0 }, FIGURE_GROUND)
    expect(cols(a.px, a.w, FIGURE_GROUND - 1).length).toBeGreaterThan(0)
    // across the eyes, more of the head is in front of the neck than behind it
    const eyes = cols(a.px, a.w, FIGURE_GROUND - 62)
    expect(Math.max(...eyes) - FIGURE_CX).toBeGreaterThan(9)
  })

  it('walks: a stride puts the feet apart', () => {
    const under = cols(drawSideFigure(look, { stride: 0 }, FIGURE_GROUND).px, 120, FIGURE_GROUND - 1)
    const apart = cols(drawSideFigure(look, { stride: 1 }, FIGURE_GROUND).px, 120, FIGURE_GROUND - 1)
    expect(Math.max(...apart) - Math.min(...apart)).toBeGreaterThan(Math.max(...under) - Math.min(...under))
  })

  it('draws the shop riders and costumes side on, all but the secret rider', () => {
    expect(drawsSideOn(look)).toBe(true)
    expect(drawsSideOn(resolveLook({ ...DEFAULT_OUTFIT, jersey: 'jersey.skeleton' }, '#1e59cd'))).toBe(true)
    expect(drawsSideOn(resolveLook({ ...DEFAULT_OUTFIT, jersey: 'jersey.clav' }, '#1e59cd'))).toBe(false)
  })
})
