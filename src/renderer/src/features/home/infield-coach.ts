// The coach on the Home velodrome's infield: what they say and when
// (`CoachTalk`, which the bubble and the figure both follow), how each kind
// of coach is drawn, and the painting of a moment onto a canvas.
//
// Every coach gets a body. The pixel coaches stand as themselves
// (core/avatar/coaches.ts). Everyone else is a bobblehead on a pixel suit
// (core/avatar/coach-talk.ts): a caricature's photo head, its jaw dropping
// to talk as it does on the ride screen; a custom coach's own photo in a
// disc; or, with no photo, their initials disc.
import type { Art } from '@core/avatar/art'
import {
  BOBBLE_HEAD,
  bobbleFor,
  bobbleLook,
  type BobbleSpring,
  CoachClock,
  COACH_SCENE,
  drawBobbleScene,
  drawCoachScene,
  type CoachMoment,
  type Gesture,
} from '@core/avatar/coach-talk'
import { COACH_AVATARS, type CoachAvatar } from '@core/avatar/coaches'
import type { Bobble } from '@core/avatar/figure'
import { avatarColors, monogram } from '../../coach/avatar'
import type { Toon } from '../../coach/toon/heads'

/** A bobblehead's head: a caricature's photo and jaw, a photo in a disc, or initials in a disc. */
export type CoachHeadPic =
  { kind: 'toon'; head: string; jaw: string } | { kind: 'photo'; src: string } | { kind: 'monogram'; text: string; bg: string; fg: string }

export type CoachBody = { kind: 'pixel'; avatar: CoachAvatar } | { kind: 'bobble'; head: CoachHeadPic; bobble: Bobble }

/** As the round heads pick (coach/heads.tsx CoachHead): a custom coach's photo first, then a caricature, then a pixel coach, then initials. */
export function coachBody(personaId: string, o: { photo?: string | null; toon?: Toon | null; name: string }): CoachBody {
  if (o.photo)
    return {
      kind: 'bobble',
      head: { kind: 'photo', src: o.photo },
      bobble: bobbleFor(),
    }
  const head = o.toon?.heads[0]
  if (o.toon && head) {
    // a tie as long as the one streaming behind on the bike would trip them up standing
    return {
      kind: 'bobble',
      head: { kind: 'toon', head: head.head, jaw: head.jaw },
      bobble: bobbleFor({
        colour: o.toon.tie.color,
        length: Math.min(1.2, o.toon.tie.length),
      }),
    }
  }
  const avatar = Object.hasOwn(COACH_AVATARS, personaId) ? COACH_AVATARS[personaId as keyof typeof COACH_AVATARS] : null
  if (avatar) return { kind: 'pixel', avatar }
  const { background, color } = avatarColors(personaId)
  return {
    kind: 'bobble',
    head: {
      kind: 'monogram',
      text: monogram(o.name),
      bg: background,
      fg: color,
    },
    bobble: bobbleFor(),
  }
}

/** How tall a coach stands over their feet, art px: a bobblehead's head stands taller than a pixel one. */
export const standsPx = (body: CoachBody): number => (body.kind === 'bobble' ? COACH_SCENE.feet + 5 : COACH_SCENE.feet - 3)

/** The canvas's resolution, device px per art px, and the room over the picture for a bobblehead's head. */
export const PAINT_SCALE = 4
export const HEADROOM = 6

/** Where the bubble's tail points and how much of the line it shows. */
export interface TalkFrame {
  /** Characters of the line said so far. */
  shown: number
  /** The coach's feet across the track, as a share of its width from the middle (-0.5 .. 0.5). */
  across: number
}

/**
 * What the coach is saying: the line, the clock that says it, and the frames the figure draws, passed on to the
 * bubble so its words and tail keep up with the mouth and the feet.
 */
export class CoachTalk {
  readonly clock: CoachClock
  text: string | null = null
  private textListeners = new Set<() => void>()
  private frameListeners = new Set<(f: TalkFrame) => void>()

  constructor(seed: number, now: number) {
    this.clock = new CoachClock(seed, now)
  }

  say(text: string | null, now: number, o: { gesture?: Gesture; side?: -1 | 1 } = {}): void {
    this.text = text
    if (text) this.clock.say(text, now, o)
    for (const l of this.textListeners) l()
  }

  subscribeText = (l: () => void): (() => void) => {
    this.textListeners.add(l)
    return () => this.textListeners.delete(l)
  }

  getText = (): string | null => this.text

  onFrame(l: (f: TalkFrame) => void): () => void {
    this.frameListeners.add(l)
    return () => this.frameListeners.delete(l)
  }

