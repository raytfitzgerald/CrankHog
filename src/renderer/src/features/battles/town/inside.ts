// Each building's inside, drawn as what it is (core/battles/hub/inside.ts; Ray, 25 December 2026: "the insides of the
// buildings also need to be unique to what they are"). Every room is laid out from the same tiles, so over the map's
// picture this paints each kind's own floor and walls, gives the furniture tiles the kind's own look (the shop's
// shelves full of stock, the café's cakes and cups, the forge's furnace and anvil, the vet's table, the gyms' arenas),
// and hangs the room's things on its top wall. Drawn once into the map's picture (hub-game.ts), in the art's 16-pixel
// tiles at the town's scale, so it costs nothing a frame. Where nobody can walk stays as it was.
import type { HubPlace } from '@core/battles/hub/kit'
import { insideOf, wallBitsOf, type InsideKind, type WallBit } from '@core/battles/hub/inside'

type G = CanvasRenderingContext2D
const TILE = 16
const OUT = '#1a1420'

function box(g: G, x: number, y: number, w: number, h: number, c: string): void {
  g.fillStyle = c
  g.fillRect(x, y, w, h)
}
function disc(g: G, x: number, y: number, r: number, c: string): void {
  g.fillStyle = c
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fill()
}
/** A box with a dark outline round it. */
function block(g: G, x: number, y: number, w: number, h: number, c: string, lit?: string): void {
  box(g, x - 1, y - 1, w + 2, h + 2, OUT)
  box(g, x, y, w, h, c)
  if (lit) box(g, x, y, w, 1, lit)
}
/** The same few numbers for the same tile every time, so the picture never shimmers between draws. */
function hash(a: number, b: number, k = 0): number {
  let h = (a * 374761393 + b * 668265263 + k * 2147483647) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
/** A checker of `c` over a box, `share` of its pixels, for texture. */
function speckle(g: G, x: number, y: number, w: number, h: number, c: string, share: number, tx: number, ty: number): void {
  g.fillStyle = c
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (hash(tx * 16 + i, ty * 16 + j, 7) < share) g.fillRect(x + i, y + j, 1, 1)
}

/* ---------- floors ---------- */

type Floor = (g: G, x: number, y: number, tx: number, ty: number) => void

const planks =
  (base: string, seam: string, grain: string): Floor =>
  (g, x, y, tx, ty) => {
    box(g, x, y, TILE, TILE, base)
    for (let j = 0; j < TILE; j += 4) box(g, x, y + j, TILE, 1, seam)
    const off = (ty * 4 + Math.floor(hash(tx, ty) * 4)) % 4
    box(g, x + ((off * 5 + tx * 7) % 16), y + 1, 1, 3, seam)
    box(g, x + ((off * 3 + tx * 11 + 8) % 16), y + 9, 1, 3, seam)
    speckle(g, x, y, TILE, TILE, grain, 0.08, tx, ty)
  }
const checker =
  (a: string, b: string): Floor =>
  (g, x, y, tx, ty) => {
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) box(g, x + i * 8, y + j * 8, 8, 8, (i + j + tx + ty) % 2 ? b : a)
  }
const squares =
  (base: string, grout: string, n = 8): Floor =>
  (g, x, y, tx, ty) => {
    box(g, x, y, TILE, TILE, base)
    for (let k = 0; k < TILE; k += n) {
      box(g, x + k, y, 1, TILE, grout)
      box(g, x, y + k, TILE, 1, grout)
    }
    speckle(g, x, y, TILE, TILE, grout, 0.03, tx, ty)
  }
const flags =
  (base: string, dark: string, lit: string): Floor =>
  (g, x, y, tx, ty) => {
    box(g, x, y, TILE, TILE, dark)
    const cut = 5 + Math.floor(hash(tx, ty) * 6)
    box(g, x + 1, y + 1, cut - 1, 7, base)
    box(g, x + cut + 1, y + 1, 14 - cut, 7, base)
    const cut2 = 4 + Math.floor(hash(tx, ty, 2) * 8)
    box(g, x + 1, y + 9, cut2 - 1, 6, base)
    box(g, x + cut2 + 1, y + 9, 14 - cut2, 6, base)
    box(g, x + 1, y + 1, cut - 1, 1, lit)
    box(g, x + cut + 1, y + 9, 14 - cut, 1, lit)
    speckle(g, x, y, TILE, TILE, dark, 0.05, tx, ty)
  }
const straw: Floor = (g, x, y, tx, ty) => {
  box(g, x, y, TILE, TILE, '#a88a52')
  speckle(g, x, y, TILE, TILE, '#94763f', 0.25, tx, ty)
  for (let k = 0; k < 8; k++) {
    const i = Math.floor(hash(tx, ty, k) * 13)
    const j = Math.floor(hash(tx, ty, k + 11) * 15)
    box(g, x + i, y + j, 3, 1, hash(tx, ty, k + 30) > 0.5 ? '#dcc07c' : '#7a5e34')
  }
}
const tatami: Floor = (g, x, y, tx, ty) => {
  const across = (tx + ty) % 2 === 0
  box(g, x, y, TILE, TILE, '#c8c07a')
  for (let k = 1; k < TILE; k += 2) {
    if (across) box(g, x, y + k, TILE, 1, '#b4ac68')
    else box(g, x + k, y, 1, TILE, '#b4ac68')
  }
  box(g, x, y, TILE, 1, '#3c5a34')
  box(g, x, y, 1, TILE, '#3c5a34')
}
const carpet =
  (base: string, mark: string): Floor =>
  (g, x, y, tx, ty) => {
    box(g, x, y, TILE, TILE, base)
    speckle(g, x, y, TILE, TILE, mark, 0.06, tx, ty)
    box(g, x + 7, y + 3, 2, 2, mark)
    box(g, x + 3, y + 7, 2, 2, mark)
    box(g, x + 11, y + 7, 2, 2, mark)
    box(g, x + 7, y + 11, 2, 2, mark)
  }
const rubber: Floor = (g, x, y, tx, ty) => {
  box(g, x, y, TILE, TILE, '#3a3e48')
  speckle(g, x, y, TILE, TILE, '#4a505c', 0.12, tx, ty)
  speckle(g, x, y, TILE, TILE, '#2c3038', 0.08, tx + 40, ty)
}
const earth: Floor = (g, x, y, tx, ty) => {
  box(g, x, y, TILE, TILE, '#6e5a3e')
  speckle(g, x, y, TILE, TILE, '#5a482e', 0.2, tx, ty)
  speckle(g, x, y, TILE, TILE, '#5f8a3e', 0.06, tx + 9, ty)
}

/* ---------- walls ---------- */

interface WallLook {
  base: string
  /** Its texture over the base. */
  kind: 'plaster' | 'tiles' | 'stone' | 'boards' | 'brick' | 'paper' | 'metal' | 'panel' | 'logs' | 'hedge'
  mark: string
  /** The skirting along the bottom. */
  skirt: string
}

function wallFace(g: G, x: number, y: number, tx: number, ty: number, w: WallLook): void {
  box(g, x, y, TILE, TILE, w.base)
  switch (w.kind) {
    case 'plaster':
      speckle(g, x, y, TILE, 12, w.mark, 0.12, tx, ty)
      break
    case 'tiles':
      for (let k = 0; k < 12; k += 4) box(g, x, y + k, TILE, 1, w.mark)
      for (let k = 0; k < TILE; k += 4) box(g, x + k + ((ty + k / 4) % 2) * 2, y, 1, 12, w.mark)
      break
    case 'stone':
      for (let row = 0; row < 3; row++) {
        box(g, x, y + row * 4 + 3, TILE, 1, w.mark)
        const off = (row + tx) % 2 ? 3 : 9
        box(g, x + off, y + row * 4, 1, 4, w.mark)
      }
      break
    case 'boards':
      for (let k = 0; k < TILE; k += 4) box(g, x + k, y, 1, 12, w.mark)
      break
    case 'brick':
      for (let row = 0; row < 4; row++) {
        box(g, x, y + row * 3 + 2, TILE, 1, w.mark)
        for (let k = row % 2 ? 2 : 6; k < TILE; k += 8) box(g, x + k, y + row * 3, 1, 3, w.mark)
      }
      break
    case 'paper':
      box(g, x, y, TILE, 1, w.mark)
      box(g, x + 7, y, 2, 12, w.mark)
      for (let k = 3; k < 12; k += 4) box(g, x, y + k, TILE, 1, w.mark)
      break
    case 'metal':
      for (let k = 1; k < TILE; k += 3) box(g, x + k, y, 1, 12, w.mark)
      break
    case 'panel':
      box(g, x + 1, y + 2, 6, 8, w.mark)
      box(g, x + 9, y + 2, 6, 8, w.mark)
      box(g, x + 2, y + 3, 4, 6, w.base)
      box(g, x + 10, y + 3, 4, 6, w.base)
      break
    case 'logs':
      for (let k = 0; k < 12; k += 4) {
        box(g, x, y + k + 3, TILE, 1, w.mark)
        if ((tx + k) % 3 === 0) disc(g, x + 2, y + k + 1.5, 1.5, w.mark)
      }
      break
    case 'hedge':
      // a tall clipped hedge, leaves in clumps: the maze's walls are outdoors
      for (let k = 0; k < 7; k++) disc(g, x + 1 + hash(tx, ty, k) * 14, y + 1 + hash(tx, ty, k + 7) * 10, 2.5, k % 2 ? w.mark : '#4a8a3a')
      break
  }
  box(g, x, y + 12, TILE, 4, w.skirt)
  box(g, x, y + 12, TILE, 1, OUT)
}

/** The wall seen from above, round the sides and along the bottom: its colour, a little texture, a dark inner edge. */
function wallTop(g: G, x: number, y: number, tx: number, ty: number, w: WallLook): void {
  box(g, x, y, TILE, TILE, w.skirt)
  box(g, x + 1, y + 1, TILE - 2, TILE - 2, w.base)
  speckle(g, x + 1, y + 1, TILE - 2, TILE - 2, w.mark, 0.05, tx, ty)
}

