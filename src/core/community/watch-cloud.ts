// A friend watching a ride, drawn as they sit in the sky: their avatar's head
// and shoulders (core/avatar/figure.ts), in their own colours, popping out of
// a pixel cloud. Pure, in the avatar's packed pixels, so the Pixel Road, the
// 3D view and the watcher's own screen all draw the same cloud.
import { Art } from '../avatar/art'
import { drawFigure, figurePhoto } from '../avatar/figure'
import type { PhotoBox } from '../pixel-road/clav-head'
import type { ArmPose, Pose } from '../avatar/animate'
import { pack } from '../pixel-road/color'
import type { Look } from '../wardrobe/look'

export const CLOUD_W = 52
export const CLOUD_H = 52
/** Where drawFigure stands the figure's feet. */
const FEET = 110
/** How much of the figure shows over the cloud, from the top of its head, art px. */
const SHOWN = 34
/** The cloud's puffs: centre x, centre y, radius, over a flat bottom. */
const PUFFS: readonly (readonly [number, number, number])[] = [
  [10, 42, 8],
  [20, 36, 10],
  [32, 35, 11],
  [43, 41, 8],
]
const CLOUD_TOP = 24
const CLOUD_BOTTOM = 48
const LIGHT = pack(251, 253, 255)
const MID = pack(228, 238, 250)
const SHADE = pack(201, 220, 242)
/** The stickers' night (core/crew-race/stickers.ts OUTLINE), round the cloud. */
const OUTLINE = pack(30, 27, 41)

/** Arms for a figure lounging on a cloud: a hand on the hip, a chin on the other. */
export const LOUNGE: { armL: ArmPose; armR: ArmPose } = { armL: 'hip', armR: 'chin' }

/**
 * The top of the figure's head as it lounges, art px in drawFigure's picture, so raised arms never move the head. The
 * secret rider's photo head (`photoHead`, avatar/figure.ts `figurePhoto`) is taller than the cloud has room for over
 * it, so it starts at the very top, its eyes and nose clear of the cloud.
 */
export function figureTop(look: Look, pose: Pose, photoHead = false): number {
  const lounging = { ...pose, ...LOUNGE, lift: 0 }
  const photo = photoHead ? figurePhoto(look, lounging, FEET) : null
  if (photo) return Math.floor(photo.y) + 2
  const fig = drawFigure(look, lounging, FEET)
  for (let y = 0; y < fig.h; y++) for (let x = 0; x < fig.w; x++) if (fig.px[y * fig.w + x]! >>> 24 > 0) return y - 4
  return 0
}

/** The figure's middle in its picture, from its feet (the arms reach out either way, so not from its outline). */
function middleOf(fig: Art): number {
  let left = fig.w
  let right = 0
  for (let x = 0; x < fig.w; x++)
    if (fig.px[(FEET - 1) * fig.w + x]! >>> 24 > 0) {
      left = Math.min(left, x)
      right = Math.max(right, x)
    }
  return left <= right ? Math.round((left + right) / 2) : fig.w >> 1
}

function inCloud(x: number, y: number, bob: number): boolean {
  if (y < CLOUD_TOP + bob || y > CLOUD_BOTTOM + bob) return false
  return PUFFS.some(([cx, cy, r]) => (x - cx) ** 2 + (y - cy - bob) ** 2 <= r * r)
}

/**
 * The watcher on their cloud, CLOUD_W × CLOUD_H: `pose` is their avatar's (core/avatar/animate.ts, arms already
 * chosen), `top` where their head starts (figureTop), `bob` the cloud and figure risen a pixel as they float.
 */
export function drawWatcherCloud(look: Look, pose: Pose, top: number, bob: 0 | 1): Art {
  return watcherCloudScene(look, pose, top, bob).art
}

/**
 * The watcher on their cloud as drawWatcherCloud draws it, and, with `photoHead`, the secret rider's figure without its
 * pixel head and where the photo goes (art px, avatar/figure.ts `figurePhoto`): the page draws the photo over the
 * figure and lays the cloud (`watcherCloud`) back over it, so the head comes out of the cloud. `photo` is null for
 * anyone else.
 */
export function watcherCloudScene(look: Look, pose: Pose, top: number, bob: 0 | 1, photoHead = false): { art: Art; photo: PhotoBox | null } {
  const still = { ...pose, lift: 0 }
  const fig = drawFigure(look, still, FEET, { photoHead })
  const out = new Art(CLOUD_W, CLOUD_H)
  const cx = middleOf(fig)
  const p = photoHead ? figurePhoto(look, still, FEET) : null
  const photo = p ? { ...p, x: p.x - cx + (CLOUD_W >> 1), y: p.y - top + 2 + bob } : null
  for (let y = 0; y < SHOWN; y++) {
    const oy = y + 2 + bob
    if (oy >= CLOUD_H) break
    for (let x = 0; x < CLOUD_W; x++) {
      const c = fig.get(cx - (CLOUD_W >> 1) + x, top + y)
      if (c >>> 24 !== 0) out.dot(x, oy, c)
    }
  }
  drawCloud(out, bob)
  return { art: out, photo }
}

function drawCloud(out: Art, bob: 0 | 1): void {
  for (let y = 0; y < CLOUD_H; y++)
    for (let x = 0; x < CLOUD_W; x++) {
      if (inCloud(x, y, bob)) out.dot(x, y, y > 44 + bob ? SHADE : y > 40 + bob ? MID : LIGHT)
      else if (inCloud(x - 1, y, bob) || inCloud(x + 1, y, bob) || inCloud(x, y - 1, bob) || inCloud(x, y + 1, bob)) out.dot(x, y, OUTLINE)
    }
}

const clouds: Partial<Record<0 | 1, Art>> = {}
/** The cloud alone (made once for each bob), for the page to lay back over a photo head so the head comes out of it. */
export function watcherCloud(bob: 0 | 1): Art {
  let art = clouds[bob]
  if (!art) {
    art = new Art(CLOUD_W, CLOUD_H)
    drawCloud(art, bob)
    clouds[bob] = art
  }
  return art
}
