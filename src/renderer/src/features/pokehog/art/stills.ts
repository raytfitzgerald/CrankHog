// pokeHog's stills: pictures over the whole screen, drawn in code on the game's 480 x 270 grid in the cast's style
// (the cast's own sprites, drawn bigger with `withGrid`, Night outlines, dithered light in bands). The first are the
// night in the barn in Chapter 4's full version (December 2026, Ray: "why is the family butchering scene only on sir
// loins face"): the barn by lantern light, the grey dawn after. The worst of it stays in shadow, silhouette, cut-away
// and aftermath, never a close look at a wound; Sir Loin's family are pigs, and this is a tragedy, never a joke
// (BRAND.md). A close panel is a 180 x 180 picture in the close-up's own place and frame, on black.
//
// Each still is drawn once into a picture of its own (kept, by its id and how Loin looks), and only a little moves
// over it as it's shown: the lantern's flicker, the fire, the steam, the water, the lamp up the lane. Under Reduce
// Motion nothing moves.

import { bike, C, sprite, withGrid, type CastDef, type SpriteDir } from './cast'
import { H, W } from './grid'
import { oval, sky, tri } from './paint'

type G = CanvasRenderingContext2D
type Face = 'down' | 'left' | 'up' | 'right'
type Tint = readonly [number, number, number]

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)
const bayer = (x: number, y: number): number => BAYER[(y & 3) * 4 + (x & 3)] ?? 0.5
const RM = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

const VOID = '#05070c'
const SHADOW = '#0a0608'
const WOOD = { base: '#6a4026', seam: '#4a2c18', light: '#8a5a34', dark: '#3a2214', deep: '#2a180c' }
const IRON = { mid: '#5e6470', dark: '#3a3d44', light: '#9aa2ae', shine: '#c0c6d0' }
const FIRE = { white: '#fff2c0', yellow: '#ffd070', orange: '#e8a040', red: '#be222a', ember: '#7a1a14' }
/** The leader's steel and gold, as the cast draws him. */
const LS = { coat: '#2c3040', coatD: '#1e2130', coatL: '#464c60', red: '#9a1a24', redD: '#6a0f16', steel: '#cdd3dd', steelD: '#9aa2b0', steelL: '#f4f8ff', gold: '#d8b84a', glove: '#d8d0c0', hair: '#14141c' }
const LANTERN: Tint = [1.08, 0.86, 0.6]

function canvas(w: number, h: number): [HTMLCanvasElement, G] {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  g.imageSmoothingEnabled = false
  return [c, g]
}

function rect(g: G, x: number, y: number, w: number, h: number, col: string): void {
  g.fillStyle = col
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}

/** A box of dither: a pixel in when the pattern says so at this level (0 none, 1 all). */
function dith(g: G, x: number, y: number, w: number, h: number, col: string, lvl: number): void {
  g.fillStyle = col
  for (let j = Math.round(y); j < Math.round(y + h); j++) for (let i = Math.round(x); i < Math.round(x + w); i++) if (bayer(i, j) < lvl) g.fillRect(i, j, 1, 1)
}

/** An oval of dither that fades to nothing at its edge. */
function glow(g: G, cx: number, cy: number, rx: number, ry: number, col: string, lvl: number): void {
  g.fillStyle = col
  for (let j = Math.floor(cy - ry); j <= Math.ceil(cy + ry); j++)
    for (let i = Math.floor(cx - rx); i <= Math.ceil(cx + rx); i++) {
      const d = Math.hypot((i + 0.5 - cx) / rx, (j + 0.5 - cy) / ry)
      if (d < 1 && bayer(i, j) < lvl * (1 - d)) g.fillRect(i, j, 1, 1)
    }
}

/** A line a pixel or more wide, on whole pixels. */
function line(g: G, x0: number, y0: number, x1: number, y1: number, col: string, w = 1): void {
  g.fillStyle = col
  const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))
  for (let i = 0; i <= n; i++) {
    const t = n ? i / n : 0
    g.fillRect(Math.round(x0 + (x1 - x0) * t - (w - 1) / 2), Math.round(y0 + (y1 - y0) * t - (w - 1) / 2), w, w)
  }
}

/**
 * Light in bands, as the game lights a map: each pixel's colour times the light reaching it, the light stepped into
 * fifths and dithered between them. `keep` leaves a pixel as it is (the night outside a door, lit by itself).
 */
interface Lamp { x: number; y: number; r: number; tint: Tint; power?: number }
function light(g: G, lamps: readonly Lamp[], amb: Tint, keep?: (x: number, y: number) => boolean): void {
  const w = g.canvas.width, h = g.canvas.height
  const img = g.getImageData(0, 0, w, h)
  const a = img.data
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (keep?.(x, y)) continue
      let r = amb[0], gg = amb[1], b = amb[2]
      for (const l of lamps) {
        const f = Math.max(0, 1 - Math.hypot(x - l.x, y - l.y) / l.r) * (l.power ?? 1)
        const t = f * 5, k = Math.floor(t)
        const q = (k + (t - k > bayer(x, y) ? 1 : 0)) / 5
        r += l.tint[0] * q; gg += l.tint[1] * q; b += l.tint[2] * q
      }
      const i = (y * w + x) * 4
      a[i] = Math.min(255, (a[i] ?? 0) * r)
      a[i + 1] = Math.min(255, (a[i + 1] ?? 0) * gg)
      a[i + 2] = Math.min(255, (a[i + 2] ?? 0) * b)
    }
  g.putImageData(img, 0, 0)
}

/** A copy of a picture in one colour (a silhouette against the lantern). */
function silhouette(c: HTMLCanvasElement, col: string): HTMLCanvasElement {
  const [o, g] = canvas(c.width, c.height)
  g.drawImage(c, 0, 0)
  g.globalCompositeOperation = 'source-in'
  g.fillStyle = col
  g.fillRect(0, 0, c.width, c.height)
  return o
}

/** A copy of a picture with its colours times a light (someone lit apart from the room, in a doorway). */
function tinted(c: HTMLCanvasElement, t: Tint): HTMLCanvasElement {
  const [o, g] = canvas(c.width, c.height)
  g.drawImage(c, 0, 0)
  const img = g.getImageData(0, 0, c.width, c.height)
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = Math.min(255, (img.data[i] ?? 0) * t[0])
    img.data[i + 1] = Math.min(255, (img.data[i + 1] ?? 0) * t[1])
    img.data[i + 2] = Math.min(255, (img.data[i + 2] ?? 0) * t[2])
  }
  g.putImageData(img, 0, 0)
  return o
}

