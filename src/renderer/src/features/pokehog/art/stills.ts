// pokeHog's stills: pictures over the whole screen, drawn in code on the game's 480 x 270 grid in the cast's style
// (the cast's own sprites, drawn bigger with `withGrid`, Night outlines, dithered light in bands). The first are the
// night in the barn in Chapter 4's full version (December 2026, Ray: "why is the family butchering scene only on sir
// loins face", and then "this is supposed to be very explicit so make sure it is. thats the point of the 18+
// warning"): the barn by lantern light, the grey dawn after, and what the story says is done in it, shown in full.
// Sir Loin's family are pigs, killed the way a farm kills pigs: the throat cut, hung by the feet from the hooks and
// opened, scalded in the tub. Hester is a child, and the pictures never show her body: the last hook is "something
// small" under sacking, as the story puts it. It is a tragedy, played straight and never a joke (BRAND.md). A close
// panel is a 180 x 180 picture in the close-up's own place and frame, on black.
//
// Each still is drawn once into a picture of its own (kept, by its id and how Loin looks), and only a little moves
// over it as it's shown: the lantern's flicker, the fire, the steam, the smoke off the brand, the lamp up the lane.
// Under Reduce Motion nothing moves.

import { bike, C, sprite, withGrid, type CastDef, type SpriteDir } from '../../world-art/cast'
import { H, W } from '../../world-art/grid'
import { oval, sky, tri } from './paint'

type G = CanvasRenderingContext2D
type Face = 'down' | 'left' | 'up' | 'right'
type Tint = readonly [number, number, number]

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)
export const bayer = (x: number, y: number): number => BAYER[(y & 3) * 4 + (x & 3)] ?? 0.5
const RM = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
/**
 * The size of a dither cell, in grid pixels: 1 on the stage stills, bigger on a close panel, whose cast is drawn so big
 * that a one-pixel dither reads as airbrush beside it (set while a panel is drawn, and for the smoke over one).
 */
let CELL = 1
/** The dither threshold for the cell a pixel is in. */
const cellBayer = (x: number, y: number): number => bayer(Math.floor(x / CELL), Math.floor(y / CELL))

const VOID = '#05070c'
export const WOOD = { base: '#6a4026', seam: '#4a2c18', light: '#8a5a34', dark: '#3a2214', deep: '#2a180c' }
export const IRON = { mid: '#5e6470', dark: '#3a3d44', light: '#9aa2ae', shine: '#c0c6d0' }
export const FIRE = { white: '#fff2c0', yellow: '#ffd070', orange: '#e8a040', red: '#be222a', ember: '#7a1a14' }
/** The leader's steel and gold, as the cast draws him. */
const LS = { coat: '#2c3040', coatD: '#1e2130', coatL: '#464c60', red: '#9a1a24', redD: '#6a0f16', steel: '#cdd3dd', steelD: '#9aa2b0', steelL: '#f4f8ff', gold: '#d8b84a', glove: '#d8d0c0', hair: '#14141c' }
const LANTERN: Tint = [1.08, 0.86, 0.6]

export function canvas(w: number, h: number): [HTMLCanvasElement, G] {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  g.imageSmoothingEnabled = false
  return [c, g]
}

export function rect(g: G, x: number, y: number, w: number, h: number, col: string): void {
  g.fillStyle = col
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}

/** A colour three quarters as bright (a far leg, a side in shadow). */
function shadeOf(hex: string): string {
  const v = [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.75))
  return `rgb(${v[0]},${v[1]},${v[2]})`
}

/** A box of dither: a pixel in when the pattern says so at this level (0 none, 1 all). */
export function dith(g: G, x: number, y: number, w: number, h: number, col: string, lvl: number): void {
  g.fillStyle = col
  for (let j = Math.round(y); j < Math.round(y + h); j++) for (let i = Math.round(x); i < Math.round(x + w); i++) if (cellBayer(i, j) < lvl) g.fillRect(i, j, 1, 1)
}

/** An oval of dither that fades to nothing at its edge. */
export function glow(g: G, cx: number, cy: number, rx: number, ry: number, col: string, lvl: number): void {
  g.fillStyle = col
  for (let j = Math.floor(cy - ry); j <= Math.ceil(cy + ry); j++)
    for (let i = Math.floor(cx - rx); i <= Math.ceil(cx + rx); i++) {
      // measured from the middle of the pixel's cell, so a cell is all in or all out
      const mx = (Math.floor(i / CELL) + 0.5) * CELL, my = (Math.floor(j / CELL) + 0.5) * CELL
      const d = Math.hypot((mx - cx) / rx, (my - cy) / ry)
      if (d >= 1) continue
      const v = lvl * (1 - d)
      // on a close panel, flat: solid in the middle, nothing at the edge, dithered only in the band between
      if (CELL > 1 ? v > 0.42 || (v > 0.28 && cellBayer(i, j) < (v - 0.28) / 0.14) : cellBayer(i, j) < v) g.fillRect(i, j, 1, 1)
    }
}

/** A line a pixel or more wide, on whole pixels. */
export function line(g: G, x0: number, y0: number, x1: number, y1: number, col: string, w = 1): void {
  g.fillStyle = col
  const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))
  for (let i = 0; i <= n; i++) {
    const t = n ? i / n : 0
    g.fillRect(Math.round(x0 + (x1 - x0) * t - (w - 1) / 2), Math.round(y0 + (y1 - y0) * t - (w - 1) / 2), w, w)
  }
}

/**
 * Light in bands, as the game lights a map: each pixel's colour times the light reaching it, the light stepped into
 * fifths and dithered between them. `keep` leaves a pixel as it is (the night outside a door, lit by itself); `smooth`
 * lights without steps.
 */
interface Lamp { x: number; y: number; r: number; tint: Tint; power?: number }
function light(g: G, lamps: readonly Lamp[], amb: Tint, keep?: (x: number, y: number) => boolean, smooth = false): void {
  const w = g.canvas.width, h = g.canvas.height
  const img = g.getImageData(0, 0, w, h)
  const a = img.data
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (keep?.(x, y)) continue
      let r = amb[0], gg = amb[1], b = amb[2]
      for (const l of lamps) {
        const mx = (Math.floor(x / CELL) + 0.5) * CELL, my = (Math.floor(y / CELL) + 0.5) * CELL
        const f = Math.max(0, 1 - Math.hypot(mx - l.x, my - l.y) / l.r) * (l.power ?? 1)
        const t = f * 5, k = Math.floor(t), fr = t - k
        // on a close panel, flat tones in fifths, dithered only in the last quarter of each step into the next; on the
        // stage, dithered all the way between
        const up = CELL > 1 ? fr > 0.75 && (fr - 0.75) / 0.25 > cellBayer(x, y) : fr > cellBayer(x, y)
        // (smooth: a close face, where any band's edge reads as a line drawn across it)
        const q = smooth ? f : (k + (up ? 1 : 0)) / 5
        r += l.tint[0] * q; gg += l.tint[1] * q; b += l.tint[2] * q
      }
      const i = (y * w + x) * 4
      a[i] = Math.min(255, (a[i] ?? 0) * r)
      a[i + 1] = Math.min(255, (a[i + 1] ?? 0) * gg)
      a[i + 2] = Math.min(255, (a[i + 2] ?? 0) * b)
    }
  g.putImageData(img, 0, 0)
}

/** A picture blown up `k` times, each pixel a k x k block (a sprite drawn small and shown big, its dither in cells). */
function blown(c: HTMLCanvasElement, k: number): HTMLCanvasElement {
  const [o, og] = canvas(c.width * k, c.height * k)
  og.drawImage(c, 0, 0, c.width * k, c.height * k)
  return o
}

/** A copy of a picture in one colour (a silhouette against the lantern). */
export function silhouette(c: HTMLCanvasElement, col: string): HTMLCanvasElement {
  const [o, g] = canvas(c.width, c.height)
  g.drawImage(c, 0, 0)
  g.globalCompositeOperation = 'source-in'
  g.fillStyle = col
  g.fillRect(0, 0, c.width, c.height)
  return o
}

