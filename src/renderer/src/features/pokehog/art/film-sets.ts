// The night's sets, side on, in the stills' style: the barn as the riders have it (the forge, the post, the block, the
// hooks, the tub, the door), the post seen from the hooks (a reverse angle on Loin), the yard and the field out to the
// river at dawn, the river at the bend close to, the lane at night, and the door from the post (Loin's eyes). Each is
// drawn once at a zoom into a picture of its own and kept; what moves (the fire, the lanterns, the water) is drawn over
// it each frame.

import { bike, withGrid } from '../../world-art/cast'
import { canvas, FIRE, IRON, WOOD } from './stills'
import { type Cam, NIGHT, sdith, trim, U0, used, View, zStep, type G } from './film-kit'

export type SetId = 'barn' | 'post' | 'yard' | 'river' | 'lane' | 'pov'

/** The barn, side on: where everything stands along it (world x; the ground at 0, the tie beam above). */
export const B = {
  w: 1060, beam: -150, forge: 64, bench: 140, hay: 214, ladder: 268, post: 330, stool: 414, block: 496,
  hooks: [592, 652, 712] as const, hookY: -132, tub: 834, tubW: 84, rack: 904, door: 948, doorW: 66, lamps: [{ x: 196, y: -112 }, { x: 372, y: -116 }, { x: 534, y: -116 }, { x: 690, y: -116 }, { x: 880, y: -112 }],
} as const

/** The yard and out to the river, side on. */
export const Y = { w: 1500, door: 90, doorW: 58, bike: 214, plough: 720, gate: 900, bank: 1220, water: 1280 } as const

/** The river at the bend, close to: the water's surface at 0 from `edge` on, the bank before it. */
export const R = { w: 760, edge: 140 } as const

/** The lane: the yard gate at the left, the bend at `bend`. */
export const L = { w: 1100, gate: 80, bend: 820 } as const

interface SetDef {
  /** World x from 0 to w, y from top to bottom. */
  w: number
  top: number
  bottom: number
  paint: (v: View) => void
}

function planks(v: View, x0: number, x1: number, y0: number, y1: number): void {
  v.rect(x0, y0, x1 - x0, y1 - y0, WOOD.base)
  for (let x = x0; x < x1; x += 12) {
    v.rect(x, y0, 1, y1 - y0, WOOD.seam)
    v.dith(x + 1, y0, 4, y1 - y0, '#7a4a2c', 0.25)
    v.dith(x + 8, y0, 3, y1 - y0, WOOD.seam, 0.15)
  }
  for (let x = x0 + 30; x < x1; x += 87) v.oval(x, y0 + ((x * 7) % (y1 - y0)), 2, 1.5, WOOD.seam)
}

function floorOf(v: View, x0: number, x1: number, col = '#4a3a26'): void {
  v.rect(x0, 0, x1 - x0, 140, col)
  v.dith(x0, 0, x1 - x0, 140, '#7a6a3e', 0.22)
  v.dith(x0, 6, x1 - x0, 140, '#3e3222', 0.2)
  v.rect(x0, 0, x1 - x0, 2, WOOD.deep)
  // straw about
  for (let x = x0 + 5; x < x1; x += 23) v.line(x, 6 + ((x * 3) % 20), x + 5, 4 + ((x * 5) % 22), '#a08a4a', 1)
}

/** A post or an upright, from the beam to the floor. */
export function upright(v: View, x: number, top: number, w = 16, pale = false): void {
  v.rect(x - w / 2 - 2, top, w + 4, -top, '#120a06')
  v.rect(x - w / 2, top, w, -top, pale ? '#94683e' : '#5a3a20')
  v.rect(x - w / 2, top, 3, -top, pale ? '#b88a56' : '#7a5030')
  v.rect(x + w / 2 - 3, top, 3, -top, pale ? '#5a3a20' : '#3a2414')
  v.dith(x - 4, top, 8, -top, pale ? '#7a5230' : '#4a2e18', 0.18)
  // its grain, so it reads as a squared post and not a stripe of wall
  for (let y = top + 9; y < -6; y += 17) v.rect(x - w / 2 + 4, y, w - 8, 1, pale ? '#7a5230' : '#3a2414')
}

