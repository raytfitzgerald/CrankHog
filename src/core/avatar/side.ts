// The avatar side on, walking: the Locker's rider seen from the side at the face-on figure's size and proportions
// (figure.ts), facing right (mirror it for left). Off the bike it's the walk the pet battles' town needs; the kit,
// shorts, socks, shoes, helmet, shades, hair and skin are the same look the figure and the Pixel Road wear, and the
// shop's skeleton, hog and costumes come side on too (side-costumes.ts). Only the secret rider, whose head is a photo,
// isn't drawn side on: `drawsSideOn` says so, and the caller turns the face-on figure instead.
//
// Coordinates: art px, y down, feet on row `g`; heights up the body counted from there (`o`, up), as in figure.ts.
import { costumeCoversHelmet } from './costumes'
import { costumeBehindSide, costumeDetailsSide, costumeFrontSide, costumeHatSide, hogEarSide, hogFaceSide, hogSnoutSide, skullSide } from './side-costumes'
import { HIDE_DARK, HOOF, LONG_SLEEVES, riderOf, shopCostume, type HelmetLook, type Look } from '../wardrobe'
import { hex, mix, type Pixel } from '../pixel-road/color'
import { BRAND } from '../pixel-road/palettes'
import { Art } from './art'
import { AVATAR_H, AVATAR_W, FIGURE_CX, jerseyAt, legAt } from './figure'
import { drawHatExtra } from './extras'

const NIGHT = hex(BRAND.night)
const WHITE = hex('#ffffff')
const EYE = hex('#1b1d22')
const MOUTH = hex('#7a3b2e')
const GLOVE = hex('#2a2f3c')
const SOLE = hex('#3a4256')
const TAPE = hex('#2a2f3c') // the propeller's stalk

const shade = (c: Pixel, t = 0.28): Pixel => mix(c, NIGHT, t)
const light = (c: Pixel, t = 0.35): Pixel => mix(c, WHITE, t)

/** A walking frame: `stride` which leg is out in front (1 the near one, -1 the far one, 0 both under), `blink` eyes shut. */
export interface SideStep {
  readonly stride: -1 | 0 | 1
  readonly blink?: boolean
}

/** Whether the look can be drawn side on (the secret rider's photo head is face on only). */
export function drawsSideOn(look: Look): boolean {
  return riderOf(look.jersey) !== 'clav'
}