function windowOn(g: G, x: number, y: number, frame: string): void {
  block(g, x + 3, y + 2, 10, 8, frame)
  box(g, x + 4, y + 3, 8, 6, '#9ad0ff')
  box(g, x + 4, y + 3, 8, 2, '#c8e8ff')
  box(g, x + 7, y + 3, 1, 6, frame)
}

/* ---------- the furniture's looks ---------- */

/** A tile's furniture redrawn in the kind's look, over the kind's own floor. `run` is where it sits in a row of the same. */
type Piece = (g: G, x: number, y: number, tx: number, ty: number, run: { first: boolean; last: boolean; i: number }) => void

/** A long counter or table, joined along its row. */
const counter =
  (top: string, front: string, lit: string): Piece =>
  (g, x, y, _tx, _ty, run) => {
    const l = run.first ? 1 : 0
    const r = run.last ? 1 : 0
    box(g, x, y + 3, TILE, 12, OUT)
    box(g, x + l, y + 4, TILE - l - r, 5, top)
    box(g, x + l, y + 4, TILE - l - r, 1, lit)
    box(g, x + l, y + 9, TILE - l - r, 5, front)
    box(g, x + l, y + 9, TILE - l - r, 1, OUT)
  }

const GOODS = ['#e2574a', '#4fb0c0', '#f2c23a', '#64a852', '#8a64c4', '#e88a3a']
/** Shelves of stock: gels, shakes, Hog balls and boxes, different on every tile. */
const stockShelf: Piece = (g, x, y, tx, ty) => {
  block(g, x, y + 1, TILE, 14, '#7a4a2a')
  for (const sy of [5, 10]) {
    box(g, x, y + sy + 3, TILE, 1, '#5a3418')
    for (let i = 1; i < 15; i += 3) {
      const c = GOODS[Math.floor(hash(tx * 9 + i, ty * 5 + sy) * GOODS.length)]!
      const h = 2 + Math.floor(hash(tx + i, sy, 3) * 2)
      if (hash(tx, i, sy) < 0.25) {
        disc(g, x + i + 1, y + sy + 1.5, 1.5, '#d23a32')
        box(g, x + i, y + sy + 1, 3, 1, '#f4ece0')
      } else box(g, x + i, y + sy + 3 - h, 2, h, c)
    }
  }
  box(g, x, y + 2, TILE, 2, '#5a3418')
}
const bottleShelf: Piece = (g, x, y, tx) => {
  block(g, x, y + 1, TILE, 14, '#4a2a18')
  for (const sy of [6, 11]) {
    box(g, x, y + sy + 2, TILE, 1, '#2a1608')
    for (let i = 1; i < 15; i += 3) box(g, x + i, y + sy - 2, 2, 4, ['#3f8a4a', '#a8741a', '#6a2a2a', '#c8d8e8'][(i + tx + sy) % 4]!)
  }
}
const jarShelf =
  (glass: string, glow?: string): Piece =>
  (g, x, y, tx) => {
    block(g, x, y + 1, TILE, 14, '#6a4a2a')
    for (const sy of [6, 11]) {
      box(g, x, y + sy + 2, TILE, 1, '#4a2e16')
      for (let i = 1; i < 15; i += 4) {
        block(g, x + i, y + sy - 2, 3, 4, glow && (i + tx) % 3 === 0 ? glow : glass)
        box(g, x + i, y + sy - 3, 3, 1, '#8a6a4a')
      }
    }
  }
const toolRack: Piece = (g, x, y) => {
  block(g, x, y + 2, TILE, 12, '#5a3a22')
  box(g, x + 2, y + 4, 1, 9, '#9aa4b0')
  box(g, x + 1, y + 4, 3, 2, '#6a727e')
  box(g, x + 6, y + 4, 1, 9, '#7a4a2a')
  box(g, x + 5, y + 11, 3, 2, '#9aa4b0')
  disc(g, x + 12, y + 8, 3, '#2a2a2e')
  disc(g, x + 12, y + 8, 1, '#9aa4b0')
}
const medCabinet: Piece = (g, x, y) => {
  block(g, x, y + 1, TILE, 14, '#e8f0f0', '#ffffff')
  box(g, x + 7, y + 2, 1, 13, '#b4c4c4')
  box(g, x + 3, y + 5, 3, 1, '#d23a32')
  box(g, x + 4, y + 4, 1, 3, '#d23a32')
  box(g, x + 10, y + 9, 3, 3, '#4fb0c0')
}
const furnace: Piece = (g, x, y) => {
  block(g, x + 1, y + 1, 14, 14, '#4a4a52', '#6a6a74')
  box(g, x + 4, y + 6, 8, 7, OUT)
  box(g, x + 5, y + 7, 6, 6, '#e8501e')
  box(g, x + 6, y + 9, 4, 4, '#f2c23a')
  box(g, x + 7, y + 11, 2, 2, '#fff2c0')
  box(g, x + 6, y + 1, 4, 3, '#2a2a2e')
}
const anvil: Piece = (g, x, y, _tx, _ty, run) => {
  box(g, x + 5, y + 10, 6, 5, '#7a4a2a')
  block(g, x + 6, y + 8, 4, 3, '#4a4e58')
  block(g, x + 2, y + 5, 12, 3, '#5a5e6a', '#8a909c')
  if (run.i % 2) {
    // a wheel on the bench, waiting for truing
    disc(g, x + 8, y + 5, 5, OUT)
    disc(g, x + 8, y + 5, 4, '#9aa4b0')
    disc(g, x + 8, y + 5, 3, '#4a4e58')
    disc(g, x + 8, y + 5, 1, '#9aa4b0')
  }
}
const fishSlab: Piece = (g, x, y, tx, ty, run) => {
  counter('#dfeef6', '#6a8aa0', '#ffffff')(g, x, y, tx, ty, run)
  for (let i = 0; i < 2; i++) {
    const fx = x + 2 + i * 7
    const c = ['#8aa0b8', '#c8a07a', '#e88a6a'][(tx + i) % 3]!
    box(g, fx, y + 5, 5, 2, c)
    box(g, fx + 5, y + 4, 1, 4, c)
    box(g, fx, y + 5, 1, 1, OUT)
  }
}
const teaTable: Piece = (g, x, y, tx, ty, run) => {
  counter('#3a2a20', '#2a1c14', '#5a4030')(g, x, y + 2, tx, ty, run)
  if (run.i % 2 === 0) {
    block(g, x + 6, y + 4, 4, 3, '#e8e0d0')
    box(g, x + 10, y + 5, 1, 1, '#e8e0d0')
  } else {
    box(g, x + 3, y + 6, 2, 2, '#e8e0d0')
    box(g, x + 9, y + 6, 2, 2, '#e8e0d0')
  }
}
const cushion =
  (c: string): Piece =>
  (g, x, y) => {
    block(g, x + 3, y + 7, 10, 7, c)
    box(g, x + 7, y + 10, 2, 1, OUT)
  }