/** A hook on its chain from the beam down to `y`. */
export function chain(v: View, x: number, y: number): void {
  for (let yy = B.beam + 12; yy < y - 8; yy += 3) { v.rect(x, yy, 2, 2, '#8a909c'); v.rect(x, yy + 2, 2, 1, IRON.dark) }
  v.rect(x, y - 9, 2, 10, IRON.light)
  v.rect(x - 5, y, 8, 2, IRON.light)
  v.rect(x - 5, y - 4, 2, 5, IRON.light)
  v.rect(x + 1, y - 9, 1, 10, IRON.dark)
}

/** A half barrel on the floor under a hook. */
export function basin(v: View, cx: number, w = 40, h = 20): void {
  v.rect(cx - w / 2, -h, w, h, '#5a3a20')
  for (let k = 3; k < w; k += 7) v.rect(cx - w / 2 + k, -h, 1, h, '#3a2414')
  v.rect(cx - w / 2, -h + 4, w, 2, IRON.dark)
  v.rect(cx - w / 2, -6, w, 2, IRON.dark)
  v.oval(cx, -h, w / 2, 3.5, WOOD.deep)
}

/** The tub on its bricks over the fire pit (drawn in the set; the fire and the water over it, live). */
export function tubAt(v: View, x: number, w: number, over = false): void {
  const h = 46, y = -h - 14
  if (!over) {
    v.rect(x - 6, -14, w + 12, 14, '#6a3a2a')
    for (let k = 0; k < w + 12; k += 10) v.rect(x - 6 + k, -14, 1, 14, '#3a2018')
    v.rect(x - 6, -8, w + 12, 1, '#3a2018')
    v.rect(x + 10, -12, w - 20, 10, '#1a0806')
  }
  v.rect(x, y, w, h, '#6a4a2a')
  for (let k = 0; k < w; k += 7) { v.rect(x + k, y, 1, h, '#4a3018'); v.rect(x + k + 1, y, 1, h, '#7a5a34') }
  for (const yy of [y + 6, y + h - 10]) { v.rect(x - 1, yy, w + 2, 3, IRON.dark); v.rect(x - 1, yy, w + 2, 1, IRON.mid) }
  v.rect(x + w - 8, y, 8, h, '#4a3018')
  v.oval(x + w / 2, y, w / 2, 5, WOOD.dark)
  v.oval(x + w / 2, y + 1, w / 2 - 4, 3.4, '#2a3438')
}

/** The knives' rack on the wall: `missing` of the five gone. */
export function rackAt(v: View, x: number, y: number, missing: number): void {
  v.rect(x, y, 42, 8, WOOD.seam)
  v.rect(x, y, 42, 1, '#7a4a2c')
  for (let i = 0; i < 5; i++) {
    const hx = x + 4 + i * 8
    v.rect(hx, y + 8, 3, 8, WOOD.dark)
    if (i >= 5 - missing) continue
    v.rect(hx, y + 16, 3, 24, '#b8bec8')
    v.rect(hx, y + 16, 1, 24, '#f4f8ff')
    v.tri([[hx, y + 40], [hx + 3, y + 40], [hx, y + 45]], '#b8bec8')
  }
}

/** A lantern hung from the beam, lit. */
export function lanternAt(v: View, x: number, y: number): void {
  v.rect(x, B.beam + 12, 1, y - B.beam - 12, IRON.dark)
  v.tri([[x - 5, y + 3], [x + 6, y + 3], [x + 0.5, y - 1]], '#2a2a30')
  v.rect(x - 4, y + 3, 9, 12, '#2a2a30')
  v.rect(x - 3, y + 5, 7, 8, FIRE.yellow)
  v.rect(x - 1, y + 6, 3, 6, FIRE.white)
  v.rect(x - 4, y + 15, 9, 2, '#2a2a30')
}