/** A copy of a picture with its colours times a light (someone lit apart from the room, in a doorway). */
export function tinted(c: HTMLCanvasElement, t: Tint): HTMLCanvasElement {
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
export function recolour(c: HTMLCanvasElement, from: string, to: string): HTMLCanvasElement {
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
export function figure(who: string | CastDef, dir: Face, u: number, frame = 0): HTMLCanvasElement {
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

// ---------------- blood ----------------

export const BLOOD = { deep: '#2a0406', dark: '#520a0e', mid: '#7e1218', bright: '#a81c22', wet: '#d04440' }
/** Opened flesh: the fat at a cut's lip, the ribs inside, the cavity. */
export const FLESH = { fat: '#ecc8b8', rib: '#e0b0a4', ribD: '#b07870', cavity: '#3a080c' }
/** Scalded hide, and where it's come away raw: reds and browns, never pink (Sir Loin is the only pink). */
export const SCALD = { hide: '#c8845c', sh: '#a4603e', dk: '#7a3c28', raw: '#b8342c', blister: '#e8c49a' }
/** Burnt flesh at the brand. */
export const BURN = { char: '#1a0c08', crust: '#4a1e12', raw: '#a83428', weep: '#e89070' }
export const GLOVE = { black: '#16181e', blackL: '#2c303a' }

/** Numbers that are always the same for the same seed, so a splash never moves between one drawing and the next. */
export function rnd(seed: number): () => number {
  let s = (seed * 7919) % 233280
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280 }
}

/** A pool of blood on the floor, wet at its middle. */
export function pool(g: G, cx: number, cy: number, rx: number, ry: number): void {
  oval(g, cx, cy, rx, ry, BLOOD.deep)
  oval(g, cx - rx * 0.06, cy - ry * 0.08, rx * 0.84, ry * 0.72, BLOOD.dark)
  oval(g, cx - rx * 0.2, cy - ry * 0.22, rx * 0.42, ry * 0.34, BLOOD.mid)
  rect(g, cx - rx * 0.36, cy - ry * 0.42, Math.max(2, rx * 0.18), 1, BLOOD.wet)
}

/** Blood running down from (x, y0) to y1, and a drop or two falling on from its end. */
export function stream(g: G, x: number, y0: number, y1: number, w = 2, drops = 2): void {
  rect(g, x, y0, w, y1 - y0, BLOOD.mid)
  rect(g, x, y0, 1, y1 - y0, BLOOD.bright)
  rect(g, x - 1, y1 - 2, w + 2, 3, BLOOD.mid)
  for (let k = 0; k < drops; k++) rect(g, x, y1 + 5 + k * 9, w, 3, BLOOD.mid)
}

/** Spatter round a point: drops of two sizes, thrown outward. */
export function splat(g: G, cx: number, cy: number, r: number, n: number, seed: number): void {
  const R = rnd(seed)
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2, d = Math.sqrt(R()) * r
    const s = R() < 0.3 ? 2 : 1
    rect(g, cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.75, s, s, R() < 0.5 ? BLOOD.mid : BLOOD.dark)
  }
}

/** A copy of a picture with something worked into what's drawn there and nowhere else: soaked cloth, wet fur. */
export function stained(c: HTMLCanvasElement, paint: (g: G, w: number, h: number) => void): HTMLCanvasElement {
  const [o, g] = canvas(c.width, c.height)
  g.drawImage(c, 0, 0)
  g.globalCompositeOperation = 'source-atop'
  paint(g, c.width, c.height)
  return o
}

/** A cut: dark at its middle, its edges bright and wet. */
export function gash(g: G, x0: number, y0: number, x1: number, y1: number, w: number): void {
  line(g, x0, y0, x1, y1, BLOOD.bright, w + 2)
  line(g, x0, y0, x1, y1, BLOOD.deep, w)
}

/** Someone's hide swapped for scalded hide, coming away raw in patches and blistered. */
export function scald(c: HTMLCanvasElement, who: CastDef, seed: number): HTMLCanvasElement {
  let o = c
  for (const [k, to] of [['hide', SCALD.hide], ['sh', SCALD.sh], ['dk', SCALD.dk], ['snout', SCALD.hide]] as const) {
    const from = who[k]
    if (typeof from === 'string') o = recolour(o, from, to)
  }
  const raw = new Set([SCALD.hide, SCALD.sh, SCALD.dk])
  const [s, g] = canvas(o.width, o.height)
  g.drawImage(o, 0, 0)
  const img = g.getImageData(0, 0, o.width, o.height)
  const R = rnd(seed)
  const spots = Array.from({ length: 14 }, () => [R() * o.width, R() * o.height, 4 + R() * o.width * 0.1] as const)
  const hex = (i: number) => '#' + [0, 1, 2].map((k) => (img.data[i + k] ?? 0).toString(16).padStart(2, '0')).join('')
  for (let y = 0; y < o.height; y++)
    for (let x = 0; x < o.width; x++) {
      const i = (y * o.width + x) * 4
      if (!raw.has(hex(i))) continue
      const near = spots.some(([sx, sy, r]) => Math.hypot(x - sx, y - sy) < r * (0.7 + 0.3 * bayer(x, y)))
      if (near) g.fillStyle = bayer(x, y) < 0.85 ? SCALD.raw : BLOOD.bright
      else if (bayer(x * 3 + 1, y * 5 + 2) < 0.02 && R() < 0.4) g.fillStyle = SCALD.blister
      else continue
      g.fillRect(x, y, 1, 1)
    }
  return s
}

/**
 * A body opened, drawn by hand rather than ruled: the slit's lips ragged and uneven, the fat at them in lumps. Each of
 * the family is opened differently (`seed`): Tusker (3) from the crotch to the breastbone, the breastbone split, a few
 * ribs curving out of the dark at the top and what was left in him hanging out of the bottom of the cut; Marjoram (5)
 * across the belly and down, the flaps peeled back over the scalded hide and the inside scraped empty to the spine.
 */
function opening(g: G, w: number, h: number, u: number, seed: number): void {
  const R = rnd(seed * 13 + 1), cx = w / 2
  const tusk = seed % 2 === 1 && seed !== 5
  const top = h * (tusk ? 0.1 : 0.15), bot = h * (tusk ? 0.42 : 0.36)
  const wide = tusk ? 1.8 : 2.4
  // each lip its own ragged edge, so the two sides never mirror
  const jag = [0, 1].map(() => Array.from({ length: 64 }, () => (R() - 0.5) * u * 0.9))
  const half = (y: number, side: 0 | 1): number => {
    const t = (y - top) / (bot - top)
    const shape = tusk ? Math.sin(Math.min(1, t * 1.15) * Math.PI) : Math.sin(Math.min(1, 0.25 + t * 0.9) * Math.PI)
    return u * (0.4 + shape * wide) + (jag[side]![Math.floor(t * 63)] ?? 0)
  }
  for (let y = Math.round(top); y < bot; y++) {
    const l = half(y, 0), r = half(y, 1)
    if (!tusk) {
      // the peeled flaps: hide turned out, its underside fat showing past the lip
      rect(g, cx - l - u * 1.1, y, u * 0.8, 1, SCALD.dk)
      rect(g, cx + r + u * 0.3, y, u * 0.8, 1, SCALD.dk)
    }
    rect(g, cx - l - 1, y, 2 + (R() < 0.3 ? 1 : 0), 1, FLESH.fat)
    rect(g, cx + r - 1, y, 2 + (R() < 0.3 ? 1 : 0), 1, FLESH.fat)
    rect(g, cx - l - 2, y, 1, 1, BLOOD.bright)
    rect(g, cx + r + 1, y, 1, 1, BLOOD.bright)
    rect(g, cx - l + 1, y, l + r - 2, 1, FLESH.cavity)
  }
  if (tusk) {
    // the breastbone sawn through at the cut's foot (his chest, upside down), the ribs curving away from it into the
    // dark, three or four on a side and not alike
    const sy = bot - u * 3.5
    rect(g, cx - u * 0.3, sy, Math.max(1, u * 0.6), bot - sy, FLESH.ribD)
    for (const side of [-1, 1]) {
      let y = sy + u * 0.2
      for (let k = 0; k < 4; k++) {
        const len = half(y, side < 0 ? 0 : 1) * (0.6 + R() * 0.3)
        const bow = u * (0.6 + R() * 0.8)
        for (let i = 0; i <= len; i++) {
          const yy = y - Math.sin((i / len) * Math.PI) * bow * 0.4 + (i / len) * u * 0.6
          rect(g, cx + side * (u * 0.4 + i), yy, 1, Math.max(1, Math.round(u * 0.45)), FLESH.rib)
          rect(g, cx + side * (u * 0.4 + i), yy + Math.max(1, Math.round(u * 0.45)), 1, 1, FLESH.ribD)
        }
        y -= u * (0.8 + R() * 0.5)
      }
    }
    // what's left in him slumped over the cut's top lip (toward his legs) and in loops down its middle
    for (let k = 0; k < 5; k++) {
      const gy = top + (bot - top) * (0.12 + k * 0.1 + R() * 0.04), gx = cx + (R() - 0.5) * u * 1.6
      oval(g, gx, gy, u * (0.9 + R() * 0.5), u * (0.6 + R() * 0.3), k % 2 ? '#8a4a4a' : '#a86058')
      oval(g, gx - u * 0.25, gy - u * 0.2, u * 0.35, u * 0.2, '#c88a7c')
    }
  } else {
    // scraped out: only the spine's ridge down the dark, and a membrane catching the light at one side
    for (let y = top + u; y < bot - u; y += Math.max(2, u * 0.9)) rect(g, cx - u * 0.35 + (R() - 0.5), y, Math.max(1, u * 0.7), Math.max(1, u * 0.5), FLESH.ribD)
    for (let y = top + u * 2; y < bot - u * 2; y++) rect(g, cx - half(y, 0) * 0.55, y, 1, 1, '#5a1a1e')
  }
  // what ran out of it, down the front: a different run for each
  for (let k = 0; k < (tusk ? 3 : 2); k++) rect(g, cx + (R() - 0.5) * w * 0.4, bot - u, Math.max(1, u * 0.5), h * (0.06 + R() * 0.08), BLOOD.mid)
}

interface Hang { u: number; opened?: boolean; scalded?: boolean; seed?: number }

/**
 * One of the family as a farm hangs a pig: by the feet from a hook, the rope round the ankles, upside down; the throat
 * cut and the blood run out of it down over the face and off the ears; with `opened`, slit from the legs to the
 * breastbone, the lips of the cut pulled apart, the ribs and the dark inside showing. The picture runs on below the
 * head for the blood still dripping off it. The hook goes at its top middle.
 */
export function hanging(who: CastDef, o: Hang): HTMLCanvasElement {
  const u = o.u, seed = o.seed ?? 1
  let f = figure(who, 'down', u)
  if (o.scalded) f = scald(f, who, seed)
  const w = f.width, h = f.height
  const [c0, g0] = canvas(w, h)
  g0.translate(0, h)
  g0.scale(1, -1)
  g0.drawImage(f, 0, 0)
  // upside down now: the feet at the top, the body from about 0.13 to 0.42 of the way down, the throat at 0.44,
  // the snout at 0.58, the eyes at 0.72, the ears at the bottom
  const body = stained(c0, (g) => {
    const ru = Math.max(1, Math.round(u * 0.5))
    // the clothes dark with it from the cut down to the throat
    dith(g, w * 0.22, h * 0.14, w * 0.56, h * 0.3, BLOOD.dark, o.opened ? 0.3 : 0.15)
    if (o.opened) opening(g, w, h, u, seed)
    // the throat, cut from side to side, and the blood out of it down the face in runs, round the snout and the eyes,
    // off the ears
    gash(g, w * 0.3, h * 0.445, w * 0.7, h * 0.44, Math.max(2, u * 0.8))
    // a few runs, uneven, round the snout and off the ears: not a row of bars
    const Rr = rnd(seed * 31 + 2)
    for (const fx of seed === 5 ? [0.36, 0.52, 0.64] : [0.34, 0.47, 0.6, 0.66]) {
      const x = w * (fx + (Rr() - 0.5) * 0.04), len = h * (0.12 + Rr() * 0.3), wd = Rr() < 0.5 ? ru : ru + 1
      rect(g, x, h * 0.45, wd, len, BLOOD.mid)
      rect(g, x, h * 0.45, 1, len * 0.7, BLOOD.bright)
      rect(g, x - 1, h * 0.45 + len - 2, wd + 2, 2, BLOOD.mid)
    }
    dith(g, w * 0.3, h * 0.45, w * 0.4, h * 0.06, BLOOD.mid, 0.5)
    // the eyes, gone still: shut
    const lid = o.scalded ? SCALD.sh : typeof who.sh === 'string' ? who.sh : '#7f6656'
    for (const fx of [0.385, 0.6]) {
      rect(g, w * fx, h * 0.7, w * 0.1, h * 0.09, lid)
      rect(g, w * fx, h * 0.745, w * 0.1, ru, '#1a1010')
    }
  })
  // the silhouette has to say "upside down" before any detail does: the hind legs drawn out long and narrow above the
  // body, the trotters bound together with rope at the top where the hook goes in, and the arms hanging down past the
  // head, the snout and ears at the very bottom
  const legs = Math.round(u * 7), wide = Math.round(w * 0.12)
  const [c, g] = canvas(w + wide * 2, legs + h + Math.round(u * 16))
  const ox = wide, cx = ox + w / 2
  const hide = o.scalded ? SCALD.hide : typeof who.hide === 'string' ? who.hide : '#c8a08a'
  const hideD = o.scalded ? SCALD.sh : typeof who.sh === 'string' ? who.sh : '#8a6a5a'
  const sleeve = typeof who.shirt === 'string' ? who.shirt : '#5a5a6a'
  const lw = Math.max(3, Math.round(u * 1.3))
  // each leg from its hip at the body's top out of the trousers, in to the bound ankles over the middle
  for (const side of [-1, 1]) {
    const hx = cx + side * w * 0.2, tx = cx + side * lw * 0.55
    line(g, hx, legs + u, tx, u * 2.2, '#111d36', lw + 2)
    line(g, hx, legs + u, tx, u * 2.2, hide, lw)
    line(g, hx - side, legs + u, tx - side, u * 2.2, hideD, 1)
    // the trotter: dark and cloven, pointing up
    rect(g, tx - lw / 2, 0, lw, u * 2.2, '#2a1e1a')
    rect(g, tx - 0.5, 0, 1, u * 1.4, '#5a4a44')
  }
  // the rope wrapped round both ankles, three turns, and up over the hook
  for (let k = 0; k < 3; k++) {
    rect(g, cx - lw * 1.3, u * (2.4 + k * 1.1), lw * 2.6, Math.max(2, Math.round(u * 0.7)), '#c8b07a')
    rect(g, cx - lw * 1.3, u * (2.4 + k * 1.1) + Math.max(2, Math.round(u * 0.7)), lw * 2.6, 1, '#8a7040')
  }
  g.drawImage(body, ox, legs)
  // the arms hanging down off the shoulders (at the body's foot now, upside down), limp: each about as long as the
  // body, angled out a little and bent a little at the elbow, the hands open beside the head; one piece with the body,
  // the sleeve out of the shoulder, so the shape says "hung"
  for (const side of [-1, 1]) {
    // the weight takes them straight down past the head, a little out, the elbow soft
    const sx = cx + side * w * 0.36, sy = legs + h * 0.4, ex = cx + side * w * (0.4 + (seed % 2) * 0.03), ey = legs + h * 0.93
    const mx = (sx + ex) / 2 + side * u * 0.5, my = (sy + ey) / 2
    for (const [x0, y0, x1, y1] of [[sx, sy, mx, my], [mx, my, ex, ey]] as const) {
      line(g, x0, y0, x1, y1, '#111d36', lw + 2)
    }
    for (const [x0, y0, x1, y1] of [[sx, sy, mx, my], [mx, my, ex, ey]] as const) {
      line(g, x0, y0, x1, y1, sleeve, lw)
      line(g, x0 + side, y0, x1 + side, y1, '#111d36', 1)
    }
    // the shoulder: the sleeve's top over the body's edge, so the arm comes out of it rather than standing beside it
    oval(g, sx, sy + u, lw * 0.9, lw * 1.1, sleeve)
    // the hand, open, hanging
    oval(g, ex, ey + lw * 0.5, lw * 0.75, lw * 0.95, '#111d36')
    oval(g, ex, ey + lw * 0.45, lw * 0.6, lw * 0.8, hide)
    for (const k of [-1, 0, 1]) rect(g, ex + k * lw * 0.35, ey + lw * 1.1, 1, lw * 0.55, hideD)
    // what ran down the arm off the throat
    line(g, mx, my, ex, ey, BLOOD.mid, 1)
  }
  // and the blood still dripping off the head
  const R = rnd(seed + 7)
  for (const fx of [0.38, 0.48, 0.56, 0.63]) {
    const len = u * (3 + R() * 6)
    stream(g, Math.round(ox + w * fx), legs + h - Math.round(u * 1.5), legs + h + len, Math.max(1, Math.round(u * 0.5)), 2)
  }
  return c
}

/** A hook on its chain from the tie beam, down to `y`, and its point turned up through a rope there. */
function chainHook(g: G, x: number, y: number): void {
  for (let yy = BEAM + 12; yy < y - 8; yy += 3) { rect(g, x, yy, 2, 2, '#8a909c'); rect(g, x, yy + 2, 2, 1, IRON.dark) }
  rect(g, x, y - 9, 2, 10, IRON.light)
  rect(g, x - 5, y, 8, 2, IRON.light)
  rect(g, x - 5, y - 4, 2, 5, IRON.light)
  rect(g, x - 5, y - 5, 1, 1, IRON.shine)
  rect(g, x + 1, y - 9, 1, 10, IRON.dark)
}

/** A body on a hook: hung from it at `x`, its feet's rope over the hook at `top`. */
function onHook(g: G, x: number, top: number, c: HTMLCanvasElement): void {
  chainHook(g, x, top + 4)
  g.drawImage(c, Math.round(x + 1 - c.width / 2), Math.round(top))
  // the hook's point, over the rope
  rect(g, x - 5, top + 2, 2, 5, IRON.light)
  rect(g, x - 5, top + 6, 8, 2, IRON.light)
}

/** A half barrel on the floor under a hook, near full of blood. */
function basin(g: G, cx: number, top: number, w: number, h: number): void {
  rect(g, cx - w / 2, top, w, h, '#5a3a20')
  for (let k = 3; k < w; k += 7) rect(g, cx - w / 2 + k, top, 1, h, '#3a2414')
  rect(g, cx - w / 2, top + 4, w, 2, IRON.dark)
  rect(g, cx - w / 2, top + h - 5, w, 2, IRON.dark)
  oval(g, cx, top, w / 2, 4, WOOD.deep)
  oval(g, cx, top + 1, w / 2 - 3, 2.6, BLOOD.dark)
  rect(g, cx - w / 4, top, w / 5, 1, BLOOD.bright)
  // what ran over its lip
  for (const fx of [-0.42, -0.1, 0.3]) rect(g, cx + w * fx, top, 2, 4 + ((fx * 40) & 7), BLOOD.mid)
}

/** A long knife in a gloved fist: from the hand at (x0, y0) to the point at (x1, y1), the blade red past `wet` (0 to 1). */
export function knife(g: G, x0: number, y0: number, x1: number, y1: number, wet = 0.6): void {
  const dx = x1 - x0, dy = y1 - y0
  const hx = x0 - dx * 0.18, hy = y0 - dy * 0.18
  line(g, hx, hy, x0, y0, WOOD.dark, 3)
  line(g, x0, y0, x1, y1, '#b8bec8', 3)
  line(g, x0, y0, x1, y1, '#f4f8ff', 1)
  const wx = x0 + dx * (1 - wet), wy = y0 + dy * (1 - wet)
  line(g, wx, wy, x1, y1, BLOOD.mid, 3)
  line(g, wx, wy, x1, y1, BLOOD.bright, 1)
  oval(g, x0, y0, 4, 4, MITT.dark)
  oval(g, x0, y0, 3, 3, MITT.base)
  rect(g, x0 - 2, y0 - 3, 3, 1, MITT.light)
}

/** A rider's leather mitten: dark brown, never the sleeve's black, so a hand reads apart from the arm it's on. */
export const MITT = { base: '#4a3428', dark: '#2a1c16', light: '#7a5a44' }

/**
 * A rider's arm, shoulder to hand: the sleeve in black with its lit edge, bent at the elbow (the elbow dropping, as an
 * arm does), and a mitten at the end, its thumb toward the shoulder side.
 */
function arm(g: G, x0: number, y0: number, x1: number, y1: number, w = 6): void {
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1
  // the elbow: off the straight line by a sixth of it, on the side toward the floor
  let px = -dy / len, py = dx / len
  if (py < 0) { px = -px; py = -py }
  const ex = x0 + dx * 0.48 + px * len * 0.16, ey = y0 + dy * 0.48 + py * len * 0.16
  // the shoulder, round, on the body's side: the arm comes out of it
  oval(g, x0, y0, w * 0.85, w * 0.85, GLOVE.black)
  line(g, x0, y0, ex, ey, GLOVE.black, w)
  line(g, ex, ey, x1, y1, GLOVE.black, Math.max(3, w - 1))
  line(g, x0, y0 - w / 3, ex, ey - w / 3, GLOVE.blackL, 1)
  line(g, ex, ey - w / 3, x1, y1 - w / 3, GLOVE.blackL, 1)
  // the cuff, then the mitten
  const ux = dx / len, uy = dy / len
  line(g, x1 - ux * w * 0.9 - px * w * 0.5, y1 - uy * w * 0.9 - py * w * 0.5, x1 - ux * w * 0.9 + px * w * 0.5, y1 - uy * w * 0.9 + py * w * 0.5, MITT.dark, 2)
  oval(g, x1, y1, w * 0.8, w * 0.7, MITT.dark)
  oval(g, x1 - 0.5, y1 - 0.5, w * 0.62, w * 0.52, MITT.base)
  rect(g, x1 - w * 0.4, y1 - w * 0.45, Math.max(1, w * 0.4), 1, MITT.light)
  // the thumb
  oval(g, x1 - px * w * 0.6 - ux * w * 0.2, y1 - py * w * 0.6 - uy * w * 0.2, w * 0.3, w * 0.3, MITT.base)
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


// ---------------- the family ----------------

export const TUSKER = { ...C.tusker, cane: false, hat: null } as CastDef

/** Tusker as they left him on the first hook, Marjoram after the tub on the second. */
const tuskerHung = (u: number) => hanging(TUSKER, { u, opened: true, seed: 3 })
const marjoramHung = (u: number) => hanging(C.marjoram as CastDef, { u, opened: true, scalded: true, seed: 5 })

/**
 * What the story calls "something small" on the last hook (Hester, a child: the pictures never show her body): a small
 * shape under a sacking cloth tied at the top, its outline giving nothing away, the cloth soaked dark from the bottom
 * and the blood dripping off its hem. `u` is the scale the other hooks are drawn at.
 */
export function somethingSmall(u: number): HTMLCanvasElement {
  const w = Math.round(u * 13), h = Math.round(u * 22)
  const [c, g] = canvas(w, h + Math.round(u * 12))
  const cx = w / 2
  const SACK = { base: '#8a7452', dark: '#5e4c34', light: '#a89068', weave: '#6e5a3e' }
  // a rounded sack: narrow at the tie, full lower down, its hem uneven
  for (let y = 0; y < h; y++) {
    const t = y / h
    const half = (t < 0.12 ? 0.12 + t * 2.4 : 0.42 + Math.sin(Math.min(1, (t - 0.12) / 0.8) * Math.PI * 0.5) * 0.06) * w
    const hem = t > 0.9 ? Math.round(Math.sin(y * 1.7) * u * 0.6) : 0
    const x0 = Math.round(cx - half) + hem, x1 = Math.round(cx + half) - hem
    rect(g, x0 - 1, y, 1, 1, '#111d36')
    rect(g, x1, y, 1, 1, '#111d36')
    rect(g, x0, y, x1 - x0, 1, SACK.base)
    rect(g, x0, y, Math.max(1, Math.round((x1 - x0) * 0.22)), 1, SACK.light)
    rect(g, x1 - Math.max(1, Math.round((x1 - x0) * 0.25)), y, Math.max(1, Math.round((x1 - x0) * 0.25)), 1, SACK.dark)
    for (let x = x0; x < x1; x++) if ((x + y * 2) % 5 === 0 && bayer(x, y) < 0.5) rect(g, x, y, 1, 1, SACK.weave)
  }
  rect(g, Math.round(cx - w * 0.44), h - 1, Math.round(w * 0.88), 1, '#111d36')
  // a fold or two down the cloth
  for (const fx of [-0.14, 0.16]) line(g, cx + w * fx, h * 0.2, cx + w * fx * 1.4, h * 0.86, SACK.dark)
  // the tie at the top, round the neck of the sack, up to the hook
  rect(g, cx - u * 2, Math.round(h * 0.06), u * 4, Math.max(2, Math.round(u * 0.8)), '#c8b07a')
  rect(g, cx - u * 2, Math.round(h * 0.06) + Math.max(2, Math.round(u * 0.8)), u * 4, 1, '#8a7040')
  // soaked dark from the bottom up through the weave, and running off the hem
  const soak = stained(c, (q) => {
    dith(q, 0, h * 0.56, w, h * 0.2, BLOOD.dark, 0.45)
    rect(q, 0, h * 0.72, w, h * 0.28, BLOOD.dark)
    dith(q, 0, h * 0.74, w, h * 0.22, BLOOD.mid, 0.5)
  })
  const [o, og] = canvas(c.width, c.height)
  og.drawImage(soak, 0, 0)
  for (const fx of [0.34, 0.5, 0.63]) stream(og, Math.round(w * fx), h - 2, h + u * (3 + fx * 6), Math.max(1, Math.round(u * 0.5)), 2)
  return o
}

/** The leader on his stool in front of the post, his back to us, Loin tied there bleeding from the mouth, a rider behind him holding his head up, riders by the walls. */
function stool(g: G, look: (who: string) => string): void {
  room(g)
  for (const [x, dir] of [[110, 'down'], [392, 'down']] as const) stand(g, figure('rider', dir, 2.4), x, FLOOR)
  // the one holding his head up, behind him and the post, a fist in the bristles at the back of his neck
  stand(g, figure('rider', 'down', 2.4), 256, FLOOR - 8)
  post(g, 240)
  const u = 2.4
  const loin = stained(figure(look('loin'), 'down', u), (p, w, h) => {
    // hit in the mouth: the blood out of it, down his chin and his jersey, and a cut over the eye
    rect(p, w * 0.42, h * 0.4, w * 0.16, h * 0.04, BLOOD.deep)
    for (const fx of [0.44, 0.5, 0.55]) rect(p, w * fx, h * 0.42, 2, h * (0.2 + (fx % 0.05) * 3), BLOOD.mid)
    dith(p, w * 0.32, h * 0.58, w * 0.36, h * 0.2, BLOOD.mid, 0.5)
    rect(p, w * 0.62, h * 0.2, 3, h * 0.12, BLOOD.mid)
    // and the broken ribs, a bruise coming up black down his side
    dith(p, w * 0.62, h * 0.6, w * 0.16, h * 0.18, '#3a1a3a', 0.6)
  })
  stand(g, loin, 240, FLOOR)
  splat(g, 240, FLOOR + 4, 14, 22, 4)
  rope(g, 240, 138, 38)
  rope(g, 240, 152, 30)
  // the leader, sat low on his stool between us and Loin: his back, close, from the shoulders up
  stand(g, figure('leader', 'up', 3), 330, 240)
  // and one in the door
  stand(g, silhouette(figure('rider', 'left', 2.4), '#0a0e18'), 446, FLOOR)
  roomLight(g)
}

/** Tusker at the block, bleeding, held by two of them, one of them with his arm broken; looking at Loin. */
function tusker(g: G): void {
  barnWall(g)
  hooks(g, [70, 124, 356, 410], 34)
  lantern(g, 240, 46)
  const u = 4.4
  // a third behind, with the long knife up, waiting
  stand(g, figure('rider', 'down', 3), 320, 150)
  knife(g, 336, 96, 352, 50, 0)
  // the one on the left: his right arm broken at the forearm, hanging the wrong way, bone through the sleeve
  stand(g, figure('rider', 'right', u), 150, 186)
  // the one on the right, holding him by the arm and the back of his neck
  stand(g, figure('rider', 'left', u), 330, 186)
  const him = stained(figure(TUSKER, 'down', u), (p, w, h) => {
    // his brow split on a slant, and the blood out of it following his face round the outside of the eye and down
    // the side of the snout; his nose and mouth bleeding; his shirt spattered
    gash(p, w * 0.5, h * 0.13, w * 0.74, h * 0.2, 2)
    const run: readonly (readonly [number, number])[] = [[0.7, 0.2], [0.75, 0.25], [0.76, 0.3], [0.72, 0.35], [0.64, 0.39], [0.58, 0.44], [0.55, 0.52], [0.54, 0.6]]
    for (let k = 1; k < run.length; k++) {
      const [ax = 0, ay = 0] = run[k - 1] ?? [], [bx = 0, by = 0] = run[k] ?? []
      line(p, w * ax, h * ay, w * bx, h * by, BLOOD.mid, 3)
      line(p, w * ax - 1, h * ay, w * bx - 1, h * by, BLOOD.bright, 1)
    }
    for (const fx of [0.45, 0.52]) rect(p, w * fx, h * 0.38, 3, h * 0.24, BLOOD.mid)
    dith(p, w * 0.3, h * 0.56, w * 0.4, h * 0.25, BLOOD.mid, 0.4)
    dith(p, w * 0.38, h * 0.6, w * 0.24, h * 0.12, BLOOD.dark, 0.5)
  })
  stand(g, him, 240, 188)
  // their hands on him: the right one's fist at the back of his neck, the left one's good hand on his arm
  // (each from a shoulder on the body's side, well under the mask, never out of its jaw)
  arm(g, 306, 146, 274, 132, 7)
  arm(g, 300, 156, 268, 156, 7)
  arm(g, 174, 148, 208, 152, 7)
  // the broken arm: the upper arm down to the elbow, the forearm snapped halfway and hanging back the wrong way,
  // the bone out of the sleeve at the break, white edged in dark, and the blood off it
  oval(g, 172, 154, 6, 6, GLOVE.black)
  line(g, 172, 154, 186, 168, GLOVE.black, 7)
  line(g, 186, 168, 194, 180, GLOVE.black, 6)
  line(g, 194, 180, 178, 196, GLOVE.black, 6)
  // a lit edge along the broken arm, so it stands off the floor at the stage's size and reads as an arm, not a knife
  line(g, 172, 151, 185, 165, GLOVE.blackL, 1)
  line(g, 186, 165, 192, 176, GLOVE.blackL, 1)
  line(g, 191, 178, 177, 192, GLOVE.blackL, 1)
  oval(g, 176, 198, 4, 3.5, MITT.dark)
  oval(g, 176, 197, 3, 2.5, MITT.base)
  tri(g, [[192, 176], [206, 170], [195, 181]], '#111d36')
  tri(g, [[193, 177], [204, 171], [195, 180]], '#ece6da')
  rect(g, 202, 171, 2, 1, '#ffffff')
  rect(g, 191, 177, 5, 4, BLOOD.bright)
  stream(g, 194, 181, 190, 2, 3)
  block(g, 240, 214, 34, 50)
  // his hand over the block's edge, gripping it: he's fighting them
  const th = '#a88a76', thD = '#7f6656'
  rect(g, 255, 159, 16, 8, '#111d36')
  rect(g, 256, 160, 14, 6, th)
  for (let k = 0; k < 4; k++) { rect(g, 256 + k * 4, 165, 3, 5, '#111d36'); rect(g, 256 + k * 4, 165, 2, 4, th) }
  rect(g, 256, 160, 14, 1, '#c8aa96')
  rect(g, 269, 160, 1, 6, thD)
  // the block's top, where his hands will be put: spattered already from him
  splat(g, 240, 166, 26, 30, 11)
  light(g, [{ x: 240, y: 58, r: 280, tint: LANTERN }], [0.1, 0.12, 0.2])
}

/** The first hook: Tusker hung by his feet, his throat cut over the half barrel, and a rider opening him with the long knife. */
function hook(g: G): void {
  barnWall(g)
  hooks(g, [60, 110, 380, 430], 30)
  lantern(g, 170, 54)
  const hx = 240, top = 40
  const body = tuskerHung(3.8)
  // the wall behind him, sprayed when they cut his throat
  splat(g, hx + 30, 120, 60, 90, 21)
  splat(g, hx - 40, 140, 40, 40, 22)
  onHook(g, hx, top, body)
  basin(g, hx, 184, 64, 26)
  // the floor round the barrel, and what's run off to the gutter
  pool(g, hx - 6, 196, 70, 9)
  pool(g, hx + 64, 186, 30, 5)
  splat(g, hx, 186, 70, 60, 23)
  // the one holding him steady by his leg
  stand(g, stained(figure('rider', 'right', 3.8), (p, w, h) => splat(p, w * 0.7, h * 0.6, w * 0.3, 40, 25)), 128, 190)
  arm(g, 146, 146, 222, 62, 6)
  // the one with the knife, its point in at the breastbone, drawing it down: blood to his elbow
  stand(g, stained(figure('rider', 'left', 3.8), (p, w, h) => { splat(p, w * 0.3, h * 0.55, w * 0.35, 70, 27); dith(p, 0, h * 0.5, w * 0.4, h * 0.3, BLOOD.mid, 0.35) }), 356, 192)
  arm(g, 340, 150, 274, 118, 6)
  knife(g, 272, 117, 246, 94, 0.7)
  light(g, [{ x: 170, y: 64, r: 280, tint: LANTERN, power: 1.1 }, { x: 240, y: 120, r: 120, tint: [0.3, 0.2, 0.1] }], [0.08, 0.08, 0.14])
}

/** A close panel's dither cell: about the size of an art pixel of the cast drawn there. */
const PANEL_CELL = 3

/** A close panel, in the close-up's place and frame, on black: drawn by `art` at 180 x 180 (its dither in cells). */
function panel(g: G, art: (p: G) => void): void {
  rect(g, 0, 0, W, H, VOID)
  const [c, p] = canvas(180, 180)
  CELL = PANEL_CELL
  try { art(p) } finally { CELL = 1 }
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


/**
 * The leader on his stool, close, his gloves coming off: one still on, dark leather wet with blood, the other hand bare
 * and bloody to the wrist where it soaked through, drawing the first glove off sideways by its fingertips.
 * Behind his head, the first hook and what's on it.
 */
function gloves(g: G): void {
  panel(g, (p) => {
    rect(p, 0, 0, 180, 180, '#120c14')
    glow(p, 118, 50, 110, 80, '#2a1a24', 0.9)
    // what hangs behind him, at his shoulder: his father, opened, the barrel under him (a step back in the dark, so
    // it's there without pulling the eye from the hands)
    const t = tinted(tuskerHung(1.7), [0.62, 0.58, 0.64])
    rect(p, 164, 0, 2, 12, IRON.dark)
    p.drawImage(t, Math.round(165 - t.width / 2), 8)
    basin(p, 165, 92, 28, 14)
    coat(p, 118, 108, 4)
    mask(p, 118, 22, 2.8, true)
    // one thing being done, in front of him, low and sideways: his left forearm out of the coat's sleeve, the hand
    // lying flat, fingers to the right, in a dark leather glove wet with blood; his right hand, bare and red, in from
    // the other side, has the glove's fingertips bunched in its fist and is drawing it off sideways, the empty leather
    // fingers stretched out past the fingers inside, a sliver of pale wrist showing where the cuff has come down.
    // Nothing stands up: every finger lies along the pull.
    const sleeve = (x0: number, y0: number, x1: number, y1: number) => {
      line(p, x0, y0, x1, y1, '#111d36', 20)
      line(p, x0, y0, x1, y1, LS.coatD, 18)
      line(p, x0 - 1, y0 - 7, x1 - 1, y1 - 7, LS.coatL, 2)
    }
    const LEATHER = { base: '#3a1c16', dark: '#1e0c0a', light: '#6e3a2a' }
    const sk = { l: '#e8d0c8', m: '#d0b0a8', d: '#a08078' }
    // drawn at twice the panel's pixels, close: the hands are what the picture is of
    const [hc, q] = canvas(84, 34)
    q.translate(-37, -122)
    // the crimson lining at the left sleeve's cuff
    rect(q, 38, 128, 5, 22, '#111d36')
    rect(q, 39, 129, 3, 20, LS.red)
    // the pale wrist, a sliver between the sleeve's cuff and the glove's, where it's come down
    rect(q, 42, 130, 7, 18, '#111d36')
    rect(q, 43, 131, 5, 16, sk.m)
    rect(q, 43, 131, 5, 2, sk.l)
    rect(q, 43, 145, 5, 2, sk.d)
    // the glove: its loose cuff, the back of the hand, then four fingers lying side by side to the right
    rect(q, 48, 127, 8, 24, '#111d36')
    rect(q, 49, 128, 6, 22, LEATHER.dark)
    rect(q, 49, 128, 6, 1, LEATHER.light)
    rect(q, 55, 129, 22, 21, '#111d36')
    rect(q, 56, 130, 20, 19, LEATHER.base)
    rect(q, 56, 130, 20, 2, LEATHER.light)
    rect(q, 56, 146, 20, 3, LEATHER.dark)
    // the knuckles, a row of low bumps along the back of the hand's far edge
    for (let k = 0; k < 4; k++) rect(q, 72, 131 + k * 4.5, 3, 2, LEATHER.light)
    // the thumb, tucked along the top edge
    rect(q, 58, 124, 14, 7, '#111d36')
    rect(q, 59, 125, 12, 5, LEATHER.base)
    rect(q, 59, 125, 12, 1, LEATHER.light)
    // the fingers: from the knuckles, the hand's own fingers to about x 90, then the empty leather pulled on past them,
    // narrowing into the fist's grip at (104, 139)
    const grip = { x: 104, y: 139 }
    for (let k = 0; k < 4; k++) {
      const y0 = 132 + k * 4.5, x0 = 76
      // the finger inside, as far as it goes
      line(q, x0, y0, 90, y0 + (grip.y - y0) * 0.35, '#111d36', 6)
      line(q, x0, y0, 90, y0 + (grip.y - y0) * 0.35, LEATHER.base, 4)
      line(q, x0, y0 - 1, 90, y0 - 1 + (grip.y - y0) * 0.35, LEATHER.light, 1)
      // the empty glove finger, thinner, stretched into the fist
      line(q, 90, y0 + (grip.y - y0) * 0.35, grip.x, grip.y + (k - 1.5), '#111d36', 4)
      line(q, 90, y0 + (grip.y - y0) * 0.35, grip.x, grip.y + (k - 1.5), LEATHER.light, 2)
    }
    // wet: the blood on the leather, flat, with a bright run or two where the lantern catches it
    rect(q, 56, 136, 14, 4, BLOOD.dark)
    rect(q, 60, 136, 6, 1, BLOOD.bright)
    rect(q, 77, 140, 10, 2, BLOOD.mid)
    rect(q, 79, 140, 4, 1, BLOOD.wet)
    rect(q, 50, 140, 4, 6, BLOOD.mid)
    // the lining at the right sleeve's cuff
    rect(q, 116, 134, 5, 22, '#111d36')
    rect(q, 117, 135, 3, 20, LS.red)
    // the fist, bare and red to the wrist, closed on the glove's fingertips: its knuckles to the left, the thumb over
    // the top of the bunched leather
    rect(q, 101, 130, 17, 22, '#111d36')
    rect(q, 102, 131, 15, 20, sk.m)
    rect(q, 102, 131, 15, 2, sk.l)
    rect(q, 102, 139, 15, 12, BLOOD.mid)
    rect(q, 102, 148, 15, 3, BLOOD.dark)
    for (let k = 0; k < 4; k++) rect(q, 101, 133 + k * 4.5, 2, 3, k > 1 ? BLOOD.dark : sk.d)
    // the thumb, along the top, its tip pressing the leather
    rect(q, 95, 127, 15, 6, '#111d36')
    rect(q, 96, 128, 13, 4, sk.m)
    rect(q, 96, 128, 13, 1, sk.l)
    rect(q, 96, 130, 5, 2, BLOOD.mid)
    // the forearms out of the coat's sleeves to the cuffs, then the hands over them, at twice the size
    sleeve(-16, 192, 10, 136)
    sleeve(202, 192, 174, 148)
    p.drawImage(hc, 0, 0, hc.width, hc.height, 8, 100, hc.width * 2, hc.height * 2)
    light(p, [{ x: 10, y: 60, r: 210, tint: LANTERN }, { x: 90, y: 140, r: 110, tint: LANTERN, power: 0.7 }, { x: 164, y: 40, r: 70, tint: [0.4, 0.28, 0.18] }], [0.2, 0.17, 0.22])
  })
}

/** Marjoram walking in at the door, upright, a rider either side, past Tusker on his hook; the yard dark behind her. */
function marjoram(g: G): void {
  barnWall(g)
  const dx = 190, dy = 56, dw = 100
  rect(g, dx - 8, dy - 8, dw + 16, FLOOR - dy + 8, WOOD.deep)
  rect(g, dx - 8, dy - 8, dw + 16, 3, '#7a4a2c')
  outside(g, dx, dy, dw, FLOOR - dy, 128)
  // the yard's lantern, still burning out there
  rect(g, dx + 80, 118, 2, 3, FIRE.yellow)
  glow(g, dx + 81, 119, 8, 6, FIRE.orange, 0.5)
  hooks(g, [140, 360, 410], 30)
  // the first hook, near us: him, as they left him
  onHook(g, 72, 48, tuskerHung(2.9))
  basin(g, 72, 160, 52, 24)
  pool(g, 72, 186, 56, 6)
  splat(g, 72, 176, 60, 50, 31)
  const u = 2.8
  for (const [x, dir] of [[160, 'right'], [330, 'left']] as const) stand(g, figure('rider', dir, u), x, FLOOR + 4)
  const inDoorway = (x: number, y: number) => x >= dx && x < dx + dw && y >= dy && y < FLOOR
  light(g, [{ x: 200, y: 20, r: 320, tint: LANTERN, power: 0.95 }], [0.1, 0.12, 0.2], inDoorway)
  // one out in the yard behind her, who doesn't need to touch her: a shape against the night
  stand(g, silhouette(figure('rider', 'down', 1.4), '#0c1020'), 272, 138)
  // her, lit from in here, standing tall in the doorway
  stand(g, tinted(figure('marjoram', 'down', u), [0.95, 0.8, 0.62]), 240, FLOOR - 2)
}

/**
 * The tub, close: Marjoram held under in the scalding water to her shoulders, her hide coming away, her hands on the
 * rim; a rider either side of it pressing her head down with both hands, one with the long paddle on her shoulder;
 * the water slopping over, the fire under it, the steam (over it as it's shown).
 */
function tubAround(g: G): void {
  barnWall(g)
  hooks(g, [60, 110, 370, 420], 30)
  const cx = 240, rim = 118, rx = 156, ry = 26
  // the two holding her, behind the tub
  stand(g, figure('rider', 'right', 4.6), 140, 190)
  stand(g, figure('rider', 'left', 4.6), 342, 190)
  // the tub's back and the water in it, rolling
  oval(g, cx, rim, rx, ry, WOOD.deep)
  oval(g, cx, rim + 2, rx - 6, ry - 5, '#5a5a4e')
  dith(g, cx - rx + 10, rim - ry + 6, rx * 2 - 20, ry * 2 - 8, '#8a8a7a', 0.25)
  // her, scalded, under to the shoulders, her eyes screwed shut
  const u = 5
  const her = stained(scald(figure('marjoram', 'down', u), C.marjoram as CastDef, 41), (p, w, h) => {
    for (const fx of [0.32, 0.59]) { rect(p, w * fx, h * 0.19, w * 0.11, h * 0.09, SCALD.hide); rect(p, w * fx, h * 0.24, w * 0.11, 3, '#2a1010') }
    rect(p, w * 0.44, h * 0.42, w * 0.12, h * 0.05, '#2a1010')
    dith(p, 0, h * 0.45, w, h * 0.2, SCALD.raw, 0.35)
  })
  const water = rim + 10
  stand(g, her, cx, water + her.height * 0.38, water)
  // the water round her neck, boiling white
  for (let k = 0; k < 40; k++) { const a = (k / 40) * Math.PI; rect(g, cx + Math.cos(a) * 46 - 2, water - 1 + Math.sin(a) * 4, 4, 2, k % 3 ? '#d8d8cc' : '#f4f4ec') }
  glow(g, cx, water + 2, 70, 8, '#e8e8dc', 0.6)
  // her hands on the rim, the hide off them raw
  for (const hx of [cx - 92, cx + 76]) { rect(g, hx, rim + ry - 10, 16, 9, SCALD.sh); dith(g, hx, rim + ry - 10, 16, 9, SCALD.raw, 0.6); for (let k = 0; k < 4; k++) rect(g, hx + k * 4, rim + ry - 2, 3, 6, SCALD.hide) }
  // their gloved hands down on her head, and the paddle
  arm(g, 168, 92, 214, 62, 8)
  arm(g, 176, 116, 222, 86, 8)
  arm(g, 314, 96, 266, 64, 8)
  line(g, 360, 40, 276, 124, WOOD.dark, 5)
  line(g, 360, 40, 276, 124, WOOD.light, 1)
  arm(g, 328, 120, 330, 76, 7)
  rect(g, 268, 118, 18, 10, WOOD.base)
  // the front of the tub, its staves and hoops, and what's slopped over it
  rect(g, cx - rx, rim, rx * 2, 72, '#6a4a2a')
  for (let k = 0; k < rx * 2; k += 9) { rect(g, cx - rx + k, rim, 1, 72, '#4a3018'); rect(g, cx - rx + k + 1, rim, 1, 72, '#7a5a34') }
  for (const yy of [rim + 14, rim + 56]) { rect(g, cx - rx - 1, yy, rx * 2 + 2, 4, IRON.dark); rect(g, cx - rx - 1, yy, rx * 2 + 2, 1, IRON.mid) }
  oval(g, cx, rim, rx, 4, '#7a5a34')
  for (const fx of [-0.7, -0.35, 0.1, 0.55]) rect(g, cx + rx * fx, rim, 3, 20 + Math.abs(fx) * 20, '#9a9a8a')
  rect(g, cx - rx - 8, rim + 72, rx * 2 + 16, 14, '#6a3a2a')
  rect(g, cx - 110, rim + 72, 220, 8, FIRE.ember)
  rect(g, cx - 96, rim + 76, 192, 6, FIRE.red)
  light(g, [{ x: cx, y: rim + 90, r: 240, tint: [1.0, 0.56, 0.3], power: 1.1 }, { x: 140, y: 30, r: 260, tint: LANTERN, power: 0.7 }], [0.12, 0.12, 0.18])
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


/** The night down the lane through a door: the sky, the hedges either side, the lane down to the bend. */
function laneOut(g: G, x: number, y: number, w: number, h: number): void {
  const bend = y + h * 0.42, mid = x + w / 2
  rect(g, x, y, w, h, '#05070c')
  dith(g, x, y + h * 0.2, w, h * 0.22, '#0e1424', 0.6)
  for (const [sx, sy] of [[0.1, 0.1], [0.3, 0.22], [0.6, 0.08], [0.85, 0.3], [0.45, 0.34]] as const) rect(g, x + w * sx, y + h * sy, 1, 1, '#5a6a88')
  rect(g, x, bend - 4, w, 6, '#0a100c')
  tri(g, [[mid - w * 0.3, y + h], [mid + w * 0.3, y + h], [mid + 3, bend], [mid - 3, bend]], '#1a1c20')
  dith(g, mid - w * 0.3, bend, w * 0.6, h - (bend - y), '#22252a', 0.3)
  tri(g, [[x, y + h], [mid - w * 0.3, y + h], [mid - 3, bend], [x, bend - 6]], '#080e0a')
  tri(g, [[mid + w * 0.3, y + h], [x + w, y + h], [x + w, bend - 6], [mid + 3, bend]], '#080e0a')
  tri(g, [[mid - 24, bend], [mid, bend - 6], [mid + 26, bend]], '#0c140e')
}

const LAMP_DOOR = { x: 316, y: 52, w: 120 }
const inLampDoor = (x: number, y: number): boolean => x >= LAMP_DOOR.x && x < LAMP_DOOR.x + LAMP_DOOR.w && y >= LAMP_DOOR.y && y < FLOOR

/**
 * Later in the night, from the post: the barn door open on the lane, Tusker and Marjoram on the first hooks, the
 * last hook empty. With `her`, the rider back from the lane has hung something small on it, under sacking, and stands
 * back from it, his gloves wet.
 */
function lampBarn(g: G, her: boolean): void {
  barnWall(g)
  const d = LAMP_DOOR
  rect(g, d.x - 6, d.y - 6, d.w + 12, FLOOR - d.y + 6, WOOD.deep)
  rect(g, d.x - 6, d.y - 6, d.w + 12, 2, '#7a4a2c')
  laneOut(g, d.x, d.y, d.w, FLOOR - d.y)
  lantern(g, 92, 50)
  onHook(g, 50, 48, tuskerHung(2.8))
  basin(g, 50, 156, 48, 22)
  onHook(g, 132, 48, marjoramHung(2.8))
  basin(g, 132, 156, 48, 22)
  pool(g, 92, 182, 96, 8)
  splat(g, 92, 176, 90, 60, 51)
  if (her) {
    // something small on the last hook, as the story says it: a shape under sacking, the blood under it in the straw
    onHook(g, 210, 52, somethingSmall(2.6))
    pool(g, 210, 166, 22, 5)
    splat(g, 210, 162, 24, 24, 53)
    // and him, standing back from it, his gloves wet to the cuff and dripping
    stand(g, stained(figure('rider', 'left', 3.2), (p, w, h) => { dith(p, 0, h * 0.5, w * 0.35, h * 0.3, BLOOD.mid, 0.5); splat(p, w * 0.3, h * 0.65, w * 0.3, 30, 55) }), 270, FLOOR + 8)
    for (const [x, y] of [[249, 128], [255, 131]] as const) { rect(g, x, y, 5, 6, BLOOD.mid); rect(g, x, y, 5, 1, BLOOD.wet); stream(g, x + 2, y + 6, y + 14, 1, 2) }
  } else chainHook(g, 210, 52)
  light(g, [{ x: 92, y: 60, r: 280, tint: LANTERN, power: 1.05 }], [0.1, 0.1, 0.16], inLampDoor)
}

/** Barnaby at dawn: the cut rope, the plough's share red to the beam, the rider he killed with it bleeding out in the grass, and him fighting through the rest of them. */
function plough(g: G): void {
  sky(g, '#4a5468', '#b0aaa8', 100, W, H)
  dith(g, 0, 80, W, 20, '#c8aaa0', 0.3)
  tri(g, [[0, 98], [160, 90], [340, 98], [480, 88], [480, 110], [0, 110]], '#3e4a3c')
  rect(g, 0, 106, W, H - 106, '#4a5040')
  dith(g, 0, 106, W, H - 106, '#5a6050', 0.25)
  rect(g, 360, 96, 120, 3, '#8a9aa8')
  // more of them, further down the yard, coming
  for (const [x, f] of [[430, 1], [456, 2]] as const) stand(g, figure('rider', 'left', 1.8, f), x, 120)
  // the plough, standing as it was left, side on, pulled from the left: the beam level at knee height from its hitch to
  // the body, the coulter's knife down from the beam, the share's iron point along the ground and the curved mouldboard
  // rising behind it, and the two long handles going up and back with a rung between them. The share's edge red.
  const beam = (x0: number, y0: number, x1: number, y1: number, w: number) => {
    line(g, x0, y0, x1, y1, '#111d36', w + 2)
    line(g, x0, y0, x1, y1, WOOD.dark, w)
    line(g, x0, y0 - Math.floor(w / 2), x1, y1 - Math.floor(w / 2), '#8a5a34', 1)
  }
  // the hitch ring at the beam's end
  oval(g, 12, 146, 4, 4, '#111d36')
  oval(g, 12, 146, 2.5, 2.5, IRON.mid)
  oval(g, 12, 146, 1, 1, '#4a5040')
  // the coulter, an iron knife down from the beam to the ground in front of the share
  line(g, 56, 150, 52, 178, '#111d36', 5)
  line(g, 56, 150, 52, 178, IRON.mid, 3)
  line(g, 55, 150, 51, 178, IRON.light, 1)
  beam(16, 146, 94, 150, 5)
  // the handles, behind the mouldboard: from the body up and back, a rung between them, the grips worn pale
  beam(98, 164, 138, 112, 4)
  beam(92, 166, 126, 116, 4)
  line(g, 118, 136, 130, 138, '#111d36', 4)
  line(g, 118, 136, 130, 138, WOOD.dark, 2)
  rect(g, 134, 110, 6, 3, '#b08a5a')
  rect(g, 122, 114, 6, 3, '#b08a5a')
  // the standard, the beam's foot down to the share
  beam(92, 150, 88, 176, 4)
  // the mouldboard, a curved iron plate rising back from the share, lit along its top
  tri(g, [[78, 180], [92, 160], [108, 156], [110, 166], [100, 184], [82, 186]], '#111d36')
  tri(g, [[80, 180], [93, 162], [106, 158], [108, 166], [99, 182], [83, 184]], IRON.mid)
  line(g, 93, 162, 106, 158, IRON.shine, 1)
  tri(g, [[96, 172], [107, 166], [99, 182]], IRON.dark)
  // the share, its point forward along the ground, the edge red with what it cut
  tri(g, [[58, 184], [84, 176], [92, 186], [60, 187]], '#111d36')
  tri(g, [[60, 184], [84, 178], [90, 185], [62, 186]], IRON.light)
  line(g, 60, 185, 84, 178, BLOOD.bright, 2)
  rect(g, 70, 181, 8, 3, BLOOD.mid)
  stream(g, 66, 186, 190, 2, 1)
  // the rope he cut on it, in pieces
  line(g, 98, 188, 112, 182, '#c8b07a', 2)
  line(g, 118, 186, 132, 178, '#c8b07a', 2)
  // the rider he killed with it, on his back in the grass with his throat opened under the mask, bleeding out
  const dead = stained(lying(figure('rider', 'down', 3.4)), (p, w, h) => {
    const nx = w * 0.42
    rect(p, nx - 5, h * 0.18, 10, h * 0.64, BLOOD.deep)
    rect(p, nx - 6, h * 0.18, 2, h * 0.64, BLOOD.bright)
    rect(p, nx + 4, h * 0.18, 2, h * 0.64, BLOOD.bright)
    dith(p, nx - 14, h * 0.2, 14, h * 0.6, BLOOD.mid, 0.4)
  })
  pool(g, 178, 182, 62, 9)
  stand(g, dead, 196, 182)
  for (const x of [176, 190, 206]) stream(g, x, 166, 180, 2, 0)
  splat(g, 196, 150, 70, 70, 61)
  // one behind him, grabbing for him
  stand(g, figure('rider', 'right', 3.6, 1), 262, 170)
  arm(g, 276, 134, 304, 114, 6)
  // Barnaby, going through them: the rope off his wrists, his fists and his kit red with it, cut over the eye
  // (frame 3: mid-stride, both legs apart, so he never reads as one-legged)
  const b = stained(figure('barnaby', 'right', 4.6, 3), (p, w, h) => {
    // his legs, drawn again apart, mid-stride: the back one pushing off, the front one reaching, a gap of grass between
    // (side on, the sprite's two legs stand one behind the other and read as one leg at this size)
    // (cleared here, drawn on the stage after him: a stained picture only paints where it already has pixels)
    p.clearRect(w * 0.3, h * 0.8, w * 0.46, h * 0.2)
    splat(p, w * 0.5, h * 0.66, w * 0.4, 50, 63)
    rect(p, w * 0.66, h * 0.18, 3, h * 0.22, BLOOD.mid)
    rect(p, w * 0.64, h * 0.16, w * 0.12, 2, BLOOD.deep)
  })
  // his neck, behind him, so his head sits on his shoulders at this size (the sprite leaves a gap there drawn big)
  rect(g, 331, 105, 18, 12, '#111d36')
  rect(g, 333, 105, 14, 12, '#8f6a4c')
  rect(g, 333, 105, 3, 12, '#b98f6c')
  stand(g, b, 340, 182)
  {
    const pants = typeof (C.barnaby as CastDef).pants === 'string' ? (C.barnaby as CastDef).pants as string : '#2e3550'
    const bx = Math.round(340 - b.width / 2), by = 182 - b.height, w = b.width, h = b.height
    for (const [hx, fx, col] of [[0.44, 0.3, shadeOf(pants)], [0.58, 0.72, pants]] as const) {
      line(g, bx + w * hx, by + h * 0.79, bx + w * fx, by + h * 0.94, '#111d36', 9)
      line(g, bx + w * hx, by + h * 0.79, bx + w * fx, by + h * 0.94, col, 7)
      rect(g, bx + w * fx - 6, by + h * 0.93, 13, 6, '#111d36')
      rect(g, bx + w * fx - 5, by + h * 0.93 + 1, 11, 4, '#2a2a3a')
    }
  }
  // his arms, out of his shoulders behind the shield's rim: the near one up in a fist at the knife, the far one back,
  // the cut rope hanging off each wrist
  const sleeveB = '#2e5080', skinB = '#b98f6c', skinBD = '#8f6a4c'
  for (const [sx, sy, hx, hy] of [[318, 126, 304, 152], [362, 124, 382, 132]] as const) {
    line(g, sx, sy, hx, hy, '#111d36', 9)
    line(g, sx, sy, hx, hy, sleeveB, 7)
    oval(g, hx, hy, 5.5, 5.5, '#111d36')
    oval(g, hx, hy, 4.5, 4.5, skinB)
    rect(g, hx - 3, hy + 2, 6, 1, skinBD)
    rect(g, hx - 2, hy - 3, 3, 1, '#d0a884')
    splat(g, hx, hy, 4, 5, sx)
    // the rope round the wrist, its cut end hanging
    line(g, sx + (hx - sx) * 0.75 - 3, sy + (hy - sy) * 0.75, sx + (hx - sx) * 0.75 + 3, sy + (hy - sy) * 0.75, '#c8b07a', 2)
    line(g, sx + (hx - sx) * 0.75, sy + (hy - sy) * 0.75 + 1, sx + (hx - sx) * 0.75 + 2, sy + (hy - sy) * 0.75 + 8, '#c8b07a', 1)
  }
  // the one in front of him, the long knife out, already cut about the mask
  stand(g, stained(figure('rider', 'left', 4.2, 2), (p, w, h) => splat(p, w * 0.4, h * 0.4, w * 0.3, 30, 65)), 432, 184)
  arm(g, 418, 142, 392, 116, 6)
  knife(g, 392, 116, 370, 96, 0.3)
  light(g, [], [0.76, 0.78, 0.9], (_x, y) => y < 80)
}

/** The river bend at dawn through the barn door, past Tusker on his hook at its edge: four of them holding Barnaby under, or after, the current taking him. */
function river(g: G, after: boolean): void {
  sky(g, '#6a7488', '#c8c0b8', 70, W, H)
  rect(g, 0, 70, W, H - 70, '#4a5444')
  tri(g, [[0, 70], [220, 64], [480, 74], [480, 86], [0, 86]], '#3e4a3a')
  dith(g, 0, 86, W, 184, '#56604e', 0.25)
  // the river, close, round the bend, the far bank and the near
  const top = (x: number) => 118 + Math.sin(x / 90) * 6 - (x - 100) * 0.05
  for (let x = 90; x < W; x++) {
    const y = Math.round(top(x))
    rect(g, x, y, 1, 46, '#6e8296')
    rect(g, x, y, 1, 2, '#a8bac8')
    rect(g, x, y + 44, 1, 2, '#3a4434')
    if ((x * 7) % 11 < 3) rect(g, x, y + 8 + ((x * 3) % 30), 3, 1, '#c0d0dc')
  }
  const bx = 300, wy = Math.round(top(bx)) + 20
  if (!after) {
    // the four of them in to the waist, bent over him, pressing him down: staggered in depth, not a row. One on the far
    // side, smaller and higher, half behind the splash; one leaning in over his face; one turned side on; and one near
    // us, bigger and lower, only his back and shoulders out of the water
    for (const [x, dir, f, u, dy] of [[318, 'left', 2, 2.8, -8], [268, 'right', 1, 3.4, -2], [352, 'left', 0, 3.2, 3]] as const) {
      stand(g, figure('rider', dir, u, f), x, wy + 36 + dy, wy - 2 + dy)
    }
    // the water churned white where he is
    glow(g, bx, wy + 2, 64, 13, '#f0f4f8', 0.95)
    // his face under it, his mouth open
    oval(g, bx - 4, wy + 6, 15, 8, '#b98f6c')
    oval(g, bx - 4, wy + 3, 11, 4, '#c8a080')
    rect(g, bx - 9, wy + 4, 3, 2, '#1a1010')
    rect(g, bx + 1, wy + 4, 3, 2, '#1a1010')
    oval(g, bx - 4, wy + 10, 3, 2, '#2a0a0a')
    rect(g, bx - 12, wy + 7, 3, 1, BLOOD.bright)
    glow(g, bx - 4, wy + 6, 18, 6, '#d8e4ec', 0.45)
    // the red in the water: streaks pulled off downstream by the current, thinning as they go
    for (const [y0, len, seed] of [[wy + 2, 120, 1], [wy + 9, 90, 2], [wy - 3, 70, 3]] as const) {
      const R = rnd(seed + 80)
      for (let k = 0; k < len; k++) {
        const x = bx + 6 + k, y = Math.round(y0 + Math.sin(k / 13 + seed) * 2.5 + k * 0.06)
        const keep = 1 - k / len
        if (R() > keep + 0.15) continue
        rect(g, x, y, 1, k < len * 0.4 ? 2 : 1, k < len * 0.25 ? BLOOD.bright : R() < 0.5 ? BLOOD.mid : '#8a4a50')
      }
    }
    // their hands on his head and his chest, holding him under
    arm(g, 282, wy - 20, bx - 4, wy + 2, 6)
    arm(g, 312, wy - 22, bx + 8, wy + 8, 5)
    arm(g, 346, wy - 18, bx + 16, wy + 8, 6)
    // his arm up out of it, clawing at nothing, the rope still on the wrist: the one thing in the picture that's his
    const hx = bx + 34
    rect(g, hx - 1, wy - 35, 10, 40, '#111d36')
    rect(g, hx, wy - 34, 8, 38, '#b98f6c')
    rect(g, hx, wy - 34, 2, 38, '#c8a080')
    rect(g, hx + 6, wy - 34, 2, 38, '#8f6a4c')
    for (let k = 0; k < 4; k++) { rect(g, hx - 4 + k * 4, wy - 45 + (k % 2) * 3, 4, 12, '#111d36'); rect(g, hx - 3 + k * 4, wy - 44 + (k % 2) * 3, 3, 11, '#b98f6c') }
    rect(g, hx, wy - 20, 8, 3, '#c8b07a')
    rect(g, hx + 2, wy - 30, 2, 8, BLOOD.mid)
    // a ring of white water thrown up round it
    for (let a2 = 0; a2 < 26; a2++) {
      const t = (a2 / 26) * Math.PI * 2, r = 9 + (a2 % 3) * 2
      rect(g, Math.round(hx + 4 + Math.cos(t) * r), Math.round(wy + 2 + Math.sin(t) * r * 0.35 - Math.abs(Math.sin(t * 2)) * 3), 2, 2, a2 % 2 ? '#f4f8ff' : '#d8e4ec')
    }
    for (const [dx, dy] of [[-40, -10], [50, -16], [-16, -20], [20, -26], [62, -4], [-56, -2]] as const) rect(g, bx + dx, wy + dy, 2, 2, '#f4f8ff')
    // the near one last, over the splash: bigger and lower, his back to us, the water to his chest, his arm down on
    // Barnaby's chest
    stand(g, figure('rider', 'up', 4.2, 0), 226, wy + 52, wy + 12)
    arm(g, 240, wy - 4, bx - 14, wy + 6, 8)
  } else {
    // the water going still, ripples, a red drift going down it, and him face down, going round the bend
    for (const r of [12, 22, 32]) for (let a = 0; a < 70; a++) { const t = (a / 70) * Math.PI * 2; if (a % 3) rect(g, Math.round(bx + Math.cos(t) * r), Math.round(wy + Math.sin(t) * r * 0.25), 1, 1, '#a8b8c8') }
    // the red drift: streaks low in the water, pulled off round the bend after him, never up behind anyone's head
    const fx = 446, fy = Math.round(top(fx)) + 26
    for (const [dy, seed] of [[15, 4], [19, 5], [23, 6]] as const) {
      const R = rnd(seed + 90)
      for (let x = bx + 8; x < fx - 22; x++) {
        const k = (x - bx) / (fx - bx)
        if (R() > 0.55 + k * 0.4) continue
        rect(g, x, Math.round(wy + dy + Math.sin(x / 14 + seed) * 1.5), 1, 1, k > 0.6 ? BLOOD.mid : '#8a4a50')
      }
    }
    // him, face down in it, going round the bend: lit at the rim by the dawn on the water so he stands off it
    oval(g, fx, fy, 24, 8, '#c0d0dc')
    oval(g, fx, fy, 22, 6, '#2e5080')
    oval(g, fx - 3, fy - 1, 14, 3, '#3b6ea8')
    oval(g, fx + 27, fy, 11, 7, '#c0d0dc')
    oval(g, fx + 26, fy, 10, 6, '#8f6a4c')
    rect(g, fx - 24, fy + 2, 10, 3, '#6a4c34')
    for (let x = fx - 22; x < fx + 30; x += 3) rect(g, x, fy + 6, 2, 1, BLOOD.mid)
    for (const [x, dir, f] of [[226, 'right', 0], [258, 'right', 1], [350, 'left', 2]] as const) stand(g, figure('rider', dir, 3.4, f), x, wy + 36, wy - 2)
    // one already out, on the bank, his kit dark with the water
    stand(g, figure('rider', 'left', 3.4, 1), 384, wy + 58)
  }
  light(g, [], [0.82, 0.84, 0.92])
  // the barn's dark, the door's frame, and at its edge, what hangs in it: his father
  rect(g, 0, 0, W, 16, '#0e0a08')
  rect(g, 0, 0, 100, H, '#0e0a08')
  rect(g, 92, 16, 8, H, '#2a1a10')
  rect(g, 100, 16, W - 100, 4, '#2a1a10')
  const [t0, tg] = canvas(100, H)
  onHook(tg, 46, 26, tuskerHung(2.8))
  basin(tg, 46, 134, 46, 22)
  pool(tg, 46, 160, 40, 5)
  light(tg, [{ x: 100, y: 90, r: 120, tint: [0.5, 0.5, 0.56] }], [0.16, 0.16, 0.2])
  g.drawImage(t0, 0, 0)
}

/**
 * The iron in Loin's shoulder, close: him tied to the post, his head thrown back screaming, the jersey torn off the
 * shoulder, the white-hot mark held in it, the hide burnt black round it and blistered, the fat running.
 */
function iron(g: G, look: (who: string) => string): void {
  const me = (C[look('loin')] ?? C.loin) as CastDef
  const hide = typeof me.hide === 'string' ? me.hide : '#e9a2ab', dk = typeof me.dk === 'string' ? me.dk : '#a86470'
  panel(g, (p) => {
    rect(p, 0, 0, 180, 180, '#0a0606')
    // the post at his back
    rect(p, 70, 0, 40, 180, '#3a2414')
    rect(p, 74, 0, 6, 180, '#5a3a20')
    const u = 9, top = -32
    // (drawn without the sprite's own bruise and split lip, a pixel each that go to hard blocks this close: the bruise
    // is drawn again soft, and the mouth is this picture's own; and drawn a third the size and blown up, so its shading's
    // dither comes in the panel's cells, as the rest does, not as hard 1 px lines across him)
    const loin = stained(blown(figure({ ...me, hurt: false }, 'down', u / PANEL_CELL), PANEL_CELL), (q, w, h) => {
      // close, the sprite's own small marks go big: the daylight sheen on his crown (it read as the ghost of a hat)
      // is taken back to his hide, and the bruise round the right eye, which went to hard blocks, is drawn again soft
      const [hr, hgc, hb] = [1, 3, 5].map((i) => parseInt(hide.slice(i, i + 2), 16)) as [number, number, number]
      const crown = q.getImageData(0, 0, w, Math.round(h * 0.2)), cd = crown.data
      for (let i = 0; i < cd.length; i += 4) {
        if ((cd[i + 3] ?? 0) < 255) continue
        const r0 = cd[i] ?? 0, g0 = cd[i + 1] ?? 0, b0 = cd[i + 2] ?? 0
        if (r0 + g0 + b0 > hr + hgc + hb + 12 && Math.abs(r0 - hr) < 60 && Math.abs(b0 - hb) < 60) { cd[i] = hr; cd[i + 1] = hgc; cd[i + 2] = hb }
      }
      q.putImageData(crown, 0, 0)
      // screaming: the eyes screwed shut, the mouth wide open, the blood from before dried on his chin
      for (const [fx, d] of [[0.32, 1], [0.56, -1]] as const) {
        rect(q, w * (fx - 0.04), h * 0.15, w * 0.18, h * 0.14, hide)
        // the bruise from the rider's glove, under the right eye and round its outer side: soft, in two flat tones
        if (d < 0) {
          oval(q, w * 0.65, h * 0.285, w * 0.085, h * 0.032, '#c08098')
          oval(q, w * 0.66, h * 0.29, w * 0.055, h * 0.02, '#9a6a8e')
        }
        const a = d > 0 ? fx : fx + 0.12, b = d > 0 ? fx + 0.11 : fx + 0.01
        line(q, w * a, h * 0.215, w * b, h * 0.235, '#1a1010', 3)
        rect(q, w * b, h * 0.24, 2, h * 0.05, '#c8d8e8')
      }
      oval(q, w * 0.5, h * 0.44, w * 0.08, h * 0.05, '#2a0808')
      rect(q, w * 0.46, h * 0.41, w * 0.08, 2, '#f4efe4')
      rect(q, w * 0.47, h * 0.49, 3, h * 0.1, BLOOD.dark)
      // the jersey torn off his shoulder
      tri(q, [[w * 0.6, h * 0.56], [w * 0.86, h * 0.56], [w * 0.86, h * 0.78], [w * 0.7, h * 0.7]], hide)
      for (let k = 0; k < 30; k++) rect(q, w * (0.64 + ((k * 37) % 20) / 100), h * (0.58 + ((k * 13) % 14) / 100), 1, 2, dk)
    })
    const lx = Math.round(90 - loin.width / 2)
    p.drawImage(loin, lx, top)
    // the rope across him and the post
    rect(p, 0, 170, 180, 9, '#c8b07a')
    for (let k = 0; k < 180; k += 5) rect(p, k, 170, 2, 1, '#9a8050')
    // the burn: blistered and weeping round, crusted black inside, the mark seared in
    const cx = Math.round(lx + loin.width * 0.74), cy = Math.round(top + loin.height * 0.64)
    glow(p, cx, cy, 30, 26, BURN.weep, 0.9)
    glow(p, cx, cy, 22, 20, BURN.raw, 0.95)
    oval(p, cx, cy, 15, 14, BURN.crust)
    oval(p, cx, cy, 12, 11, BURN.char)
    for (let k = 0; k < 18; k++) { const a = k * 2.4, r = 16 + (k % 4) * 2; rect(p, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.9, 2, 2, SCALD.blister) }
    // the iron, from the leader's hand out of the picture, its head pressed in and still white
    line(p, 190, cy - 90, cx + 6, cy - 6, IRON.dark, 5)
    line(p, 190, cy - 92, cx + 6, cy - 8, IRON.mid, 1)
    line(p, cx + 16, cy - 30, cx + 4, cy - 4, '#8a3a1a', 5)
    for (let a = 0; a < 80; a++) { const t = (a / 80) * Math.PI * 2; rect(p, Math.round(cx + Math.cos(t) * 8) - 1, Math.round(cy + Math.sin(t) * 8) - 1, 2, 2, FIRE.white) }
    rect(p, cx - 6, cy + 6, 2, 7, FIRE.white)
    rect(p, cx + 4, cy + 6, 2, 7, FIRE.white)
    glow(p, cx, cy, 20, 18, FIRE.yellow, 0.45)
    // the fat running out from under it, down his arm
    for (const fx of [-10, 0, 9]) stream(p, cx + fx, cy + 14, cy + 30 + Math.abs(fx), 2, 1)
    // the iron's own light alone, over an even grey: a second lamp's band edges went across him as hard lines
    light(p, [{ x: cx, y: cy, r: 150, tint: [1.0, 0.6, 0.3] }], [0.5, 0.48, 0.56], undefined, true)
  })
}

/** The leader crouched in front of the post, close, his handkerchief out, red with Loin's face; the grey light from the door on his mask. */
function handkerchief(g: G): void {
  panel(g, (p) => {
    rect(p, 0, 0, 180, 180, '#141418')
    glow(p, 150, 40, 90, 90, '#3a3e48', 0.8)
    coat(p, 84, 136, 4)
    mask(p, 84, 48, 3.6, false)
    // the handkerchief, white once, in a bare hand, coming at us, wiped through the blood on his face: the cloth in two
    // flat whites, the blood on it in soaked shapes, flat, darker where it's thickest, never a pattern
    tri(p, [[112, 180], [128, 128], [176, 118], [180, 180]], '#e8e4dc')
    tri(p, [[128, 128], [176, 118], [164, 142], [134, 146]], '#f8f6f0')
    tri(p, [[124, 150], [140, 128], [170, 124], [176, 150], [150, 170], [128, 168]], BLOOD.mid)
    tri(p, [[150, 132], [168, 128], [172, 146], [154, 156]], BLOOD.mid)
    tri(p, [[134, 140], [152, 134], [160, 150], [140, 158]], BLOOD.dark)
    tri(p, [[140, 130], [160, 127], [150, 133]], BLOOD.bright)
    oval(p, 166, 160, 5, 3, BLOOD.mid)
    oval(p, 124, 172, 4, 3, BLOOD.mid)
    line(p, 136, 150, 170, 140, '#c8c4bc')
    // the bare hand holding it, red to the wrist, flat
    rect(p, 115, 149, 24, 18, '#111d36')
    rect(p, 116, 150, 22, 16, '#c8a8a0')
    rect(p, 116, 150, 22, 2, '#d8b8b0')
    for (const y of [155, 160]) rect(p, 118, y, 18, 1, '#9a7a74')
    rect(p, 116, 157, 22, 9, BLOOD.mid)
    rect(p, 110, 160, 16, 20, '#b8988e')
    rect(p, 110, 160, 16, 20, BLOOD.mid)
    rect(p, 110, 170, 16, 10, BLOOD.dark)
    rect(p, 100, 166, 22, 14, LS.coatD)
    light(p, [{ x: 180, y: 20, r: 220, tint: [0.92, 0.95, 1.05] }], [0.24, 0.24, 0.28])
  })
}

/** Sunrise down the lane, and the riders going down it away from the farm, in no hurry (the whole picture, for the barn door). */
function laneSunrise(g: G): void {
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
  for (const side of [-1, 1]) for (let k = 0; k < 70; k++) {
    const t = k / 70, y = 120 + t * 150, x = 240 + side * (6 + t * 104)
    oval(g, x + side * (4 + t * 16), y - 2 - t * 10, 4 + t * 16, 3 + t * 9, '#263a22')
  }
  const rows: [number, number][] = [[127, 0.36], [132, 0.48], [139, 0.64], [150, 0.86], [166, 1.16]]
  const riders = rows.flatMap(([y, u], i) => (i === rows.length - 1 ? [[240 - 14 * u, y, u]] : [[240 - (4 + 12 * u), y, u], [240 + 4 + 12 * u, y, u]]))
  for (const [x = 0, y = 0, u = 1] of riders) {
    oval(g, x, y, 7 * u, 2 * u, '#7a6448')
    rect(g, x - Math.max(1, u), y - 9 * u, Math.max(1, Math.round(u * 2)), 9 * u, '#14161c')
    stand(g, tinted(figure('rider', 'up', u), [0.8, 0.76, 0.74]), x, y - 4 * u)
  }
}

const SUN_DOOR = { x: 286, y: 50, w: 180 }
const inSunDoor = (x: number, y: number): boolean => x >= SUN_DOOR.x && x < SUN_DOOR.x + SUN_DOOR.w && y >= SUN_DOOR.y && y < FLOOR

/**
 * Sunrise, from the post: the barn door open on the lane and the riders going down it into the sun; in here, in the
 * first light across the floor, the three hooks as they're left for the morning (the last one's under sacking), and
 * the blood under them.
 */
function sunrise(g: G): void {
  barnWall(g)
  const d = SUN_DOOR
  rect(g, d.x - 6, d.y - 6, d.w + 12, FLOOR - d.y + 6, WOOD.deep)
  const [out, og] = canvas(W, H)
  laneSunrise(og)
  g.drawImage(out, 150, 70, d.w, FLOOR - d.y, d.x, d.y, d.w, FLOOR - d.y)
  // the sun in through the door, across the floor
  tri(g, [[d.x, FLOOR], [d.x + d.w, FLOOR], [d.x - 60, H], [d.x - 240, H]], '#d8b070')
  dith(g, d.x - 240, FLOOR, 420, H - FLOOR, '#b89050', 0.4)
  pool(g, 230, 200, 60, 8)
  onHook(g, 64, 46, tuskerHung(3))
  basin(g, 64, 166, 50, 22)
  onHook(g, 160, 46, marjoramHung(3))
  basin(g, 160, 166, 50, 22)
  onHook(g, 248, 50, somethingSmall(2.6))
  pool(g, 150, 192, 150, 9)
  pool(g, 248, 172, 26, 5)
  splat(g, 150, 186, 150, 120, 71)
  light(g, [{ x: d.x + d.w / 2, y: 120, r: 340, tint: [1.0, 0.74, 0.5], power: 0.9 }], [0.22, 0.22, 0.3], inSunDoor)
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
function steam(x: number, y: number, w: number, high: number, n = 22) {
  return (g: G, t: number): void => {
    for (let k = 0; k < n; k++) {
      const p = ((t * 0.16 + k / n) % 1)
      const sx = x + ((k * 37) % w) + Math.sin(t * 0.9 + k * 1.7) * (3 + p * 10)
      const sy = y - p * high
      glow(g, sx, sy, 4 + p * 9, 3 + p * 5, '#c8c4bc', 0.75 * (1 - p))
    }
  }
}

/** Smoke off the brand, grey, curling up out of the panel's top. */
function smoke(x: number, y: number) {
  return (g: G, t: number): void => {
    CELL = PANEL_CELL
    for (let k = 0; k < 12; k++) {
      const p = ((t * 0.3 + k / 12) % 1)
      glow(g, x + Math.sin(t * 1.3 + k * 2.1) * (2 + p * 14), y - p * 100, 3 + p * 10, 3 + p * 7, '#8a8480', 0.7 * (1 - p))
    }
    CELL = 1
  }
}

const drawn = new Map<string, HTMLCanvasElement>()

/** The river churning round the struggle: white flecks in two frames, turning over (still under Reduce Motion). */
function churn(g: G, t: number): void {
  const bx = 300, wy = Math.round(118 + Math.sin(bx / 90) * 6 - (bx - 100) * 0.05) + 20
  const f = Math.floor(t * 3) % 2
  const R = rnd(f ? 91 : 92)
  for (let k = 0; k < 34; k++) {
    const a = R() * Math.PI * 2, d = 20 + R() * 46
    rect(g, Math.round(bx + Math.cos(a) * d), Math.round(wy + 4 + Math.sin(a) * d * 0.2), R() < 0.3 ? 3 : 2, 1, R() < 0.5 ? '#f4f8ff' : '#c0d0dc')
  }
}

/** The bike's lamp, back up the lane through the door, slowly, alone; then (`HUNG_AT`) something small on the last hook. */
const LAMP_UP = 2.6
const HUNG_AT = 3
function lampUp(g: G, t: number): void {
  const later = drawn.get('c4.lamp|hung') ?? (() => { const [c, cg] = canvas(W, H); lampBarn(cg, true); drawn.set('c4.lamp|hung', c); return c })()
  if (t > HUNG_AT) {
    g.globalAlpha = Math.min(1, (t - HUNG_AT) / 0.6)
    g.drawImage(later, 0, 0)
    g.globalAlpha = 1
  }
  // the lamp is his, carried up the lane: it goes in with him, so it's gone from the lane once he stands by the hook
  const gone = Math.max(0, Math.min(1, (t - HUNG_AT) / 0.6))
  if (gone >= 1) return
  const d = LAMP_DOOR, p = Math.min(1, t / LAMP_UP)
  const x = d.x + d.w / 2 + Math.sin(t * 1.7) * (1 - p) * 2, y = d.y + (FLOOR - d.y) * (0.42 + p * 0.5)
  const r = 1.5 + p * 3.5
  g.globalAlpha = 1 - gone
  glow(g, x, y + r * 2, r * 5, r * 2.2, '#3a3424', 0.8)
  glow(g, x, y, r * 3, r * 2.5, '#c8b070', 0.5)
  rect(g, x - r / 2, y - r / 2, Math.max(1, r), Math.max(1, r), '#fff2c0')
  g.globalAlpha = 1
}

const STILLS: Readonly<Record<string, Still>> = {
  'c4.barn': { draw: barn, over: (g, t) => { flicker(ROOM_LAMP.x, ROOM_LAMP.y + 9)(g, t); flames(54, 167, 60)(g, t); steam(48, 106, 72, 70)(g, t) } },
  'c4.stool': { draw: stool, loin: true, over: (g, t) => { flicker(ROOM_LAMP.x, ROOM_LAMP.y + 9)(g, t); steam(48, 106, 72, 70)(g, t) } },
  'c4.tusker': { draw: tusker, over: flicker(240, 55) },
  'c4.hook': { draw: hook, over: flicker(170, 63, 34) },
  'c4.gloves': { draw: gloves },
  'c4.marjoram': { draw: marjoram },
  'c4.tub': { draw: tubAround, over: (g, t) => { steam(110, 120, 260, 110, 34)(g, t); flames(150, 200, 180)(g, t) } },
  'c4.hester': { draw: hester },
  'c4.lamp': { draw: (g) => lampBarn(g, false), over: lampUp },
  'c4.plough': { draw: plough },
  'c4.river': { draw: (g) => river(g, false), over: churn },
  'c4.river.after': { draw: (g) => river(g, true) },
  'c4.iron': { draw: iron, loin: true, over: smoke(150 + 142, 6 + 140) },
  'c4.handkerchief': { draw: handkerchief },
  'c4.sunrise': { draw: sunrise },
  'c4.crate': { draw: crate },
}

/** The stills there are, by id (for the tests' sake: every one the story names is drawn). */
export const STILL_IDS: readonly string[] = Object.keys(STILLS)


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
  // under Reduce Motion only the lamp's picture is drawn on, at its end: the lamp at the door and the last hook taken
  if (s.over && !RM) s.over(g, t)
  else if (s.over && id === 'c4.lamp') s.over(g, 14)
}