/** A copy of a picture with one colour swapped for another (Hester's boots for bare feet). */
function recolour(c: HTMLCanvasElement, from: string, to: string): HTMLCanvasElement {
  const [o, g] = canvas(c.width, c.height)
  g.drawImage(c, 0, 0)
  const img = g.getImageData(0, 0, c.width, c.height)
  const f = [1, 3, 5].map((k) => parseInt(from.slice(k, k + 2), 16)), t = [1, 3, 5].map((k) => parseInt(to.slice(k, k + 2), 16))
  for (let i = 0; i < img.data.length; i += 4) {
    if (img.data[i] === f[0] && img.data[i + 1] === f[1] && img.data[i + 2] === f[2]) { img.data[i] = t[0] ?? 0; img.data[i + 1] = t[1] ?? 0; img.data[i + 2] = t[2] ?? 0 }
  }
  g.putImageData(img, 0, 0)
  return o
}

/** Someone from the cast, by look or by their look's fields, `u` pixels to the unit, turned `dir` (right is left mirrored). */
function figure(who: string | CastDef, dir: Face, u: number, frame = 0): HTMLCanvasElement {
  const def = typeof who === 'string' ? ((C[who] ?? C.loin) as CastDef) : who
  const d: SpriteDir = dir === 'down' ? 0 : dir === 'up' ? 2 : 1
  const base = withGrid(u, () => sprite(def, d, frame))
  if (dir !== 'right') return base
  const [o, g] = canvas(base.width, base.height)
  g.translate(base.width, 0)
  g.scale(-1, 1)
  g.drawImage(base, 0, 0)
  return o
}

/** A picture stood with its feet at (cx, bottom), cut off at `cut` (a waterline, the bottom of a close shot). */
function stand(g: G, c: HTMLCanvasElement, cx: number, bottom: number, cut = Infinity): void {
  const x = Math.round(cx - c.width / 2), y = Math.round(bottom - c.height)
  const h = Math.max(0, Math.min(c.height, Math.round(cut) - y))
  if (h > 0) g.drawImage(c, 0, 0, c.width, h, x, y, c.width, h)
}

/** A picture turned a quarter, lying down (a rider who never gets up again). */
function lying(c: HTMLCanvasElement): HTMLCanvasElement {
  const [o, g] = canvas(c.height, c.width)
  g.translate(c.height, 0)
  g.rotate(Math.PI / 2)
  g.drawImage(c, 0, 0)
  return o
}

// ---------------- the barn ----------------

/** The barn floor's edge: the pictures stand everyone on it, over the box's top (186) so a line never covers them. */
const FLOOR = 170
const BEAM = 30

/** The barn's back wall, the tie beam and the rafters over it, its two uprights, and the earth floor. */
function barnWall(g: G): void {
  rect(g, 0, 0, W, FLOOR, WOOD.base)
  for (let x = 0; x < W; x += 12) {
    rect(g, x, 0, 1, FLOOR, WOOD.seam)
    dith(g, x + 1, 0, 4, FLOOR, '#7a4a2c', 0.25)
    dith(g, x + 8, 0, 3, FLOOR, WOOD.seam, 0.15)
  }
  for (const [x, y] of [[40, 70], [112, 150], [198, 96], [286, 160], [352, 76], [430, 128], [64, 176], [330, 118]] as const) { oval(g, x + 5, y, 2, 1.5, WOOD.seam); rect(g, x + 5, y - 1, 1, 1, WOOD.dark) }
  // the dark up under the roof, and its braces
  rect(g, 0, 0, W, BEAM, '#2e1a0e')
  for (let x = -40; x < W; x += 96) line(g, x, BEAM, x + 60, 0, WOOD.dark, 4)
  rect(g, 0, BEAM, W, 12, WOOD.seam)
  rect(g, 0, BEAM, W, 2, '#7a4a2c')
  rect(g, 0, BEAM + 11, W, 1, WOOD.deep)
  for (const x of [14, 452]) {
    rect(g, x, BEAM + 12, 14, FLOOR - BEAM - 12, WOOD.seam)
    rect(g, x, BEAM + 12, 2, FLOOR - BEAM - 12, '#7a4a2c')
    rect(g, x + 12, BEAM + 12, 2, FLOOR - BEAM - 12, WOOD.deep)
  }
  rect(g, 0, FLOOR, W, H - FLOOR, '#4a3a26')
  dith(g, 0, FLOOR, W, H - FLOOR, '#7a6a3e', 0.25)
  dith(g, 0, FLOOR + 2, W, H - FLOOR, '#3e3222', 0.2)
  rect(g, 0, FLOOR, W, 2, WOOD.deep)
}

/** The hooks, on short chains from the beam. */
function hooks(g: G, xs: readonly number[], len = 26): void {
  for (const x of xs) {
    for (let y = BEAM + 12; y < BEAM + 12 + len; y += 3) { rect(g, x, y, 2, 2, '#8a909c'); rect(g, x, y + 2, 2, 1, IRON.dark) }
    const y = BEAM + 12 + len
    rect(g, x, y, 2, 7, IRON.light)
    rect(g, x - 5, y + 6, 7, 2, IRON.light)
    rect(g, x - 5, y + 2, 2, 5, IRON.light)
    rect(g, x - 5, y + 1, 1, 1, IRON.shine)
    rect(g, x + 1, y, 1, 7, IRON.dark)
  }
}

/** The post in the middle of the barn, from the beam to the floor. */
function post(g: G, x: number): void {
  rect(g, x - 9, BEAM + 12, 18, FLOOR - BEAM - 12, WOOD.deep)
  rect(g, x - 8, BEAM + 12, 16, FLOOR - BEAM - 12, '#5a3a20')
  rect(g, x - 8, BEAM + 12, 3, FLOOR - BEAM - 12, '#7a5030')
  rect(g, x + 5, BEAM + 12, 3, FLOOR - BEAM - 12, '#3a2414')
  dith(g, x - 4, BEAM + 12, 8, FLOOR - BEAM - 12, '#4a2e18', 0.18)
}

/** Rope round the post (and whoever's tied to it), a few turns. */
function rope(g: G, x: number, y: number, w: number): void {
  for (let i = 0; i < 2; i++) {
    rect(g, x - w / 2, y + i * 4, w, 3, '#c8b07a')
    for (let k = 0; k < w; k += 4) rect(g, x - w / 2 + k, y + i * 4, 2, 1, '#9a8050')
    rect(g, x - w / 2, y + i * 4 + 2, w, 1, '#8a7040')
  }
}