function forgeAt(v: View, x: number): void {
  // a brick hearth against the wall, a hood over it, the coals in its bed, the irons in them
  v.rect(x - 30, -40, 60, 40, '#6a3a2a')
  for (let yy = -40; yy < 0; yy += 6) for (let xx = x - 30 + ((yy / 6) % 2 ? 0 : 5); xx < x + 30; xx += 10) v.rect(xx, yy, 1, 6, '#3a2018')
  for (let yy = -40; yy < 0; yy += 6) v.rect(x - 30, yy, 60, 1, '#3a2018')
  v.rect(x - 26, -46, 52, 6, '#4a2a1e')
  v.tri([[x - 22, -120], [x + 22, -120], [x + 30, -64], [x - 30, -64]], '#2a1e18')
  v.rect(x - 8, -200, 16, 80, '#2a1e18')
  v.rect(x - 24, -48, 48, 4, '#1a0806')
  // the irons' handles out of the bed
  for (const [dx, a] of [[-6, -0.5], [6, -0.3], [14, -0.7]] as const) v.line(x + dx, -48, x + dx + Math.sin(a) * 26, -48 - Math.cos(a) * 26, IRON.dark, 2)
  // the bellows
  v.tri([[x + 32, -30], [x + 58, -38], [x + 58, -22]], '#5a3a20')
}

function benchAt(v: View, x: number): void {
  v.rect(x - 30, -28, 60, 5, WOOD.light)
  v.rect(x - 30, -23, 60, 2, WOOD.dark)
  for (const dx of [-26, 22]) v.rect(x + dx, -23, 4, 23, WOOD.dark)
  // tools on it, the vice
  v.rect(x - 20, -34, 10, 6, IRON.mid)
  v.rect(x + 4, -31, 16, 3, IRON.light)
  v.rect(x + 8, -33, 6, 2, '#a08060')
}

function hayAt(v: View, x: number): void {
  for (const [dx, dy, w] of [[-30, -22, 34], [4, -22, 34], [-14, -44, 34]] as const) {
    v.rect(x + dx, dy, w, 22, '#a08a3a')
    v.dith(x + dx, dy, w, 22, '#c8aa4a', 0.3)
    v.rect(x + dx, dy + 7, w, 1, '#6a5a20')
    v.rect(x + dx, dy + 15, w, 1, '#6a5a20')
    v.rect(x + dx, dy, w, 1, '#d8c060')
  }
}

function ladderAt(v: View, x: number): void {
  for (const dx of [-8, 8]) v.rect(x + dx, B.beam, 3, -B.beam, WOOD.dark)
  for (let y = B.beam + 10; y < 0; y += 14) v.rect(x - 8, y, 19, 2, WOOD.light)
}

function blockAt(v: View, cx: number, rx = 18, h = 30): void {
  v.rect(cx - rx, -h, rx * 2, h, '#6a4a2a')
  for (let k = -rx + 3; k < rx; k += 6) v.rect(cx + k, -h, 1, h, '#4a3018')
  v.rect(cx + rx - 6, -h, 6, h, '#4a3018')
  v.oval(cx, -h, rx, rx / 3.5, '#a08060')
  v.oval(cx, -h, rx * 0.6, rx / 6, '#8a6a48')
}

function nightOut(v: View, x: number, y: number, w: number, h: number): void {
  v.rect(x, y, w, h, '#141c34')
  v.dith(x, y + h * 0.4, w, h * 0.3, '#1c2644', 0.5)
  v.rect(x, -14, w, y + h + 14, '#18221e')
  v.dith(x, -14, w, 3, '#24302a', 0.5)
  v.rect(x, -34, w, 20, '#0e1612')
  for (const [sx, sy] of [[0.2, 0.1], [0.7, 0.18], [0.45, 0.3], [0.85, 0.06]] as const) v.rect(x + w * sx, y + h * sy, 1, 1, '#8a9ab8')
}

