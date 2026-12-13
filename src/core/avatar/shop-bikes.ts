// The Hogbucks shop's bikes beside the standing avatar (core/hogbucks/shop.ts):
// side on, facing left like the wardrobe's own bikes in figure.ts, at the
// avatar's size (a road wheel is 12 px across the radius), standing on row
// `g` with something at the rider's right hand (about x 62, 30 px up) for it
// to rest on: the penny-farthing's backbone, the stoker's saddle, the
// trolley's handle, the unicycle's saddle. The gold-plated bike is a road bike,
// drawn there.
import { carriesBaguette, type BikeLook, type PetLook } from '../wardrobe'
import { hex, mix, type Pixel } from '../pixel-road/color'
import { BRAND } from '../pixel-road/palettes'
import { Art } from './art'

type Vec = readonly [number, number]

const NIGHT = hex(BRAND.night)
const TYRE = hex('#171b26')
const HUB = hex('#c8cfdb')
const STEEL = hex('#c9ccd1')
const SADDLE = hex('#1b1d22')
const TAPE = hex('#2a2f3c')
const LEATHER = hex('#5a3a1e')
const WICKER = hex('#b98a4e')
const WICKER_D = hex('#8a6236')
const BREAD = hex('#d9a44a')
const CRUST = hex('#a8702e')

const shade = (c: Pixel, t = 0.28): Pixel => mix(c, NIGHT, t)

/** A spoked wheel: `n` spokes across, the tyre `th` thick, a hub. */
function wheel(art: Art, c: Vec, r: number, spokes: Pixel, n = 6, th = 2, a0 = 0.3): void {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI + a0
    art.line(c[0] - Math.cos(a) * (r - 2), c[1] - Math.sin(a) * (r - 2), c[0] + Math.cos(a) * (r - 2), c[1] + Math.sin(a) * (r - 2), spokes, 1)
  }
  art.ring(c[0], c[1], r, TYRE, th)
  art.rect(c[0] - 1, c[1] - 1, 2, 2, HUB)
}

/** Points round an arc of a circle, from angle `a0` to `a1`. */
function arc(c: Vec, r: number, a0: number, a1: number, n = 10): Vec[] {
  const out: Vec[] = []
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n
    out.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r])
  }
  return out
}

function path(art: Art, pts: readonly Vec[], c: Pixel, th = 2): void {
  for (let i = 1; i < pts.length; i++) art.line(pts[i - 1]![0], pts[i - 1]![1], pts[i]![0], pts[i]![1], c, th)
}

/** A crank and its pedal, parked level. */
function crank(art: Art, bb: Vec, r = 4): void {
  art.ring(bb[0], bb[1], 2.5, STEEL)
  art.line(bb[0], bb[1], bb[0] + r, bb[1], STEEL, 1)
  art.rect(bb[0] + r - 1, bb[1], 3, 1, TAPE)
}

type Draw = (art: Art, b: BikeLook, g: number, pet: PetLook) => void

