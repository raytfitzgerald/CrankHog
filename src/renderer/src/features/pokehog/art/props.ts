// Things on the map that aren't in the cast sheet: the badger on the lane, the graves in the top field, and the
// dressing a scene puts out (the cheese, a chair, a lantern, bunting, the sheet on the line). Drawn in code at the
// cast's sprite size (24 x 30 units, on the game's grid), outlined in Night like the rest; the tile sits in columns 4
// to 19, rows 13 to 28.

import { bike, trike, withGrid, type SpriteDir } from '../../world-art/cast'
import { S } from '../../world-art/grid'

export const PROPS = new Set(['badger', 'grave', 'grave.empty', 'post', 'cheese', 'chair', 'stool', 'lantern', 'bunting', 'startline', 'sheet', 'sheet.over', 'sheet.over.end', 'tubtipped', 'haybike', 'soot.roof', 'book', 'trike', 'trike.bits', 'bike.rider', 'bike.rider.near', 'bike.rider.down', 'bracken.lying', 'pramwheel', 'packet', 'arm.hester', 'ledgers.floor', 'ledgers.floor.2', 'ledgers.floor.3', 'ledgers.floor.pile', 'shelf.gaps.1', 'shelf.gaps.2', 'shelf.gaps.3', 'strongbox.open', 'desk.split', 'pears.gutter', 'cloth.trodden', 'stall.shut', 'stall.sheeted', 'trestle.bare', 'trestle.bare.l', 'trestle.bare.r', 'window.dark', 'hat.dropped', 'cart', 'plough', 'bike.agathe', 'bike.agathe.wheel', 'bowl', 'lamp.cup', 'bowls', 'bowls.empty', 'chair.in', 'bowls.l', 'bowls.r', 'moths', 'gate.bar', 'cap.dropped', 'stump', 'log', 'ferns', 'toadstools', 'bike.dark', 'bike.dark.down', 'tent', 'tent.big', 'banner', 'fan',
  // (Chapter 8 round 1)
  'cart.long', 'cart.long.banner', 'cookfire', 'cookfire.1', 'fan.side', 'fan.side.1', 'fan.side.2', 'table.map', 'blank', 'bike.warden', 'tent.wide', 'bike.loin.down', 'bag',
  // (Chapter 8 round 12)
  'blank.low',
  // (Chapter 9)
  'banner.gold'])

const NIGHT = '#111d36'

type Rect = (x: number, y: number, w: number, h: number, col: string) => void
type Oval = (cx: number, cy: number, rx: number, ry: number, col: string, tilt?: number) => void

/** A canvas `w` x `h` units at `u` pixels to the unit, with a box and an oval that land on its pixels. */
function canvas(w: number, h: number, u: number): [HTMLCanvasElement, CanvasRenderingContext2D, Rect, Oval] {
  const c = document.createElement('canvas')
  c.width = Math.round(w * u)
  c.height = Math.round(h * u)
  const g = c.getContext('2d')!
  const r: Rect = (x, y, bw, bh, col) => {
    g.fillStyle = col
    const X = Math.round(x * u), Y = Math.round(y * u)
    g.fillRect(X, Y, Math.max(1, Math.round((x + bw) * u) - X), Math.max(1, Math.round((y + bh) * u) - Y))
  }
  // an oval pixel by pixel (a pixel is in when its middle is), turned by `tilt`
  const o: Oval = (cx, cy, rx, ry, col, tilt = 0) => {
    g.fillStyle = col
    const cs = Math.cos(tilt), sn = Math.sin(tilt), R = Math.max(rx, ry) * u
    for (let Y = Math.floor(cy * u - R); Y <= Math.ceil(cy * u + R); Y++)
      for (let X = Math.floor(cx * u - R); X <= Math.ceil(cx * u + R); X++) {
        const dx = X + 0.5 - cx * u, dy = Y + 0.5 - cy * u
        const a = (dx * cs + dy * sn) / (rx * u), b = (-dx * sn + dy * cs) / (ry * u)
        if (a * a + b * b <= 1) g.fillRect(X, Y, 1, 1)
      }
  }
  return [c, g, r, o]
}

/** One pixel of Night round everything drawn, as the cast has. */
function outline(c: HTMLCanvasElement): void {
  const g = c.getContext('2d')!
  const img = g.getImageData(0, 0, c.width, c.height)
  const a = (x: number, y: number) => (x < 0 || y < 0 || x >= c.width || y >= c.height ? 0 : img.data[(y * c.width + x) * 4 + 3] ?? 0)
  g.fillStyle = NIGHT
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++)
      if (!a(x, y) && (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1))) g.fillRect(x, y, 1, 1)
}

function badger(dir: SpriteDir, frame: number, u: number): HTMLCanvasElement {
  const [c, , r] = canvas(24, 30, u)
  const step = [0, 1, 0, -1][frame % 4] ?? 0
  const fur = (x: number, y: number, w: number, h: number) => {
    // grizzled grey: a light back, dark flanks, and a scatter of silver so it reads as fur, not a box
    r(x, y, w, h, '#7a7a84'); r(x + 1, y, w - 2, 2, '#a4a4ac'); r(x, y + h - 2, w, 2, '#4a4a52')
    for (let i = 0; i < w; i += 3) r(x + i, y + 2 + (i % 2), 1, 2, '#b8b8c0')
  }
  if (dir === 1) {
    // side on, facing left: a low wedge of a body, the striped head down, short black legs
    r(6 + step, 25, 3, 3, '#1e1e24'); r(16 - step, 25, 3, 3, '#1e1e24')
    fur(5, 18, 16, 8); r(7, 17, 11, 1, '#a4a4ac'); r(20, 20, 3, 2, '#7a7a84')
    r(0, 19, 7, 6, '#f0eee8'); r(0, 21, 7, 2, '#1e1e24'); r(1, 24, 3, 1, '#1e1e24')
    r(0, 23, 1, 1, '#1e1e24'); r(3, 21, 1, 1, '#f0eee8'); r(5, 18, 2, 2, '#1e1e24')
    // a pink-grey nose at the tip, and the belly darker than the back
    r(0, 22, 1, 1, '#c89090'); r(8, 24, 10, 2, '#3a3a42')
  } else {
    // from the front or behind: the stripe down the middle of the head, ears either side
    const back = dir === 2
    r(5 + step, 25, 4, 3, '#1e1e24'); r(15 - step, 25, 4, 3, '#1e1e24')
    fur(4, 16, 16, 10)
    if (!back) {
      r(7, 14, 10, 9, '#f0eee8')
      r(8, 15, 2, 7, '#1e1e24'); r(14, 15, 2, 7, '#1e1e24')
      r(11, 21, 2, 2, '#1e1e24')
      r(6, 13, 2, 2, '#1e1e24'); r(16, 13, 2, 2, '#1e1e24')
      r(9, 18, 1, 1, '#f0eee8'); r(14, 18, 1, 1, '#f0eee8')
    } else {
      // from behind: the white stripe running back over the head, a stubby tail, the haunches darker
      r(10, 13, 4, 6, '#f0eee8'); r(6, 14, 2, 2, '#1e1e24'); r(16, 14, 2, 2, '#1e1e24')
      r(4, 22, 4, 4, '#4a4a52'); r(16, 22, 4, 4, '#4a4a52'); r(11, 25, 2, 2, '#a4a4ac')
    }
  }
  outline(c)
  return c
}