/** The scalding tub on its bricks, the fire under it. */
function tub(g: G, x: number, y: number, w: number, h: number): void {
  rect(g, x - 6, y + h, w + 12, 12, '#6a3a2a')
  for (let k = 0; k < w + 12; k += 10) rect(g, x - 6 + k, y + h, 1, 12, '#3a2018')
  rect(g, x - 6, y + h + 5, w + 12, 1, '#3a2018')
  rect(g, x + 10, y + h + 3, w - 20, 8, FIRE.ember)
  rect(g, x + 14, y + h + 6, w - 28, 5, FIRE.red)
  rect(g, x, y, w, h, '#6a4a2a')
  for (let k = 0; k < w; k += 7) { rect(g, x + k, y, 1, h, '#4a3018'); rect(g, x + k + 1, y, 1, h, '#7a5a34') }
  for (const yy of [y + 6, y + h - 10]) { rect(g, x - 1, yy, w + 2, 3, IRON.dark); rect(g, x - 1, yy, w + 2, 1, IRON.mid) }
  rect(g, x + w - 8, y, 8, h, '#4a3018')
  oval(g, x + w / 2, y, w / 2, 6, WOOD.dark)
  oval(g, x + w / 2, y + 1, w / 2 - 4, 4, '#2a3438')
}

/** The block: a stump of elm, its top scrubbed pale. */
function block(g: G, cx: number, bottom: number, rx = 18, h = 30): void {
  rect(g, cx - rx, bottom - h, rx * 2, h, '#6a4a2a')
  for (let k = -rx + 3; k < rx; k += 6) rect(g, cx + k, bottom - h, 1, h, '#4a3018')
  rect(g, cx + rx - 6, bottom - h, 6, h, '#4a3018')
  oval(g, cx, bottom - h, rx, rx / 3.5, '#a08060')
  oval(g, cx, bottom - h, rx * 0.6, rx / 6, '#8a6a48')
  oval(g, cx, bottom - h, rx * 0.25, rx / 12, '#a08060')
}

/** The rack by the door and the long knives on it, `missing` of them gone. */
function rack(g: G, x: number, y: number, missing = 0): void {
  rect(g, x, y, 42, 8, WOOD.seam)
  rect(g, x, y, 42, 1, '#7a4a2c')
  for (let i = 0; i < 5; i++) {
    const hx = x + 4 + i * 8
    rect(g, hx, y + 8, 3, 8, WOOD.dark)
    if (i >= 5 - missing) continue
    rect(g, hx, y + 16, 3, 24, '#b8bec8')
    rect(g, hx, y + 16, 1, 24, '#f4f8ff')
    tri(g, [[hx, y + 40], [hx + 3, y + 40], [hx, y + 45]], '#b8bec8')
  }
}

/** The lantern hung from the beam on its wire, lit. */
function lantern(g: G, x: number, y: number): void {
  rect(g, x, BEAM + 12, 1, y - BEAM - 12, IRON.dark)
  tri(g, [[x - 5, y + 3], [x + 6, y + 3], [x + 0.5, y - 1]], '#2a2a30')
  rect(g, x - 4, y + 3, 9, 12, '#2a2a30')
  rect(g, x - 3, y + 5, 7, 8, FIRE.yellow)
  rect(g, x - 1, y + 6, 3, 6, FIRE.white)
  rect(g, x - 4, y + 15, 9, 2, '#2a2a30')
}

/** The night outside a door: dark sky, the yard, a star or two. */
function outside(g: G, x: number, y: number, w: number, h: number, ground: number): void {
  rect(g, x, y, w, h, '#141c34')
  dith(g, x, y + h * 0.4, w, h * 0.3, '#1c2644', 0.5)
  rect(g, x, ground, w, y + h - ground, '#18221e')
  dith(g, x, ground, w, 3, '#24302a', 0.5)
  for (const [sx, sy] of [[0.2, 0.1], [0.7, 0.18], [0.45, 0.3], [0.85, 0.06]] as const) rect(g, x + w * sx, y + h * sy, 1, 1, '#8a9ab8')
}

/** A door in the barn wall, open: its frame, and what's out there. */
function door(g: G, x: number, y: number, w: number, ground: number): void {
  rect(g, x - 5, y - 5, w + 10, FLOOR - y + 5, WOOD.deep)
  rect(g, x - 5, y - 5, w + 10, 2, '#7a4a2c')
  outside(g, x, y, w, FLOOR - y, ground)
}

const ROOM_HOOKS = [140, 175, 210, 270, 305, 340]
const ROOM_LAMP = { x: 196, y: 50 }
const ROOM_DOOR = { x: 424, y: 60, w: 40 }
const inDoor = (x: number, y: number): boolean => x >= ROOM_DOOR.x && x < ROOM_DOOR.x + ROOM_DOOR.w && y >= ROOM_DOOR.y && y < FLOOR

/** The barn as the riders have it: the tub going, the hooks, the post, the block, the knives, the door to the yard. */
function room(g: G): void {
  barnWall(g)
  door(g, ROOM_DOOR.x, ROOM_DOOR.y, ROOM_DOOR.w, 132)
  hooks(g, ROOM_HOOKS)
  post(g, 240)
  rope(g, 240, 132, 20)
  tub(g, 40, 110, 88, 48)
  block(g, 330, FLOOR)
  rack(g, 370, 74)
  lantern(g, ROOM_LAMP.x, ROOM_LAMP.y)
}

const roomLight = (g: G): void => light(g, [{ x: ROOM_LAMP.x, y: ROOM_LAMP.y + 9, r: 300, tint: LANTERN }, { x: 84, y: 172, r: 110, tint: [0.7, 0.32, 0.12] }], [0.1, 0.12, 0.2], inDoor)

/** The barn, the tools in it and nobody yet: the first thing Loin sees. */
function barn(g: G): void {
  room(g)
  roomLight(g)
}

/** The leader on his stool in front of the post, his back to us, Loin tied there, a rider behind him, riders by the walls. */
function stool(g: G, look: (who: string) => string): void {
  room(g)
  for (const [x, dir] of [[110, 'down'], [392, 'down']] as const) stand(g, figure('rider', dir, 2.4), x, FLOOR)
  // the one holding his head up, behind him and the post
  stand(g, figure('rider', 'down', 2.4), 256, FLOOR - 8)
  post(g, 240)
  stand(g, figure(look('loin'), 'down', 2.4), 240, FLOOR)
  rope(g, 240, 138, 38)
  rope(g, 240, 152, 30)
  // the leader, sat low on his stool between us and Loin: his back, close, from the shoulders up
  stand(g, figure('leader', 'up', 3), 330, 240)
  // and one in the door
  stand(g, silhouette(figure('rider', 'left', 2.4), '#0a0e18'), 446, FLOOR)
  roomLight(g)
}