const herbTable: Piece = (g, x, y, tx, ty, run) => {
  counter('#7a5a3a', '#5a3e24', '#9a7a5a')(g, x, y, tx, ty, run)
  if (run.i % 2 === 0) {
    block(g, x + 4, y + 4, 4, 3, '#8a8a8a')
    box(g, x + 7, y + 2, 1, 3, '#6a4a2a')
  } else {
    block(g, x + 4, y + 3, 3, 4, '#bff0a0')
    block(g, x + 9, y + 4, 3, 3, '#7fd8e8')
  }
}
const examTable: Piece = (g, x, y, tx, ty, run) => {
  box(g, x + 3, y + 10, 2, 5, '#9aa4b0')
  box(g, x + 11, y + 10, 2, 5, '#9aa4b0')
  counter('#7fc8b8', '#e8f0f0', '#b0f0e0')(g, x, y - 1, tx, ty, run)
  if (run.i === 1) block(g, x + 4, y + 2, 8, 2, '#ffffff')
}
const cafeTable: Piece = (g, x, y, tx, ty, run) => {
  counter('#f2e6d4', '#8a5a32', '#ffffff')(g, x, y, tx, ty, run)
  const n = Math.floor(hash(tx, ty) * 3)
  if (n === 0) {
    block(g, x + 4, y + 4, 3, 3, '#ffffff')
    box(g, x + 5, y + 5, 1, 1, '#6a3a1a')
  } else if (n === 1) {
    block(g, x + 6, y + 3, 5, 3, '#f2c27a')
    box(g, x + 6, y + 3, 5, 1, '#e88aa0')
  }
}
const cafeCounter: Piece = (g, x, y, tx, ty, run) => {
  counter('#5a3a22', '#7a4a2a', '#8a6a4a')(g, x, y, tx, ty, run)
  if (run.i === 1) {
    // the coffee machine
    block(g, x + 3, y, 10, 7, '#c8ccd4', '#ffffff')
    box(g, x + 5, y + 4, 2, 2, OUT)
    box(g, x + 9, y + 4, 2, 2, OUT)
  } else if (run.i % 2 === 0) {
    // a cake under a glass dome
    block(g, x + 4, y + 3, 8, 4, '#f2c27a')
    box(g, x + 4, y + 3, 8, 1, '#e88aa0')
    box(g, x + 3, y + 1, 10, 1, 'rgba(220,240,255,.6)')
  } else {
    block(g, x + 5, y + 4, 2, 3, '#ffffff')
    block(g, x + 9, y + 4, 2, 3, '#ffffff')
  }
}
const innTable: Piece = (g, x, y, tx, ty, run) => {
  counter('#4a2a18', '#341c10', '#6a3e24')(g, x, y, tx, ty, run)
  if (hash(tx, ty) < 0.6) {
    block(g, x + 5, y + 3, 3, 4, '#c8a050')
    box(g, x + 5, y + 3, 3, 1, '#fff2c0')
  }
}
const fireplace: Piece = (g, x, y) => {
  block(g, x, y + 1, TILE, 14, '#6a5a52', '#8a7a72')
  box(g, x + 3, y + 6, 10, 9, OUT)
  box(g, x + 4, y + 10, 8, 4, '#e8501e')
  box(g, x + 5, y + 8, 3, 3, '#f2c23a')
  box(g, x + 9, y + 9, 2, 2, '#f2c23a')
}
const espresso: Piece = (g, x, y) => {
  block(g, x + 1, y + 6, 14, 9, '#7a4a2a')
  block(g, x + 3, y + 1, 10, 7, '#c8ccd4', '#ffffff')
  box(g, x + 5, y + 5, 2, 2, OUT)
  box(g, x + 9, y + 5, 2, 2, OUT)
}
const kettleStove: Piece = (g, x, y) => {
  block(g, x + 2, y + 7, 12, 8, '#3a3a3e')
  box(g, x + 4, y + 13, 8, 1, '#e8501e')
  block(g, x + 4, y + 2, 8, 5, '#9a6a3a')
  box(g, x + 12, y + 3, 2, 1, '#9a6a3a')
}
const parcels: Piece = (g, x, y, tx) => {
  block(g, x + 1, y + 8, 8, 7, '#c8a070')
  box(g, x + 4, y + 8, 2, 7, '#9a7040')
  block(g, x + 8, y + 10, 7, 5, '#d8b080')
  block(g, x + 3 + (tx % 2), y + 3, 7, 5, '#b89060')
  box(g, x + 5, y + 5, 3, 1, '#ffffff')
}
const postCounter: Piece = (g, x, y, tx, ty, run) => {
  counter('#e8e0d0', '#c0452a', '#ffffff')(g, x, y, tx, ty, run)
  if (run.i === 1) {
    block(g, x + 4, y + 2, 8, 2, '#9aa4b0')
    box(g, x + 7, y + 4, 2, 2, '#6a727e')
  }
  if (run.i === 4) block(g, x + 4, y + 3, 7, 4, '#f4ece0')
}
const deskScreens: Piece = (g, x, y, tx, ty, run) => {
  counter('#3a2a5a', '#5a3a8a', '#7a5aaa')(g, x, y, tx, ty, run)
  if (run.i % 2 === 0) {
    block(g, x + 3, y, 10, 6, '#1a1a2a')
    box(g, x + 4, y + 1, 8, 4, '#4fb0c0')
    box(g, x + 4, y + 1, 4, 1, '#c8f0ff')
  }
}
const sofa =
  (c: string, lit: string): Piece =>
  (g, x, y, _tx, _ty, run) => {
    const l = run.first ? 1 : 0
    const r = run.last ? 1 : 0
    box(g, x, y + 3, TILE, 12, OUT)
    box(g, x + l, y + 4, TILE - l - r, 5, c)
    box(g, x + l, y + 4, TILE - l - r, 1, lit)
    box(g, x + l, y + 9, TILE - l - r, 5, lit)
    if (!run.last) box(g, x + 15, y + 9, 1, 5, c)
  }
const feedSacks: Piece = (g, x, y) => {
  block(g, x + 1, y + 6, 7, 9, '#d8c8a0')
  block(g, x + 7, y + 7, 7, 8, '#c8b48a')
  box(g, x + 2, y + 9, 5, 2, '#64a852')
  box(g, x + 8, y + 10, 5, 2, '#e2574a')
  block(g, x + 4, y + 2, 7, 5, '#e0d0a8')
}
const strawBed: Piece = (g, x, y, tx) => {
  box(g, x, y + 4, TILE, 11, OUT)
  box(g, x + (tx % 3 ? 0 : 1), y + 5, TILE - 1, 9, '#c8a85e')
  for (let i = 0; i < 6; i++) box(g, x + 1 + ((i * 5 + tx * 3) % 13), y + 6 + ((i * 3) % 7), 3, 1, '#e8cc84')
}
const ballBin: Piece = (g, x, y) => {
  block(g, x + 2, y + 7, 12, 8, '#8a5a32', '#b07a48')
  for (const [bx, by] of [
    [5, 6],
    [9, 6],
    [7, 3],
  ] as const) {
    disc(g, x + bx, y + by, 2.5, OUT)
    disc(g, x + bx, y + by, 2, '#d23a32')
    box(g, x + bx - 2, y + by, 4, 1, '#f4ece0')
  }
}
const coolBox: Piece = (g, x, y) => {
  block(g, x + 4, y + 7, 8, 8, '#e8eef4', '#ffffff')
  block(g, x + 5, y + 1, 6, 6, '#7fc8f0')
  box(g, x + 6, y + 2, 2, 3, '#c8f0ff')
}
const trainerBike: Piece = (g, x, y) => {
  box(g, x + 1, y + 13, 14, 2, '#2a2a2e')
  disc(g, x + 4, y + 10, 3.5, OUT)
  disc(g, x + 4, y + 10, 2.5, '#5a5e6a')
  disc(g, x + 12, y + 10, 3.5, OUT)
  disc(g, x + 12, y + 10, 2.5, '#5a5e6a')
  box(g, x + 4, y + 6, 8, 1, '#e2574a')
  box(g, x + 7, y + 6, 1, 5, '#e2574a')
  box(g, x + 4, y + 4, 3, 1, OUT)
  box(g, x + 11, y + 4, 2, 2, OUT)
}
const rockPile: Piece = (g, x, y) => {
  block(g, x + 1, y + 8, 9, 7, '#8a6a5a', '#a88a7a')
  block(g, x + 8, y + 10, 6, 5, '#7a5a4a', '#9a7a6a')
  block(g, x + 4, y + 4, 6, 5, '#9a7a6a', '#b89a8a')
}
const cableDrum: Piece = (g, x, y, tx, ty) => {
  // a wooden drum of cable on its side, the cable wound round it in black and orange, one end trailing off
  box(g, x + 1, y + 13, 14, 2, 'rgba(0,0,0,0.3)')
  box(g, x + 2, y + 2, 12, 11, '#8a6a46')
  box(g, x + 2, y + 2, 2, 11, '#a8865a')
  box(g, x + 12, y + 2, 2, 11, '#6a5034')
  for (let k = 0; k < 4; k++) box(g, x + 4, y + 3 + k * 2.5, 8, 2, (tx + ty + k) % 2 ? '#e8602e' : '#22242a')
  disc(g, x + 8, y + 7.5, 1.5, '#4a3424')
  if ((tx + ty) % 3 === 0) box(g, x + 13, y + 11, 3, 1, '#22242a')
}
const relayRack: Piece = (g, x, y, tx, ty, run) => {
  // a steel rack of relays, joined along its row, each with a row of little lights
  box(g, x, y + 1, TILE, 14, '#3a404c')
  box(g, x, y + 1, TILE, 1, '#5a6270')
  if (run.first) box(g, x, y + 1, 1, 14, '#5a6270')
  if (run.last) box(g, x + TILE - 1, y + 1, 1, 14, '#22262e')
  for (let r = 0; r < 3; r++) {
    box(g, x + 2, y + 3 + r * 4, 12, 3, '#22262e')
    for (let k = 0; k < 3; k++) box(g, x + 3 + k * 4, y + 4 + r * 4, 1, 1, (tx * 7 + ty + r * 3 + k) % 4 === 0 ? '#e8602e' : '#7ad8a0')
  }
}
const iceBlock: Piece = (g, x, y) => {
  block(g, x + 2, y + 5, 12, 10, '#c8e8f8', '#ffffff')
  box(g, x + 4, y + 7, 2, 5, '#ffffff')
  box(g, x + 9, y + 9, 3, 1, '#9ad0f0')
}
const saltSacks: Piece = (g, x, y) => {
  block(g, x + 2, y + 6, 12, 9, '#f4f0e8', '#ffffff')
  box(g, x + 4, y + 9, 8, 2, '#4f86d8')
  block(g, x + 5, y + 2, 6, 5, '#ffffff')
}
const flourSacks: Piece = (g, x, y) => {
  block(g, x + 1, y + 6, 7, 9, '#efe6d2')
  block(g, x + 8, y + 7, 6, 8, '#e4d8c0')
  box(g, x + 3, y + 9, 3, 3, '#b07a48')
  block(g, x + 4, y + 2, 6, 5, '#f4ecdc')
}
const serverRack: Piece = (g, x, y, tx) => {
  block(g, x + 2, y + 1, 12, 14, '#1e2230', '#3a4050')
  for (let k = 3; k < 14; k += 3) {
    box(g, x + 3, y + k, 10, 1, '#2c3242')
    box(g, x + 4 + ((k + tx) % 4) * 2, y + k + 1, 1, 1, '#64e07a')
    box(g, x + 11, y + k + 1, 1, 1, '#4fb0c0')
  }
}
const ropeCoil: Piece = (g, x, y) => {
  disc(g, x + 8, y + 10, 6, OUT)
  disc(g, x + 8, y + 10, 5, '#c8a868')
  disc(g, x + 8, y + 10, 3, '#a8884a')
  disc(g, x + 8, y + 10, 1.5, '#c8a868')
}
const hayBale: Piece = (g, x, y) => {
  block(g, x + 1, y + 5, 14, 10, '#d8b85e', '#f0d888')
  box(g, x + 1, y + 8, 14, 1, '#a8884a')
  box(g, x + 1, y + 12, 14, 1, '#a8884a')
}
const pottedPlant: Piece = (g, x, y) => {
  block(g, x + 5, y + 10, 6, 5, '#b8603a')
  disc(g, x + 8, y + 6, 5, OUT)
  disc(g, x + 8, y + 6, 4, '#3f8a4a')
  disc(g, x + 6, y + 5, 2, '#64a852')
}
const shellCase: Piece = (g, x, y, tx) => {
  block(g, x + 1, y + 2, 14, 13, '#c8e0e8', '#f0faff')
  for (let i = 0; i < 4; i++) disc(g, x + 4 + (i % 2) * 7, y + 6 + Math.floor(i / 2) * 5, 2, ['#f2c2b0', '#f4ece0', '#e8b07a', '#c8a0d0'][(i + tx) % 4]!)
}
const oars: Piece = (g, x, y) => {
  box(g, x + 4, y + 1, 1, 13, '#9a6a3a')
  box(g, x + 3, y + 10, 3, 5, '#b07a48')
  box(g, x + 10, y + 2, 1, 12, '#9a6a3a')
  box(g, x + 9, y + 11, 3, 4, '#b07a48')
}
const woodpile: Piece = (g, x, y) => {
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3 - (r === 2 ? 1 : 0); c++) disc(g, x + 4 + c * 4 + (r === 2 ? 2 : 0), y + 13 - r * 4, 2, '#b07a48')
}