/** The rider side on, facing right, feet on `g`, mid-walk as `step` says. */
export function drawSideFigure(look: Look, step: SideStep, g: number): Art {
  const body = new Art(AVATAR_W, AVATAR_H)
  const near = new Art(AVATAR_W, AVATAR_H)
  const female = look.body.sex === 'female'
  const skin = hex(look.body.skin)
  const hair = hex(look.body.hair)
  const j = look.jersey
  const p = look.pants
  const s = step.stride
  // the body rises a pixel as the legs pass under it
  const bob = s === 0 ? 1 : 0
  const cx = FIGURE_CX
  const U = (o: number) => g - o - bob
  const hx = cx + 1
  const hy = U(60)
  const rider = riderOf(j)
  const hog = rider === 'hog-rider'
  const costume = shopCostume(j)
  // a skull or a hog's head has no hair under the helmet
  const hairy = rider === null

  // ---- behind: a cape, the far arm, the far leg, a ponytail
  if (j.cape) {
    const c = shade(hex(j.cape), 0.2)
    body.poly(
      [
        [cx - 3, U(45)],
        [cx - 6, U(45)],
        [cx - 13 - s, g - 6],
        [cx - 4, g - 8],
      ],
      c,
    )
  }
  if (costume) costumeBehindSide(body, costume, cx, U, g, s)
  arm(body, look, cx, U, -s, true)
  leg(body, look, cx, g, U, -s, true)
  if (female && hairy) {
    const sw = s
    body.line(hx - 9, hy - 5, hx - 14 - sw, hy + 1, hair, 4)
    body.line(hx - 14 - sw, hy + 1, hx - 13 - sw * 2, hy + 9, hair, 3)
    body.dot(hx - 12 - sw * 2, hy + 11, hair)
  }

  // ---- the near leg, then the torso over the hips
  leg(body, look, cx, g, U, s, false)
  for (let o = 21; o <= 24; o++) body.rect(cx - 6, U(o), 12, 1, hex(p.base))
  for (let o = 25; o <= 46; o++) {
    // the back straight, the chest out a little, the shoulders round
    const front = o >= 34 && o <= 43 ? 7 : 6
    const backX = o >= 44 ? -5 : -6
    for (let x = backX; x <= front; x++) body.dot(cx + x, U(o), jerseyAt(j, x, o, false, look.body.skin))
    body.dot(cx + backX, U(o), shade(body.get(cx + backX, U(o)), 0.22))
  }
  if (costume) costumeFrontSide(body, costume, cx, U)
  else if (hog) {
    // the darker stripe down its back, and the curly tail
    for (let o = 27; o <= 46; o++) body.dot(cx - 5, U(o), hex(HIDE_DARK))
    body.ring(cx - 8, U(24), 2, skin)
    body.dot(cx - 10, U(27), skin)
  } else {
    // pockets on the back
    for (let o = 26; o <= 30; o++) body.dot(cx - 5, U(o), shade(body.get(cx - 5, U(o)), 0.3))
    body.rect(cx - 6, U(30), 4, 1, shade(body.get(cx - 6, U(30)), 0.3))
  }

  // ---- neck and head
  body.rect(hx - 2, U(50), 5, 4, shade(skin, 0.22))
  body.ellipse(hx, hy, 10, 11, skin)
  // the nose, a little forward of the face, or the hog's snout
  if (hog) hogSnoutSide(body, hx, hy)
  else body.rect(hx + 10, hy + 1, 2, 3, skin)
  if (hog) hogEarSide(body, hx, hy, skin)
  // the hair under the helmet, round the back of the head
  if (!hairy) {
    // a skull or a hog: no hair
  } else if (female) body.ellipse(hx - 3, hy, 8, 10, hair, (x, y) => x <= hx - 2 && y <= hy + 9)
  else body.ellipse(hx - 3, hy - 2, 8, 8, hair, (x, y) => x <= hx - 3 && y <= hy + 4)
  helmetSide(body, look.helmet, hx, hy, hair)
  drawHatExtra(body, look, hx, hy)
  if (costume) costumeHatSide(body, look, costume, hx, hy)
  body.outline(NIGHT)

  // ---- the face, inside the outline
  if (rider) {
    if (hog) hogFaceSide(body, hx, hy, !!step.blink)
    else skullSide(body, hx, hy)
    body.rect(hx - 3, hy - 1, 3, 4, shade(skin, 0.18))
  } else humanFace(body, look, hx, hy, !!step.blink)
  if (costume) costumeDetailsSide(body, look, costume, cx, U, hx, hy)
  if (!costume || !costumeCoversHelmet(look)) helmetDetailsSide(body, look.helmet, hx, hy, hair)
  // the collar and the zip down the front
  if (!costume && !hog) body.rect(cx + 2, U(46), 5, 1, shade(body.get(cx + 3, U(46)), 0.3))

  // ---- the near arm, on its own layer so its outline shows over the body
  arm(near, look, cx, U, s, false)
  near.outline(NIGHT)
  body.paste(near)
  return body
}

/** A rider's own face, side on: brow, eye, ear, nose, smile, shades. */
function humanFace(body: Art, look: Look, hx: number, hy: number, blink: boolean): void {
  const female = look.body.sex === 'female'
  const skin = hex(look.body.skin)
  const hair = hex(look.body.hair)
  const ex = hx + 5
  const ey = hy - 1
  body.rect(ex - 1, ey - 3, 3, 1, hair)
  if (blink) body.rect(ex - 1, ey + 2, 3, 1, EYE)
  else {
    body.rect(ex, ey, 2, 3, EYE)
    body.dot(ex + 1, ey, WHITE)
    if (female) body.dot(ex + 2, ey - 1, EYE)
  }
  // the ear, the nose's shadow, the smile
  body.rect(hx - 3, hy - 1, 3, 4, shade(skin, 0.18))
  body.dot(hx - 2, hy, shade(skin, 0.32))
  body.dot(hx + 10, hy + 3, shade(skin, 0.25))
  body.rect(hx + 6, hy + 7, 3, 1, MOUTH)
  body.dot(hx + 5, hy + 6, MOUTH)
  eyewearSide(body, look, hx, hy)
}