/** Tusker at the block, held by two of them, looking at Loin. */
function tusker(g: G): void {
  barnWall(g)
  hooks(g, [96, 150, 330, 384], 34)
  lantern(g, 196, 52)
  const u = 3.2
  stand(g, figure('rider', 'right', u), 166, 176)
  stand(g, figure('rider', 'left', u), 314, 176)
  // no cane at the block
  stand(g, figure({ ...C.tusker, cane: false } as CastDef, 'down', u), 240, 178)
  block(g, 240, 214, 34, 58)
  light(g, [{ x: 196, y: 64, r: 280, tint: LANTERN }], [0.1, 0.12, 0.2])
}

/** The first hook: everything between Loin and the lantern black against its light. */
function hook(g: G): void {
  barnWall(g)
  const lx = 300, ly = 96
  light(g, [{ x: lx, y: ly, r: 230, tint: [1.25, 0.95, 0.62], power: 1.1 }], [0.05, 0.05, 0.09])
  // the beam and its hook, the chain gone taut, and what hangs from it: a dark shape against the light, nothing more
  rect(g, 0, BEAM, W, 12, SHADOW)
  const hx = 250
  line(g, hx, BEAM + 12, hx, 66, SHADOW, 2)
  rect(g, hx - 7, 64, 15, 4, SHADOW)
  g.drawImage(hung(2.6, SHADOW), Math.round(hx - 39), 66)
  // the riders round it, and one with the knife: only its edge catches
  for (const [x, dir] of [[96, 'right'], [150, 'right'], [386, 'left']] as const) stand(g, silhouette(figure('rider', dir, 2.6), SHADOW), x, FLOOR + 6)
  stand(g, silhouette(figure('rider', 'left', 2.8), SHADOW), 300, FLOOR + 10)
  line(g, 272, 150, 268, 158, '#f4f8ff')
  rect(g, 0, FLOOR, W, H - FLOOR, SHADOW)
  lantern(g, lx, ly - 12)
  glow(g, lx, ly - 2, 30, 26, FIRE.yellow, 0.35)
}

/** Tusker, a shape hung by his feet: his own figure upside down, all one colour, without his cap. */
function hung(u: number, col: string): HTMLCanvasElement {
  const c = silhouette(figure({ ...C.tusker, cane: false, hat: null } as CastDef, 'up', u), col)
  const [o, g] = canvas(c.width, c.height)
  g.translate(0, c.height)
  g.scale(1, -1)
  g.drawImage(c, 0, 0)
  return o
}

/** A close panel, in the close-up's place and frame, on black: drawn by `art` at 180 x 180. */
function panel(g: G, art: (p: G) => void): void {
  rect(g, 0, 0, W, H, VOID)
  const [c, p] = canvas(180, 180)
  art(p)
  const x = W / 2 - 90, y = 6
  g.drawImage(c, x, y)
  rect(g, x - 3, y - 3, 186, 3, '#111d36')
  rect(g, x - 3, y + 180, 186, 3, '#111d36')
  rect(g, x - 3, y, 3, 180, '#111d36')
  rect(g, x + 180, y, 3, 180, '#111d36')
  rect(g, x, y, 180, 1, '#c9a86a')
  rect(g, x, y, 1, 180, '#c9a86a')
}

/** The leader's mask, close, `s` times the cast's: polished steel, the gold brow, the Hogfather's mark. */
function mask(p: G, cx: number, top: number, s: number, glint: boolean): void {
  const X = (v: number) => cx + v * s, Y = (v: number) => top + v * s
  oval(p, X(0), Y(13), 14 * s, 15 * s, LS.hair)
  tri(p, [[X(-11), Y(0)], [X(11), Y(0)], [X(11), Y(21)], [X(6), Y(27)], [X(-6), Y(27)], [X(-11), Y(21)]], LS.steel)
  tri(p, [[X(2), Y(0)], [X(11), Y(0)], [X(11), Y(21)], [X(6), Y(27)], [X(2), Y(27)]], LS.steelD)
  rect(p, X(-11), Y(0), 22 * s, Math.max(1, s * 0.8), LS.steelL)
  rect(p, X(-11), Y(0), Math.max(1, s * 0.8), 21 * s, LS.steelL)
  rect(p, X(-10), Y(7), 20 * s, s, LS.gold)
  rect(p, X(-9), Y(8), 18 * s, Math.max(1, s * 0.5), '#a88a2a')
  // the mark: a ring and two tusks
  for (let a = 0; a < 40; a++) { const t = (a / 40) * Math.PI * 2; rect(p, X(Math.cos(t) * 1.8), Y(3.4 + Math.sin(t) * 1.8), Math.max(1, s * 0.5), Math.max(1, s * 0.5), LS.gold) }
  rect(p, X(-2.6), Y(5), Math.max(1, s * 0.6), 2 * s, LS.gold)
  rect(p, X(2), Y(5), Math.max(1, s * 0.6), 2 * s, LS.gold)
  rect(p, X(-8), Y(11), 6 * s, 1.2 * s, '#000')
  rect(p, X(2), Y(11), 6 * s, 1.2 * s, '#000')
  if (glint) { rect(p, X(-6), Y(11.2), s, 0.8 * s, '#ff6a5a'); rect(p, X(4), Y(11.2), s, 0.8 * s, '#ff6a5a') }
  rect(p, X(-0.6), Y(12), 1.2 * s, 8 * s, LS.steelD)
  for (let i = 0; i < 5; i++) rect(p, X(-5 + i * 2.2), Y(22), s, 1.4 * s, '#20242c')
  for (const [a, b] of [[-10, 2], [10, 2], [-10, 20], [10, 20]] as const) rect(p, X(a), Y(b), s, s, LS.gold)
}

/** His coat's shoulders and the crimson lining, the white at his throat, filling the foot of a panel. */
function coat(p: G, cx: number, top: number, s: number): void {
  tri(p, [[cx - 80, 180], [cx - 60, top], [cx + 60, top], [cx + 80, 180]], LS.coat)
  tri(p, [[cx + 20, top], [cx + 60, top], [cx + 80, 180], [cx + 30, 180]], LS.coatD)
  tri(p, [[cx - 60, top], [cx - 48, top], [cx - 66, 180], [cx - 80, 180]], LS.coatL)
  tri(p, [[cx - 14 * s / 4, top], [cx, top + 50], [cx + 14 * s / 4, top], [cx + 20, 180], [cx - 20, 180]], LS.red)
  tri(p, [[cx, top + 50], [cx + 14 * s / 4, top], [cx + 20, 180], [cx + 4, 180]], LS.redD)
  rect(p, cx - 7, top - 4, 14, 18, '#e8e2d2')
  rect(p, cx - 5, top + 8, 10, 2, '#c8bfa8')
}