/* ---------- Rook's gym: the harbour's own things ---------- */

/** Netting: a crosshatch of cord over `w` by `h`. */
function netting(g: G, x: number, y: number, w: number, h: number, cord: string): void {
  for (let i = 0; i < w; i += 3) box(g, x + i, y, 1, h, cord)
  for (let j = 0; j < h; j += 3) box(g, x, y + j, w, 1, cord)
}
/** A heap of net with its cork floats, piled on the boards. */
const netPile: Piece = (g, x, y, tx) => {
  disc(g, x + 8, y + 11, 7, OUT)
  disc(g, x + 8, y + 11, 6, '#4a6a4e')
  disc(g, x + 6, y + 8, 4, '#5a7a5a')
  netting(g, x + 3, y + 6, 11, 9, '#2e4a34')
  disc(g, x + 4 + (tx % 3), y + 12, 1.5, '#e8702e')
  disc(g, x + 11, y + 8, 1.5, '#e8702e')
  disc(g, x + 9, y + 13, 1.5, '#f4ece0')
}
/** A wooden rack with a net hung over it to dry. */
const netRack: Piece = (g, x, y) => {
  box(g, x + 2, y, 2, 16, '#6a4a2a')
  box(g, x + 12, y, 2, 16, '#6a4a2a')
  box(g, x + 1, y + 1, 14, 2, '#8a6a42')
  box(g, x + 3, y + 3, 10, 11, '#3e5a42')
  netting(g, x + 3, y + 3, 10, 11, '#6a8a6a')
  box(g, x + 5, y + 13, 2, 2, '#e8702e')
  box(g, x + 9, y + 13, 2, 2, '#e8702e')
}
/** The mending table, a net spread over it and the needle stuck in. */
const mendTable: Piece = (g, x, y, _tx, _ty, run) => {
  block(g, x + (run.first ? 1 : 0), y + 5, TILE - (run.first ? 1 : 0) - (run.last ? 1 : 0), 8, '#8a6a42', '#a8844e')
  netting(g, x + (run.first ? 2 : 0), y + 6, TILE - (run.first ? 2 : 0) - (run.last ? 2 : 0), 6, '#3e5a42')
  if (run.first) box(g, x + 3, y + 13, 2, 3, '#5a3e24')
  if (run.last) box(g, x + 11, y + 13, 2, 3, '#5a3e24')
  if (run.i === 0) box(g, x + 9, y + 4, 1, 4, '#d8d8e0')
}
/** Two barrels of tar and floats. */
const barrels: Piece = (g, x, y) => {
  for (const bx of [1, 8]) {
    block(g, x + bx, y + 4, 7, 11, '#7a4a2a', '#9a6a3a')
    box(g, x + bx, y + 6, 7, 1, '#3a2a1a')
    box(g, x + bx, y + 12, 7, 1, '#3a2a1a')
  }
  box(g, x + 2, y + 3, 5, 1, '#2a2a2a')
}
/**
 * The slipway's barriers, laid in rows: an upturned hull, then crates, then posts with a rope slung between, so the
 * way up winds round real things rather than a row of coins.
 */
const slipBarrier: Piece = (g, x, y, tx, ty, run) => {
  const part = Math.floor(run.i / 4) % 3
  const start = run.i % 4 === 0 || run.first
  const end = run.i % 4 === 3 || run.last
  if (part === 0) {
    // an upturned hull, bow at one end
    const l = start ? 4 : 0
    const r = end ? 4 : 0
    box(g, x + l, y + 5, TILE - l - r, 10, OUT)
    box(g, x + l, y + 6, TILE - l - r, 8, '#2e5a8a')
    box(g, x + l, y + 6, TILE - l - r, 2, '#4a7aaa')
    box(g, x + l, y + 12, TILE - l - r, 2, '#f4ece0')
    if (start) disc(g, x + 5, y + 10, 4, '#2e5a8a')
    if (end) disc(g, x + 11, y + 10, 4, '#2e5a8a')
    box(g, x, y + 14, TILE, 2, 'rgba(0,0,0,.25)')
  } else if (part === 1) {
    const k = hash(tx, ty, 5)
    block(g, x + 1, y + 4, 14, 11, k > 0.5 ? '#9a7040' : '#8a6038', '#b8884e')
    box(g, x + 1, y + 9, 14, 1, '#5a3e24')
    box(g, x + 7, y + 4, 1, 11, '#5a3e24')
    if (k > 0.7) block(g, x + 4, y, 8, 5, '#a87a48', '#c8985e')
  } else {
    // posts and a rope slung between them
    if (start || run.i % 2 === 0) {
      block(g, x + 6, y + 3, 4, 12, '#5a4a3a', '#7a6a5a')
      disc(g, x + 8, y + 3, 2.5, '#3a3a40')
    }
    g.strokeStyle = '#c8a46a'
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(x + (start ? 8 : 0), y + 6)
    g.quadraticCurveTo(x + 8, y + 10, x + (end ? 8 : TILE), y + 6)
    g.stroke()
  }
}
/** A boat up on its cradle on the slipway, bow to the left. */
const slipBoat: Piece = (g, x, y, _tx, _ty, run) => {
  box(g, x + 2, y + 13, 3, 3, '#5a3e24')
  box(g, x + 11, y + 13, 3, 3, '#5a3e24')
  const l = run.first ? 4 : 0
  const r = run.last ? 2 : 0
  box(g, x + l, y + 3, TILE - l - r, 10, OUT)
  box(g, x + l, y + 4, TILE - l - r, 8, '#b8462e')
  box(g, x + l, y + 4, TILE - l - r, 1, '#f4ece0')
  box(g, x + l, y + 5, TILE - l - r, 3, '#6a4a2a')
  if (run.first) disc(g, x + 5, y + 8, 4, '#b8462e')
  if (run.i === 1) {
    box(g, x + 7, y - 10, 1, 14, '#4a3a2a')
    box(g, x + 8, y - 9, 6, 7, '#f4ece0')
  }
  if (run.last) box(g, x + 13, y + 6, 2, 3, '#3a3a40')
}
/** An iron bollard with a turn of rope round it. */
const bollard: Piece = (g, x, y) => {
  disc(g, x + 8, y + 12, 5, 'rgba(0,0,0,.25)')
  block(g, x + 5, y + 4, 6, 9, '#2e3238', '#4a5058')
  box(g, x + 4, y + 3, 8, 2, '#3a3e46')
  box(g, x + 5, y + 8, 6, 2, '#c8a46a')
}

/** Each kind's look: its floor, its walls, the rugs and arena, and the furniture tiles it redraws. */
interface Look {
  floor: Floor
  wall: WallLook
  /** The rug tiles: the gyms' arenas, the track's lanes. */
  rug?: Floor
  pieces?: Partial<Record<string, Piece>>
}

const HOME_PAPERS: readonly WallLook[] = [
  { base: '#d8c8a8', kind: 'plaster', mark: '#c4b494', skirt: '#6a4a2a' },
  { base: '#c8d8c0', kind: 'paper', mark: '#b0c4a8', skirt: '#4a5a3a' },
  { base: '#e0c8c0', kind: 'paper', mark: '#ccb0a6', skirt: '#6a3a32' },
  { base: '#c8d0e0', kind: 'plaster', mark: '#b0b8cc', skirt: '#3a4a6a' },
  { base: '#e4d8b0', kind: 'boards', mark: '#ccbe94', skirt: '#6a5a32' },
]
const HOME_FLOORS: readonly Floor[] = [
  planks('#8a5a34', '#6a4024', '#9a6a40'),
  planks('#a8784a', '#86582e', '#b8885a'),
  planks('#6a4a30', '#4a3020', '#7a5a3e'),
]

