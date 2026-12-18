// Things on the map that aren't in the cast sheet: the badger on the lane and the graves in the top field. Drawn in
// code at the cast's sprite size (24 x 30), outlined in Night like the rest.

import type { SpriteDir } from './cast'

export const PROPS = new Set(['badger', 'grave'])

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
  if (dir === 1) {
    // side on, facing left: a long low grey body, the striped head down
    r(6 + step, 25, 3, 3, '#2a2a30'); r(15 - step, 25, 3, 3, '#2a2a30')
    r(5, 17, 15, 9, '#8a8a92'); r(5, 17, 15, 3, '#a4a4ac'); r(6, 24, 13, 2, '#6a6a72')
    r(19, 19, 3, 3, '#8a8a92')
    r(0, 18, 8, 7, '#f0eee8'); r(0, 20, 8, 2, '#1e1e24'); r(1, 23, 3, 2, '#1e1e24')
    r(0, 22, 1, 1, '#1e1e24'); r(2, 20, 1, 1, '#f0eee8')
  } else {
    // from the front or behind: the stripe down the middle of the head
    const back = dir === 2
    r(5 + step, 25, 4, 3, '#2a2a30'); r(15 - step, 25, 4, 3, '#2a2a30')
    r(4, 15, 16, 11, '#8a8a92'); r(4, 15, 16, 3, '#a4a4ac'); r(5, 24, 14, 2, '#6a6a72')
    if (!back) {
      r(7, 14, 10, 9, '#f0eee8')
      r(8, 14, 2, 8, '#1e1e24'); r(14, 14, 2, 8, '#1e1e24')
      r(10, 21, 4, 2, '#1e1e24')
      r(8, 17, 1, 1, '#f0eee8'); r(15, 17, 1, 1, '#f0eee8')
    } else r(10, 13, 4, 4, '#f0eee8')
  }
  outline(c)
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
    c = id === 'grave' ? grave() : badger(dir, frame)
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