/** The leader on his stool, close, taking his gloves off a finger at a time; behind his head, in the dark, the first hook. */
function gloves(g: G): void {
  panel(g, (p) => {
    rect(p, 0, 0, 180, 180, '#120c14')
    glow(p, 90, 60, 110, 80, '#2a1a24', 0.9)
    // what hangs behind him: barely there, in the dark
    rect(p, 134, 0, 2, 26, '#24181e')
    oval(p, 135, 58, 12, 30, '#1c1218')
    coat(p, 90, 118, 4)
    mask(p, 90, 36, 3.2, true)
    // the gloves, low in front of him: the gloved hand up, the bare one drawing a finger of it loose
    rect(p, 26, 150, 30, 30, LS.coatD)
    rect(p, 28, 134, 26, 20, LS.glove)
    rect(p, 28, 134, 26, 1, '#f4efe4')
    rect(p, 52, 134, 2, 20, '#b8b0a0')
    for (const [x, h] of [[28, 12], [35, 15], [42, 15]] as const) { rect(p, x, 134 - h, 6, h, LS.glove); rect(p, x + 5, 134 - h, 1, h, '#b8b0a0') }
    rect(p, 54, 140, 6, 8, LS.glove)
    // the fourth finger, pulled out long and empty, pinched in the bare hand
    rect(p, 49, 112, 5, 22, '#c8c0b0')
    rect(p, 49, 112, 1, 22, LS.glove)
    rect(p, 60, 150, 26, 30, LS.coatD)
    rect(p, 46, 100, 16, 14, '#c8a8a0')
    rect(p, 46, 100, 16, 2, '#d8b8b0')
    for (const y of [104, 108]) rect(p, 47, y, 14, 1, '#9a7a74')
    rect(p, 60, 106, 4, 10, '#c8a8a0')
    rect(p, 58, 114, 10, 36, '#b8988e')
    light(p, [{ x: 10, y: 50, r: 200, tint: LANTERN }], [0.18, 0.16, 0.22])
  })
}

/** Marjoram walking in at the door, upright, a rider either side; the yard dark behind her. */
function marjoram(g: G): void {
  barnWall(g)
  const dx = 190, dy = 56, dw = 100
  rect(g, dx - 8, dy - 8, dw + 16, FLOOR - dy + 8, WOOD.deep)
  rect(g, dx - 8, dy - 8, dw + 16, 3, '#7a4a2c')
  outside(g, dx, dy, dw, FLOOR - dy, 128)
  // the yard's lantern, still burning out there
  rect(g, dx + 80, 118, 2, 3, FIRE.yellow)
  glow(g, dx + 81, 119, 8, 6, FIRE.orange, 0.5)
  hooks(g, [70, 120, 360, 410], 30)
  const u = 2.8
  for (const [x, dir] of [[150, 'right'], [330, 'left']] as const) stand(g, figure('rider', dir, u), x, FLOOR + 4)
  const inDoorway = (x: number, y: number) => x >= dx && x < dx + dw && y >= dy && y < FLOOR
  light(g, [{ x: 240, y: 10, r: 300, tint: LANTERN, power: 0.9 }], [0.1, 0.12, 0.2], inDoorway)
  // one out in the yard behind her, who doesn't need to touch her: a shape against the night
  stand(g, silhouette(figure('rider', 'down', 1.4), '#0c1020'), 272, 138)
  // her, lit from in here, standing tall in the doorway
  stand(g, tinted(figure('marjoram', 'down', u), [0.95, 0.8, 0.62]), 240, FLOOR - 2)
}

/** The tub: the riders' backs round it, the fire under it, the steam going up. Never her. */
function tubAround(g: G): void {
  barnWall(g)
  hooks(g, [60, 110, 370, 420], 30)
  tub(g, 168, 96, 144, 64)
  for (const [x, b] of [[130, FLOOR + 2], [196, FLOOR - 2], [290, FLOOR - 2], [352, FLOOR + 2]] as const) stand(g, figure('rider', 'up', 2.6), x, b)
  for (const x of [176, 246, 312]) stand(g, figure('rider', 'up', 3.2), x, 216)
  light(g, [{ x: 240, y: 172, r: 230, tint: [1.0, 0.56, 0.3], power: 1.1 }, { x: 140, y: 40, r: 260, tint: LANTERN, power: 0.6 }], [0.08, 0.09, 0.16])
}

/** Hester out of the scullery window and away down the lane for the bridge, in her nightdress, under the moon. */
function hester(g: G): void {
  sky(g, '#070b18', '#1a2440', 140, W, H)
  for (const [x, y] of [[40, 20], [96, 44], [150, 14], [212, 52], [262, 26], [310, 70], [60, 88], [180, 96]] as const) rect(g, x, y, 1, 1, '#8a9ab8')
  oval(g, 412, 38, 11, 11, '#d8dce0')
  oval(g, 409, 36, 3, 2, '#b8bcc4')
  glow(g, 412, 38, 34, 30, '#3a4a6a', 0.5)
  // the valley down to the river and the bridge, far off
  rect(g, 0, 132, W, H - 132, '#1a2620')
  tri(g, [[0, 132], [120, 120], [260, 136], [0, 140]], '#16201c')
  rect(g, 0, 128, 200, 3, '#3a4a5e')
  dith(g, 0, 127, 200, 1, '#6a7a90', 0.5)
  rect(g, 70, 122, 34, 3, '#0c1210')
  rect(g, 70, 125, 2, 4, '#0c1210')
  rect(g, 102, 125, 2, 4, '#0c1210')
  // the lane, going down between the hedges toward it
  tri(g, [[70, 270], [250, 270], [124, 134], [112, 134]], '#3a3a3a')
  dith(g, 70, 134, 200, 136, '#2a2c2c', 0.35)
  tri(g, [[0, 270], [70, 270], [112, 134], [0, 140]], '#0e1610')
  tri(g, [[250, 270], [300, 270], [300, 160], [124, 134]], '#0e1610')
  dith(g, 0, 136, 300, 10, '#16241a', 0.4)
  // the house, its wall white under the moon, the scullery window open
  rect(g, 300, 62, 180, 160, '#8a94a8')
  dith(g, 300, 62, 180, 160, '#7a8498', 0.3)
  for (let y = 70; y < 214; y += 9) for (let x = 300 + ((y / 9) % 2) * 9; x < W; x += 18) rect(g, x, y, 14, 1, '#7e889c')
  rect(g, 300, 62, 3, 152, '#6a7488')
  rect(g, 440, 64, 3, 150, '#4a5060')
  rect(g, 400, 150, 22, 2, '#5a6070')
  tri(g, [[284, 64], [490, 64], [470, 26], [304, 26]], '#2e2a22')
  dith(g, 290, 30, 190, 34, '#3e3a2e', 0.3)
  rect(g, 300, 214, 180, 8, '#4a4e5a')
  const wx = 352, wy = 118
  rect(g, wx - 3, wy - 3, 34, 30, '#3a3e4a')
  rect(g, wx, wy, 28, 24, '#06080e')
  // the casement swung out, and the curtain after her
  tri(g, [[wx + 28, wy], [wx + 40, wy - 4], [wx + 40, wy + 28], [wx + 28, wy + 24]], '#5a6070')
  tri(g, [[wx + 2, wy], [wx + 12, wy], [wx + 16, wy + 26], [wx + 4, wy + 18]], '#c8ccd8')
  // Hester, small and fast, barefoot, away from us down the lane: her pigtails and ribbon, her nightdress to her shins
  const nightdress = { ...C.hester, dungarees: null, shirt: '#e8e4dc', shirt2: '#c4c0b8', pants: '#e8e4dc' } as CastDef
  const her = recolour(figure(nightdress, 'up', 1.5, 1), '#2a2a3a', '#e3c09a')
  const [hc, hg] = canvas(her.width, her.height)
  hg.drawImage(her, 0, 0)
  tri(hg, [[her.width / 2 - 6, her.height * 0.72], [her.width / 2 + 6, her.height * 0.72], [her.width / 2 + 8, her.height * 0.88], [her.width / 2 - 8, her.height * 0.88]], '#d8d4cc')
  stand(g, tinted(hc, [0.78, 0.86, 1.15]), 128, 172)
}