/** A gym's arena, where the rug was: each place's own ground with the leader's ring painted on. */
function arena(ground: Floor, line: string): Floor {
  return (g, x, y, tx, ty) => {
    ground(g, x, y, tx, ty)
    // the ring: a line round the arena's edge (tiles 4..10 by 3..7), and the centre spot
    if (tx === 4) box(g, x + 1, y, 1, TILE, line)
    if (tx === 10) box(g, x + 14, y, 1, TILE, line)
    if (ty === 3) box(g, x, y + 1, TILE, 1, line)
    if (ty === 7) box(g, x, y + 14, TILE, 1, line)
    if (tx === 7 && ty === 5) {
      box(g, x + 4, y + 7, 8, 2, line)
      box(g, x + 7, y + 4, 2, 8, line)
    }
  }
}
const water: Floor = (g, x, y, tx, ty) => {
  box(g, x, y, TILE, TILE, '#3a6a8a')
  speckle(g, x, y, TILE, TILE, '#4a7c9c', 0.2, tx, ty)
  box(g, x + ((tx * 5) % 10), y + 4 + ((ty * 3) % 6), 5, 1, '#8ac0e0')
}
const deck = planks('#7a6a58', '#5a4c3e', '#8a7a68')
const lawn: Floor = (g, x, y, tx, ty) => {
  box(g, x, y, TILE, TILE, (tx + ty) % 2 ? '#5c9a46' : '#64a84c')
  speckle(g, x, y, TILE, TILE, '#4a8838', 0.1, tx, ty)
}
const grid: Floor = (g, x, y) => {
  box(g, x, y, TILE, TILE, '#141826')
  box(g, x, y, TILE, 1, '#2a4a7a')
  box(g, x, y, 1, TILE, '#2a4a7a')
  box(g, x + 8, y + 8, 1, 1, '#4fb0c0')
}
const lavaRock: Floor = (g, x, y, tx, ty) => {
  flags('#6a4a3e', '#3a2620', '#8a6a5a')(g, x, y, tx, ty)
  if (hash(tx, ty, 5) < 0.35) box(g, x + 2 + Math.floor(hash(tx, ty, 6) * 10), y + 8, 4, 1, '#e8501e')
}
const salt: Floor = (g, x, y, tx, ty) => {
  box(g, x, y, TILE, TILE, '#f0ece2')
  speckle(g, x, y, TILE, TILE, '#dcd6c8', 0.15, tx, ty)
  if (hash(tx, ty) < 0.3) box(g, x + 3, y + 5, 7, 1, '#d4cebe')
}
const snow: Floor = (g, x, y, tx, ty) => {
  box(g, x, y, TILE, TILE, '#e8f0f8')
  speckle(g, x, y, TILE, TILE, '#c8d8e8', 0.12, tx, ty)
}

const LOOKS: Record<Exclude<InsideKind, 'home'>, Look> = {
  shop: {
    floor: checker('#e8e0d0', '#3a4a5a'),
    wall: { base: '#4fb0c0', kind: 'brick', mark: '#3f909e', skirt: '#2a5a6a' },
    pieces: { s: stockShelf, T: counter('#f2c23a', '#a8741a', '#ffe48a'), k: ballBin },
  },
  cafe: {
    floor: checker('#c8603a', '#e8d8c0'),
    wall: { base: '#f2e6d4', kind: 'tiles', mark: '#dccfba', skirt: '#3f8a4a' },
    // the long row up front is the counter (coffee machine, cakes); the rest are tables
    pieces: { s: pottedPlant, v: espresso, T: (g, x, y, tx, ty, run) => (ty === 2 ? cafeCounter : cafeTable)(g, x, y, tx, ty, run), c: cushion('#3f8a4a') },
  },
  inn: {
    floor: planks('#4a2e1c', '#2e1a0e', '#5a3a24'),
    wall: { base: '#6a3e24', kind: 'panel', mark: '#4a2a14', skirt: '#2e1a0e' },
    pieces: { s: bottleShelf, v: fireplace, T: (g, x, y, tx, ty, run) => (ty === 2 ? counter('#6a3e24', '#4a2a18', '#8a5a3a') : innTable)(g, x, y, tx, ty, run), c: cushion('#8a2a2a') },
  },
  pen: {
    floor: straw,
    wall: { base: '#9a7a4a', kind: 'boards', mark: '#7a5a32', skirt: '#4a3418' },
    pieces: { h: strawBed, k: feedSacks },
  },
  post: {
    floor: squares('#b8c4d0', '#98a4b0'),
    wall: { base: '#f0e6d8', kind: 'plaster', mark: '#e0d4c4', skirt: '#c0452a' },
    pieces: { T: postCounter, k: parcels },
  },
  hall: {
    floor: carpet('#4a2e6a', '#6a4a8a'),
    wall: { base: '#2e2048', kind: 'panel', mark: '#4a3a6a', skirt: '#1a1030' },
    pieces: { T: deskScreens, b: sofa('#8a2a4a', '#a84a6a') },
  },
  track: {
    floor: rubber,
    wall: { base: '#e8eef4', kind: 'metal', mark: '#c8d4e0', skirt: '#2a5aa8' },
    rug: (g, x, y, tx, ty) => {
      box(g, x, y, TILE, TILE, '#c84a32')
      speckle(g, x, y, TILE, TILE, '#a83a26', 0.15, tx, ty)
      box(g, x + 7, y, 1, TILE, '#f4ece0')
    },
    pieces: { b: trainerBike },
  },
  fish: {
    floor: squares('#dfe8ee', '#b8c8d4'),
    wall: { base: '#eef4f8', kind: 'tiles', mark: '#c8d8e4', skirt: '#4a6a8a' },
    pieces: { T: fishSlab, s: jarShelf('#c8e0e8'), v: coolBox },
  },
  forge: {
    floor: flags('#5a5a62', '#34343a', '#6e6e78'),
    wall: { base: '#4a4044', kind: 'stone', mark: '#2e2628', skirt: '#1e1a1c' },
    pieces: { v: furnace, T: anvil, s: toolRack, k: woodpile, d: toolRack },
  },
  tea: {
    floor: tatami,
    wall: { base: '#f0ead8', kind: 'paper', mark: '#5a4030', skirt: '#3a2a20' },
    pieces: { T: teaTable, c: cushion('#a83a3a'), v: kettleStove, s: jarShelf('#3f8a4a') },
  },
  herbs: {
    floor: earth,
    wall: { base: '#5a7a4a', kind: 'logs', mark: '#3e5a32', skirt: '#2a3a20' },
    pieces: { T: herbTable, s: jarShelf('#7a9a6a', '#bff0a0'), v: kettleStove },
  },
  vet: {
    floor: squares('#eef4f2', '#cfdcd8'),
    wall: { base: '#bfe6dc', kind: 'tiles', mark: '#a4d0c4', skirt: '#4a8a7a' },
    pieces: { T: examTable, s: medCabinet, d: medCabinet },
  },
  boat: {
    floor: deck,
    wall: { base: '#5a7a9a', kind: 'boards', mark: '#46647e', skirt: '#2a3e52' },
    pieces: { s: oars, d: ropeCoil },
  },
  shells: {
    floor: planks('#e0d4b8', '#c4b896', '#ece2c8'),
    wall: { base: '#8ac8d8', kind: 'boards', mark: '#72b0c0', skirt: '#3a7a8a' },
    pieces: { s: shellCase, d: shellCase },
  },
  hut: {
    floor: planks('#7a5a3e', '#5a3e28', '#8a6a4e'),
    wall: { base: '#8a6a4a', kind: 'logs', mark: '#6a4e32', skirt: '#3a2a1a' },
    pieces: { s: woodpile },
  },
  'gym.yard': {
    floor: straw,
    wall: { base: '#a8402e', kind: 'boards', mark: '#86301e', skirt: '#4a1e14' },
    rug: arena((g, x, y, tx, ty) => {
      box(g, x, y, TILE, TILE, '#8a6a42')
      speckle(g, x, y, TILE, TILE, '#6e5232', 0.22, tx, ty)
    }, '#f4ece0'),
    pieces: { k: hayBale },
  },
  'gym.quay': {
    // the end of the pier: old boards round a pool with a cross of decking, bollards at the corners
    floor: planks('#7a6a58', '#54473a', '#8e7e6a'),
    wall: { base: '#6a7a84', kind: 'stone', mark: '#4a5860', skirt: '#2a343a' },
    rug: (g, x, y, tx, ty) => (ty === 5 || tx === 7 ? deck(g, x, y, tx, ty) : water(g, x, y, tx, ty)),
    pieces: { k: bollard },
  },
  'gym.green': {
    floor: planks('#c8a070', '#a8804e', '#d8b080'),
    wall: { base: '#3f7a34', kind: 'plaster', mark: '#346a2a', skirt: '#1e4218' },
    rug: (g, x, y, tx, ty) => {
      lawn(g, x, y, tx, ty)
      if (ty === 4 || ty === 6) box(g, x, y + 7, TILE, 1, '#f4ece0')
      if (tx === 10) checker('#f4ece0', OUT)(g, x + 12, y, tx, ty)
    },
    pieces: { k: trainerBike },
  },
  'gym.mill': {
    floor: planks('#9a7a58', '#7a5a3a', '#aa8a68'),
    wall: { base: '#c8b898', kind: 'stone', mark: '#a89878', skirt: '#5a4a32' },
    rug: (g, x, y, tx, ty) => {
      flags('#a8a090', '#7a7264', '#c0b8a8')(g, x, y, tx, ty)
      const d = Math.hypot(tx - 7, ty - 5)
      if (d < 1.6) {
        box(g, x, y, TILE, TILE, '#9a9284')
        speckle(g, x, y, TILE, TILE, '#7a7264', 0.15, tx, ty)
      }
    },
    pieces: { k: flourSacks },
  },
  'gym.mast': {
    floor: (g, x, y, tx, ty) => {
      box(g, x, y, TILE, TILE, '#2a2e3a')
      for (let k = 0; k < TILE; k += 8) box(g, x + k, y, 1, TILE, '#1e222c')
      speckle(g, x, y, TILE, TILE, '#363b4a', 0.08, tx, ty)
    },
    wall: { base: '#3a4050', kind: 'metal', mark: '#2c3240', skirt: '#14161e' },
    rug: grid,
    pieces: { k: serverRack },
  },
  'gym.quarry': {
    floor: flags('#8a6a5a', '#5a4238', '#a88a7a'),
    wall: { base: '#7a5a4a', kind: 'stone', mark: '#5a4034', skirt: '#2e2018' },
    rug: arena(lavaRock, '#f2c23a'),
    pieces: { k: rockPile },
  },
  'gym.flats': {
    floor: planks('#d8ccb4', '#bcae94', '#e4d8c2'),
    wall: { base: '#e8e2d4', kind: 'boards', mark: '#d0c8b6', skirt: '#4f86d8' },
    rug: (g, x, y, tx, ty) => {
      salt(g, x, y, tx, ty)
      if (ty === 3) checker('#ffffff', OUT)(g, x, y, tx, ty)
    },
    pieces: { k: saltSacks },
  },
  'gym.peak': {
    floor: planks('#6a4e38', '#4a3424', '#7a5e46'),
    wall: { base: '#7a6a5a', kind: 'logs', mark: '#5a4a3a', skirt: '#2e241a' },
    rug: arena(snow, '#4f86d8'),
    pieces: { k: iceBlock },
  },
}

