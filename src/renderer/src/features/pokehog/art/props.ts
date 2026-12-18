// Things on the map that aren't in the cast sheet: the badger on the lane, the graves in the top field, and the
// dressing a scene puts out (the cheese, a chair, a lantern, bunting, the sheet on the line). Drawn in code at the
// cast's sprite size (24 x 30), outlined in Night like the rest; the tile sits in columns 4 to 19, rows 13 to 28.

import type { SpriteDir } from './cast'

export const PROPS = new Set(['badger', 'grave', 'cheese', 'chair', 'lantern', 'bunting', 'startline', 'sheet', 'tubtipped', 'haybike', 'soot.roof'])

const NIGHT = '#111d36'

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')!]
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

function badger(dir: SpriteDir, frame: number): HTMLCanvasElement {
  const [c, g] = canvas(24, 30)
  const r = (x: number, y: number, w: number, h: number, col: string) => { g.fillStyle = col; g.fillRect(x, y, w, h) }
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
    } else { r(10, 14, 4, 4, '#f0eee8'); r(6, 14, 2, 2, '#1e1e24'); r(16, 14, 2, 2, '#1e1e24') }
  }
  outline(c)
  return c
}

/** The scene's dressing, by id. */
function dressing(id: string): HTMLCanvasElement {
  const [c, g] = canvas(24, 30)
  const r = (x: number, y: number, w: number, h: number, col: string) => { g.fillStyle = col; g.fillRect(x, y, w, h) }
  let outlined = true
  switch (id) {
    case 'cheese':
      // the cartwheel of a cheese, on its board
      r(1, 23, 22, 3, '#8a6a4a'); r(1, 23, 22, 1, '#a88a6a')
      g.fillStyle = '#c8a040'; g.beginPath(); g.ellipse(12, 20, 10, 4, 0, 0, Math.PI * 2); g.fill()
      r(2, 16, 20, 4, '#e8c95a')
      g.fillStyle = '#f2dc80'; g.beginPath(); g.ellipse(12, 16, 10, 4, 0, 0, Math.PI * 2); g.fill()
      r(8, 15, 2, 1, '#d8b84a'); r(14, 17, 2, 1, '#d8b84a')
      break
    case 'chair':
      // Tusker's chair, carried out to the yard
      r(5, 10, 3, 18, '#5a3a20'); r(16, 10, 3, 18, '#5a3a20')
      r(5, 10, 14, 3, '#7a5434'); r(5, 14, 14, 2, '#7a5434')
      r(4, 19, 16, 4, '#9a6a40'); r(4, 19, 16, 1, '#b88a5a'); r(6, 23, 2, 5, '#5a3a20'); r(16, 23, 2, 5, '#5a3a20')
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
      for (let j = 13; j < 29; j += 2) { r(10 + ((j / 2) % 2) * 2, j, 2, 2, '#f4efe4'); r(12 - ((j / 2) % 2) * 2, j, 2, 2, '#111d36') }
      break
    case 'sheet':
      // the sheet from the line, over what's under it, on the grass
      r(1, 18, 22, 9, '#e8e2d2'); r(1, 18, 22, 2, '#f4efe4'); r(2, 26, 20, 1, '#c8c0b0')
      r(5, 20, 4, 3, '#d8d0c0'); r(12, 21, 5, 2, '#d8d0c0')
      break
    case 'tubtipped':
      // the scalding tub on its side, the board thrown off
      g.fillStyle = '#3a3d44'; g.beginPath(); g.ellipse(12, 22, 9, 6, 0.3, 0, Math.PI * 2); g.fill()
      g.fillStyle = '#1e2026'; g.beginPath(); g.ellipse(15, 21, 5, 4, 0.3, 0, Math.PI * 2); g.fill()
      r(1, 26, 10, 2, '#7a5434'); r(1, 26, 10, 1, '#9a7450')
      r(16, 25, 6, 2, '#2a2a2a')
      break
    case 'haybike':
      // a hay bike for the Fair: straw bales for a frame, cartwheels for wheels
      g.fillStyle = '#5a3a20'; g.beginPath(); g.arc(5, 24, 4, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(19, 24, 4, 0, Math.PI * 2); g.fill()
      g.fillStyle = '#9a7048'; g.beginPath(); g.arc(5, 24, 2, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(19, 24, 2, 0, Math.PI * 2); g.fill()
      r(3, 15, 18, 7, '#d8b84a'); r(3, 15, 18, 2, '#f2dc80'); r(3, 18, 18, 1, '#a88a3a')
      r(18, 11, 2, 5, '#5a3a20'); r(16, 11, 6, 1, '#5a3a20')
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

function grave(): HTMLCanvasElement {
  const [c, g] = canvas(24, 30)
  const r = (x: number, y: number, w: number, h: number, col: string) => { g.fillStyle = col; g.fillRect(x, y, w, h) }
  // the turned earth, then a plain board at the head
  r(4, 18, 16, 10, '#6a4a30'); r(4, 18, 16, 2, '#7e5a3a'); r(5, 26, 14, 2, '#54382a')
  for (let i = 0; i < 6; i++) r(6 + ((i * 5) % 12), 20 + ((i * 3) % 6), 1, 1, '#8a6a48')
  r(10, 6, 4, 14, '#9a8a70'); r(6, 9, 12, 3, '#9a8a70'); r(10, 6, 1, 14, '#b4a488'); r(6, 9, 12, 1, '#b4a488')
  outline(c)
  return c
}

const cache = new Map<string, HTMLCanvasElement>()

/** A prop's sprite: dir 0 down, 1 left, 2 up, frames like the cast's. */
export function prop(id: string, dir: SpriteDir, frame: number): HTMLCanvasElement {
  const key = `${id}.${dir}.${frame}`
  let c = cache.get(key)
  if (!c) {
    c = id === 'grave' ? grave() : id === 'badger' ? badger(dir, frame) : dressing(id)
    cache.set(key, c)
  }
  return c
}

/** A prop's portrait for the fight screen and dialogue, 80 x 80. */
export function propPortrait(id: string): HTMLCanvasElement {
  const key = `${id}.portrait`
  let c = cache.get(key)
  if (!c) {
    const [p, g] = canvas(80, 80)
    g.fillStyle = '#5b8a3c'
    g.fillRect(0, 0, 80, 80)
    g.imageSmoothingEnabled = false
    // frame the drawn pixels, not the whole 24 x 30 cell
    const src = prop(id, id === 'grave' ? 0 : 1, 0)
    const d = src.getContext('2d')!.getImageData(0, 0, src.width, src.height).data
    let x0 = src.width, y0 = src.height, x1 = 0, y1 = 0
    for (let y = 0; y < src.height; y++) for (let x = 0; x < src.width; x++) {
      if (d[(y * src.width + x) * 4 + 3]! > 0) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y) }
    }
    const w = x1 - x0 + 1, h = y1 - y0 + 1
    const k = Math.max(1, Math.floor(68 / Math.max(w, h)))
    g.drawImage(src, x0, y0, w, h, Math.round(40 - (w * k) / 2), Math.round(44 - (h * k) / 2), w * k, h * k)
    c = p
    cache.set(key, c)
  }
  return c
}