/** An arm swinging from the shoulder: `swing` 1 forward, -1 back; `far` the one behind the body, in shadow. */
function arm(a: Art, look: Look, cx: number, U: (o: number) => number, swing: number, far: boolean): void {
  const skin = hex(look.body.skin)
  const dim = (c: Pixel) => (far ? shade(c, 0.25) : c)
  const sh: [number, number] = [cx + (far ? 1 : 0), U(44)]
  const el: [number, number] = [sh[0] + swing * 3, sh[1] + 9]
  const hand: [number, number] = [sh[0] + swing * 7, sh[1] + 17 - Math.abs(swing)]
  a.line(sh[0], sh[1], el[0], el[1], dim(skin), 3)
  a.line(el[0], el[1], hand[0], hand[1], dim(skin), 3)
  // the short sleeve, in the jersey
  const mx = sh[0] + (el[0] - sh[0]) * 0.55
  const my = sh[1] + (el[1] - sh[1]) * 0.55
  const costume = shopCostume(look.jersey)
  const sleeve = costume ? jerseyAt(look.jersey, 0, 40, true, look.body.skin) : hex(look.jersey.base)
  if (costume && LONG_SLEEVES.has(costume)) a.line(el[0], el[1], hand[0], hand[1], dim(sleeve), 3)
  a.line(sh[0], sh[1] - 1, mx, my, dim(sleeve), 4)
  a.rect(Math.round(hand[0]) - 1, Math.round(hand[1]) - 1, 3, 3, dim(riderOf(look.jersey) === 'hog-rider' ? hex(HOOF) : GLOVE))
}

/** A leg from the hip to the shoe: `swing` 1 the foot out in front, -1 behind (its heel up), 0 under the hip. */
function leg(a: Art, look: Look, cx: number, g: number, U: (o: number) => number, swing: number, far: boolean): void {
  const skin = hex(look.body.skin)
  const p = look.pants
  const dim = (c: Pixel) => (far ? shade(c, 0.22) : c)
  const hipX = cx + (far ? -1 : 0)
  const footX = hipX + swing * 6
  const heel = swing < 0 ? 2 : 0
  const w = p.pattern === 'baggies' ? 6 : 5
  const top = g - U(24)
  for (let o = 0; o <= top; o++) {
    const t = o / top
    const x = Math.round(footX + (hipX - footX) * t)
    const c = dim(legAt(p, o, skin))
    if (o <= 3) continue
    a.rect(x - Math.floor(w / 2), g - o - heel * (1 - t), w, 1, c)
    a.dot(x - Math.floor(w / 2), g - o - heel * (1 - t), shade(c, 0.15)) // the skeleton's bones printed down the suit: thigh, kneecap, shin
    if (riderOf(look.jersey) === 'skeleton' && o >= 5 && o !== 12) a.dot(x, g - o - heel * (1 - t), dim(o > 12 ? skin : shade(skin, 0.1)))
  }
  // the shoe, toe forward; a back foot's heel comes up off the ground
  const shoe = dim(riderOf(look.jersey) === 'hog-rider' ? hex(HOOF) : legAt(p, 0, skin))
  const y = g - heel
  a.rect(footX - 3, y - 3, 8, 3, shoe)
  a.rect(footX - 3, y, 8, 1, dim(SOLE))
  a.dot(footX + 5, y - 1, shoe)
  if (p.pattern === 'panel') for (let o = 15; o <= 22; o++) a.dot(Math.round(footX + (hipX - footX) * (o / top)) + 1, g - o, dim(hex(p.trim)))
}

/** The helmet side on: its shell over the head, a tail, a peak or a visor out the front. */
function helmetSide(a: Art, h: HelmetLook, hx: number, hy: number, hair: Pixel): void {
  const shell = hex(h.shell)
  const trim = hex(h.trim)
  const under = (rim: number) => (_x: number, y: number) => y <= rim
  switch (h.shape) {
    case 'aero':
      a.ellipse(hx, hy - 7, 12, 12, shell, under(hy - 4))
      // the long tail down the back
      a.poly(
        [
          [hx - 6, hy - 16],
          [hx - 17, hy - 4],
          [hx - 16, hy - 2],
          [hx - 7, hy - 4],
        ],
        shell,
      )
      break
    case 'leather':
      a.ellipse(hx, hy - 6, 12, 10, hair, under(hy - 5))
      break
    case 'crested':
      a.ellipse(hx, hy - 5, 13, 11, shell, under(hy - 3))
      // the plume front to back over the top
      a.ellipse(hx - 2, hy - 17, 11, 4.5, hex(h.crest ?? h.trim), (_x, y) => y <= hy - 15)
      // the cheek guard
      a.poly(
        [
          [hx + 2, hy - 4],
          [hx + 9, hy - 4],
          [hx + 8, hy + 6],
          [hx + 3, hy + 5],
        ],
        shell,
      )
      break
    case 'cap':
      a.ellipse(hx - 1, hy - 6, 11, 8, shell, under(hy - 5))
      // the short peak, flipped up
      a.poly(
        [
          [hx + 7, hy - 6],
          [hx + 13, hy - 9],
          [hx + 13, hy - 11],
          [hx + 8, hy - 9],
        ],
        trim,
      )
      break
    case 'propeller':
      a.ellipse(hx - 1, hy - 6, 12, 9.5, shell, under(hy - 5))
      a.rect(hx - 2, hy - 18, 3, 2, trim)
      a.rect(hx - 1, hy - 21, 1, 3, TAPE)
      a.rect(hx - 6, hy - 22, 11, 2, hex(h.crest ?? h.trim))
      break
    case 'mtb':
      a.ellipse(hx - 1, hy - 6, 13, 11, shell, under(hy - 5))
      // the peak out over the eyes
      a.poly(
        [
          [hx + 6, hy - 9],
          [hx + 16, hy - 7],
          [hx + 15, hy - 5],
          [hx + 6, hy - 5],
        ],
        trim,
      )
      break
    default:
      // road and visor: the shell runs a little long at the back
      a.ellipse(hx - 1, hy - 6, 13, 11, shell, under(hy - 4))
      a.rect(hx - 13, hy - 5, 4, 2, shell)
  }
}