/** The scene's dressing, by id. */
function dressing(id: string, u: number): HTMLCanvasElement {
  const [c, , r, o] = canvas(24, 30, u)
  let outlined = true
  switch (id) {
    case 'cheese':
      // the cartwheel of a cheese, on its board
      r(1, 23, 22, 3, '#8a6a4a'); r(1, 23, 22, 1, '#a88a6a')
      o(12, 20, 10, 4, '#c8a040')
      r(2, 16, 20, 4, '#e8c95a')
      o(12, 16, 10, 4, '#f2dc80')
      r(8, 15, 2, 1, '#d8b84a'); r(14, 17, 2, 1, '#d8b84a')
      break
    case 'chair':
      // Tusker's kitchen chair, carried out to the yard: a slatted back no wider than he is (its top rail over his
      // shoulders), and under him a seat wider than he sits, on four legs, the back two darker
      r(6, 7, 2, 14, '#5a3a20'); r(16, 7, 2, 14, '#5a3a20')
      r(5, 7, 14, 2, '#8a5e38'); r(5, 7, 14, 1, '#a87a4a'); r(8, 11, 8, 1, '#7a5434'); r(8, 14, 8, 1, '#7a5434')
      r(8, 22, 1, 5, '#3e2814'); r(15, 22, 1, 5, '#3e2814')
      r(2, 19, 20, 3, '#9a6a40'); r(2, 19, 20, 1, '#c09060'); r(2, 21, 20, 1, '#7a5434')
      r(3, 22, 2, 6, '#5a3a20'); r(19, 22, 2, 6, '#5a3a20'); r(3, 25, 18, 1, '#5a3a20')
      break
    case 'stool':
      // Fell's stool at his desk: low, under him, no back. Its legs are behind the desk, so all that shows is the edge of
      // its seat either side of his hips, just over the desk top (higher, its seat read as an armchair's wings)
      r(4, 27, 16, 1, '#9a6a40'); r(4, 27, 16, 0.5, '#c09060')
      break
    case 'lantern':
      r(11, 4, 2, 3, '#3a3a46'); r(8, 7, 8, 2, '#3a3a46')
      r(9, 9, 6, 9, '#f2c060'); r(10, 10, 4, 7, '#ffe8a0'); r(8, 18, 8, 2, '#3a3a46')
      r(11, 20, 2, 8, '#5a3a20'); r(8, 27, 8, 1, '#5a3a20')
      break
    case 'bunting':
      outlined = false
      r(0, 6, 24, 1, '#5a3a20')
      for (let i = 0; i < 4; i++) {
        const col = ['#be222a', '#e8c95a', '#2e5a8a', '#f4efe4'][i] ?? '#be222a'
        for (let k = 0; k < 4; k++) r(i * 6 + k / 2, 7 + k, 5 - k, 1, col)
      }
      break
    case 'startline':
      outlined = false
      // chalked across the road only, from just under its top edge: a head below never has its top poking over it
      for (let j = 17; j < 29; j += 2) { r(10 + ((j / 2) % 2) * 2, j, 2, 2, '#f4efe4'); r(12 - ((j / 2) % 2) * 2, j, 2, 2, '#111d36') }
      break
    case 'sheet':
      // the sheet, washed and hung back on the line between its two posts
      r(1, 6, 2, 22, '#5a3a20'); r(21, 6, 2, 22, '#5a3a20')
      r(2, 7, 20, 1, '#8a8a92')
      r(4, 8, 16, 12, '#e8e2d2'); r(4, 8, 16, 2, '#f4efe4'); r(5, 19, 14, 1, '#c8c0b0')
      r(9, 8, 1, 2, '#9a7048'); r(15, 8, 1, 2, '#9a7048')
      break
    case 'sheet.over':
    case 'sheet.over.end': {
      // the morning after: the sheet off the line laid over them in the yard, two tiles long, their shapes under it
      // (round 23). The head end rounded on the first tile, running on across the second to the small shape at its foot.
      const first = id === 'sheet.over'
      const x0 = first ? 3 : 0, x1 = first ? 24 : 21
      r(x0 + 2, 21, x1 - x0 - 4, 7, '#c8c0b0')
      r(x0, 23, x1 - x0, 5, '#c8c0b0')
      // the lumps: shoulders and heads under the cloth, the light along their tops
      const lumps = first ? [[8, 6], [18, 6]] : [[5, 6], [15, 3.5]]
      for (const [cx, rx] of lumps) { o(cx!, 23, rx!, 4.5, '#e8e2d2'); o(cx!, 21.5, rx! - 1.5, 2, '#f4efe4') }
      r(x0 + 1, 26, x1 - x0 - 2, 2, '#e8e2d2')
      r(x0, 27, x1 - x0, 1, '#a8a090')
      // where it's soaked through
      if (first) { r(9, 25, 2, 1, '#7a2a24'); r(17, 26, 3, 1, '#7a2a24') } else r(4, 26, 2, 1, '#7a2a24')
      break
    }
    case 'arm.hester':
      // Hester's arm held out from her shoulder for Pip to stand on, on the night she teaches her the note: a short
      // sleeve of her shirt, the forearm level and the hand closed at its end (placed with Hester, 8 units right of her
      // own cell, so her shoulder is at 10 to 12 across and 18 to 21 down here)
      r(9.5, 18.4, 3, 2.6, '#efe9dc'); r(9.5, 20.2, 3, 0.8, '#cfc6b2')
      r(12, 18.9, 7.6, 1.5, '#e3c09a'); r(12, 19.9, 7.6, 0.5, '#bf9a74')
      o(20, 19.6, 1.4, 1.2, '#e3c09a')
      break
    case 'packet':
      // Marjoram's oilcloth packet, strapped into the crate on the bike against the barn, flat under the field mouse:
      // its edge along the crate's rim, dark green oilcloth and a turn of string, poking out past her, and the mouse
      // drawn again on top of it where the bike has her, so she's lying on it (placed on the bike's left tile; the
      // bike's own units are this sprite's less 2 across and 5 down)
      outlined = false
      r(3, 5.6, 9.6, 2.4, NIGHT); r(3.5, 6.1, 8.6, 1.5, '#3e5a48'); r(3.5, 6.1, 8.6, 0.5, '#6a8a6e')
      r(10, 5.8, 0.7, 2, '#d8c8a0')
      r(3, 6.6, 4.6, 1.6, '#4a3020')
      r(2.8, 5, 2, 2, '#b08a6a'); r(3.3, 5.5, 1, 1.1, '#e8b0a8'); r(5.4, 5, 2, 2, '#b08a6a'); r(5.9, 5.5, 1, 1.1, '#e8b0a8')
      o(5, 7.6, 2.6, 1.6, '#b08a6a'); r(3.4, 8.6, 3.4, 0.5, '#8a6a4a'); r(3.8, 7.1, 1 / u, 1 / u, NIGHT); r(2.4, 7.7, 1 / u, 1 / u, '#e8b0a8')
      break
    case 'ledgers.floor':
      // a shelf's ledgers pulled out onto the floor in front of it: a heap, spines every way, one fallen open
      r(5, 21, 7, 3, '#6a2a22'); r(5, 21, 7, 1, '#8a4a3a'); r(6, 22, 1, 1, '#c9a86a')
      r(12, 23, 7, 3, '#2a3e5a'); r(12, 23, 7, 1, '#4a5e7a')
      r(9, 25, 6, 3, '#4a5a2a'); r(9, 25, 6, 1, '#6a7a4a')
      r(14, 19.5, 6, 3, '#6a4a22'); r(14, 19.5, 6, 1, '#8a6a42')
      // one open, its pages up
      r(3, 26, 4, 2.4, '#e8e2d2'); r(7, 26, 4, 2.4, '#d8d0bc'); r(6.8, 26, 0.6, 2.4, '#8a7a5a')
      r(3.6, 26.8, 2.6, 0.4, '#8a7a5a'); r(7.8, 26.8, 2.6, 0.4, '#8a7a5a')
      break
    case 'ledgers.floor.2':
      // a smaller heap: two ledgers crossed, one on its edge, a loose page
      r(6, 23, 8, 3, '#3a2a3a'); r(6, 23, 8, 1, '#5a4a5a'); r(7, 24, 1, 1, '#c9a86a')
      r(10, 21, 3, 6, '#6a2a22'); r(10, 21, 1, 6, '#8a4a3a')
      r(14, 25, 5, 2, '#e8e2d2'); r(14.6, 25.6, 3.6, 0.4, '#8a7a5a')
      break
    case 'ledgers.floor.pile':
      // a pile thrown down in the hour: three ledgers stacked crooked, one leaning on them, one splayed open at the
      // foot, filling the tile it stands in the way on
      r(5, 24.5, 9, 3, '#2a3e5a'); r(5, 24.5, 9, 1, '#4a5e7a')
      r(6.5, 21.8, 8, 2.8, '#6a2a22'); r(6.5, 21.8, 8, 1, '#8a4a3a'); r(7.5, 22.6, 1, 1, '#c9a86a')
      r(5.5, 19.2, 7.5, 2.7, '#4a5a2a'); r(5.5, 19.2, 7.5, 1, '#6a7a4a')
      r(15, 19, 3, 8.5, '#6a4a22'); r(15, 19, 1, 8.5, '#8a6a42')
      r(10, 26.2, 4, 2.2, '#e8e2d2'); r(14, 26.2, 4, 2.2, '#d8d0bc'); r(13.8, 26.2, 0.6, 2.2, '#8a7a5a')
      r(10.6, 27, 2.6, 0.4, '#8a7a5a'); r(14.6, 27, 2.6, 0.4, '#8a7a5a')
      break
    case 'ledgers.floor.3':
      // ledgers fanned out flat where they slid, a long run of spines, and one face down
      r(3, 25, 6, 2.6, '#2a3e5a'); r(3, 25, 6, 0.8, '#4a5e7a')
      r(8, 26.5, 6, 2.6, '#6a4a22'); r(8, 26.5, 6, 0.8, '#8a6a42')
      r(13, 24, 6, 2.6, '#4a5a2a'); r(13, 24, 6, 0.8, '#6a7a4a')
      r(17, 26.6, 4, 2, '#6a2a22'); r(17, 26.6, 4, 0.6, '#8a4a3a')
      break
    case 'shelf.gaps.1': case 'shelf.gaps.2': case 'shelf.gaps.3': {
      // a searched bay, over its shelf tile: gaps where ledgers came out, the bare back of the case showing, and what's
      // left leaning over or lying flat (each tile of a bay its own gaps)
      outlined = false
      const v = Number(id.slice(-1))
      const back = '#1e1208'
      const rows: readonly (readonly [number, number])[][] = v === 1 ? [[[7, 6], [15, 3]], [[5, 4], [11, 7]], [[8, 9]]]
        : v === 2 ? [[[5, 9]], [[9, 4], [15, 4]], [[5, 5], [13, 5]]] : [[[9, 8]], [[5, 7]], [[7, 4], [14, 5]]]
      rows.forEach((gaps, j) => {
        const sy = 14 + j * 5
        for (const [gx, gw] of gaps) {
          r(gx, sy, gw, 4, back)
          // one left lying flat in the gap, or leaning into it
          if (gw >= 6) r(gx + 1, sy + 2.6, gw - 2, 1.4, j % 2 ? '#6a2a22' : '#2a3e5a')
          else r(gx, sy + 1, 1.4, 3, '#4a5a2a')
        }
      })
      break
    }
    case 'strongbox.open':
      // Fell's strongbox, forced: the lid bent back up off it, receipts and a seal spilt over the front (over its tile)
      outlined = false
      r(5.5, 14.5, 13, 4, '#111d36'); r(6, 15, 12, 3, '#3a3a42'); r(6, 15, 12, 1, '#6a6a72'); r(8, 15.5, 8, 0.8, '#1e1e24')
      r(6, 18, 12, 2, '#14141a')
      r(7, 18.6, 3, 1, '#c9a86a'); r(12, 18.6, 2, 1, '#c9a86a'); r(15, 18.4, 2, 1.2, '#e8e2d2')
      r(8, 26, 4, 2, '#e8e2d2'); r(12.5, 26.6, 3, 1.6, '#d8d0bc'); r(16, 25.8, 2, 2, '#be222a')
      break
    case 'desk.split':
      // the split down the middle of Fell's desk top where Loin's fist went (over the middle tile of the desk)
      outlined = false
      for (const [x, y] of [[13, 16], [12.4, 17.2], [12.8, 18.4], [11.8, 19.6], [12.4, 20.8], [11.6, 22], [12, 23.2], [11.4, 24.4]] as const) r(x, y, 0.8, 1.4, '#3a2416')
      r(10.6, 24.4, 1.2, 0.6, '#3a2416'); r(13.6, 15.6, 1, 0.6, '#3a2416')
      break
    case 'pears.gutter':
      // Ned's pears where Brannock went through them, some split, rolled into the gutter of the square
      outlined = false
      for (const [x, y, k] of [[6, 24, 0], [9, 26.5, 1], [13, 25, 0], [16.5, 27, 2], [11, 28, 0], [18, 23.5, 1]] as const) {
        o(x, y, 1.5, 1.8, k === 2 ? '#a08a3a' : '#b8c45a'); r(x - 0.4, y - 2.4, 0.6, 1, '#5a3a20')
        if (k === 1) r(x - 1, y, 2, 0.6, '#e8e2c0')
        r(x - 1.4, y + 1.2, 2.8, 0.5, 'rgba(10,20,10,.35)')
      }
      break
    case 'cloth.trodden':
      // a bolt of Ama's blue cloth, come off the stall and trodden flat across the setts, a boot print on it
      outlined = false
      r(4, 23, 15, 4, '#2e5a8a'); r(4, 23, 15, 1, '#4a7aaa'); r(17, 22, 3, 6, '#244a74'); r(17, 22, 1, 6, '#3a6a9a')
      r(7, 24.5, 3, 1.5, '#1e3a5a'); r(8, 24, 1, 2.5, '#1e3a5a'); r(12, 25, 2.4, 1.2, '#1e3a5a')
      break
    case 'stall.shut':
      // a market stall shuttered for the night, over its tile (columns 4 to 19, rows 13 to 28): its awning still up,
      // boards down from under it over the wares and the counter, a bar across, and its shadow left showing at the foot
      outlined = false
      r(4, 19, 16, 8, '#5a3a20')
      for (let i = 0; i < 16; i += 4) { r(4 + i, 19, 3, 8, '#8a6038'); r(4 + i, 19, 1, 8, '#a47a50') }
      r(4, 19, 16, 1, '#3a2416')
      r(4, 22, 16, 2, '#3a2416'); r(4, 22, 16, 1, '#6a4a2a')
      break
    case 'trestle.bare': case 'trestle.bare.l': case 'trestle.bare.r':
      // (Chapter 8 round 6) Ivo's trestle on the Pan once the twins are gone, over the stall's tile: a bare plank on its
      // legs (one at each end of the three tiles), no awning, no wares; the middle keeps a cup's ring
      // (round 7) the salt under it is the tile's own, dither and crust, painted with the ground (game.ts GROUND_UNDER);
      // only the plank, its shadow and the legs go on top
      outlined = false
      // its shadow on the salt, checkered so the salt shows through it
      for (let i = 0; i < 16; i++) r(4 + i, 26 + (i % 2), 1, 1, '#8a909c')
      r(4, 20, 16, 2, '#9a6a40'); r(4, 20, 16, 1, '#b88a5a'); r(4, 22, 16, 1, '#5a3a20')
      if (id === 'trestle.bare.l') { r(5, 22, 1, 5, '#5a3a20'); r(7, 22, 1, 4, '#3e2814') }
      if (id === 'trestle.bare.r') { r(18, 22, 1, 5, '#5a3a20'); r(16, 22, 1, 4, '#3e2814') }
      if (id === 'trestle.bare') { r(10, 20, 3, 1, '#7a5434'); r(10.5, 20.5, 2, 0.5, '#9a6a40') }
      break
    case 'stall.sheeted':
      // Ned's cart under a sheet for the night, roped down: lumps of the pears' baskets under it, over the stall's tile
      outlined = false
      r(4, 16, 16, 11, '#b8b09a'); r(5, 15, 6, 1, '#b8b09a'); r(13, 15, 6, 1, '#b8b09a')
      r(5, 14, 5, 1, '#d8d0bc'); r(13, 14, 5, 1, '#d8d0bc'); r(4, 16, 16, 1, '#d8d0bc')
      r(11, 15, 2, 2, '#9a927e'); r(4, 26, 16, 1, '#8a8270')
      r(6, 14, 1, 13, '#7a5434'); r(17, 14, 1, 13, '#7a5434'); r(4, 21, 16, 1, '#7a5434')
      break
    case 'window.dark':
      // a house window with nobody's lamp behind it: the glass dark over the frame the wall's art draws (over its tile)
      outlined = false
      r(8, 17, 8, 7, '#1e2634'); r(8, 17, 8, 1, '#323e52')
      r(11, 17, 1, 7, '#6a4a2a')
      // the floury handprint, faint on the dark glass
      r(13, 20, 2, 2, '#5a5a62'); r(13, 19, 1, 1, '#5a5a62'); r(14.5, 19, 0.6, 1, '#5a5a62')
      break
    case 'hat.dropped':
      // the door guard's hat (cast.js 'brim': a flat brim, a low crown, the gold band round it), dropped crown up on
      // the setts at the wall's foot, a little worn: the crown pushed in. Seen from above as it lies, small and flat
      // (about 12 px across), its one-pixel shadow under it on the ground: low enough on its tile to sit under the
      // snout of anyone stood beside it on the row, side on, and high enough that the head of anyone on the tile below
      // stays clear of it
      r(7, 15.4, 7, 0.5, '#0c0d12')
      o(10.5, 14.6, 4.2, 0.9, '#1a1a20')
      r(7.2, 14.2, 6.6, 0.4, '#262834')
      o(10.5, 14.25, 2.6, 0.7, '#d8b84a'); r(8.2, 14.4, 0.9, 0.4, '#f0d070'); r(12, 14.4, 1, 0.4, '#a88a3a')
      o(10.5, 13.8, 2.4, 0.7, '#1a1a20')
      o(10.5, 13.6, 1.8, 0.4, '#262834'); r(9.6, 13.4, 1.1, 0.4, '#121218')
      break
    case 'book':
      // Tusker's book, face down on the arm of his chair, keeping the page
      r(6, 22, 12, 3, '#7a2a2a'); r(6, 22, 12, 1, '#9a4a3a'); r(11, 21, 2, 4, '#5a1a1a')
      r(7, 25, 10, 1, '#e8e2d2')
      break
    case 'bowl':
      // Moss's tin bowl by the door, his name painted on it
      o(12, 24, 5.5, 2.4, '#7a7e88'); o(12, 23.4, 4.6, 1.7, '#3a3e46'); r(8, 24, 8, 1.2, '#9aa0ac')
      r(10, 25, 4, 0.6, '#c8b45a')
      break
    case 'bowls':
    case 'bowls.empty':
      // (Chapter 6 round 2) supper on her table: two bowls of soup with spoons, and the loaf on its board between them
      // (empty and clean, set out, if he let her go home)
      for (const cx of [6.5, 17.5]) {
        o(cx, 21, 4, 1.8, '#d8d0c0'); o(cx, 20.6, 3.2, 1.2, id === 'bowls' ? '#c8984a' : '#a8a090')
        if (id === 'bowls') o(cx - 0.8, 20.4, 1, 0.4, '#e0b868')
        r(cx + 2.4, 18.4, 0.7, 2.4, '#8a6a42')
      }
      if (id === 'bowls') { r(9.5, 21.5, 5, 1, '#6a4a2a'); o(12, 20, 2.6, 1.6, '#b07838'); o(11.6, 19.5, 1.8, 0.8, '#d8a058') }
      break
    case 'bowls.l':
    case 'bowls.r': {
      // (round 2, seen in play) supper either side of the middle of the table, where he sits and her across, so neither
      // of them stands over it: a bowl of soup and its spoon on each, and the loaf on its board at the left
      const cx = id === 'bowls.l' ? 14 : 8, y = 21
      o(cx, y, 4, 1.8, '#d8d0c0'); o(cx, y - 0.4, 3.2, 1.2, '#c8984a'); o(cx - 0.8, y - 0.6, 1, 0.4, '#e0b868')
      r(cx + 4.4, y - 2.6, 0.7, 2.6, '#8a6a42')
      // (round 3) the loaf's board wholly on the table, whose left end is this tile's left edge (4 units in), and clear of it by a unit or two
      if (id === 'bowls.l') { r(6.3, y + 1.5, 3.8, 1, '#6a4a2a'); o(8.2, y, 1.9, 1.5, '#b07838'); o(7.9, y - 0.5, 1.3, 0.7, '#d8a058') }
      break
    }
    case 'chair.in':
      // (round 2) his chair pushed in under the table edge for the night: only its back and legs below the table
      r(5, 13, 14, 2, '#8a5e38'); r(5, 13, 14, 1, '#a87a4a'); r(6, 15, 2, 8, '#5a3a20'); r(16, 15, 2, 8, '#5a3a20')
      r(8, 17, 8, 1, '#7a5434'); r(6, 23, 2, 5, '#3e2814'); r(16, 23, 2, 5, '#3e2814')
      break
    case 'gate.bar':
      // (Chapter 7 round 1) Sable's gate shut across the road: two heavy oak bars on iron hasps, one tile of it a
      // tile, so the road plainly can't be ridden until she lifts them
      r(4, 14, 3, 15, '#4a3420'); r(4, 14, 1, 15, '#6a4c30'); r(17, 14, 3, 15, '#4a3420'); r(17, 14, 1, 15, '#6a4c30')
      for (const y of [16, 23]) {
        r(0, y, 24, 3.4, '#5e4228'); r(0, y, 24, 1, '#7e5c3a'); r(0, y + 2.6, 24, 0.8, '#3a2814')
        r(4.5, y - 0.4, 2, 4.2, '#3a3a46'); r(17.5, y - 0.4, 2, 4.2, '#3a3a46'); r(5, y + 0.4, 1, 1, '#6a6e7a'); r(18, y + 0.4, 1, 1, '#6a6e7a')
      }
      r(8, 19.4, 8, 3.6, '#4a3420'); r(8, 19.4, 8, 0.8, '#6a4c30')
      break
    case 'cap.dropped':
      // (round 1) the night rider's black cap, left in the road where he rode off: flat on the dirt, its dull band
      r(6.5, 21.6, 11, 0.6, 'rgba(10,10,14,.5)')
      o(12, 20.6, 5, 1.3, '#0e0e12'); r(6.8, 20.8, 4, 0.8, '#16161c')
      o(13, 19.8, 3.2, 1, '#1e1e26'); o(13, 19.4, 2.8, 0.8, '#0e0e12')
      break
    case 'stump':
      // (round 1) an old oak stump, sawn flat, its rings showing and moss down one side
      o(12, 27.2, 9, 1.6, 'rgba(8,14,10,.45)')
      r(5, 19, 14, 8, '#4a3622'); r(5, 19, 3, 8, '#5e4630'); r(16, 19, 3, 8, '#3a2a18')
      r(3.6, 25, 3, 2.6, '#4a3622'); r(17.6, 25.4, 3, 2.2, '#3a2a18')
      o(12, 19, 7, 2.4, '#a88a5a'); o(12, 19, 5, 1.6, '#8a6c44'); o(12, 19, 3, 0.9, '#a88a5a'); r(11.6, 18.8, 0.8, 0.5, '#6a4c30')
      r(5, 21, 2, 5, '#3e6a34'); r(5.4, 20, 1.4, 2, '#5a8a44')
      break
    case 'log':
      // (round 1) a fallen oak bough along the ground, bark ridged, the cut end pale, a fern at its foot
      o(12, 27, 11, 1.5, 'rgba(8,14,10,.45)')
      r(1, 20, 21, 6, '#4a3622'); r(1, 20, 21, 1.4, '#6a4e32'); r(1, 24.6, 21, 1.4, '#30220f')
      for (let x = 3; x < 21; x += 4) r(x, 21.6, 2.4, 0.7, '#3a2a18')
      o(21.5, 23, 2, 3, '#b8986a'); o(21.5, 23, 1.2, 1.8, '#9a7a4e')
      r(5, 18.6, 3, 1.6, '#3e6a34'); r(14, 18.8, 2, 1.4, '#3e6a34')
      break
    case 'ferns':
      // (round 1) a clump of bracken under the oaks: fronds fanning out from the middle, darker under
      outlined = false
      for (const [a, len, col] of [[-2.4, 8, '#2e5a2a'], [-1.9, 9, '#3e7234'], [-1.2, 9, '#4a823c'], [-0.6, 8, '#3e7234'], [-2.9, 7, '#2e5a2a'], [-0.2, 7, '#2e5a2a']] as const) {
        for (let i = 0; i <= len; i += 0.5) {
          const x = 12 + Math.cos(a) * i, y = 27 + Math.sin(a) * i * 0.9 + (i * i) / 30
          r(x, y, 1, 1, col)
          if (i > 1.5 && i % 1.5 < 0.5) { r(x - 1, y + 0.6, 1, 0.6, col); r(x + 1, y + 0.6, 1, 0.6, col) }
        }
      }
      r(10.5, 26.4, 3, 1.2, '#20401e')
      break
    case 'toadstools':
      // (round 1) a ring of pale toadstools that glow a little after dark (game.ts lights them, softer than the moths)
      for (const [x, y, s] of [[8, 25, 1], [13, 23.5, 1.3], [16.5, 26, 0.9]] as const) {
        r(x - 0.4 * s, y, 0.9 * s, 2.6 * s, '#e8e2d2')
        o(x, y, 2 * s, 1.1 * s, '#d8d0b4'); o(x - 0.3, y - 0.3, 1.2 * s, 0.6 * s, '#f4eedc')
        r(x - 0.8 * s, y - 0.4, 0.6, 0.6, '#b8b098')
      }
      break
    case 'moths':
      // (Chapter 7) Gloamwood's lamp moths, settled low on the grass: a few small lights, wings folded round each
      outlined = false
      for (const [x, y] of [[5, 14], [14, 9], [18, 20], [9, 23], [20, 12]] as const) {
        r(x - 1.5, y, 3, 1.4, '#b8a060'); r(x - 0.5, y - 0.4, 1, 2.2, '#fff0b0'); r(x - 0.2, y + 0.2, 0.4, 0.8, '#e8a040')
      }
      break
    case 'lamp.cup':
      // on the table through the night: an oil lamp turned low, its glass lit, and her cup beside it
      r(7, 22, 8, 1.2, '#5a3a20'); r(8.5, 16, 5, 6, '#f2c060'); r(9.5, 16.6, 3, 4.6, '#ffe8a0'); r(10.5, 13.6, 1, 2.4, '#3a3a46')
      r(8.5, 15.4, 5, 0.8, '#3a3a46'); r(8, 21.4, 6, 1, '#3a3a46')
      r(15, 19, 3.4, 3.4, '#e8e2d2'); r(15, 19, 3.4, 0.8, '#ffffff'); r(18.4, 19.8, 1, 1.6, '#e8e2d2')
      break
    case 'tent':
    case 'tent.big': {
      // (Chapter 8) the road company's tents on the heath: a Warden ridge tent seen from the front, canvas the colour of
      // oats gone grey with weather, its door flap tied back on the dark inside, guy ropes pegged out either side.
      // Isolde's is taller, in the Wardens' blue, with a gold pennant on its pole
      const big = id === 'tent.big'
      const top = big ? 4 : 9, CV = big ? '#2a5080' : '#b8ae94', SH = big ? '#1e3a60' : '#948a70', LT = big ? '#3e6aa0' : '#d0c8ae'
      r(1, 27, 22, 1, '#5a3a20'); r(0, 26, 2, 1, '#3e2814'); r(22, 26, 2, 1, '#3e2814')
      for (let y = top; y < 27; y++) {
        const k = (y - top) / (27 - top), half = 1 + k * 10
        r(12 - half, y, half, 1, LT); r(12, y, half, 1, CV)
        if (y > top + 1) r(12 + half - 1, y, 1, 1, SH)
      }
      // the doorway: a dark triangle, the flap folded back to one side
      for (let y = top + (27 - top) * 0.45; y < 27; y += 1) {
        const k = (y - top - (27 - top) * 0.45) / ((27 - top) * 0.55), half = 0.5 + k * 3.5
        r(12 - half, y, half * 2, 1, '#1a1612')
      }
      r(14, top + (27 - top) * 0.5, 3, (27 - top) * 0.5, SH)
      r(11.5, top - 2, 1, 3, '#5a3a20')
      if (big) { r(12.5, top - 2, 5, 2, '#d8b84a'); r(12.5, top - 1, 4, 1, '#b8983a') }
      // guy ropes out to their pegs
      for (let i = 0; i < 6; i++) { r(1 + i * 0.6, 26 - i * 1.8, 0.6, 0.6, '#8a7a5a'); r(22.4 - i * 0.6, 26 - i * 1.8, 0.6, 0.6, '#8a7a5a') }
      break
    }
    case 'banner':
      // (Chapter 8) the Wardens' banner on its pole: a gold wheel on blue, a gold fringe, the pole polished till it shines
      r(4, 2, 2, 26, '#8a6a42'); r(4, 2, 1, 26, '#c8a46a'); r(3, 1, 4, 2, '#d8b84a'); r(2, 27, 6, 1, '#5a3a20')
      r(6, 4, 14, 14, '#2a5080'); r(6, 4, 14, 1, '#3e6aa0'); r(19, 4, 1, 14, '#1e3a60')
      for (let i = 0; i < 7; i++) r(6 + i * 2, 18, 1, 2, '#d8b84a')
      o(13, 11, 4.2, 4.2, '#d8b84a'); o(13, 11, 3, 3, '#2a5080'); o(13, 11, 1, 1, '#d8b84a')
      r(12.5, 7, 1, 8, '#d8b84a'); r(9, 10.5, 8, 1, '#d8b84a')
      break
    case 'banner.gold':
      // (Chapter 9) the Baron's banner: a gold bridge on crimson, a gold fringe, the pole gilded to the ferrule
      r(4, 2, 2, 26, '#b8983a'); r(4, 2, 1, 26, '#ecd27a'); r(3, 1, 4, 2, '#ecd27a'); r(2, 27, 6, 1, '#5a3a20')
      r(6, 4, 14, 14, '#8a1e2a'); r(6, 4, 14, 1, '#a83040'); r(19, 4, 1, 14, '#5e1220')
      for (let i = 0; i < 7; i++) r(6 + i * 2, 18, 1, 2, '#d8b84a')
      // the bridge: a deck and an arch under it, three uprights
      r(7.5, 10, 11, 1.2, '#d8b84a'); o(13, 14, 4.6, 3.4, '#d8b84a'); o(13, 14.6, 3.4, 2.6, '#8a1e2a'); r(7.5, 14.6, 11, 3, '#8a1e2a')
      r(9, 7, 1, 3, '#d8b84a'); r(12.5, 7, 1, 3, '#d8b84a'); r(16, 7, 1, 3, '#d8b84a')
      break
    case 'bag':
      // (Chapter 8 round 2) Wren's courier bag, set down by the fire: a leather satchel with its flap buckled, the strap
      // in a loop beside it, and her boots, off, one on its side
      r(4, 20, 10, 7, '#7a5430'); r(4, 20, 10, 1.2, '#a07448'); r(4, 26, 10, 1, '#5a3a20')
      r(4, 20, 10, 3.4, '#8a6038'); r(8.4, 22.6, 1.4, 1.6, '#d8b84a')
      r(13, 18, 1, 3, '#5a3a20'); r(13, 18, 4, 1, '#5a3a20'); r(16, 18, 1, 5, '#5a3a20')
      r(16, 22, 3, 5, '#2a2420'); r(16, 26, 5, 1.4, '#2a2420'); r(16, 22, 3, 0.8, '#4a4038')
      r(18, 27, 5, 2, '#2a2420'); r(21.4, 25.6, 1.6, 3.4, '#2a2420')
      break
    case 'fan':
      // (Chapter 8) one of Ivo's fans at the end of the Pan: a big wooden frame with four canvas sails on a hub, a crank
      // at the back for whoever he's paid to turn it, to throw a wall of wind down the strip at the wrong rider
      r(10, 12, 4, 16, '#6a4a2a'); r(10, 12, 1, 16, '#8a6a42'); r(5, 26, 14, 2, '#5a3a20'); r(7, 22, 10, 1, '#5a3a20')
      for (const [dx, dy, w, h] of [[-1, -11, 2, 10], [-1, 1, 2, 10], [-11, -1, 10, 2], [1, -1, 10, 2]] as const) {
        r(12 + dx, 12 + dy, w, h, '#4a3018')
      }
      r(12.8, 2, 4, 9, '#e4dcc4'); r(13, 13, 9, 4, '#e4dcc4'); r(7.2, 13.2, 4, 9, '#e4dcc4'); r(2, 7.2, 9, 4, '#e4dcc4')
      r(12.8, 2, 4, 1, '#c8bea4'); r(21, 13, 1, 4, '#c8bea4'); r(7.2, 21.2, 4, 1, '#c8bea4'); r(2, 10.2, 9, 1, '#c8bea4')
      o(12, 12, 1.8, 1.8, '#2a2a34'); r(15, 17, 1, 4, '#3a3a46'); r(15, 20, 3, 1, '#3a3a46')
      break
    case 'cart':
      // Coyle's handcart, back from the village for them (film round 6): side on, its two shafts out to the left where
      // he holds them, the bed of rough boards, one big spoked wheel, a sack folded in it
      r(0, 17, 9, 1, '#6a4a2a'); r(0, 19, 9, 1, '#5a3a20')
      r(7, 13, 16, 6, '#7a5434'); r(7, 13, 16, 1, '#9a7450'); r(7, 15.5, 16, 0.5, '#5a3a20'); r(7, 18, 16, 1, '#5a3a20')
      r(9, 12, 12, 1, '#c8b48a'); r(10, 11.4, 9, 0.8, '#d8c49a')
      r(21.5, 18, 1.5, 9, '#5a3a20')
      o(14, 22.5, 6, 6, '#4a3018'); o(14, 22.5, 4.8, 4.8, '#2a3022'); o(14, 22.5, 1.4, 1.4, '#9a7048')
      r(13.5, 17, 1, 11, '#8a6a42'); r(8.5, 22, 11, 1, '#8a6a42')
      break
    case 'plough':
      // (film round 11) the plough where Barnaby was tied all night, as the film's dawn leaves it: side on, its beam down
      // to the grass at the left, the two handles up at the right, the mouldboard's iron, and no share: he wrenched it off
      r(1, 25, 14, 1.4, '#3a2614'); r(2, 24, 12, 1.2, '#4a3018')
      r(13, 23, 2, 2, '#4a3018'); r(15, 21, 2, 2, '#4a3018'); r(17, 19, 2, 2, '#4a3018'); r(19, 17, 2, 2, '#4a3018'); r(21, 15, 2, 2, '#4a3018')
      r(13, 22, 2, 1, '#6a4a2a'); r(16, 20, 2, 1, '#6a4a2a'); r(19, 17, 2, 1, '#6a4a2a')
      r(17, 23, 2, 2, '#4a3018'); r(19, 21, 2, 2, '#4a3018'); r(21, 19, 2, 2, '#4a3018')
      r(12, 22, 1.4, 5, '#4a3018')
      r(11, 24, 6, 3, '#5a6070'); r(11, 24, 6, 1, '#7a8090'); r(15, 26, 3, 1, '#3a3d44')
      r(0, 27, 18, 1, '#24361e')
      break
    case 'tubtipped':
      // the scalding tub on its side, the board thrown off
      o(12, 22, 9, 6, '#3a3d44', 0.3)
      o(15, 21, 5, 4, '#1e2026', 0.3)
      r(1, 26, 10, 2, '#7a5434'); r(1, 26, 10, 1, '#9a7450')
      r(16, 25, 6, 2, '#2a2a2a')
      break
    case 'haybike':
      // a hay bike for the Fair: straw bales for a frame, cartwheels for wheels
      o(5, 24, 4, 4, '#5a3a20'); o(19, 24, 4, 4, '#5a3a20')
      o(5, 24, 2, 2, '#9a7048'); o(19, 24, 2, 2, '#9a7048')
      r(3, 15, 18, 7, '#d8b84a'); r(3, 15, 18, 2, '#f2dc80'); r(3, 18, 18, 1, '#a88a3a')
      r(18, 11, 2, 5, '#5a3a20'); r(16, 11, 6, 1, '#5a3a20')
      break
    case 'bracken.lying': {
      // Bracken lying down, side on, facing left: long and low, her chin on her white front paws, one ear folded, the
      // white collar and tail tip, eyes open
      const B = '#2a2a32', D = '#1a1a22', Wh = '#efe9dc'
      r(20, 24.4, 3.4, 1.6, B); r(22.4, 24, 1.6, 1.6, Wh)
      o(14, 24.6, 7.4, 3.2, B); r(8, 26, 13, 1.8, D); o(14.5, 26.8, 4, 0.9, Wh)
      r(16, 27, 3, 1, D)
      r(1.5, 26.6, 7, 1.6, Wh); r(4.6, 26.6, 0.6, 1.6, '#c8c0b0')
      o(6.4, 23.8, 3.6, 2.8, B); o(3, 25.3, 2.2, 1.4, Wh); r(1, 24.8, 1, 1, NIGHT)
      r(8.4, 21.8, 1.4, 4.4, Wh)
      o(7.6, 21.4, 1.6, 1.1, D, 0.5)
      r(4.8, 23.2, 1, 1, '#3a2a1a'); r(4.8, 23.2, 0.5, 0.5, '#ffffff')
      break
    }
    case 'pramwheel': {
      // one of the tricycle's pram wheels, washed and leaning on the loft wall to dry: a thin white rim on solid rubber,
      // seen a little side on, its foot on the grass at the wall's foot
      const ring = (rx: number, ry: number, col: string, w: number) => {
        for (let k = 0; k < 160; k++) { const t = (k / 160) * Math.PI * 2; r(12 + Math.cos(t) * rx - w / 2, 13.5 + Math.sin(t) * ry - w / 2, w, w, col) }
      }
      ring(3.8, 5, '#24242e', 1.4)
      ring(2.9, 4, '#d8dee8', 0.8)
      for (let k = 0; k < 4; k++) { const t = (k / 4) * Math.PI + 0.4; for (let i = -3; i <= 3; i++) r(12 + Math.cos(t) * i * 0.85, 13.5 + Math.sin(t) * i * 1.1, 0.6, 0.6, '#9aa0ac') }
      r(11.2, 12.7, 1.6, 1.6, '#c8a040')
      r(9, 18.4, 6, 0.8, 'rgba(10,20,10,.3)')
      break
    }
    case 'post':
      // the post holding up the middle of the barn: a squared trunk, dark with handling at shoulder height
      r(9, 0, 6, 28, '#6a4a2e'); r(9, 0, 2, 28, '#8a6440'); r(13, 0, 2, 28, '#4a321e')
      r(9, 12, 6, 4, '#4a321e'); r(7, 26, 10, 2, '#4a321e')
      break
    case 'soot.roof':
      // Soot, the loft cat, on the ridge of the loft roof
      r(8, 20, 9, 5, '#1e1e24'); r(15, 17, 5, 5, '#1e1e24'); r(15, 16, 1, 2, '#1e1e24'); r(19, 16, 1, 2, '#1e1e24')
      r(16, 19, 1, 1, '#e8c95a'); r(18, 19, 1, 1, '#e8c95a'); r(4, 19, 5, 1, '#1e1e24'); r(3, 17, 2, 3, '#1e1e24')
      break
  }
  if (outlined) outline(c)
  return c
}