const BIKES: Partial<Record<BikeLook['frame'], Draw>> = {
  penny(art, b, g) {
    const frame = hex(b.colour)
    const shine = hex(b.trim)
    const big: Vec = [38, g - 24]
    wheel(art, big, 24, hex(b.spokes ?? '#c9ccd1'), 12, 2, 0.1)
    wheel(art, [80, g - 6], 6, hex(b.spokes ?? '#c9ccd1'), 3, 2)
    const head: Vec = [40, g - 50]
    const bone: Vec[] = [head, [48, g - 52], [57, g - 49], [65, g - 40], [72, g - 28], [77, g - 16], [80, g - 6]]
    path(art, bone, frame, 3)
    path(art, bone.slice(0, 5), shine, 1)
    art.line(big[0], big[1], head[0], head[1], frame, 3)
    art.line(big[0] + 1, big[1], head[0] + 1, head[1], shine, 1)
    // the saddle on the backbone, the moustache bars, the step and the pedals on the hub
    art.rect(45, g - 55, 8, 2, LEATHER)
    path(art, [head, [35, g - 52], [33, g - 49]], TAPE, 2)
    art.rect(69, g - 33, 4, 1, STEEL)
    crank(art, big, 5)
    art.outline(NIGHT)
  },
  tandem(art, b, g) {
    const frame = hex(b.colour)
    const F: Vec = [13, g - 12]
    const R: Vec = [80, g - 12]
    for (const w of [F, R]) wheel(art, w, 12, hex(b.spokes ?? '#8a94a8'))
    const BB: Vec = [36, g - 11]
    const BB2: Vec = [62, g - 11]
    const T: Vec = [40, g - 27]
    const T2: Vec = [66, g - 27]
    const H1: Vec = [18, g - 28]
    const H2: Vec = [16, g - 21]
    const L = (a: Vec, z: Vec, c = frame, t = 2) => art.line(a[0], a[1], z[0], z[1], c, t)
    L(R, BB2, shade(frame, 0.15))
    L(R, T2, shade(frame, 0.15))
    L(BB2, T2)
    L(T2, T)
    L(T, BB)
    L(BB2, BB)
    L(T2, BB, frame, 1)
    L(T, H1)
    L(BB, H2)
    L(H1, H2)
    L(H2, F)
    // the timing chain, the saddles, the captain's drops and the stoker's bars off the captain's post
    L([BB2[0], BB2[1] - 2], [BB[0], BB[1] - 2], TAPE, 1)
    for (const t of [T, T2]) {
      art.line(t[0], t[1], t[0] - 1, g - 29, STEEL, 1)
      art.rect(t[0] - 5, g - 31, 9, 2, SADDLE)
    }
    L([40, g - 29], [45, g - 30], TAPE, 2)
    const stem: Vec = [H1[0] - 3, H1[1] - 2]
    L(H1, stem, TAPE, 2)
    L(stem, [stem[0] - 3, stem[1]], TAPE, 2)
    L([stem[0] - 3, stem[1]], [stem[0] - 4, stem[1] + 3], TAPE, 2)
    crank(art, BB)
    crank(art, BB2)
    art.outline(NIGHT)
  },
  bmx(art, b, g) {
    const frame = hex(b.colour)
    const trim = hex(b.trim)
    const F: Vec = [33, g - 9]
    const R: Vec = [66, g - 9]
    for (const w of [F, R]) wheel(art, w, 9, hex(b.spokes ?? '#c9ccd1'), 5)
    const BB: Vec = [52, g - 11]
    const T: Vec = [60, g - 22]
    const H1: Vec = [38, g - 24]
    const H2: Vec = [37, g - 17]
    const L = (a: Vec, z: Vec, c = frame, t = 2) => art.line(a[0], a[1], z[0], z[1], c, t)
    L(R, BB, shade(frame, 0.15))
    L(R, T, shade(frame, 0.15))
    L(BB, T, frame, 3)
    L(T, H1, frame, 3)
    L(BB, H2, frame, 3)
    L(H1, H2)
    L(H2, F)
    // pegs on the axles, a low saddle, tall riser bars with a crossbar and a pad
    for (const w of [F, R]) art.rect(w[0] - 2, w[1] - 1, 5, 3, STEEL)
    art.line(T[0], T[1], T[0] + 1, g - 25, STEEL, 1)
    art.rect(T[0] - 3, g - 27, 8, 2, SADDLE)
    L(H1, [40, g - 36], TAPE, 2)
    L([40, g - 36], [44, g - 37], TAPE, 2)
    L([37, g - 31], [42, g - 31], TAPE, 1)
    art.rect(37, g - 30, 4, 3, trim)
    crank(art, BB)
    art.outline(NIGHT)
  },
  cruiser(art, b, g, pet) {
    const frame = hex(b.colour)
    const cream = hex(b.trim)
    const F: Vec = [24, g - 12]
    const R: Vec = [68, g - 12]
    for (const w of [F, R]) {
      wheel(art, w, 12, hex(b.spokes ?? '#8a94a8'), 6, 3)
      art.ring(w[0], w[1], 9, cream, 1)
      path(art, arc(w, 14, Math.PI * 1.05, Math.PI * 1.95), cream, 2)
    }
    const BB: Vec = [48, g - 11]
    const T: Vec = [58, g - 27]
    const H1: Vec = [30, g - 31]
    const H2: Vec = [28, g - 24]
    const L = (a: Vec, z: Vec, c = frame, t = 2) => art.line(a[0], a[1], z[0], z[1], c, t)
    L(R, BB, shade(frame, 0.15))
    L(R, T, shade(frame, 0.15))
    L(BB, T)
    L(H1, H2)
    L(H2, F)
    path(art, [H1, [38, g - 27], [45, g - 21], [54, g - 17], [62, g - 15], R], frame, 3)
    path(art, [H2, [36, g - 17], [42, g - 13], BB], frame, 3)
    // the sprung saddle, the swept-back bars, the basket on the front with its baguette when no pet rides in it
    art.line(T[0], T[1], T[0] + 1, g - 30, STEEL, 1)
    art.rect(T[0] - 5, g - 33, 11, 3, LEATHER)
    art.dot(T[0] - 3, g - 30, STEEL)
    art.dot(T[0] + 3, g - 30, STEEL)
    L(H1, [30, g - 40], TAPE, 2)
    path(art, [[30, g - 40], [35, g - 41], [40, g - 39]], TAPE, 2)
    if (carriesBaguette({ bike: b, pet })) {
      art.line(18, g - 34, 26, g - 50, BREAD, 3)
      art.dot(21, g - 40, CRUST)
      art.dot(23, g - 44, CRUST)
    }
    art.poly(
      [
        [13, g - 38],
        [29, g - 38],
        [28, g - 28],
        [14, g - 28],
      ],
      WICKER,
    )
    for (let x = 15; x <= 27; x += 3) art.line(x, g - 37, x, g - 29, WICKER_D, 1)
    art.line(13, g - 38, 29, g - 38, WICKER_D, 1)
    crank(art, BB)
    art.outline(NIGHT)
  },
  recumbent(art, b, g) {
    const frame = hex(b.colour)
    const R: Vec = [60, g - 12]
    const F: Vec = [16, g - 8]
    wheel(art, R, 12, hex(b.spokes ?? '#8a94a8'))
    wheel(art, F, 8, hex(b.spokes ?? '#8a94a8'), 5)
    const BB: Vec = [2, g - 25]
    const L = (a: Vec, z: Vec, c = frame, t = 2) => art.line(a[0], a[1], z[0], z[1], c, t)
    // the flag on its pole behind the seat, hanging still with the bike parked, clear of the rider's head
    L([58, g - 30], [60, g - 82], STEEL, 1)
    art.poly(
      [
        [59, g - 82],
        [59, g - 70],
        [53, g - 74],
      ],
      hex(b.trim),
    )
    L(R, [46, g - 15], frame, 3)
    L([46, g - 15], BB, frame, 3)
    L([18, g - 20], F, frame, 2)
    L(R, [54, g - 32], frame, 1)
    // the mesh seat laid back
    const mesh = hex('#2a2f3c')
    L([40, g - 17], [50, g - 17], mesh, 4)
    L([50, g - 17], [58, g - 38], mesh, 4)
    for (const t of [0.25, 0.5, 0.75]) art.dot(50 + 8 * t, g - 17 - 21 * t, hex('#5b616b'))
    L([28, g - 20], [34, g - 30], TAPE, 1)
    L([32, g - 30], [36, g - 30], TAPE, 2)
    crank(art, BB)
    art.outline(NIGHT)
  },
  unicycle(art, b, g) {
    const frame = hex(b.colour)
    const hub: Vec = [56, g - 10]
    wheel(art, hub, 10, hex(b.spokes ?? '#8a94a8'), 5)
    // the fork's legs to the crown, the post, the saddle the hand holds it by
    art.line(hub[0] - 2, hub[1], hub[0] - 2, g - 23, frame, 2)
    art.line(hub[0] + 2, hub[1], hub[0] + 2, g - 23, frame, 2)
    art.rect(hub[0] - 3, g - 24, 7, 2, frame)
    art.line(hub[0], g - 24, hub[0], g - 29, STEEL, 2)
    art.rect(hub[0] - 5, g - 32, 11, 3, SADDLE)
    crank(art, hub, 4)
    art.outline(NIGHT)
  },
  cart(art, b, g) {
    const wire = hex(b.colour)
    const far = shade(wire, 0.3)
    const castor = hex(b.spokes ?? '#1b1d22')
    // the basket, wider at the top, its wires; the base, the castors, the red handle at the back by the rider's hand
    const top: [Vec, Vec] = [
      [18, g - 40],
      [66, g - 42],
    ]
    const bot: [Vec, Vec] = [
      [24, g - 18],
      [62, g - 18],
    ]
    for (let i = 0; i <= 12; i++) {
      const s = i / 12
      art.line(top[0][0] + (top[1][0] - top[0][0]) * s, top[0][1] + (top[1][1] - top[0][1]) * s, bot[0][0] + (bot[1][0] - bot[0][0]) * s, g - 18, i % 4 === 0 ? wire : far, 1)
    }
    for (const s of [0, 0.5, 1]) art.line(top[0][0] + (bot[0][0] - top[0][0]) * s, top[0][1] + (bot[0][1] - top[0][1]) * s, top[1][0] + (bot[1][0] - top[1][0]) * s, top[1][1] + (bot[1][1] - top[1][1]) * s, wire, s === 0 ? 2 : 1)
    art.line(22, g - 9, 66, g - 9, wire, 2)
    art.line(24, g - 18, 24, g - 9, wire, 1)
    art.line(62, g - 18, 62, g - 9, wire, 1)
    for (const x of [26, 62]) {
      art.line(x, g - 9, x, g - 4, far, 1)
      art.ellipse(x, g - 3, 3, 3, castor)
      art.rect(x, g - 4, 1, 1, HUB)
    }
    art.line(66, g - 42, 72, g - 47, wire, 2)
    art.rect(70, g - 49, 6, 3, hex(b.trim))
    // the bodged crank bolted on the front, and its chain down to the front castor
    const bb: Vec = [12, g - 24]
    art.line(18, g - 28, bb[0], bb[1], STEEL, 2)
    art.line(bb[0], bb[1], 26, g - 3, TAPE, 1)
    crank(art, bb, 4)
    art.outline(NIGHT)
  },
  bigwheel(art, b, g) {
    const red = hex(b.colour)
    const yellow = hex(b.trim)
    const blue = hex(b.spokes ?? '#2456c9')
    const F: Vec = [32, g - 15]
    // the big front wheel: black tyre, blue wheel with three moulded spokes, a yellow hubcap and the pedals on its hub
    art.ellipse(F[0], F[1], 12, 12, blue)
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4
      art.line(F[0], F[1], F[0] + Math.cos(a) * 11, F[1] + Math.sin(a) * 11, shade(blue, 0.35), 2)
    }
    art.ring(F[0], F[1], 15, TYRE, 4)
    art.ellipse(F[0], F[1], 3, 3, yellow)
    // the low plastic body back to the little wheels, the bucket seat, the bars
    art.poly(
      [
        [38, g - 26],
        [42, g - 22],
        [60, g - 12],
        [80, g - 8],
        [80, g - 13],
        [58, g - 19],
      ],
      red,
    )
    art.line(F[0], F[1], 38, g - 33, red, 3)
    art.poly(
      [
        [56, g - 16],
        [70, g - 16],
        [70, g - 11],
        [56, g - 11],
      ],
      yellow,
    )
    art.poly(
      [
        [68, g - 14],
        [72, g - 14],
        [72, g - 32],
        [69, g - 30],
      ],
      yellow,
    )
    art.line(38, g - 33, 44, g - 37, red, 3)
    art.line(44, g - 37, 49, g - 36, blue, 3)
    art.ellipse(78, g - 5, 5, 5, TYRE)
    art.ellipse(78, g - 5, 2, 2, yellow)
    crank(art, F, 5)
    art.outline(NIGHT)
  },
}

/** A shop bike beside the avatar, or null for a bike drawn as a road bike (the wardrobe's own, and the gold-plated one). */
export function drawShopBike(b: BikeLook, g: number, w: number, h: number, pet: PetLook): Art | null {
  const draw = BIKES[b.frame]
  if (!draw) return null
  const art = new Art(w, h)
  draw(art, b, g, pet)
  return art
}

/** The gold-plated bike's shine, over the road bike it's drawn as: two glints on the top tube and the down tube. */
export function goldShine(art: Art, b: BikeLook, g: number): void {
  if (b.frame !== 'gold') return
  const glint = hex('#fff6cf')
  for (const [x, y] of [
    [48, g - 27],
    [45, g - 16],
  ] as const) {
    art.dot(x, y, hex('#ffffff'))
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const)
      art.dot(x + dx, y + dy, glint)
  }
}
