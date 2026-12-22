// A rider walking the town as their own avatar, in everything they wear: face on going down, from behind going up
// (the Locker's figure, core/avatar/figure.ts) and side on going left or right (core/avatar/side.ts, the shop's
// riders and costumes included), legs and arms swinging. It's drawn at its own pixels, one to one, never scaled: the
// town is drawn fine enough (hub-game's TOWN_S) that the rider stands about as tall as the town's people. The secret
// rider's photo head has no side, so that rider faces out with their eyes turned the way they walk.
import { drawFigure, FIGURE_GROUND } from '@core/avatar/figure'
import { drawSideFigure, drawsSideOn } from '@core/avatar/side'
import type { Art } from '@core/avatar/art'
import type { Pose } from '@core/avatar/animate'
import type { Look } from '@core/wardrobe/look'
import type { Dir } from '@core/campaign/world/types'

/** The pose for a facing and a walking frame (the town's: 0 standing, 1 and 3 mid-step, 5 a blink). */
export function townPose(dir: Dir, frame: number): Pose {
  return {
    lift: 0,
    breath: 0,
    sway: frame === 1 ? -1 : frame === 3 ? 1 : 0,
    look: dir === 'left' ? -1 : dir === 'right' ? 1 : 0,
    lookDown: false,
    eyes: frame === 5 ? 'closed' : 'open',
    mouth: 'smile',
    // the arms swing against the legs
    armL: frame === 3 ? 'walk' : 'down',
    armR: frame === 1 ? 'walk' : 'down',
    turn: dir === 'up' ? -1 : 1,
    slump: false,
    swing: frame === 1 ? -1 : frame === 3 ? 1 : 0,
    spin: frame % 4,
    step: frame === 1 ? -1 : frame === 3 ? 1 : 0,
  }
}

/** The art for a facing and a walking frame. */
export function avatarArt(look: Look, dir: Dir, frame: number): { art: Art; flip: boolean } {
  if ((dir === 'left' || dir === 'right') && drawsSideOn(look)) {
    const stride = frame === 1 ? 1 : frame === 3 ? -1 : 0
    return { art: drawSideFigure(look, { stride, blink: frame === 5 }, FIGURE_GROUND), flip: dir === 'left' }
  }
  return { art: drawFigure(look, townPose(dir, frame), FIGURE_GROUND, { back: dir === 'up' }), flip: false }
}

/** The rider in the town, facing `dir`, as a canvas cropped to what's drawn, feet on its bottom row. */
export function avatarSprite(look: Look, dir: Dir, frame: number): HTMLCanvasElement {
  const { art, flip } = avatarArt(look, dir, frame)
  let x0 = art.w
  let x1 = -1
  let y0 = art.h
  for (let y = 0; y < art.h; y++)
    for (let x = 0; x < art.w; x++)
      if (art.px[y * art.w + x]) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
      }
  const full = document.createElement('canvas')
  full.width = art.w
  full.height = art.h
  full
    .getContext('2d')!
    .putImageData(new ImageData(Uint8ClampedArray.from(new Uint8Array(art.px.buffer, art.px.byteOffset, art.px.byteLength)), art.w, art.h), 0, 0)
  if (x1 < 0) return full
  // the outline's row under the feet included
  const w = x1 - x0 + 1
  const h = FIGURE_GROUND + 2 - y0
  const out = document.createElement('canvas')
  out.width = w
  out.height = h
  const g = out.getContext('2d')!
  g.imageSmoothingEnabled = false
  if (flip) {
    g.translate(w, 0)
    g.scale(-1, 1)
  }
  g.drawImage(full, x0, y0, w, h, 0, 0, w, h)
  return out
}