  frame(f: TalkFrame): void {
    for (const l of this.frameListeners) l(f)
  }
}

const scratch = typeof document === 'undefined' ? null : document.createElement('canvas')

/** Pixel art onto the canvas, crisp, under the headroom. */
function layer(ctx: CanvasRenderingContext2D, art: Art): void {
  if (!scratch) return
  scratch.width = art.w
  scratch.height = art.h
  const img = new ImageData(art.w, art.h)
  new Uint32Array(img.data.buffer).set(art.px)
  scratch.getContext('2d')?.putImageData(img, 0, 0)
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(scratch, 0, HEADROOM * PAINT_SCALE, art.w * PAINT_SCALE, art.h * PAINT_SCALE)
}

/** The images a bobblehead's head is drawn from, loaded once each. */
const images = new Map<string, HTMLImageElement>()
export function headImage(src: string): HTMLImageElement {
  let img = images.get(src)
  if (!img) {
    img = new Image()
    img.decoding = 'async'
    img.src = src
    images.set(src, img)
  }
  return img
}
const ready = (img: HTMLImageElement) => img.complete && img.naturalWidth > 0

const BOBBLE_LOOK = bobbleLook()
/** A disc head, as wide as a caricature's face. */
const DISC = 0.86
/** The jaw's drop at its widest, as a share of the head. */
const JAW_DROP = 0.06
const NIGHT = '#111d36'

/** A bobblehead's head, its chin at (0, 0): `jaw` 0 shut .. 1 wide open. */
function drawHead(ctx: CanvasRenderingContext2D, head: CoachHeadPic, size: number, jaw: number, font: string): void {
  if (head.kind === 'toon') {
    const h = headImage(head.head)
    const j = headImage(head.jaw)
    if (ready(h)) ctx.drawImage(h, -size / 2, -size, size, size)
    if (ready(j)) ctx.drawImage(j, -size / 2, -size + jaw * size * JAW_DROP, size, size)
    return
  }
  // no jaw to drop: the whole head gives a little with each syllable instead
  const d = size * DISC
  ctx.save()
  ctx.scale(1 - jaw * 0.04, 1 + jaw * 0.07)
  ctx.beginPath()
  ctx.arc(0, -d / 2, d / 2, 0, Math.PI * 2)
  ctx.save()
  ctx.clip()
  if (head.kind === 'photo') {
    const img = headImage(head.src)
    if (ready(img)) {
      // the middle of the picture, square (custom coach photos are square already)
      const k = Math.min(img.naturalWidth, img.naturalHeight)
      ctx.drawImage(img, (img.naturalWidth - k) / 2, (img.naturalHeight - k) / 2, k, k, -d / 2, -d, d, d)
    }
  } else {
    ctx.fillStyle = head.bg
    ctx.fillRect(-d / 2, -d, d, d)
    ctx.fillStyle = head.fg
    ctx.font = `700 ${Math.round(d * (head.text.length > 2 ? 0.3 : 0.42))}px ${font}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(head.text, 0, -d / 2 + d * 0.03)
  }
  ctx.restore()
  ctx.lineWidth = size * 0.045
  ctx.strokeStyle = NIGHT
  ctx.stroke()
  ctx.restore()
}

/** The coach in a moment, onto `canvas`: pixels crisp, a bobblehead's head smooth between the body and the arms. */
export function paintCoach(
  canvas: HTMLCanvasElement,
  body: CoachBody,
  m: CoachMoment,
  now: number,
  spring: BobbleSpring,
  o: { still: boolean; font: string },
): void {
  const W = COACH_SCENE.w * PAINT_SCALE
  const H = (COACH_SCENE.h + HEADROOM) * PAINT_SCALE
  if (canvas.width !== W) canvas.width = W
  if (canvas.height !== H) canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, W, H)
  if (body.kind === 'pixel') {
    layer(ctx, drawCoachScene(body.avatar.look, body.avatar.face, m, now))
    return
  }
  const scene = drawBobbleScene(BOBBLE_LOOK, body.bobble, m, now)
  layer(ctx, scene.body)
  const { rot, drop } = spring.at(now, m, o.still)
  ctx.save()
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.translate(scene.chin.x * PAINT_SCALE, (scene.chin.y + HEADROOM + drop) * PAINT_SCALE)
  ctx.rotate((rot * Math.PI) / 180)
  drawHead(ctx, body.head, BOBBLE_HEAD.size * PAINT_SCALE, scene.jaw, o.font)
  ctx.restore()
  layer(ctx, scene.arms)
}
