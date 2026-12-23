// The shop's costumes and riders side on, for the walking avatar (side.ts), facing right: what goes behind the body
// (a tail, a backpack, the bun), what goes on its front (a bag, an apron, a tie), the headgear, and the hog's and the
// skeleton's faces. The colours are the face-on figure's (costumes.ts, core/wardrobe/costumes.ts); the shapes are
// those pieces turned side on.
//
// (hx, hy) is the middle of the head (10 across each way, the helmet's top 17 above); `U(o)` is the row `o` up the
// body from the feet (shoulders 46, the hem 25); cx is the middle of the body, the front to the right.
import { COSTUME_INK, costumeHat, HIDE_DARK, SNOUT, SNOUT_DISC, TUSK, type Look, type ShopCostume } from '../wardrobe'
import { hex, mix, type Pixel } from '../pixel-road/color'
import { BRAND } from '../pixel-road/palettes'
import type { Pose } from './animate'
import type { Art } from './art'
import { drawCostumeHat } from './costumes'

const P = (c: string): Pixel => hex(c)
const NIGHT = P(BRAND.night)
const EYE = P('#1b1d22')
const shade = (c: string, t = 0.25): Pixel => mix(P(c), NIGHT, t)
type Row = (o: number) => number

/** A still pose for the face-on headgear that's the same side on (a bell's bob, a hat's brim). */
const STILL: Pose = {
  lift: 0,
  breath: 0,
  sway: 0,
  look: 0,
  lookDown: false,
  eyes: 'open',
  mouth: 'smile',
  armL: 'down',
  armR: 'down',
  turn: 1,
  slump: false,
  swing: 0,
  spin: 0,
}

/** Behind the body, drawn first: the pitchfork, the peel, the bun, the tail, the backpack. */
export function costumeBehindSide(a: Art, c: ShopCostume, cx: number, U: Row, g: number, stride: number): void {
  switch (c) {
    case 'farmer': {
      // the pitchfork over the shoulder, its tines up behind the head
      const k = COSTUME_INK.farmer
      a.line(cx + 6, U(12), cx - 12, U(74), P(k.wood), 2)
      const T: [number, number] = [cx - 12, U(74)]
      a.line(T[0] - 4, T[1] - 1, T[0] + 4, T[1] + 1, P(k.tine), 1)
      for (const o of [-4, 0, 4]) a.line(T[0] + o, T[1] + o * 0.25, T[0] + o - 2, T[1] + o * 0.25 - 7, P(k.tine), 1)
      return
    }
    case 'banana': {
      const k = COSTUME_INK.banana
      a.ellipse(cx, U(36), 10, 14, P(k.peel))
      a.ellipse(cx, U(36), 10, 14, P(k.ridge), (x) => Math.abs(x - cx) >= 9)
      a.ellipse(cx, U(21), 3, 2, P(k.tip))
      return
    }
    case 'hotdog': {
      // the bun round the back and the front, the sausage's top over the head
      const k = COSTUME_INK.hotdog
      a.ellipse(cx - 1, U(70), 9, 13, P(k.sausage))
      a.ellipse(cx - 4, U(78), 2, 3, P(k.sausageL))
      a.ellipse(cx, U(35), 11, 21, P(k.bun))
      a.ellipse(cx, U(35), 11, 21, P(k.bunL), (x, y) => x < cx - 7 && y < U(40))
      return
    }
    case 'dino': {
      // the tail out behind, swinging as the legs do; spines down the back
      const k = COSTUME_INK.dino
      a.poly(
        [
          [cx - 4, U(30)],
          [cx - 14, U(18)],
          [cx - 25 + stride, U(6)],
          [cx - 12, U(16)],
          [cx - 2, U(23)],
        ],
        P(k.green),
      )
      a.line(cx - 6, U(22), cx - 22 + stride, U(8), P(k.belly), 1)
      for (const o of [30, 36, 42])
        a.poly(
          [
            [cx - 6, U(o)],
            [cx - 6, U(o + 4)],
            [cx - 9, U(o + 2)],
          ],
          P(k.greenD),
        )
      return
    }
    case 'astro': {
      // the backpack on the back, the tether trailing from it to the ground
      const k = COSTUME_INK.astro
      a.rect(cx - 13, U(48), 9, 20, P(k.suitD))
      a.rect(cx - 12, U(46), 7, 16, P(k.suit))
      a.line(cx - 12, U(30), cx - 18, U(18), P(k.seam), 1)
      a.line(cx - 18, U(18), cx - 22, U(4), P(k.seam), 1)
      a.line(cx - 22, U(4), cx - 30, g - 1, P(k.seam), 1)
      return
    }
    case 'hogsuit': {
      // the curly tail at the back of the hips
      const k = COSTUME_INK.hogsuit
      for (const [dx, dy] of [
        [0, 0],
        [-1, -1],
        [-2, -1],
        [-3, 0],
        [-3, 1],
        [-2, 2],
        [-1, 1],
      ] as const)
        a.dot(cx - 7 + dx, U(25) + dy, P(k.brownD))
      return
    }
    default:
      return
  }
}