function barn(v: View): void {
  planks(v, 0, B.w, -260, 0)
  // the dark up under the roof, its braces, the tie beam
  v.rect(0, -260, B.w, 110, '#2e1a0e')
  for (let x = -40; x < B.w; x += 96) v.line(x, B.beam, x + 60, -260, WOOD.dark, 4)
  v.rect(0, B.beam, B.w, 12, WOOD.seam)
  v.rect(0, B.beam, B.w, 2, '#7a4a2c')
  v.rect(0, B.beam + 11, B.w, 1, WOOD.deep)
  for (const x of [8, B.w - 8]) upright(v, x, B.beam + 12, 14)
  // the door out to the yard, open on the night
  const d = B.door
  v.rect(d - 6, -110, B.doorW + 12, 110, WOOD.deep)
  v.rect(d - 6, -110, B.doorW + 12, 2, '#7a4a2c')
  nightOut(v, d, -104, B.doorW, 104)
  forgeAt(v, B.forge)
  benchAt(v, B.bench)
  hayAt(v, B.hay)
  ladderAt(v, B.ladder)
  upright(v, B.post, B.beam + 12, 22, true)
  for (const h of B.hooks) basin(v, h)
  blockAt(v, B.block)
  rackAt(v, B.rack, -96, 0)
  floorOf(v, 0, B.w)
}

function post(v: View): void {
  // from the hooks back toward the post: the forge's end of the barn behind it, the hay and the ladder
  planks(v, -300, 300, -260, 0)
  v.rect(-300, -260, 600, 110, '#2e1a0e')
  for (let x = -330; x < 300; x += 96) v.line(x, B.beam, x + 60, -260, WOOD.dark, 4)
  v.rect(-300, B.beam, 600, 12, WOOD.seam)
  v.rect(-300, B.beam, 600, 2, '#7a4a2c')
  // the forge on the left, as it is in the barn's own shots, so the reverse never swaps it over
  forgeAt(v, -170)
  benchAt(v, -250)
  hayAt(v, 150)
  ladderAt(v, 228)
  floorOf(v, -300, 300)
  upright(v, 0, B.beam + 12, 26, true)
}

function yard(v: View): void {
  // the sky (drawn night; the dawn comes by the grade), the far hills, the hedge, the field, the river at the end
  v.rect(0, -260, Y.w, 260, '#141c34')
  v.dith(0, -120, Y.w, 60, '#1c2644', 0.5)
  v.dith(0, -60, Y.w, 40, '#243050', 0.45)
  for (let x = 0; x < Y.w; x += 2) v.rect(x, -40 - Math.round(Math.sin(x / 140) * 10 + Math.sin(x / 37) * 3), 2, 40, '#0e1810')
  for (const [sx, sy] of [[60, -200], [300, -180], [520, -230], [760, -190], [980, -215], [1240, -170], [1400, -220]] as const) v.rect(sx, sy, 1, 1, '#8a9ab8')
  // the hedge along the back, the gate's gap in it
  for (let x = 600; x < Y.w; x += 6) {
    if (x > Y.gate - 20 && x < Y.gate + 24) continue
    v.rect(x, -34 - ((x * 7) % 5), 7, 34, '#142414')
    v.dith(x, -30, 7, 20, '#1e3420', 0.4)
  }
  fieldGate(v)
  // the ground: the yard's beaten earth, then grass
  v.rect(0, 0, Y.w, 140, '#2a3022')
  v.dith(0, 0, Y.gate, 140, '#3a3426', 0.6)
  v.dith(0, 4, Y.w, 140, '#344030', 0.2)
  for (let x = 4; x < Y.w; x += 13) v.rect(x, 2 + ((x * 5) % 16), 1, 2, '#3e5034')
  // the river at the end, below the bank
  v.rect(Y.bank, 0, Y.w - Y.bank, 6, '#3a3426')
  v.rect(Y.water, 6, Y.w - Y.water, 134, '#2a3a4a')
  for (let x = Y.water; x < Y.w; x += 9) v.rect(x, 12 + ((x * 3) % 20), 5, 1, '#4a5a6a')
  // the barn's end wall at the left, its door
  planks(v, 0, 170, -170, 0)
  // its corner at the left, where the yard map has the tub against it in the morning
  upright(v, 4, -170, 8)
  v.tri([[0, -170], [170, -170], [85, -230]], '#3a2214')
  v.rect(Y.door - 4, -96, Y.doorW + 8, 96, WOOD.deep)
  v.rect(Y.door, -92, Y.doorW, 92, '#1a0e08')
  v.dith(Y.door, -92, Y.doorW, 92, '#3a2214', 0.2)
}