/** The lane at night, from the yard gate: the hedges, the bend at the bottom, nothing. (The lamp comes up it as it's shown.) */
function lane(g: G): void {
  sky(g, '#05070c', '#0e1424', 110, W, H)
  for (const [x, y] of [[60, 12], [140, 40], [220, 18], [300, 50], [380, 24], [440, 64], [30, 70]] as const) rect(g, x, y, 1, 1, '#5a6a88')
  tri(g, [[0, 108], [480, 104], [480, 120], [0, 120]], '#0a100c')
  tri(g, [[150, 270], [330, 270], [244, 108], [236, 108]], '#1a1c20')
  dith(g, 150, 108, 180, 162, '#22252a', 0.3)
  tri(g, [[0, 270], [150, 270], [236, 108], [0, 96]], '#080e0a')
  tri(g, [[330, 270], [480, 270], [480, 94], [244, 108]], '#080e0a')
  for (let k = 0; k < 40; k++) {
    const t = k / 40
    dith(g, 236 - t * 236 - 6, 108 - t * 12 - 3, 12, 6, '#121c14', 0.5)
    dith(g, 244 + t * 236 - 6, 108 - t * 14 - 3, 12, 6, '#121c14', 0.5)
  }
  // the bend at the bottom, where the hedge comes across
  tri(g, [[200, 108], [236, 102], [270, 108]], '#0c140e')
  for (let k = 0; k < 260; k++) {
    const x = (k * 97) % W, y = 100 + ((k * 61) % 170)
    const inLane = Math.abs(x - 240) < (y - 108) * 0.55 + 4
    if (!inLane) rect(g, x, y, 2, 1, '#18261a')
  }
  // the gate's posts, close, either side of us
  rect(g, 70, 120, 14, 150, '#141008')
  rect(g, 70, 120, 2, 150, '#2a2014')
  rect(g, 396, 120, 14, 150, '#141008')
  rect(g, 396, 120, 2, 150, '#2a2014')
  rect(g, 84, 150, 40, 6, '#141008')
}

/** Barnaby at dawn: the rope off the plough, a rider down, and him going down the yard through the rest of them. */
function plough(g: G): void {
  sky(g, '#4a5468', '#b0aaa8', 120, W, H)
  dith(g, 0, 100, W, 20, '#c8aaa0', 0.3)
  tri(g, [[0, 118], [160, 110], [340, 118], [480, 108], [480, 130], [0, 130]], '#3e4a3c')
  rect(g, 0, 128, W, H - 128, '#4a5040')
  dith(g, 0, 128, W, H - 128, '#5a6050', 0.25)
  rect(g, 380, 116, 100, 3, '#8a9aa8')
  // the plough, its beam and handles, the mouldboard and the share
  line(g, 30, 150, 132, 136, WOOD.dark, 5)
  line(g, 30, 150, 132, 136, '#6a4a2a', 2)
  line(g, 112, 140, 96, 104, WOOD.dark, 4)
  line(g, 128, 138, 112, 102, WOOD.dark, 4)
  rect(g, 92, 102, 24, 3, WOOD.dark)
  tri(g, [[100, 146], [124, 140], [124, 162], [104, 166]], IRON.dark)
  tri(g, [[100, 146], [112, 143], [112, 164], [104, 166]], IRON.mid)
  tri(g, [[104, 166], [124, 162], [136, 168], [110, 170]], IRON.light)
  // the rope he got off it on the share's edge, in pieces
  line(g, 100, 110, 104, 128, '#c8b07a', 2)
  line(g, 126, 166, 138, 176, '#c8b07a', 2)
  line(g, 142, 176, 156, 177, '#c8b07a', 2)
  // the rider who never gets up, face down in the grass
  stand(g, lying(figure('rider', 'up', 2)), 186, 180)
  stand(g, figure('rider', 'right', 2.3, 1), 236, 154)
  stand(g, figure('rider', 'right', 2.6), 260, 172)
  stand(g, figure('barnaby', 'right', 3, 1), 328, 176)
  stand(g, figure('rider', 'left', 2.6, 2), 408, 168)
  light(g, [], [0.74, 0.78, 0.9], (_x, y) => y < 100)
}