/** Over the torso's front, before the head and the outline: a bag and camera, an apron, the bun's front, the collar, the dino's arm. */
export function costumeFrontSide(a: Art, c: ShopCostume, cx: number, U: Row): void {
  switch (c) {
    case 'tourist': {
      const k = COSTUME_INK.tourist
      a.rect(cx - 6, U(28), 13, 1, P(k.strap))
      a.rect(cx + 6, U(29), 4, 4, P(k.bag))
      a.rect(cx + 6, U(28), 4, 1, P(k.bagD))
      a.rect(cx + 6, U(40), 4, 5, P(k.camera))
      a.dot(cx + 9, U(38), P(k.lens))
      return
    }
    case 'hotdog':
      a.ellipse(cx + 3, U(35), 7, 19, P(COSTUME_INK.hotdog.bun), (x) => x >= cx + 6)
      return
    case 'dino': {
      const k = COSTUME_INK.dino
      a.line(cx + 5, U(39), cx + 9, U(37), P(k.greenD), 2)
      a.dot(cx + 10, U(37), P(k.claw))
      return
    }
    case 'jester': {
      const k = COSTUME_INK.jester
      for (let i = -1; i <= 2; i++)
        a.poly(
          [
            [cx + i * 4 - 2, U(46)],
            [cx + i * 4 + 2, U(46)],
            [cx + i * 4 + 1, U(41)],
          ],
          P(i % 2 ? k.gold : k.red),
        )
      return
    }
    case 'chef': {
      const k = COSTUME_INK.chef
      a.rect(cx + 5, U(27), 4, 18, P(k.white))
      a.rect(cx - 6, U(27), 15, 1, P(k.whiteD))
      return
    }
    default:
      return
  }
}

/** The costume's headgear side on, before the outline (only with no hat worn from the hat slot). */
export function costumeHatSide(a: Art, look: Look, c: ShopCostume, hx: number, hy: number): void {
  if (!costumeHat(look)) return
  switch (c) {
    case 'astro': {
      // the bubble round the head, the face's window on the front
      const k = COSTUME_INK.astro
      a.ellipse(hx - 1, hy - 3, 15, 16, P(k.suit))
      a.ellipse(hx + 4, hy, 8, 10, P(look.body.skin))
      a.ellipse(hx + 4, hy - 8, 8, 3, P(k.visor), (_x, y) => y <= hy - 7)
      return
    }
    case 'dino': {
      // the hood over the helmet, its upper jaw out over the brow
      const k = COSTUME_INK.dino
      a.ellipse(hx - 1, hy - 14, 13, 9, P(k.green), (_x, y) => y <= hy - 6)
      a.poly(
        [
          [hx - 12, hy - 9],
          [hx + 11, hy - 11],
          [hx + 18, hy - 7],
          [hx + 17, hy - 4],
          [hx - 12, hy - 4],
        ],
        P(k.green),
      )
      a.poly(
        [
          [hx - 3, hy - 21],
          [hx - 12, hy - 19],
          [hx - 10, hy - 16],
        ],
        P(k.greenD),
      )
      return
    }
    case 'hogsuit': {
      const k = COSTUME_INK.hogsuit
      a.ellipse(hx - 1, hy - 9, 13, 10, P(k.brown), (_x, y) => y <= hy - 4)
      // the ear flopped forward, the snout on the hood's front
      a.poly(
        [
          [hx - 2, hy - 18],
          [hx + 6, hy - 18],
          [hx + 8, hy - 11],
        ],
        P(k.brownD),
      )
      a.ellipse(hx + 12, hy - 9, 3, 3.5, P(k.snout))
      return
    }
    default:
      // a bucket hat, a straw hat, a toque, a jester's cap, the banana's neck: the same from any side
      drawCostumeHat(a, look, hx - 1, hy, false, STILL)
  }
}

