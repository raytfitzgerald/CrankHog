// A crew-mate standing in their kit, as a still pixel image for the race's
// projected line and podium: drawn once per look and pose from the avatar
// card (item and colour ids, core/avatar/card.ts), cropped to the figure.
// Still pictures, not AvatarStage, so twenty of them cost nothing.
import { cardLook, type AvatarCard } from '@core/avatar/card'
import type { Pose } from '@core/avatar/animate'
import { drawFigure } from '@core/avatar/figure'
import { WARDROBE_ACCENT } from '../../../wardrobe/store'

const BASE: Pose = { lift: 0, breath: 0, sway: 0, look: 0, lookDown: false, eyes: 'open', mouth: 'smile', armL: 'down', armR: 'down', turn: 1, slump: false, swing: 0, spin: 0 }

export const POSES = {
  stand: BASE,
  /** On the podium: both arms up. */
  cheer: { ...BASE, mouth: 'grin', armL: 'up', armR: 'up' },
  /** Off the podium, or slower this week. */
  glum: { ...BASE, mouth: 'flat', slump: true, eyes: 'half' },
} as const satisfies Record<string, Pose>

export type FigurePose = keyof typeof POSES

export interface FigureImage {
  url: string
  /** Art pixels. */
  w: number
  h: number
}

/** The figure's ground line in the avatar's art (core/avatar/figure.ts). */
const GROUND = 113
const made = new Map<string, FigureImage | null>()

/** The crew-mate's figure as an image, or null with no canvas to draw on. */
export function figureImage(card: AvatarCard | null, pose: FigurePose = 'stand'): FigureImage | null {
  const key = `${pose}|${card ? JSON.stringify(card) : 'default'}`
  const known = made.get(key)
  if (known !== undefined) return known
  if (typeof document === 'undefined') return null
  const art = drawFigure(cardLook(card, WARDROBE_ACCENT), POSES[pose], GROUND)
  // the figure's box: every pixel that isn't clear, with one pixel round it
  let x0 = art.w
  let y0 = art.h
  let x1 = -1
  let y1 = -1
  for (let y = 0; y < art.h; y++) {
    for (let x = 0; x < art.w; x++) {
      if (art.px[y * art.w + x]! >>> 24 === 0) continue
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
    }
  }
  if (x1 < 0) return null
  x0 = Math.max(0, x0 - 1)
  y0 = Math.max(0, y0 - 1)
  x1 = Math.min(art.w - 1, x1 + 1)
  y1 = Math.min(art.h - 1, y1 + 1)
  const w = x1 - x0 + 1
  const h = y1 - y0 + 1
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const img = new ImageData(w, h)
  const out = new Uint32Array(img.data.buffer)
  for (let y = 0; y < h; y++) out.set(art.px.subarray((y0 + y) * art.w + x0, (y0 + y) * art.w + x0 + w), y * w)
  ctx.putImageData(img, 0, 0)
  const result = { url: canvas.toDataURL('image/png'), w, h }
  made.set(key, result)
  return result
}

const heads = new Map<string, string | null>()
/** HEAD art px square: head and shoulders, as a coach's portrait is cut. */
const HEAD = 40

/** A crew-mate's head and shoulders in their helmet, as an image (the smack board's faces), or null with no canvas. */
export function headImage(card: AvatarCard | null): string | null {
  const key = card ? JSON.stringify(card) : 'default'
  const known = heads.get(key)
  if (known !== undefined) return known
  if (typeof document === 'undefined') return null
  const art = drawFigure(cardLook(card, WARDROBE_ACCENT), POSES.stand, GROUND)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = HEAD
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const img = new ImageData(HEAD, HEAD)
  const out = new Uint32Array(img.data.buffer)
  // the head's middle is 60 up from the feet, the figure's middle at x 80 (core/avatar/figure.ts drawCoachPortrait)
  const x0 = 80 - HEAD / 2
  const y0 = GROUND - 60 - 20
  for (let y = 0; y < HEAD; y++) out.set(art.px.subarray((y0 + y) * art.w + x0, (y0 + y) * art.w + x0 + HEAD), y * HEAD)
  ctx.putImageData(img, 0, 0)
  const url = canvas.toDataURL('image/png')
  heads.set(key, url)
  return url
}