/** Vents, stripes, bands, the visor's lens: inside the helmet, after the outline. */
function helmetDetailsSide(a: Art, h: HelmetLook, hx: number, hy: number, hair: Pixel): void {
  const shell = hex(h.shell)
  const trim = hex(h.trim)
  const shine = () => {
    a.rect(hx + 2, hy - 15, 3, 1, light(shell, 0.55))
    a.rect(hx + 5, hy - 14, 2, 1, light(shell, 0.45))
  }
  switch (h.shape) {
    case 'road':
    case 'visor':
      if (h.dots)
        for (const [dx, dy] of [
          [-9, -9],
          [-4, -14],
          [2, -12],
          [7, -9],
          [-6, -6],
          [0, -8],
        ] as const)
          a.rect(hx + dx, hy + dy, 2, 2, trim)
      else for (let x = hx - 11; x <= hx + 7; x++) a.dot(x, Math.round(hy - 16 + ((x - hx + 2) / 10) ** 2 * 5), trim)
      // the vents, slots front to back
      for (const dx of [-8, -3, 2]) a.rect(hx + dx, hy - 12, 3, 2, shade(shell, 0.55))
      if (h.shape === 'visor') {
        a.poly(
          [
            [hx + 4, hy - 5],
            [hx + 12, hy - 4],
            [hx + 12, hy + 3],
            [hx + 7, hy + 3],
          ],
          trim,
        )
        a.line(hx + 8, hy + 1, hx + 10, hy - 3, light(trim, 0.5))
      }
      shine()
      return
    case 'aero':
      a.line(hx + 9, hy - 6, hx - 15, hy - 3, trim)
      shine()
      return
    case 'leather':
      for (const dx of [-9, -4, 1, 6]) for (let y = hy - 16; y <= hy - 5; y++) if (a.get(hx + dx, y) === hair >>> 0) a.rect(hx + dx, y, 2, 1, shell)
      a.rect(hx - 11, hy - 6, 23, 1, shell)
      return
    case 'crested':
      a.rect(hx - 12, hy - 5, 23, 1, trim)
      a.dot(hx + 4, hy - 12, hex('#e8c374'))
      a.dot(hx + 5, hy - 13, hex('#e8c374'))
      return
    case 'cap':
      a.rect(hx - 11, hy - 7, 19, 2, trim)
      return
    case 'propeller':
      a.rect(hx - 12, hy - 9, 22, 2, trim)
      return
    case 'mtb':
      for (const dx of [-7, -1]) a.rect(hx + dx, hy - 13, 3, 2, shade(shell, 0.55))
      shine()
      return
  }
}

/** Shades side on: a lens over the eye and the arm back to the ear. */
function eyewearSide(a: Art, look: Look, hx: number, hy: number): void {
  const e = look.eyewear
  if (e.shape === 'none' || look.helmet.shape === 'crested') return
  const frame = hex(e.frame)
  const lens = hex(e.lens)
  const ey = hy - 1
  switch (e.shape) {
    case 'wrap':
    case 'shield':
      a.rect(hx - 1, ey - 1, 9, 1, frame)
      a.rect(hx + 3, ey, e.shape === 'shield' ? 8 : 7, e.shape === 'shield' ? 4 : 3, lens)
      a.rect(hx + 5, ey, 2, 1, light(lens, 0.5))
      return
    case 'round':
      a.line(hx - 1, ey, hx + 3, ey, frame)
      a.ring(hx + 6, ey + 1, 2.2, frame)
      a.dot(hx + 6, ey + 1, mix(a.get(hx + 6, ey + 1), lens, 0.5))
      return
    case 'goggles':
      a.rect(hx - 10, ey, 13, 2, shade(frame, 0.2))
      a.rect(hx + 3, ey - 1, 6, 5, frame)
      a.rect(hx + 4, ey, 4, 3, lens)
      return
  }
}