function grave(u: number, empty = false): HTMLCanvasElement {
  const [c, , r] = canvas(24, 30, u)
  // the turned earth, then a plain board at the head; the empty one is only grass with the board in it
  if (!empty) {
    r(4, 18, 16, 10, '#6a4a30'); r(4, 18, 16, 2, '#7e5a3a'); r(5, 26, 14, 2, '#54382a')
    for (let i = 0; i < 6; i++) r(6 + ((i * 5) % 12), 20 + ((i * 3) % 6), 1, 1, '#8a6a48')
  } else r(9, 19, 6, 2, '#54382a')
  r(10, 6, 4, 14, '#9a8a70'); r(6, 9, 12, 3, '#9a8a70'); r(10, 6, 1, 14, '#b4a488'); r(6, 9, 12, 1, '#b4a488')
  outline(c)
  return c
}

/**
 * A bike-shaped thing standing on its tile, side on: Coyle's tricycle, the same in bits after the Fair, or a masked
 * rider's black bike. Drawn by cast.js at `u` pixels to the unit, 36 units wide, its wheels on the tile's foot; facing
 * left (dir 1) it's turned round.
 */
function onTile(id: string, dir: SpriteDir, u: number): HTMLCanvasElement {
  if (id === 'bike.rider' && (dir === 0 || dir === 2)) return endOn(dir, u)
  // (Chapter 7 round 1) a Gloamwood rider's bike: the same black frame with its bright work sooted over (cast.js dim)
  if (id === 'bike.dark' && (dir === 0 || dir === 2)) return endOn(dir, u, false, DARK_FRAME)
  // (Chapter 6 round 5) Agathe's, wheeled up or down a path, end on too, in its dull green, so it keeps to its own tile
  if (id === 'bike.agathe' && (dir === 0 || dir === 2)) return endOn(dir, u, false, AGATHE_FRAME)
  if (id === 'bike.warden' && (dir === 0 || dir === 2)) return endOn(dir, u, false, WARDEN_FRAME)
  // (round 7) the same bike wheeled by her, the free way: side on going along the road (and lifted down off the
  // waystone into it, facing the way she goes), end on going up the path; game.ts draws it behind her on the road
  if (id === 'bike.agathe.wheel' && dir === 2) return endOn(2, u, false, AGATHE_FRAME)
  if (id === 'bike.rider.near') return endOn(dir === 0 ? 0 : 2, u, true)
  const art = withGrid(u, () => id === 'bike.agathe' || id === 'bike.agathe.wheel'
    // Agathe's: a big heavy frame painted a long time ago, the green gone dull
    ? bike({ ...AGATHE_FRAME, crate: false })
    : id === 'bike.rider' || id === 'bike.rider.down'
    ? bike({ frame: '#23262e', dark: '#111318', light: '#4a505c', crate: false })
    : id === 'bike.dark' || id === 'bike.dark.down'
    ? bike({ ...DARK_FRAME, crate: false, dim: true })
    // (Chapter 8 round 1) a Warden's: the company's blue, all the same make
    : id === 'bike.warden'
    ? bike({ ...WARDEN_FRAME, crate: false })
    // (Chapter 8 round 2) Loin's own, gone over in the heather: the red frame with the crate on, as he rides it
    : id === 'bike.loin.down'
    ? bike({})
    : trike({ bits: id === 'trike.bits' }))
  const [c, g] = canvas(36, 30, u)
  if (dir === 1) { g.translate(c.width, 0); g.scale(-1, 1) }
  if (id === 'bike.loin.down') {
    // (Chapter 8 round 3) a crash, not a parked bike: tipped over, its front wheel up off the heather, on its shadow,
    // and what was in the crate spilled out past the bars
    const px = (v: number) => Math.round(v * u)
    g.fillStyle = 'rgba(10,20,10,.35)'
    for (let y = px(22); y < px(29.6); y++) g.fillRect(px(3), y, px(30), 1)
    g.save()
    g.translate(px(18), px(26))
    g.rotate(-0.38)
    g.drawImage(art, 0, 0, art.width, art.height, -art.width / 2, -art.height * 0.62, art.width, Math.round(art.height * 0.62))
    g.restore()
    const bit = (x: number, y: number, w: number, h: number, col: string) => { g.fillStyle = col; g.fillRect(px(x), px(y), Math.max(1, px(w)), Math.max(1, px(h))) }
    bit(30, 25, 3, 2, '#8a6a42'); bit(30, 25, 3, 0.6, '#a8885a'); bit(33.4, 27, 1.2, 1, '#c8a040'); bit(28, 28, 1.4, 1, '#e8dcc0')
    return c
  }
  if (id === 'bike.rider.down' || id === 'bike.dark.down') {
    // on its side in the grass where it went down: squashed flat, as a thing lying down is from up here, on its shadow
    const px = (v: number) => Math.round(v * u)
    g.fillStyle = 'rgba(10,20,10,.35)'
    for (let y = px(21); y < px(29.6); y++) g.fillRect(px(2), y, px(32), 1)
    g.drawImage(art, 0, 0, art.width, art.height, px(1), px(17.6), art.width, Math.round(art.height * 0.5))
    return c
  }
  if (id !== 'trike.bits') { g.drawImage(art, 0, Math.round(6 * u)); return c }
  // in bits: a sack spread on the grass, the frame laid on its side on it (squashed flat, as a thing lying down is from
  // up here), its big front wheel off and flat on the grass beside it as a clear ring, and a spanner on the sack
  const px = (v: number) => Math.round(v * u)
  g.fillStyle = NIGHT
  for (let y = px(19.4); y < px(30); y++) g.fillRect(px(1.4), y, px(23.2), 1)
  g.fillStyle = '#b89a6a'
  for (let y = px(20); y < px(29.6); y++) g.fillRect(px(2), y, px(22), 1)
  g.fillStyle = '#d0b48a'
  g.fillRect(px(2), px(20), px(22), Math.max(1, px(0.8)))
  g.fillStyle = '#9a7c50'
  for (let x = 4; x < 23; x += 3) for (const y of [23, 27]) g.fillRect(px(x), px(y), Math.max(1, px(1.2)), Math.max(1, px(0.5)))
  // the frame on its side, flattened to a third of its height, lying along the sack
  g.drawImage(art, 0, 0, art.width, art.height, px(0.5), px(20.8), Math.round(art.width * 0.7), Math.round(art.height * 0.34))
  // the front wheel, flat on the grass: a dark tyre, the bright rim, spokes across, the brass hub
  const hoop = (cx: number, cy: number, rx: number, ry: number, col: string, w: number) => {
    g.fillStyle = col
    for (let k = 0; k < 260; k++) {
      const t = (k / 260) * Math.PI * 2
      g.fillRect(Math.round((cx + Math.cos(t) * rx) * u - (w * u) / 2), Math.round((cy + Math.sin(t) * ry) * u - (w * u) / 2), Math.max(1, Math.round(u * w)), Math.max(1, Math.round(u * w)))
    }
  }
  hoop(30, 25.6, 5.4, 3, NIGHT, 1.6)
  hoop(30, 25.6, 4.8, 2.5, '#24242e', 1)
  hoop(30, 25.6, 3.9, 1.9, '#d8dee8', 0.7)
  g.fillStyle = '#9aa0ac'
  for (let k = 0; k < 3; k++) {
    const t = (k / 3) * Math.PI + 0.3
    for (let i = -3.5; i <= 3.5; i += 0.5) g.fillRect(Math.round((30 + Math.cos(t) * i) * u), Math.round((25.6 + Math.sin(t) * i * 0.45) * u), 1, 1)
  }
  g.fillStyle = '#c8a040'
  g.fillRect(px(29.3), px(25.1), Math.max(1, px(1.4)), Math.max(1, px(1)))
  // the spanner, on the sack
  g.fillStyle = NIGHT
  g.fillRect(px(6.5), px(26.5), px(7), px(2))
  g.fillStyle = '#8a909c'
  g.fillRect(px(7), px(27), px(6), Math.max(1, px(1)))
  g.fillRect(px(12), px(26.6), Math.max(1, px(1.4)), px(1.6))
  return c
}