/* ---------- Millbrook's gym rooms: Mags's goose run and hedge maze, Otto's sack store, stone floor and gear loft ---------- */

const gooseFence: Piece = (g, x, y, tx, ty, run) => {
  // a wire pen: posts, two wires, and now and then a goose looking over it
  box(g, x, y + 5, TILE, 1, '#c8c8c0')
  box(g, x, y + 10, TILE, 1, '#c8c8c0')
  if (run.first || run.i % 2 === 0) block(g, x + 1, y + 3, 2, 11, '#8a6a42')
  if (run.last) block(g, x + 13, y + 3, 2, 11, '#8a6a42')
  if (hash(tx, ty, 3) < 0.4) {
    block(g, x + 6, y + 6, 7, 6, '#f4f2ec')
    block(g, x + 8, y + 1, 2, 6, '#f4f2ec')
    box(g, x + 7, y + 2, 1, 1, OUT)
    box(g, x + 5, y + 2, 3, 2, '#e8902e')
  }
  box(g, x, y + 14, TILE, 2, 'rgba(0,0,0,.2)')
}
const gooseCoop: Piece = (g, x, y) => {
  block(g, x + 2, y + 5, 12, 10, '#a8603a', '#c8805a')
  g.fillStyle = OUT
  g.beginPath()
  g.moveTo(x, y + 6)
  g.lineTo(x + 8, y)
  g.lineTo(x + 16, y + 6)
  g.fill()
  box(g, x + 6, y + 9, 4, 6, '#3a2416')
  box(g, x + 4, y + 12, 3, 2, '#f4ece0')
}
const waterTrough: Piece = (g, x, y) => {
  block(g, x + 1, y + 7, 14, 7, '#7a7a82', '#9a9aa2')
  box(g, x + 2, y + 8, 12, 3, '#4f86d8')
  box(g, x + 4, y + 9, 3, 1, '#a8d0f0')
}
const hedge: Piece = (g, x, y, tx, ty) => {
  block(g, x, y + 2, TILE, 13, '#2e6a2a', '#4a8a3a')
  for (let i = 0; i < 6; i++) disc(g, x + 2 + hash(tx, ty, i) * 12, y + 4 + hash(tx, ty, i + 9) * 9, 2, i % 2 ? '#3a7a32' : '#24561e')
  box(g, x, y + 14, TILE, 2, 'rgba(0,0,0,.25)')
}
const sackStack: Piece = (g, x, y, tx, ty) => {
  flourSacks(g, x, y, tx, ty, { first: false, last: false, i: 0 })
  if (hash(tx, ty, 4) < 0.5) block(g, x + 2, y - 2, 6, 5, '#e8dcc4')
}
const scales: Piece = (g, x, y) => {
  block(g, x + 3, y + 10, 10, 5, '#5a4a3a')
  box(g, x + 7, y + 2, 2, 8, OUT)
  box(g, x + 2, y + 3, 12, 1, OUT)
  block(g, x + 1, y + 5, 4, 2, '#c8a040')
  block(g, x + 11, y + 6, 4, 2, '#c8a040')
}
const millstone: Piece = (g, x, y, tx, ty) => {
  // a quarter of a stone laid flat; four tiles make one, its eye in the middle
  const cx = x + (tx % 2 ? 0 : TILE)
  const cy = y + (ty % 2 ? 0 : TILE)
  g.save()
  g.beginPath()
  g.rect(x, y, TILE, TILE)
  g.clip()
  disc(g, cx, cy, 15, OUT)
  disc(g, cx, cy, 14, '#a8a090')
  g.strokeStyle = '#7a7264'
  g.lineWidth = 1
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4
    g.beginPath()
    g.moveTo(cx + Math.cos(a) * 4, cy + Math.sin(a) * 4)
    g.lineTo(cx + Math.cos(a + 0.4) * 13, cy + Math.sin(a + 0.4) * 13)
    g.stroke()
  }
  disc(g, cx, cy, 3, '#3a3228')
  g.restore()
}
const hopper: Piece = (g, x, y) => {
  g.fillStyle = OUT
  g.beginPath()
  g.moveTo(x + 1, y + 2)
  g.lineTo(x + 15, y + 2)
  g.lineTo(x + 10, y + 12)
  g.lineTo(x + 6, y + 12)
  g.fill()
  g.fillStyle = '#9a7040'
  g.beginPath()
  g.moveTo(x + 2, y + 3)
  g.lineTo(x + 14, y + 3)
  g.lineTo(x + 9, y + 11)
  g.lineTo(x + 7, y + 11)
  g.fill()
  box(g, x + 3, y + 3, 10, 2, '#efe6d2')
  box(g, x + 7, y + 12, 2, 4, '#5a3e24')
}
const cog: Piece = (g, x, y, tx, ty, run) => {
  // a shaft along the row, and on it, in turn, a big cog and a small one
  box(g, x, y + 7, TILE, 3, '#5a4a3a')
  const big = run.i % 2 === 0
  const r = big ? 7 : 5
  const cx = x + 8
  const cy = y + 8
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4 + (big ? 0 : 0.4)
    box(g, cx + Math.cos(a) * r - 1, cy + Math.sin(a) * r - 1, 3, 3, OUT)
  }
  disc(g, cx, cy, r, OUT)
  disc(g, cx, cy, r - 1, big ? '#8a6a42' : '#a8884e')
  disc(g, cx, cy, 2, '#3a2a1a')
  box(g, x, y + 14, TILE, 2, 'rgba(0,0,0,.2)')
  void tx
  void ty
}

const fan: Piece = (g, x, y, tx, ty, run) => {
  // a column of big fans in a steel frame, one to a tile, blades caught mid-turn
  box(g, x + 1, y, 14, TILE, '#5a6270')
  box(g, x + 2, y + (run.first ? 1 : 0), 12, TILE - (run.first ? 1 : 0) - (run.last ? 1 : 0), '#2a2e36')
  disc(g, x + 8, y + 8, 6, '#3a404c')
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI * 2) / 3 + ty * 0.7
    g.fillStyle = '#c8d0dc'
    g.beginPath()
    g.ellipse(x + 8 + Math.cos(a) * 3, y + 8 + Math.sin(a) * 3, 3, 1.5, a, 0, Math.PI * 2)
    g.fill()
  }
  disc(g, x + 8, y + 8, 1.5, '#e8602e')
  void tx
}
const streamerPost: Piece = (g, x, y, tx, ty, run) => {
  // a post with streamers blowing away from the fans, so you can see the wind
  box(g, x + 6, y, 3, TILE, OUT)
  box(g, x + 7, y, 1, TILE, '#c8ccd2')
  if (run.first) block(g, x + 4, y, 7, 3, '#5a6270')
  const c = (tx + ty) % 2 ? '#e8602e' : '#f4f0e6'
  for (let k = 0; k < 2; k++) {
    const sy = y + 3 + k * 6
    g.fillStyle = c
    g.beginPath()
    g.moveTo(x + 6, sy)
    g.lineTo(x - 3, sy + 1)
    g.lineTo(x - 1, sy + 2)
    g.lineTo(x - 4, sy + 3)
    g.lineTo(x + 6, sy + 3)
    g.fill()
  }
  if (run.last) box(g, x + 3, y + 14, 9, 2, 'rgba(0,0,0,.25)')
}
const sailRack: Piece = (g, x, y, tx, ty, run) => {
  // a rack of land yacht sails stood on end, a bar along the top, each sail its own colours
  box(g, x, y + 2, TILE, 2, OUT)
  box(g, x, y + 2, TILE, 1, '#8a8e96')
  const cols = ['#f4f0e6', '#e86a8a', '#4f86d8', '#f2c23a']
  const c = cols[(tx + ty * 2) % cols.length]!
  g.fillStyle = OUT
  g.beginPath()
  g.moveTo(x + 2, y + 4)
  g.lineTo(x + 14, y + 4)
  g.lineTo(x + 8, y + 15)
  g.fill()
  g.fillStyle = c
  g.beginPath()
  g.moveTo(x + 3, y + 5)
  g.lineTo(x + 13, y + 5)
  g.lineTo(x + 8, y + 14)
  g.fill()
  box(g, x + 7, y + 4, 2, 11, '#5a4a3a')
  if (run.first || run.last) box(g, x + (run.first ? 0 : 14), y + 2, 2, 14, '#5a6270')
  void ty
}
const sailBags: Piece = (g, x, y) => {
  block(g, x + 1, y + 6, 8, 9, '#4f86d8')
  block(g, x + 7, y + 4, 8, 11, '#e8602e')
  box(g, x + 9, y + 6, 4, 1, '#f4f0e6')
  box(g, x + 3, y + 8, 4, 1, '#f4f0e6')
}
const oreCart: Piece = (g, x, y) => {
  // a little ore cart on a stub of rail, heaped with the good stone
  box(g, x, y + 14, TILE, 1, '#5a4a40')
  box(g, x + 3, y + 13, 1, 3, '#8a7a6a')
  box(g, x + 12, y + 13, 1, 3, '#8a7a6a')
  block(g, x + 2, y + 6, 12, 7, '#5a5e66', '#7a7e88')
  box(g, x + 2, y + 9, 12, 1, '#3a3e46')
  disc(g, x + 5, y + 13, 2, OUT)
  disc(g, x + 11, y + 13, 2, OUT)
  block(g, x + 3, y + 3, 5, 4, '#a88a7a', '#c8aa9a')
  block(g, x + 7, y + 2, 5, 5, '#9a7a6a', '#b89a8a')
}
const chalkBags: Piece = (g, x, y) => {
  // chalk bags and a coil of rope on the floor
  disc(g, x + 10, y + 11, 4, '#c8a050')
  disc(g, x + 10, y + 11, 2, '#8a6a30')
  block(g, x + 2, y + 7, 5, 7, '#d84a4a', '#e86a6a')
  box(g, x + 2, y + 6, 5, 1, '#f4f0e6')
}
const climbHolds: Piece = (g, x, y, tx, ty, run) => {
  // a run of climbing boards, holds bolted on in every colour, a mat along its foot
  box(g, x, y, TILE, TILE - 3, '#c8a878')
  box(g, x, y, TILE, 1, '#a88858')
  if (run.first) box(g, x, y, 1, TILE - 3, '#8a6a40')
  if (run.last) box(g, x + TILE - 1, y, 1, TILE - 3, '#8a6a40')
  const holds = ['#e8602e', '#4f86d8', '#f2c23a', '#5aa04a', '#d84a8a']
  for (let k = 0; k < 3; k++) {
    const hx = x + 2 + ((tx * 5 + k * 6 + ty) % 12)
    const hy = y + 2 + ((tx * 3 + k * 4) % 9)
    disc(g, hx, hy, 1.5, holds[(tx + k * 2 + ty) % holds.length]!)
  }
  box(g, x, y + TILE - 3, TILE, 3, '#3a5a8a')
  box(g, x, y + TILE - 3, TILE, 1, '#5a7aaa')
}

