// A rider walking the town as their own avatar: the Locker's figure (core/avatar/figure.ts), in everything they wear,
// facing the way they walk. The figure is drawn face on or from behind; walking left or right it faces out with its
// eyes turned that way. Mid-step a foot comes up. It's drawn at its own pixel size and brought down to the town's
// people, so the rider stands about as tall as everyone else there.
import { drawFigure, FIGURE_GROUND } from '@core/avatar/figure'
import type { Pose } from '@core/avatar/animate'
import type { Look } from '@core/wardrobe/look'
import type { Dir } from '@core/campaign/world/types'

/** How tall the rider stands in the town, art px (the town's people are about this, feet to the top of the head). */
export const TOWN_FIGURE_H = 50

/** The figure's own height in a helmet, feet to crown, art px: a tall hat makes the rider taller, never smaller. */
const FIGURE_BODY_H = 78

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
    armL: 'down',
    armR: 'down',
    turn: dir === 'up' ? -1 : 1,
    slump: false,
    swing: frame === 1 ? -1 : frame === 3 ? 1 : 0,
    spin: frame % 4,
    step: frame === 1 ? -1 : frame === 3 ? 1 : 0,
  }
}

/** The rider in the town, facing `dir`, as a canvas cropped to what's drawn. */
export function avatarSprite(look: Look, dir: Dir, frame: number): HTMLCanvasElement {
  const art = drawFigure(look, townPose(dir, frame), FIGURE_GROUND, { back: dir === 'up' })
  // what's drawn: the figure, its hat and anything strapped on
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
  full.getContext('2d')!.putImageData(new ImageData(Uint8ClampedArray.from(new Uint8Array(art.px.buffer, art.px.byteOffset, art.px.byteLength)), art.w, art.h), 0, 0)
  if (x1 < 0) return full
  const k = TOWN_FIGURE_H / FIGURE_BODY_H
  const w = Math.max(1, Math.round((x1 - x0 + 1) * k))
  const h = Math.max(1, Math.round((FIGURE_GROUND + 1 - y0) * k))
  const out = document.createElement('canvas')
  out.width = w
  out.height = h
  const g = out.getContext('2d')!
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.drawImage(full, x0, y0, x1 - x0 + 1, FIGURE_GROUND + 1 - y0, 0, 0, w, h)
  return out
}