/**
 * A masked rider's black bike end on, wheeled down the lane or up it (the collector's): the near wheel a dark upright
 * oval, the bars across over it with their grips, the saddle and the far wheel above, foreshortened. Facing down the
 * bars are nearest; facing up the saddle is.
 */
/** Agathe's bike's paint: frame, dark and light. */
const AGATHE_FRAME = { frame: '#3a5a3a', dark: '#22381f', light: '#5e805a' } as const
/** (Chapter 8 round 1) A Warden's bike's paint: the company's blue, the gold on it. */
const WARDEN_FRAME = { frame: '#2a5080', dark: '#1e3a60', light: '#d8b84a' } as const
/** A Gloamwood rider's bike's paint: black on black, nothing to catch a light. */
const DARK_FRAME = { frame: '#1a1c22', dark: '#0c0d10', light: '#2c3038' } as const

function endOn(dir: SpriteDir, u: number, nearOnly = false, paint: { frame: string; dark: string; light: string } = { frame: '#23262e', dark: '#111318', light: '#4a505c' }): HTMLCanvasElement {
  const [c, , r] = canvas(36, 30, u)
  const FR = paint.frame, DK = paint.dark, LT = paint.light, TY = '#24242e'
  const down = dir === 0
  // only the near wheel, for a rider sat astride it end on: drawn over him, between his legs
  if (nearOnly) {
    // (drawn a unit low, so a pixel of tyre shows under his boots: rubber, dark and thick, with only a dim rim in it,
    // so it never reads as a cross; the bar ends and their grips stick out past his elbows at his hands)
    r(16.2, 18, 3.6, 12, '#16161c'); r(17.5, 19.6, 1, 8.8, '#3a3e48'); r(17.2, 23, 1.6, 1.4, '#5a606c')
    for (const [bx, gx] of [[7, 6], [25, 28]] as const) {
      r(bx, 20.8, 4, 1.2, FR); r(bx, 20.8, 4, 0.5, LT); r(gx, 20.4, 2, 2, DK)
    }
    outline(c)
    return c
  }
  // the far wheel, higher up the tile and half hidden behind the frame
  r(17, 11, 2, 8, TY); r(17.4, 12, 1.2, 6, '#3a3a46')
  // the frame and seat tube, the saddle over it
  r(17.2, 14, 1.6, 8, FR); r(17.5, 14, 0.6, 8, LT)
  r(15.2, down ? 11.6 : 13, 5.6, 1.8, DK); r(15.2, down ? 11.6 : 13, 5.6, 0.6, LT)
  // the near wheel: a tall dark tyre with the light of the rim down its middle and the hub across (a Gloamwood bike's
  // sooted over, round 2, so from behind it's a wheel in the dark, never a pale cross)
  const sooted = paint.frame !== '#23262e'
  r(16.6, 19, 2.8, 10, TY); r(17.5, 20, 1, 8, sooted ? '#343844' : '#9aa0ac'); r(16.4, 23.4, 3.2, 1, sooted ? '#4a505c' : '#d8dee8')
  // the fork down to it, and the bars across the top of it with the grips at their ends (lower, nearer, facing down)
  const by = down ? 16.4 : 15
  r(16.8, by, 2.4, 3, FR)
  r(10.5, by, 15, 1.2, FR); r(10.5, by, 15, 0.5, LT); r(9.4, by - 0.2, 2.2, 1.8, DK); r(24.4, by - 0.2, 2.2, 1.8, DK)
  outline(c)
  return c
}