/** The field gate in the hedge, stood open back against it: its posts, and its bars seen end on, so the gap never
 * reads as a hole in the hedge (film round 4). `k` lightens the wood toward the morning. */
export function fieldGate(v: View, k = 0): void {
  const wood = k > 0.3 ? WOOD.base : WOOD.dark
  v.rect(Y.gate - 22, -32, 4, 32, wood)
  v.rect(Y.gate + 24, -32, 4, 32, wood)
  // swung in toward the field: five bars foreshortened and a brace, from the far post
  for (let i = 0; i < 5; i++) v.line(Y.gate + 27, -28 + i * 6, Y.gate + 46, -24 + i * 5, wood, 1)
  v.line(Y.gate + 27, -4, Y.gate + 46, -24, wood, 1)
  v.rect(Y.gate + 45, -26, 2, 26, wood)
}

function river(v: View): void {
  v.rect(0, -260, R.w, 260, '#141c34')
  v.dith(0, -100, R.w, 50, '#1c2644', 0.5)
  // the far bank: willows, reeds, the field's edge
  for (let x = 0; x < R.w; x += 2) v.rect(x, -54 - Math.round(Math.sin(x / 60) * 8 + Math.sin(x / 17) * 3), 2, 54, '#0e1810')
  for (const tx of [180, 470, 690]) { v.oval(tx, -96, 40, 30, '#0c160e'); v.rect(tx - 3, -70, 6, 30, '#1a140c') }
  for (let x = 0; x < R.w; x += 5) v.line(x, -10, x + ((x * 7) % 5) - 2, -24 - ((x * 3) % 9), '#2a3a20', 1)
  v.rect(0, -10, R.w, 10, '#1e2a1a')
  // the water: its far reach, then the near, deep
  v.rect(R.edge, 0, R.w - R.edge, 140, '#2a3a4a')
  v.dith(R.edge, 0, R.w - R.edge, 30, '#3a4a5c', 0.35)
  v.dith(R.edge, 40, R.w - R.edge, 100, '#1e2a38', 0.5)
  // the near bank at the left, sloping down into it
  v.tri([[0, -4], [R.edge - 10, 0], [R.edge + 20, 140], [0, 140]], '#2a3022')
  v.dith(0, 0, R.edge, 140, '#3a3426', 0.4)
}

