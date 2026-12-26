// The little scene behind a Hoggeymon on its card: where it's at home, in the town's pixels (a sky, the ground, a few
// things that say which habitat). Drawn once per habitat at 120 by 72 art pixels and shown big, without smoothing.
// Its colours are the scene's own, as the town map's are (pixel art, not the interface's theme).
import type { Habitat } from '@core/battles/habitats'

export const SCENE_W = 120
export const SCENE_H = 72

interface Palette {
  readonly sky: readonly [string, string]
  readonly far: string
  readonly ground: readonly [string, string]
}

const PALETTES: Readonly<Record<Habitat, Palette>> = {
  grass: { sky: ['#8fd3ff', '#cdeeff'], far: '#6fae5a', ground: ['#5c9e3f', '#4d8a34'] },
  water: { sky: ['#9fd8ff', '#e3f6ff'], far: '#5f9c6a', ground: ['#3d8fc4', '#2f78ab'] },
  mud: { sky: ['#b9c9d6', '#e2e6e0'], far: '#7d8f5a', ground: ['#7a5a3a', '#684b2f'] },
  cave: { sky: ['#1e1a2a', '#2e2840'], far: '#3b3550', ground: ['#4a4458', '#3d3849'] },
  sand: { sky: ['#ffd59a', '#fff0cf'], far: '#e8b56a', ground: ['#e9c37c', '#d9ad62'] },
  rock: { sky: ['#a9c4dd', '#dfeaf2'], far: '#8b8f99', ground: ['#8a8378', '#76705f'] },
  snow: { sky: ['#bcd3ec', '#eef5fc'], far: '#d7e4f0', ground: ['#f4f8fc', '#dde8f2'] },
  wood: { sky: ['#9cc9a0', '#d6ecd2'], far: '#3f7444', ground: ['#4c7a35', '#3e672b'] },
  town: { sky: ['#9fcfff', '#e6f3ff'], far: '#c79a6a', ground: ['#9aa0a8', '#878d95'] },
}

const HORIZON = 46

function rect(g: CanvasRenderingContext2D, c: string, x: number, y: number, w: number, h: number): void {
  g.fillStyle = c
  g.fillRect(x, y, w, h)
}

/** A seeded run of numbers, so the scene is the same every time. */
function rng(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff
    return s / 0x7fffffff
  }
}