/**
 * (Chapter 8 round 1) The road company's bigger things, each on a canvas of its own size, the tile still at columns 4 to
 * 19 and its foot at row 28 (a decor's dx moves a two-tile one over its second tile):
 * - `cart.long`: a Warden supply cart side on across two tiles, its shafts out to the left, two wheels, its bed piled
 *   with sacks, a coil of rope and a crate; `cart.long.banner` the same with the company's banner on a pole at its front,
 *   hanging limp (the column stopped);
 * - `cookfire` (and `cookfire.1`, its flames' other frame): a ring of stones with the fire lit in it, and a pot hung
 *   over it from an iron tripod;
 * - `fan.side`: one of Ivo's fans two tiles tall, seen three-quarters from the side facing west down the strip: a frame
 *   of timber, four sails of wooden slats foreshortened on their hub, and the crank behind it;
 * - `table.map`: Isolde's trestle with a map pinned out on it, pencil and her little book;
 * - `tent.wide`: Isolde's tent three tiles wide, in the Wardens' blue, the gold pennant on its pole;
 * - `blank`: nothing, for the second tile a two-tile thing stands in the way on;
 * - `blank.low`: nothing, for a tile something low beside it reaches into (a parked bike's wheel), stood on by nobody.
 */
function big(id: string, u: number): HTMLCanvasElement {
  if (id === 'blank' || id === 'blank.low') return canvas(1, 1, u)[0]
  if (id === 'cart.long' || id === 'cart.long.banner') {
    const [c, , r, o] = canvas(40, 30, u)
    // the shafts out to the left, resting on the road
    r(0, 21, 7, 1, '#6a4a2a'); r(0, 23, 7, 1, '#5a3a20')
    // the bed, its side boards, a dark gap under it
    r(5, 15, 32, 7, '#7a5434'); r(5, 15, 32, 1, '#9a7450'); r(5, 18, 32, 0.6, '#5a3a20'); r(5, 21, 32, 1, '#5a3a20')
    for (const x of [12, 20, 28]) r(x, 15, 0.8, 7, '#5a3a20')
    // the load: sacks of oats, a coil of rope, a crate stencilled for Halden
    for (const [x, w] of [[7, 7], [14, 6], [20, 7]] as const) { o(x + w / 2, 13, w / 2, 3, '#c8b48a'); r(x + 1, 11, w - 2, 1, '#d8c49a'); r(x + w / 2 - 0.5, 10, 1, 1.4, '#8a7a5a') }
    o(30.5, 13.5, 3, 2, '#a88a5a'); o(30.5, 13.5, 1.6, 1, '#7a5e3a')
    r(26, 8, 8, 6, '#9a7a4a'); r(26, 8, 8, 1, '#b89a6a'); r(27, 10, 6, 0.8, '#3a2a1a'); r(28, 12, 3, 0.8, '#3a2a1a')
    // two wheels, spoked
    for (const cx of [11, 31]) {
      o(cx, 24, 5, 5, '#4a3018'); o(cx, 24, 3.8, 3.8, '#2a3022'); o(cx, 24, 1.2, 1.2, '#9a7048')
      r(cx - 0.5, 20, 1, 8, '#8a6a42'); r(cx - 4, 23.5, 8, 1, '#8a6a42')
    }
    if (id === 'cart.long.banner') {
      // the pole lashed to the front of the bed, the banner off it hanging straight down, no wind in it
      r(6, 0, 1.4, 16, '#8a6a42'); r(6, 0, 0.6, 16, '#c8a46a'); r(5.4, 0, 2.6, 1, '#d8b84a')
      r(7.4, 1, 6, 11, '#2a5080'); r(7.4, 1, 6, 0.8, '#3e6aa0'); r(12.6, 1, 0.8, 11, '#1e3a60')
      for (let i = 0; i < 3; i++) r(7.8 + i * 2, 12, 1, 1.6, '#d8b84a')
      o(10.4, 6, 1.8, 1.8, '#d8b84a'); o(10.4, 6, 1, 1, '#2a5080')
      // a fold down it where it hangs limp
      r(9.6, 2, 0.6, 9, '#1e3a60')
    }
    outline(c)
    return c
  }
  if (id === 'cookfire' || id === 'cookfire.1') {
    const [c, , r, o] = canvas(24, 30, u)
    const alt = id === 'cookfire.1'
    // scorched ground, the ring of stones, the logs crossed in it
    o(12, 25, 9, 3.4, '#2a2418')
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; o(12 + Math.cos(a) * 7.5, 25 + Math.sin(a) * 2.6, 1.6, 1.2, '#8a8478') }
    r(7, 24, 10, 1.4, '#4a3018'); r(9, 23, 7, 1.4, '#5a3a20')
    // the fire: orange round a yellow heart, its tongues one way or the other
    o(12, 22, 4, 2.6, '#c84a1a')
    for (const [x, h] of (alt ? [[9.5, 5], [12, 8], [14.5, 4]] : [[9.5, 4], [12, 7], [14.5, 6]]) as [number, number][]) r(x - 1, 22 - h, 2, h, '#e8782a')
    r(alt ? 11.5 : 12, alt ? 16.5 : 17.5, 1, 4, '#f2c060'); r(alt ? 9 : 14, 20, 1, 2, '#f2c060'); r(11, 21, 2, 1.4, '#ffe8a0')
    // the iron tripod over it, and the pot hung from it, oats in it, steaming
    r(4, 8, 1, 20, '#2a2a30'); r(19, 8, 1, 20, '#2a2a30'); r(4, 8, 16, 1, '#2a2a30')
    r(11.5, 9, 1, 4, '#3a3a44')
    o(12, 15, 4.4, 3, '#2e2e36'); r(7.6, 12.4, 8.8, 1, '#4a4a56'); r(8.4, 12, 7.2, 0.8, '#c8b48a')
    r(alt ? 10 : 13, alt ? 9.5 : 10, 1, 1, '#d8dce4'); r(alt ? 13 : 10, alt ? 7.5 : 8, 1, 1, '#c8ccd4')
    outline(c)
    return c
  }
  if (id === 'fan.side' || id === 'fan.side.1' || id === 'fan.side.2') {
    // (Chapter 8 round 2) a big round sail anyone reads as a fan at once: six blades of wooden slats, seen
    // three-quarter on so the circle shows, up on a short A-frame with the crank handle at the back. Two tiles tall
    // (the canvas 46 high, its foot at row 44); `.1` and `.2` are the sail turned a third and two thirds of a blade on
    const turn = id === 'fan.side.1' ? 1 : id === 'fan.side.2' ? 2 : 0
    const [c, , r, o] = canvas(24, 46, u)
    const cx = 11, cy = 14, RX = 8.2, RY = 10
    // the A-frame: two raked legs from under the hub, a cross brace, feet on a sledge so it can be dragged about
    for (let k = 0; k <= 20; k++) {
      const t = k / 20
      r(cx - 1 - t * 6, cy + 9 + t * 21, 1.6, 1.4, '#6a4a2a'); r(cx + 0.4 + t * 6, cy + 9 + t * 21, 1.6, 1.4, '#5a3a20')
    }
    r(5.6, 33, 12, 1.2, '#6a4a2a'); r(3, 42.4, 18, 1.6, '#4a3018'); r(3, 42.4, 18, 0.6, '#6a4a2a')
    // the crank behind it, to the east: an arm off the axle and a handle sticking out for whoever's paid to turn it
    r(cx + 1, cy - 0.5, 8, 1.2, '#3a3a46'); r(cx + 8.4, cy - 0.5, 1.2, 5, '#3a3a46'); r(cx + 7.6, cy + 4, 3, 1.6, '#7a5434')
    // six blades, each a run of slats across a spar, light and dark slats in turn; (Chapter 8 round 3) no ring round
    // them and each blade narrow, so the salt shows between them and it reads as a fan turning, not a cart wheel
    for (let b = 0; b < 6; b++) {
      const a = (b / 6) * Math.PI * 2 + (turn / 3) * (Math.PI / 3)
      const ca = Math.cos(a), sa = Math.sin(a)
      for (let k = 0; k <= 7; k++) {
        const d = 2 + k * 0.85, w = 0.5 + k * 0.2
        const x = cx + ca * d * (RX / RY), y = cy + sa * d
        // a slat across the spar: a short bar at right angles to the blade
        for (let j = -1; j <= 1; j++) r(x - sa * j * w * (RX / RY) - 0.5, y + ca * j * w - 0.5, 1.1, 1.1, k % 2 ? '#d8b884' : '#a8885a')
      }
      for (let k = 0; k <= 8; k++) r(cx + ca * (1.5 + k) * (RX / RY) - 0.4, cy + sa * (1.5 + k) - 0.4, 0.9, 0.9, '#6a4a2a')
    }
    // the hub
    o(cx, cy, 1.8, 1.8, '#2a2a34'); o(cx, cy, 0.9, 0.9, '#c8a040')
    outline(c)
    return c
  }
  if (id === 'table.map') {
    const [c, , r] = canvas(24, 30, u)
    // a trestle on two crossed legs, a board on it with the valley's map pinned out: red roads, some crossed in black
    r(5, 20, 1.4, 8, '#5a3a20'); r(17.6, 20, 1.4, 8, '#5a3a20'); r(7, 21, 1.4, 7, '#4a3018'); r(15.6, 21, 1.4, 7, '#4a3018')
    r(2, 16, 20, 4, '#8a6a42'); r(2, 16, 20, 1, '#a8885a'); r(2, 19, 20, 1, '#5a3a20')
    r(4, 13.6, 16, 3, '#e8dcc0'); r(4, 13.6, 16, 0.6, '#f4ecd8')
    r(5, 15, 6, 0.5, '#be222a'); r(10, 14.4, 0.5, 2, '#be222a'); r(12, 15.4, 6, 0.5, '#be222a'); r(14, 15, 3, 0.6, '#1a1a20')
    r(17, 14.2, 2.4, 2, '#2a5080'); r(17.4, 14.6, 1.6, 1.2, '#d8b84a')
    outline(c)
    return c
  }
  if (id === 'tent.wide') {
    // three tiles wide, its peak higher: the canvas 56 x 36, the middle tile at columns 20 to 35
    const [c, , r] = canvas(56, 36, u)
    const top = 4, foot = 34, CV = '#2a5080', SH = '#1e3a60', LT = '#3e6aa0'
    r(3, foot, 50, 1, '#5a3a20')
    for (let y = top; y < foot; y++) {
      const k = (y - top) / (foot - top), half = 2 + k * 23
      r(28 - half, y, half, 1, LT); r(28, y, half, 1, CV)
      if (y > top + 1) r(28 + half - 1, y, 1, 1, SH)
    }
    // the doorway, the flap tied back, and a gold trim along the hem
    for (let y = top + (foot - top) * 0.5; y < foot; y++) {
      const k = (y - top - (foot - top) * 0.5) / ((foot - top) * 0.5), half = 0.5 + k * 4.5
      r(28 - half, y, half * 2, 1, '#1a1612')
    }
    r(31, top + (foot - top) * 0.5, 4, (foot - top) * 0.5, SH)
    r(4, foot - 1, 48, 1, '#d8b84a')
    r(27.5, top - 4, 1, 5, '#5a3a20'); r(28.5, top - 4, 6, 2, '#d8b84a'); r(28.5, top - 3, 5, 1, '#b8983a')
    for (let i = 0; i < 6; i++) { r(3 + i * 0.6, foot - 1 - i * 1.8, 0.6, 0.6, '#8a7a5a'); r(52.4 - i * 0.6, foot - 1 - i * 1.8, 0.6, 0.6, '#8a7a5a') }
    outline(c)
    return c
  }
  return canvas(1, 1, u)[0]
}
const BIG = new Set(['cart.long', 'cart.long.banner', 'cookfire', 'cookfire.1', 'fan.side', 'fan.side.1', 'fan.side.2', 'table.map', 'blank', 'blank.low', 'tent.wide'])