/** The river bend at dawn through the barn door, past what hangs in the dark at its edge: four of them in the water. */
function river(g: G, after: boolean): void {
  sky(g, '#6a7488', '#c8c0b8', 110, W, H)
  rect(g, 0, 104, W, H - 104, '#4a5444')
  tri(g, [[0, 104], [220, 98], [480, 108], [480, 120], [0, 120]], '#3e4a3a')
  dith(g, 0, 120, W, 150, '#56604e', 0.25)
  // the river, round the bend
  const band = (y: number) => 140 + Math.sin(y / 70) * 8
  for (let x = 60; x < 480; x++) {
    const y = Math.round(band(x) - (x - 60) * 0.06)
    rect(g, x, y, 1, 14, '#6a7a8a')
    if ((x * 7) % 11 < 3) rect(g, x, y + 4 + ((x * 3) % 7), 2, 1, '#a8b8c8')
  }
  tri(g, [[60, 132], [96, 128], [96, 160], [60, 170]], '#4a5444')
  const bx = 286, wy = Math.round(band(bx) - (bx - 60) * 0.06) + 6
  for (const [x, dir, f] of [[258, 'right', 0], [276, 'down', 1], [300, 'left', 2], [318, 'left', 0]] as const) stand(g, figure('rider', dir, 1.6, f), x, wy + 20, wy)
  if (!after) {
    glow(g, bx + 2, wy, 16, 5, '#e8eef4', 0.9)
    rect(g, bx - 4, wy - 3, 2, 2, '#f4f8ff')
    rect(g, bx + 8, wy - 5, 2, 2, '#f4f8ff')
  } else for (const r of [10, 18, 26]) for (let a = 0; a < 60; a++) { const t = (a / 60) * Math.PI * 2; if (a % 3) rect(g, Math.round(bx + 40 + Math.cos(t) * r), Math.round(wy + 2 + Math.sin(t) * r * 0.25), 1, 1, '#a8b8c8') }
  light(g, [], [0.82, 0.84, 0.92])
  // the barn's dark, the door's frame, and at its edge, what hangs in it
  rect(g, 0, 0, W, 22, '#0e0a08')
  rect(g, 0, 0, 104, H, '#0e0a08')
  rect(g, 376, 0, 104, H, '#0e0a08')
  rect(g, 96, 22, 8, H, '#2a1a10')
  rect(g, 376, 22, 8, H, '#2a1a10')
  rect(g, 96, 22, 288, 4, '#2a1a10')
  // (past his father: only the edge of him, in the dark at the door's side)
  rect(g, 104, 0, 2, 30, SHADOW)
  const him = hung(2.2, SHADOW)
  g.drawImage(him, 0, 0, him.width, him.height, 104 - him.width * 0.62, 30, him.width, him.height)
}

/** The iron: white at its tip, the Hogfather's mark, over the forge. */
function iron(g: G): void {
  panel(g, (p) => {
    rect(p, 0, 0, 180, 180, '#0a0606')
    for (let k = 0; k < 14; k++) oval(p, 10 + k * 13, 166 + ((k * 5) % 7), 9, 6, k % 3 ? '#3a0e0a' : '#5a160e')
    glow(p, 90, 170, 110, 30, FIRE.red, 0.7)
    glow(p, 90, 172, 80, 18, FIRE.orange, 0.5)
    // the rod, in from the dark
    line(p, -4, 30, 108, 96, IRON.dark, 4)
    line(p, -4, 28, 108, 94, IRON.mid, 1)
    line(p, 80, 80, 108, 96, '#8a3a1a', 4)
    line(p, 96, 88, 110, 97, FIRE.orange, 4)
    // the mark: a ring and two tusks, white-hot
    const cx = 124, cy = 104
    glow(p, cx, cy, 44, 40, FIRE.orange, 0.8)
    glow(p, cx, cy, 30, 28, FIRE.yellow, 0.8)
    for (let a = 0; a < 120; a++) { const t = (a / 120) * Math.PI * 2; rect(p, Math.round(cx + Math.cos(t) * 11) - 1, Math.round(cy + Math.sin(t) * 11) - 1, 3, 3, FIRE.white) }
    rect(p, cx - 9, cy + 10, 3, 12, FIRE.white)
    rect(p, cx + 6, cy + 10, 3, 12, FIRE.white)
    rect(p, cx - 1, cy - 1, 2, 2, '#ffffff')
  })
}

/** The leader crouched in front of the post, close, his handkerchief out; the grey light from the door on his mask. */
function handkerchief(g: G): void {
  panel(g, (p) => {
    rect(p, 0, 0, 180, 180, '#141418')
    glow(p, 150, 40, 90, 90, '#3a3e48', 0.8)
    coat(p, 84, 136, 4)
    mask(p, 84, 48, 3.6, false)
    // the handkerchief, white, in a bare hand, coming at us
    tri(p, [[112, 180], [128, 128], [176, 118], [180, 180]], '#e8e4dc')
    tri(p, [[128, 128], [176, 118], [164, 142], [134, 146]], '#f8f6f0')
    line(p, 136, 150, 170, 140, '#c8c4bc')
    line(p, 140, 166, 176, 156, '#c8c4bc')
    rect(p, 150, 126, 2, 2, '#be222a')
    // the bare hand holding it
    rect(p, 116, 150, 22, 16, '#c8a8a0')
    rect(p, 116, 150, 22, 2, '#d8b8b0')
    for (const y of [155, 160]) rect(p, 118, y, 18, 1, '#9a7a74')
    rect(p, 110, 160, 16, 20, '#b8988e')
    rect(p, 100, 166, 22, 14, LS.coatD)
    light(p, [{ x: 180, y: 20, r: 220, tint: [0.92, 0.95, 1.05] }], [0.24, 0.24, 0.28])
  })
}

/** Sunrise down the lane, and the riders going down it away from the farm, in no hurry. */
function sunrise(g: G): void {
  sky(g, '#5a6a94', '#f0c890', 120, W, H)
  dith(g, 0, 90, W, 30, '#f4d8a8', 0.3)
  oval(g, 240, 120, 20, 20, '#fff0c0')
  glow(g, 240, 116, 70, 46, '#ffe0a0', 0.6)
  tri(g, [[0, 118], [140, 108], [300, 118], [480, 110], [480, 126], [0, 126]], '#4a5a48')
  rect(g, 0, 120, W, H - 120, '#3e5232')
  dith(g, 0, 120, W, 150, '#4e6a3e', 0.3)
  tri(g, [[150, 270], [330, 270], [244, 120], [236, 120]], '#a08868')
  dith(g, 150, 120, 180, 150, '#c0a47e', 0.25)
  tri(g, [[0, 270], [150, 270], [236, 120], [0, 112]], '#2e4428')
  tri(g, [[330, 270], [480, 270], [480, 110], [244, 120]], '#2e4428')
  dith(g, 0, 112, W, 158, '#3e5a34', 0.2)
  // the hedges along the lane
  for (const side of [-1, 1]) for (let k = 0; k < 70; k++) {
    const t = k / 70, y = 120 + t * 150, x = 240 + side * (6 + t * 104)
    oval(g, x + side * (4 + t * 16), y - 2 - t * 10, 4 + t * 16, 3 + t * 9, '#263a22')
  }
  // the riders two by two, going away from us, smaller the further down the lane, each on his bike
  const rows: [number, number][] = [[127, 0.36], [132, 0.48], [139, 0.64], [150, 0.86], [166, 1.16]]
  const riders = rows.flatMap(([y, u], i) => (i === rows.length - 1 ? [[240 - 14 * u, y, u]] : [[240 - (4 + 12 * u), y, u], [240 + 4 + 12 * u, y, u]]))
  for (const [x = 0, y = 0, u = 1] of riders) {
    oval(g, x, y, 7 * u, 2 * u, '#7a6448')
    rect(g, x - Math.max(1, u), y - 9 * u, Math.max(1, Math.round(u * 2)), 9 * u, '#14161c')
    stand(g, tinted(figure('rider', 'up', u), [0.8, 0.76, 0.74]), x, y - 4 * u)
  }
}