function lane(v: View): void {
  // a moonlit night, never black: the hedges stand dark against it
  for (let y = -260; y < 0; y += 2) { const k = (y + 260) / 260; v.rect(0, y, L.w, 2, `rgb(${Math.round(14 + k * 14)},${Math.round(20 + k * 18)},${Math.round(40 + k * 26)})`) }
  for (const [sx, sy] of [[90, -200], [340, -150], [600, -220], [880, -170], [1040, -210]] as const) v.rect(sx, sy, 1, 1, '#5a6a88')
  // the hedges behind the lane, high and black, the gate into the yard at the left
  for (let x = 0; x < L.w; x += 6) {
    if (x > L.gate - 14 && x < L.gate + 20) continue
    v.rect(x, -52 - ((x * 7) % 7), 7, 52, '#081008')
    v.dith(x, -46, 7, 30, '#0e1a0e', 0.4)
  }
  v.rect(L.gate - 16, -34, 3, 34, WOOD.dark)
  v.rect(L.gate + 20, -34, 3, 34, WOOD.dark)
  // (film round 10: things along it to ride past, so a ride along it reads as speed) trees standing up out of the
  // hedge against the sky, gaps in it with the moonlit field through them, the hedge's top ragged and lit a little
  for (const tx of [250, 470, 700]) {
    v.rect(tx - 2, -86, 5, 40, '#060a06')
    v.oval(tx, -96, 30, 24, '#081008')
    v.oval(tx - 16, -84, 18, 14, '#081008')
    v.oval(tx + 15, -86, 18, 14, '#081008')
    v.dith(tx - 26, -118, 50, 14, '#1c2e22', 0.35)
  }
  for (let x = 140; x < L.bend - 40; x += 97) {
    const w = 10 + ((x * 13) % 9)
    v.rect(x, -40, w, 26, '#1a2234')
    v.dith(x, -40, w, 10, '#2a3450', 0.4)
    v.rect(x, -18, w, 4, '#202a20')
  }
  for (let x = 0; x < L.w; x += 9) v.rect(x + ((x * 5) % 4), -55 - ((x * 7) % 9), 2, 2, '#16261a')
  // the lane, pale between the verges, going off round the bend where the hedge closes over it
  v.rect(0, 0, L.w, 140, '#141c16')
  v.rect(0, 2, L.w, 18, '#3a3a3e')
  v.dith(0, 2, L.w, 18, '#4a4a50', 0.3)
  // the cart ruts along it, the grass up its middle, stones; tufts along the verge, and fence posts on the far side
  v.rect(0, 7, L.w, 1, '#26262a')
  v.rect(0, 15, L.w, 1, '#26262a')
  for (let x = 4; x < L.w; x += 11) v.rect(x + ((x * 3) % 5), 10 + ((x * 7) % 3), 3, 1, '#2a3a2a')
  for (let x = 20; x < L.w; x += 37) v.rect(x, 4 + ((x * 11) % 13), 2, 1, '#6a6a70')
  for (let x = 2; x < L.w; x += 7) v.rect(x, -1 - ((x * 5) % 3), 2, 2 + ((x * 5) % 3), '#1e2e1e')
  for (let x = 120; x < L.bend - 10; x += 58) {
    v.rect(x - 1, -24, 4, 24, '#0a0806')
    v.rect(x, -24, 2, 23, WOOD.dark)
    v.rect(x, -24, 1, 2, '#6a7488')
  }
  v.rect(120, -18, L.bend - 130, 1, '#2a2018')
  // a milestone at the verge
  v.rect(560, -12, 8, 12, '#4a4e58')
  v.rect(560, -12, 8, 2, '#6a7080')
  v.rect(561, -8, 6, 1, '#2a2e36')
  // the hedge closing over the lane at the bend: a mass of leaves, lit a little at its edges, the lane going into it
  v.oval(L.bend + 60, -40, 110, 52, '#0c180c')
  // (film round 11: its lit leaves kept inside the dome, a row at a time, never a square patch over its round top)
  dithInOval(v, L.bend + 66, -66, 88, 24, '#1a2c1a', 0.35, L.bend + 60, -40, 110, 52)
  v.oval(L.bend + 70, -4, 40, 16, '#020402')
}

/** An oval of dither (cx, cy, rx, ry) cut to another oval it lies in (ox, oy, orx, ory), in world pixels, screen row by
 * screen row: rounded all round, never a box's edge. */
function dithInOval(v: View, cx: number, cy: number, rx: number, ry: number, col: string, lvl: number, ox: number, oy: number, orx: number, ory: number): void {
  const span = (Y: number, x: number, y: number, a: number, b: number): [number, number] | null => {
    const sx = v.X(x), sy = v.Y(y), sa = a * v.cam.z, sb = b * v.cam.z
    const dy = (Y + 0.5 - sy) / sb
    if (dy * dy >= 1) return null
    const half = sa * Math.sqrt(1 - dy * dy)
    return [Math.ceil(sx - half - 0.5), Math.floor(sx + half - 0.5) + 1]
  }
  for (let Y = Math.floor(v.Y(cy - ry)); Y <= Math.ceil(v.Y(cy + ry)); Y++) {
    const p = span(Y, cx, cy, rx, ry), q = span(Y, ox, oy, orx, ory)
    if (!p || !q) continue
    const a = Math.max(p[0], q[0]), b = Math.min(p[1], q[1])
    if (b > a) sdith(v.g, a, Y, b - a, 1, col, lvl)
  }
}