function draw(g: CanvasRenderingContext2D, h: Habitat): void {
  const p = PALETTES[h]
  const r = rng(h.length * 977 + h.charCodeAt(0))
  // the sky in bands, dithered where they meet
  for (let y = 0; y < HORIZON; y++) {
    const t = y / HORIZON
    for (let x = 0; x < SCENE_W; x++) rect(g, (x + y) % 2 === 0 ? (t < 0.5 ? p.sky[0] : p.sky[1]) : t < 0.35 ? p.sky[0] : p.sky[1], x, y, 1, 1)
  }
  // far hills
  for (let x = 0; x < SCENE_W; x++) {
    const top = HORIZON - 6 - Math.round(4 * Math.sin(x / 9) + 3 * Math.sin(x / 4.3 + 1))
    rect(g, p.far, x, top, 1, HORIZON - top)
  }
  // the ground, a little checker for texture
  for (let y = HORIZON; y < SCENE_H; y++) for (let x = 0; x < SCENE_W; x++) rect(g, (x * 3 + y * 5) % 7 === 0 ? p.ground[1] : p.ground[0], x, y, 1, 1)
  switch (h) {
    case 'grass':
      for (let i = 0; i < 26; i++) {
        const x = Math.floor(r() * SCENE_W)
        const y = HORIZON + 3 + Math.floor(r() * 22)
        rect(g, '#7cc25a', x, y - 2, 1, 2)
        rect(g, '#7cc25a', x + 2, y - 3, 1, 3)
        rect(g, '#3f7a2a', x + 1, y - 1, 1, 1)
      }
      break
    case 'water':
      for (let i = 0; i < 18; i++) {
        const x = Math.floor(r() * (SCENE_W - 6))
        const y = HORIZON + 3 + Math.floor(r() * 22)
        rect(g, '#bfe6ff', x, y, 5, 1)
      }
      rect(g, '#5c9e3f', 0, HORIZON, SCENE_W, 2)
      break
    case 'mud':
      for (let i = 0; i < 9; i++) {
        const x = Math.floor(r() * (SCENE_W - 12))
        const y = HORIZON + 4 + Math.floor(r() * 20)
        rect(g, '#553d25', x, y, 10, 3)
        rect(g, '#8d6b47', x + 2, y, 3, 1)
      }
      break
    case 'cave':
      for (let i = 0; i < 12; i++) {
        const x = Math.floor(r() * SCENE_W)
        const len = 4 + Math.floor(r() * 10)
        for (let k = 0; k < len; k++) rect(g, '#4a4458', x - Math.floor((len - k) / 4), k, 1 + Math.floor((len - k) / 2), 1)
      }
      for (let i = 0; i < 6; i++) rect(g, '#9be7ff', Math.floor(r() * SCENE_W), HORIZON - 10 + Math.floor(r() * 8), 1, 1)
      break
    case 'sand':
      for (let x = 0; x < SCENE_W; x++) {
        const top = HORIZON + 4 + Math.round(3 * Math.sin(x / 11))
        rect(g, '#f3d596', x, top, 1, 1)
      }
      rect(g, '#5c8f3c', 96, HORIZON + 4, 2, 10)
      rect(g, '#5c8f3c', 93, HORIZON + 7, 3, 2)
      rect(g, '#5c8f3c', 98, HORIZON + 6, 3, 2)
      break
    case 'rock':
      for (let i = 0; i < 7; i++) {
        const x = Math.floor(r() * (SCENE_W - 14))
        const y = HORIZON + 6 + Math.floor(r() * 18)
        const w = 6 + Math.floor(r() * 8)
        rect(g, '#a39b8e', x, y - 3, w, 4)
        rect(g, '#c2bbae', x + 1, y - 3, w - 3, 1)
        rect(g, '#5e584c', x, y + 1, w, 1)
      }
      break
    case 'snow':
      for (let i = 0; i < 40; i++) rect(g, '#ffffff', Math.floor(r() * SCENE_W), Math.floor(r() * HORIZON), 1, 1)
      for (let x = 0; x < SCENE_W; x += 2) rect(g, '#c9d8e6', x, HORIZON + 1, 1, 1)
      break
    case 'wood':
      for (let i = 0; i < 8; i++) {
        const x = Math.floor(r() * (SCENE_W - 10))
        const base = HORIZON + 2 + Math.floor(r() * 4)
        rect(g, '#5a3d24', x + 4, base - 8, 2, 8)
        rect(g, '#2f5d33', x, base - 20, 10, 6)
        rect(g, '#2f5d33', x + 1, base - 24, 8, 4)
        rect(g, '#3f7a44', x + 2, base - 26, 6, 3)
      }
      break
    case 'town':
      for (let i = 0; i < 4; i++) {
        const x = 6 + i * 30
        rect(g, '#e8d6b4', x, HORIZON - 14, 16, 14)
        rect(g, '#b5523a', x - 2, HORIZON - 18, 20, 4)
        rect(g, '#6b8fb8', x + 4, HORIZON - 10, 3, 3)
        rect(g, '#6b4a2c', x + 10, HORIZON - 7, 3, 7)
      }
      for (let x = 0; x < SCENE_W; x += 8) rect(g, '#b8bdc4', x, HORIZON + 12, 5, 1)
      break
  }
}

const made = new Map<Habitat, string>()

/** The habitat's scene as an image URL, made once. */
export function habitatScene(h: Habitat): string {
  const had = made.get(h)
  if (had !== undefined) return had
  if (typeof document === 'undefined') return ''
  const c = document.createElement('canvas')
  c.width = SCENE_W
  c.height = SCENE_H
  const g = c.getContext('2d')
  if (!g) return ''
  draw(g, h)
  const url = c.toDataURL()
  made.set(h, url)
  return url
}

export const HABITAT_NAME: Readonly<Record<Habitat, string>> = {
  grass: 'Long grass',
  water: 'Water',
  mud: 'Mud',
  cave: 'Caves',
  sand: 'Dunes',
  rock: 'Rocks',
  snow: 'Snow',
  wood: 'Woods',
  town: 'Town',
}