const cache = new Map<string, HTMLCanvasElement>()

/** A prop's sprite: dir 0 down, 1 left, 2 up, frames like the cast's; `u` pixels to the unit (the game's grid's 1.5). */
export function prop(id: string, dir: SpriteDir, frame: number, u = S): HTMLCanvasElement {
  const key = `${id}.${dir}.${frame}.${u}`
  let c = cache.get(key)
  if (!c) {
    c = id === 'grave' ? grave(u) : id === 'grave.empty' ? grave(u, true) : id === 'badger' ? badger(dir, frame, u) : BIG.has(id) ? big(id, u)
      : id === 'trike' || id === 'trike.bits' || id.startsWith('bike.rider') || id.startsWith('bike.dark') || id === 'bike.agathe' || id === 'bike.agathe.wheel' || id === 'bike.warden' || id === 'bike.loin.down' ? onTile(id, dir, u) : dressing(id, u)
    cache.set(key, c)
  }
  return c
}

/** A prop's portrait for the fight screen and dialogue, `size` pixels square: the prop drawn on the finest grid that fits. */
export function propPortrait(id: string, size: number): HTMLCanvasElement {
  const key = `${id}.portrait.${size}`
  let c = cache.get(key)
  if (!c) {
    const dir = id.startsWith('grave') ? 0 : 1
    // where the drawing sits in its 24 x 30 cell, in units, read off a one-to-one drawing
    const one = prop(id, dir, 0, 1)
    const d = one.getContext('2d')!.getImageData(0, 0, one.width, one.height).data
    let x0 = one.width, y0 = one.height, x1 = 0, y1 = 0
    for (let y = 0; y < one.height; y++) for (let x = 0; x < one.width; x++) {
      if (d[(y * one.width + x) * 4 + 3]! > 0) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y) }
    }
    const u = (size * 0.85) / Math.max(x1 - x0 + 1, y1 - y0 + 1)
    const src = prop(id, dir, 0, u)
    const [p, g] = canvas(size, size, 1)
    g.fillStyle = '#5b8a3c'
    g.fillRect(0, 0, size, size)
    const cx = ((x0 + x1 + 1) / 2) * u, cy = ((y0 + y1 + 1) / 2) * u
    g.drawImage(src, Math.round(size / 2 - cx), Math.round(size * 0.55 - cy))
    c = p
    cache.set(key, c)
  }
  return c
}