function pov(v: View): void {
  // from the post, down the barn to the door and through it: the dark of the barn round the door, the yard, the field,
  // the river far off at the bend
  v.rect(-300, -260, 600, 400, '#0e0a08')
  v.dith(-300, -260, 600, 400, '#1a120c', 0.3)
  // the door, and what's out of it
  v.rect(-70, -140, 140, 140, '#2a1a10')
  // (film round 6: night out there, as the crate's shot of the door has it, not the grey)
  v.rect(-62, -132, 124, 132, '#141c34')
  v.dith(-62, -132, 124, 50, '#1c2644', 0.4)
  for (const [sx, sy] of [[-40, -118], [-8, -104], [22, -124], [46, -96], [-52, -90]] as const) v.rect(sx, sy, 1, 1, '#8a96b8')
  v.rect(-62, -50, 124, 50, '#101a16')
  v.rect(-62, -66, 124, 16, '#0c140e')
  v.rect(-62, -58, 124, 4, '#243450')
  v.dith(-62, -58, 124, 4, '#4a5a80', 0.3)
  floorOf(v, -300, 300, '#2a2018')
}

const SETS: Readonly<Record<SetId, SetDef>> = {
  barn: { w: B.w, top: -270, bottom: 140, paint: barn },
  post: { w: 600, top: -270, bottom: 140, paint: post },
  yard: { w: Y.w, top: -270, bottom: 140, paint: yard },
  river: { w: R.w, top: -270, bottom: 140, paint: river },
  lane: { w: L.w, top: -270, bottom: 140, paint: lane },
  pov: { w: 600, top: -270, bottom: 140, paint: pov },
}
const X0: Readonly<Record<SetId, number>> = { barn: 0, post: -300, yard: 0, river: 0, lane: 0, pov: -300 }
/** How far a set goes either way (world x): the camera never shows past its ends. */
export function spanOf(id: SetId): readonly [number, number] { return [X0[id], X0[id] + SETS[id].w] }

const cache = new Map<string, HTMLCanvasElement>()

/** A set drawn at a zoom, kept: its world x0 and top at the picture's top left. */
export function setPicture(id: SetId, z: number): HTMLCanvasElement {
  const zq = zStep(z)
  const key = `${id}|${zq}`
  const hit = used(cache, key)
  if (hit) return hit
  trim(cache, 48)
  const s = SETS[id]
  const [c, g] = canvas(Math.ceil(s.w * zq), Math.ceil((s.bottom - s.top) * zq))
  const cam: Cam = { x: X0[id] + 240 / zq, z: zq, gy: -s.top * zq }
  s.paint(new View(g, cam))
  cache.set(key, c)
  return c
}

/** The set behind everything, through the camera. */
export function drawSet(g: G, v: View, id: SetId): void {
  g.fillStyle = '#05070c'
  g.fillRect(0, 0, g.canvas.width, g.canvas.height)
  const pic = setPicture(id, v.cam.z)
  g.drawImage(pic, Math.round(v.X(X0[id])), Math.round(v.Y(SETS[id].top)))
}

/** Loin's bike, side on, with the crate (the riders' black bikes without), drawn at the camera's size. */
const bikes = new Map<string, HTMLCanvasElement>()
export function bikePic(z: number, rider: boolean, flip = false): HTMLCanvasElement {
  const key = `${zStep(z)}|${rider}|${flip}`
  const hit = bikes.get(key)
  if (hit) return hit
  // drawn on the grid at the figures' own scale, so a bike stands as tall against a rider as it does in the stills
  const u = Math.round(U0 * zStep(z) * 0.9 * 10) / 10
  const b = withGrid(u, () => (rider ? bike({ frame: '#20242c', dark: '#0c0f18', light: '#3a3f4a', crate: false }) : bike({})))
  const [c, g] = canvas(b.width, b.height)
  if (flip) { g.translate(c.width, 0); g.scale(-1, 1) }
  g.drawImage(b, 0, 0)
  bikes.set(key, c)
  return c
}

export { NIGHT }