const bootRack: Piece = (g, x, y, tx, _ty, run) => {
  // a bench of boots in pairs, frost on the toes, crampons hung over the back rail
  box(g, x, y + 3, TILE, 2, OUT)
  box(g, x, y + 3, TILE, 1, '#8a6a4a')
  box(g, x, y + 11, TILE, 3, '#6a4e36')
  box(g, x, y + 11, TILE, 1, '#8a6a4a')
  if (run.first) box(g, x + 1, y + 3, 1, 12, OUT)
  if (run.last) box(g, x + TILE - 2, y + 3, 1, 12, OUT)
  const c = ['#4a3a2a', '#7a2e22', '#2e3e5a'][tx % 3]!
  for (const bx of [2, 8]) {
    block(g, x + bx, y + 6, 3, 5, c)
    block(g, x + bx + 3, y + 7, 3, 4, c)
    box(g, x + bx, y + 6, 6, 1, '#e8f4ff')
  }
  box(g, x + 4, y + 1, 7, 1, '#9aa0aa')
  box(g, x + 4, y + 2, 1, 2, '#9aa0aa')
  box(g, x + 10, y + 2, 1, 2, '#9aa0aa')
}
const bunk: Piece = (g, x, y, tx, _ty, run) => {
  // bunks end to end: a wooden frame, a grey blanket with a stripe, a pillow at the start of each
  box(g, x, y + 2, TILE, 13, OUT)
  box(g, x, y + 3, TILE, 11, '#8a6a4a')
  box(g, x, y + 4, TILE, 9, '#7a7e88')
  box(g, x, y + 7, TILE, 2, tx % 2 ? '#a8402e' : '#4f86d8')
  if (run.first) block(g, x + 2, y + 5, 5, 6, '#f4f0e6')
  if (run.last) box(g, x + TILE - 2, y + 2, 2, 13, '#6a4e36')
}
const telescope: Piece = (g, x, y, tx) => {
  // a brass telescope on a tripod, pointed out of the window, and a stool
  box(g, x + 4, y + 9, 1, 6, OUT)
  box(g, x + 8, y + 9, 1, 6, OUT)
  box(g, x + 11, y + 9, 1, 6, OUT)
  g.save()
  g.translate(x + 8, y + 8)
  g.rotate(tx % 2 ? -0.5 : -0.3)
  box(g, -6, -2, 12, 4, OUT)
  box(g, -5, -1, 10, 2, '#d8a840')
  box(g, 3, -1, 2, 2, '#f2d070')
  g.restore()
}

/** Rooms with a look of their own, by map id: a gym's rooms on the way to its leader, each what it is. */
const ROOM_LOOKS: Readonly<Record<string, Look>> = {
  'hub.gym.quay.loft': {
    floor: planks('#8a7458', '#6a5640', '#9a8468'),
    wall: { base: '#7a6a52', kind: 'boards', mark: '#5e5040', skirt: '#3a2e22' },
    pieces: { k: netPile, s: netRack, T: mendTable, d: barrels },
  },
  'hub.gym.quay.slip': {
    floor: deck,
    wall: { base: '#5a7a9a', kind: 'boards', mark: '#46647e', skirt: '#2a3e52' },
    rug: (g, x, y, tx, ty) => {
      // the slip itself: the boards running down into the dark water at the bottom, rails either side
      deck(g, x, y, tx, ty)
      box(g, x + 3, y, 2, TILE, '#4a3a2a')
      box(g, x + 11, y, 2, TILE, '#4a3a2a')
    },
    pieces: { k: slipBarrier, b: slipBoat, d: barrels },
  },
  'hub.gym.mast.cable': {
    floor: squares('#5a606c', '#4a505c'),
    wall: { base: '#3a4050', kind: 'metal', mark: '#2c3240', skirt: '#e8602e' },
    pieces: { k: cableDrum },
  },
  'hub.gym.mast.relay': {
    floor: squares('#4a505c', '#3c424e'),
    wall: { base: '#2e3442', kind: 'metal', mark: '#222836', skirt: '#7ad8a0' },
    pieces: { s: relayRack, k: cableDrum },
  },
  'hub.gym.flats.tunnel': {
    floor: squares('#dfe2e6', '#c8ccd2'),
    wall: { base: '#e8eef4', kind: 'metal', mark: '#c8d4e0', skirt: '#e8602e' },
    pieces: { k: fan, T: streamerPost },
  },
  'hub.gym.flats.sails': {
    floor: planks('#d8ccb4', '#bcae94', '#e4d8c2'),
    wall: { base: '#f0ece2', kind: 'boards', mark: '#d8d0c0', skirt: '#4f86d8' },
    pieces: { d: sailRack, k: sailBags },
  },
  'hub.gym.quarry.shed': {
    floor: flags('#8a6a5a', '#5a4238', '#a88a7a'),
    wall: { base: '#7a6a5a', kind: 'boards', mark: '#5e5040', skirt: '#2e2018' },
    pieces: { k: rockPile, d: oreCart },
  },
  'hub.gym.quarry.wall': {
    floor: planks('#7a5e46', '#5a4232', '#8a6e56'),
    wall: { base: '#7a5a4a', kind: 'stone', mark: '#5a4034', skirt: '#2e2018' },
    pieces: { s: climbHolds, k: chalkBags },
  },
  'hub.gym.peak.boots': {
    floor: planks('#6a4e38', '#4a3424', '#7a5e46'),
    wall: { base: '#7a6a5a', kind: 'logs', mark: '#5a4a3a', skirt: '#2e241a' },
    pieces: { b: bootRack, k: iceBlock },
  },
  'hub.gym.peak.bunks': {
    floor: planks('#6a4e38', '#4a3424', '#7a5e46'),
    wall: { base: '#7a6a5a', kind: 'logs', mark: '#5a4a3a', skirt: '#2e241a' },
    pieces: { B: bunk },
  },
  'hub.gym.peak.lookout': {
    floor: planks('#7a5e46', '#5a4232', '#8a6e56'),
    wall: { base: '#8a7a6a', kind: 'logs', mark: '#6a5a4a', skirt: '#2e241a' },
    pieces: { T: telescope, k: iceBlock },
  },
  'hub.gym.yard.hay': {
    floor: straw,
    wall: { base: '#a8402e', kind: 'boards', mark: '#86301e', skirt: '#4a1e14' },
    pieces: { h: hayBale, k: feedSacks },
  },
  'hub.gym.green.run': {
    floor: straw,
    wall: { base: '#3f7a34', kind: 'boards', mark: '#346a2a', skirt: '#1e4218' },
    pieces: { k: gooseFence, d: gooseCoop, T: waterTrough },
  },
  'hub.gym.green.maze': {
    floor: (g, x, y, tx, ty) => {
      lawn(g, x, y, tx, ty)
      if ((tx + ty) % 5 === 0) box(g, x + 5, y + 6, 2, 2, '#f4ece0')
    },
    wall: { base: '#2e6a2a', kind: 'hedge', mark: '#24561e', skirt: '#1e4218' },
    pieces: { k: hedge },
  },
  'hub.gym.mill.sacks': {
    floor: planks('#b8a080', '#98805e', '#c8b494'),
    wall: { base: '#c8b898', kind: 'stone', mark: '#a89878', skirt: '#5a4a32' },
    pieces: { k: sackStack, T: scales, d: flourSacks },
  },
  'hub.gym.mill.stones': {
    floor: flags('#a8a090', '#7a7264', '#c0b8a8'),
    wall: { base: '#c8b898', kind: 'stone', mark: '#a89878', skirt: '#5a4a32' },
    pieces: { T: millstone, v: hopper },
  },
  'hub.gym.mill.gears': {
    floor: planks('#7a5a3a', '#5a3e24', '#8a6a4a'),
    wall: { base: '#8a6a4a', kind: 'boards', mark: '#6a4e32', skirt: '#3a2a1a' },
    pieces: { k: cog, d: barrels },
  },
}

function lookOf(kind: InsideKind, mapId: string): Look {
  const own = ROOM_LOOKS[mapId]
  if (own) return own
  if (kind !== 'home') return LOOKS[kind]
  // homes keep their furniture, each with its own paper and floor so no two in a town look alike
  let h = 0
  for (const ch of mapId) h = (h * 31 + ch.charCodeAt(0)) | 0
  const n = Math.abs(h)
  return { floor: HOME_FLOORS[n % HOME_FLOORS.length]!, wall: HOME_PAPERS[(n >> 3) % HOME_PAPERS.length]!, pieces: { k: pottedPlant } }
}