/** The bike against the barn in the morning sun, the crate strapped on, and the mouse asleep in it. Untouched. */
function crate(g: G): void {
  const ground = 172
  rect(g, 0, 0, W, ground, '#9a6a40')
  for (let x = 0; x < W; x += 12) { rect(g, x, 0, 1, ground, '#6a4026'); dith(g, x + 1, 0, 4, ground, '#b07a4a', 0.3) }
  rect(g, 0, ground, W, H - ground, '#6a8a48')
  dith(g, 0, ground, W, H - ground, '#7a9a54', 0.3)
  rect(g, 0, ground, W, 2, '#4a3018')
  // the sun across the wall, low
  for (let k = 0; k < 6; k++) tri(g, [[260 + k * 40, 0], [290 + k * 40, 0], [180 + k * 40, ground], [150 + k * 40, ground]], 'rgba(255,230,170,.08)')
  const b = withGrid(4, () => bike({ crate: true }))
  g.drawImage(b, Math.round(240 - b.width / 2), ground - b.height + 4)
}

interface Still {
  draw: (g: G, look: (who: string) => string) => void
  /** Drawn over the picture every frame, at `t` seconds in (the flicker, the steam). */
  over?: (g: G, t: number) => void
  /** Whether the picture has Loin in it (kept per look). */
  loin?: boolean
}

/** The lantern breathing: its glass brighter and dimmer, a warm halo round it. */
function flicker(x: number, y: number, r = 26) {
  return (g: G, t: number): void => {
    const f = 0.5 + 0.5 * Math.sin(t * 7.3) * Math.sin(t * 2.9 + 1)
    g.globalAlpha = 0.12 + 0.1 * f
    oval(g, x, y, r, r * 0.85, FIRE.yellow)
    g.globalAlpha = 1
  }
}

/** Fire under the tub: a few flames that come and go. */
function flames(x: number, y: number, w: number) {
  return (g: G, t: number): void => {
    for (let k = 0; k < w; k += 6) {
      const h = 3 + Math.round(3 * (0.5 + 0.5 * Math.sin(t * 9 + k)))
      rect(g, x + k, y - h, 3, h, k % 12 ? FIRE.orange : FIRE.yellow)
    }
  }
}

/** Steam off the tub, going up in thin dithered wisps that spread and fade as they rise. */
function steam(x: number, y: number, w: number, high: number) {
  return (g: G, t: number): void => {
    for (let k = 0; k < 22; k++) {
      const p = ((t * 0.16 + k / 22) % 1)
      const sx = x + ((k * 37) % w) + Math.sin(t * 0.9 + k * 1.7) * (3 + p * 10)
      const sy = y - p * high
      glow(g, sx, sy, 4 + p * 9, 3 + p * 5, '#c8c4bc', 0.75 * (1 - p))
    }
  }
}

const STILLS: Readonly<Record<string, Still>> = {
  'c4.barn': { draw: barn, over: (g, t) => { flicker(ROOM_LAMP.x, ROOM_LAMP.y + 9)(g, t); flames(54, 167, 60)(g, t); steam(48, 106, 72, 70)(g, t) } },
  'c4.stool': { draw: stool, loin: true, over: (g, t) => { flicker(ROOM_LAMP.x, ROOM_LAMP.y + 9)(g, t); steam(48, 106, 72, 70)(g, t) } },
  'c4.tusker': { draw: tusker, over: flicker(196, 61) },
  'c4.hook': { draw: hook, over: flicker(300, 90, 40) },
  'c4.gloves': { draw: gloves },
  'c4.marjoram': { draw: marjoram },
  'c4.tub': { draw: tubAround, over: steam(170, 98, 140, 96) },
  'c4.hester': { draw: hester },
  'c4.lamp': {
    draw: lane,
    // the one lamp, coming back up the lane, slowly, alone
    over: (g, t) => {
      const p = Math.min(1, t / 14)
      const x = 240 + Math.sin(t * 1.7) * (1 + p * 3), y = 108 + p * 46
      const r = 2 + p * 5
      glow(g, x, y + r * 2, r * 5, r * 2.2, '#3a3424', 0.8)
      glow(g, x, y, r * 3, r * 2.5, '#c8b070', 0.5)
      rect(g, x - r / 2, y - r / 2, Math.max(1, r), Math.max(1, r), '#fff2c0')
    },
  },
  'c4.plough': { draw: plough },
  'c4.river': { draw: (g) => river(g, false) },
  'c4.river.after': { draw: (g) => river(g, true) },
  'c4.iron': { draw: iron, over: (g, t) => { for (let k = 0; k < 5; k++) { const p = (t * 0.6 + k / 5) % 1; rect(g, 150 + 120 + Math.sin(k * 3) * 30 * p, 6 + 110 - p * 90, 1, 1, FIRE.yellow) } } },
  'c4.handkerchief': { draw: handkerchief },
  'c4.sunrise': { draw: sunrise },
  'c4.crate': { draw: crate },
}

/** The stills there are, by id (for the tests' sake: every one the story names is drawn). */
export const STILL_IDS: readonly string[] = Object.keys(STILLS)

const drawn = new Map<string, HTMLCanvasElement>()

/** A still on the screen, on the game's grid (480 x 270), `t` seconds after it came up. */
export function drawStill(g: G, id: string, t: number, look: (who: string) => string): void {
  const s = STILLS[id]
  if (!s) { rect(g, 0, 0, W, H, VOID); return }
  const key = s.loin ? `${id}|${look('loin')}` : id
  let c = drawn.get(key)
  if (!c) {
    if (drawn.size > 24) drawn.clear()
    const [pic, pg] = canvas(W, H)
    s.draw(pg, look)
    c = pic
    drawn.set(key, c)
  }
  g.drawImage(c, 0, 0, W, H)
  if (s.over && !RM) s.over(g, t)
  else if (s.over && id === 'c4.lamp') s.over(g, 14)
}