/** Fine details inside the outline: the tie, bells, eyes on a hood, zinc on the nose, the mustard. */
export function costumeDetailsSide(a: Art, look: Look, c: ShopCostume, cx: number, U: Row, hx: number, hy: number): void {
  const hat = costumeHat(look)
  switch (c) {
    case 'suit': {
      const k = COSTUME_INK.suit
      a.rect(cx + 5, U(46), 2, 2, P(k.shirt))
      a.line(cx + 6, U(44), cx + 7, U(32), P(k.tie), 1)
      return
    }
    case 'hotdog': {
      const k = COSTUME_INK.hotdog
      for (let o = 27; o <= 45; o++) a.dot(cx + 6 + [0, 1, 0, -1][o % 4]!, U(o), P(k.mustard))
      return
    }
    case 'dino':
      if (!hat) return
      a.rect(hx + 4, hy - 16, 2, 2, P(COSTUME_INK.dino.eye))
      a.dot(hx + 5, hy - 15, P(COSTUME_INK.dino.pupil))
      for (let x = 4; x <= 16; x += 3) a.rect(hx + x, hy - 4, 2, 1, P(COSTUME_INK.dino.teeth))
      return
    case 'hogsuit':
      if (!hat) return
      a.rect(hx + 14, hy - 10, 1, 2, P(COSTUME_INK.hogsuit.nostril))
      a.dot(hx + 4, hy - 15, P(COSTUME_INK.hogsuit.nostril))
      return
    case 'astro':
      if (!hat) return
      a.rect(hx + 1, hy - 9, 3, 1, P(COSTUME_INK.astro.visorL))
      a.rect(cx - 6, U(47), 13, 1, P(COSTUME_INK.astro.seam))
      return
    case 'jester':
      for (let i = -1; i <= 2; i++) a.dot(cx + i * 4 + 1, U(40), P(COSTUME_INK.jester.bell))
      return
    case 'chef':
      if (hat) for (let x = -6; x <= 6; x += 3) a.rect(hx - 1 + x, hy - 33, 1, 13, P(COSTUME_INK.chef.whiteD))
      return
    case 'lifeguard': {
      const k = COSTUME_INK.lifeguard
      a.line(cx + 4, U(46), cx + 6, U(37), P(k.cord), 1)
      a.rect(cx + 6, U(36), 2, 2, P(k.whistle))
      a.rect(hx + 9, hy + 1, 3, 2, P(k.zinc))
      return
    }
    case 'farmer':
      if (hat)
        for (const [x, y] of [
          [-7, -17],
          [-2, -19],
          [3, -16],
          [6, -18],
        ] as const)
          a.dot(hx + x, hy + y, P(COSTUME_INK.farmer.strawD))
      return
    default:
      return
  }
}

/** The hog's ear, out from under the helmet (before it, so the helmet sits over its root). */
export function hogEarSide(a: Art, hx: number, hy: number, skin: Pixel): void {
  a.poly(
    [
      [hx - 8, hy - 12],
      [hx, hy - 12],
      [hx - 9, hy - 30],
    ],
    skin,
  )
  a.poly(
    [
      [hx - 6, hy - 14],
      [hx - 2, hy - 13],
      [hx - 8, hy - 25],
    ],
    P(HIDE_DARK),
  )
}

/** The hog's snout, out past the face, before the outline. */
export function hogSnoutSide(a: Art, hx: number, hy: number): void {
  a.ellipse(hx + 10, hy + 4, 5, 4.5, P(SNOUT))
  a.ellipse(hx + 14, hy + 4, 1.6, 4, P(SNOUT_DISC))
}

/** The hog's face side on: a small eye under a heavy brow, a nostril, the tusk, the mouth. */
export function hogFaceSide(a: Art, hx: number, hy: number, blink: boolean): void {
  a.rect(hx + 3, hy - 4, 4, 1, P(HIDE_DARK))
  if (blink) a.rect(hx + 4, hy - 1, 2, 1, EYE)
  else a.rect(hx + 4, hy - 2, 2, 2, EYE)
  a.rect(hx + 14, hy + 3, 1, 2, EYE)
  a.dot(hx + 10, hy + 9, P(TUSK))
  a.dot(hx + 10, hy + 8, P(TUSK))
  a.dot(hx + 11, hy + 7, P(TUSK))
  a.rect(hx + 6, hy + 9, 3, 1, shade(SNOUT, 0.5))
}

/** The skeleton's face side on: the socket, the nose's hole, a row of teeth. */
export function skullSide(a: Art, hx: number, hy: number): void {
  a.ellipse(hx + 5, hy - 1, 2.5, 2.8, EYE)
  a.rect(hx + 9, hy + 2, 1, 2, EYE)
  a.rect(hx + 4, hy + 6, 6, 1, EYE)
  for (const x of [5, 7, 9]) a.dot(hx + x, hy + 7, EYE)
}