/* ---------- on the wall ---------- */

const BANNERS = ['#b8322a', '#2a5aa8', '#3f8a4a', '#a8741a', '#5a3a8a', '#4f86d8', '#1a1420']

function wallBit(g: G, b: WallBit, x: number, y: number): void {
  switch (b.kind) {
    case 'banner': {
      const c = BANNERS[(b.look ?? 0) % BANNERS.length]!
      box(g, x - 4, y + 1, 24, 1, '#5a3a22')
      block(g, x - 2, y + 2, 20, 10, c)
      g.fillStyle = c
      g.beginPath()
      g.moveTo(x - 2, y + 12)
      g.lineTo(x + 8, y + 15)
      g.lineTo(x + 18, y + 12)
      g.fill()
      box(g, x + 2, y + 5, 12, 2, '#f4ece0')
      box(g, x + 5, y + 8, 6, 1, '#f4ece0')
      break
    }
    case 'clock':
      disc(g, x + 8, y + 6, 6, OUT)
      disc(g, x + 8, y + 6, 5, '#f4ece0')
      box(g, x + 8, y + 2, 1, 4, OUT)
      box(g, x + 8, y + 6, 3, 1, '#d23a32')
      break
    case 'poster': {
      const c = ['#d23a32', '#f2c23a', '#8a64c4', '#4fb0c0'][(b.look ?? 0) % 4]!
      block(g, x + 3, y + 1, 10, 11, '#f4ece0')
      disc(g, x + 8, y + 5, 3, c)
      box(g, x + 4, y + 9, 8, 1, OUT)
      box(g, x + 5, y + 11, 6, 1, c)
      break
    }
    case 'menu':
      block(g, x, y + 1, 16, 10, '#2a2a2e')
      for (let k = 3; k < 10; k += 2) box(g, x + 2, y + k, 6 + ((k * 3) % 5), 1, '#f4ece0')
      box(g, x + 12, y + 3, 2, 1, '#f2c23a')
      box(g, x + 12, y + 7, 2, 1, '#f2c23a')
      break
    case 'nets':
      g.fillStyle = '#c8b890'
      for (let k = 0; k < 18; k += 3) {
        g.fillRect(x - 1 + k, y + 1, 1, 10 - Math.abs(k - 8) / 3)
        g.fillRect(x - 1, y + 2 + (k % 9), 18, 1)
      }
      disc(g, x + 12, y + 8, 2, '#e2574a')
      break
    case 'herbs':
      box(g, x - 2, y + 1, 20, 1, '#6a4a2a')
      for (let k = 0; k < 4; k++) {
        box(g, x + k * 5, y + 2, 1, 2, '#6a4a2a')
        block(g, x - 1 + k * 5, y + 4, 3, 6, k === 2 ? '#bff0a0' : ['#5f8a3e', '#7a9a4a', '#8a6a9a'][k % 3]!)
      }
      break
    case 'chart':
      block(g, x + 2, y + 1, 12, 11, '#ffffff')
      box(g, x + 4, y + 3, 8, 1, '#4a8a7a')
      for (let k = 5; k < 11; k += 2) box(g, x + 4, y + k, 3 + ((k * 5) % 6), 1, '#9aa4b0')
      break
    case 'board':
      block(g, x - 2, y + 1, 20, 10, '#2e4a3a')
      box(g, x - 2, y + 11, 20, 1, '#8a6a4a')
      for (let k = 3; k < 10; k += 2) box(g, x, y + k, 4 + ((k * 7) % 11), 1, '#e8f0e8')
      break
    case 'screen': {
      block(g, x - 1, y + 1, 18, 11, '#14161e')
      box(g, x, y + 2, 16, 9, '#2a6a8a')
      box(g, x + 2, y + 4, 5, 3, '#c8f0ff')
      box(g, x + 9, y + 4, 5, 5, '#64e07a')
      box(g, x + 2, y + 8, 5, 1, '#f2c23a')
      break
    }
    case 'tools':
      box(g, x - 1, y + 2, 18, 2, '#6a4a2a')
      box(g, x + 2, y + 4, 1, 8, '#7a4a2a')
      box(g, x + 1, y + 4, 3, 2, '#9aa4b0')
      box(g, x + 7, y + 4, 1, 8, '#7a4a2a')
      box(g, x + 6, y + 10, 3, 2, '#9aa4b0')
      box(g, x + 12, y + 4, 1, 7, '#9aa4b0')
      box(g, x + 11, y + 10, 3, 1, '#9aa4b0')
      break
    case 'scroll':
      box(g, x + 3, y + 1, 10, 1, '#6a4a2a')
      block(g, x + 4, y + 2, 8, 10, '#f4ece0')
      for (let k = 4; k < 11; k += 3) box(g, x + 7, y + k, 2, 2, OUT)
      break
    case 'map':
      block(g, x - 1, y + 1, 18, 11, '#e8dcb8')
      g.fillStyle = '#8a6a4a'
      g.fillRect(x + 2, y + 9, 4, 1)
      g.fillRect(x + 5, y + 6, 4, 1)
      g.fillRect(x + 8, y + 4, 5, 1)
      disc(g, x + 13, y + 4, 1.5, '#d23a32')
      break
    case 'jerseys':
      box(g, x - 2, y + 2, 36, 1, '#5a3a22')
      for (let k = 0; k < 4; k++) {
        const jx = x + k * 8
        const c = ['#e2574a', '#2a5aa8', '#f2c23a', '#3f8a4a'][k]!
        block(g, jx, y + 4, 6, 7, c)
        box(g, jx - 1, y + 4, 8, 2, c)
        box(g, jx + 2, y + 3, 2, 1, OUT)
      }
      break
    case 'wheel':
      disc(g, x + 8, y + 6, 6, OUT)
      disc(g, x + 8, y + 6, 5, '#9a6a3a')
      disc(g, x + 8, y + 6, 3.5, '#d8c8a8')
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 4
        box(g, x + 8 + Math.cos(a) * 3, y + 6 + Math.sin(a) * 3, 1, 1, '#6a4a2a')
        box(g, x + 8 - Math.cos(a) * 3, y + 6 - Math.sin(a) * 3, 1, 1, '#6a4a2a')
      }
      disc(g, x + 8, y + 6, 1, '#6a4a2a')
      break
    case 'lifering':
      disc(g, x + 8, y + 6, 6, OUT)
      disc(g, x + 8, y + 6, 5, '#f4ece0')
      box(g, x + 7, y + 1, 2, 3, '#d23a32')
      box(g, x + 7, y + 9, 2, 3, '#d23a32')
      box(g, x + 3, y + 5, 3, 2, '#d23a32')
      box(g, x + 10, y + 5, 3, 2, '#d23a32')
      disc(g, x + 8, y + 6, 2.5, OUT)
      break
    case 'antenna':
      box(g, x + 7, y + 1, 2, 11, '#9aa4b0')
      box(g, x + 3, y + 3, 10, 1, '#9aa4b0')
      box(g, x + 5, y + 6, 6, 1, '#9aa4b0')
      disc(g, x + 8, y + 1, 1.5, '#d23a32')
      break
    case 'gears':
      for (const [cx, cy, r] of [
        [5, 6, 5],
        [12, 8, 3.5],
      ] as const) {
        disc(g, x + cx, y + cy, r + 1, OUT)
        disc(g, x + cx, y + cy, r, '#8a7a5a')
        disc(g, x + cx, y + cy, r / 2.5, OUT)
      }
      break
    case 'medals':
      box(g, x, y + 1, 16, 1, '#5a3a22')
      for (let k = 0; k < 3; k++) {
        box(g, x + 2 + k * 5, y + 2, 2, 5, ['#d23a32', '#2a5aa8', '#3f8a4a'][k]!)
        disc(g, x + 3 + k * 5, y + 9, 2.5, OUT)
        disc(g, x + 3 + k * 5, y + 9, 2, '#f2c23a')
      }
      break
  }
}

/* ---------- all of it ---------- */

const KEEP = new Set(['D'])

/**
 * Paints a room's inside over its map picture, `s` screen pixels to an art pixel. Rooms of no known kind, and anywhere
 * outdoors, are left as the tiles drew them.
 */
export function drawInside(g: G, place: HubPlace, s: number): void {
  if (!place.map.indoors) return
  const kind = insideOf(place.map.id)
  if (!kind) return
  const look = lookOf(kind, place.map.id)
  const rows = place.map.rows
  const at = (x: number, y: number): string => rows[y]?.[x] ?? '#'
  g.save()
  g.scale(s, s)
  g.imageSmoothingEnabled = false
  rows.forEach((row, ty) => {
    for (let tx = 0; tx < row.length; tx++) {
      const ch = row[tx]!
      if (KEEP.has(ch)) continue
      const x = tx * TILE
      const y = ty * TILE
      if (ch === '#' || ch === 'x') {
        // the top wall is the one you see the face of; the sides and the bottom are the wall's top edge, kept plain
        if (ty === 0 || ch === 'x') wallFace(g, x, y, tx, ty, look.wall)
        else wallTop(g, x, y, tx, ty, look.wall)
        if (ch === 'x') windowOn(g, x, y, look.wall.skirt)
        continue
      }
      if (ch === 'r' && look.rug) {
        look.rug(g, x, y, tx, ty)
        continue
      }
      const piece = look.pieces?.[ch]
      if (ch === '.' || ch === 'X' || piece) look.floor(g, x, y, tx, ty)
      if (piece) {
        let i = 0
        while (at(tx - i - 1, ty) === ch) i++
        piece(g, x, y, tx, ty, { first: at(tx - 1, ty) !== ch, last: at(tx + 1, ty) !== ch, i })
      }
    }
  })
  for (const b of wallBitsOf(place.map.id)) wallBit(g, b, b.x * TILE, 0)
  g.restore()
}
