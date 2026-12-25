// What each building is, plain from outside (Ray, 25 Dec 2026: "it should be obvious from the outside what it is"):
// over the town's own walls, each kind gets its roof colour, a shape of its own on top (the hall's dome, the gym's
// flags, the shop's and café's awnings, the track's oval, the Pen's fence) and a big picture sign over its door, the
// same in every town. Homes and barns stay as the tiles draw them. Drawn once into the map's picture (hub-game.ts), in
// the art's 16-pixel tiles at the town's scale.
import type { BuildingKind, HubBuilding } from '@core/battles/hub/kit'

type G = CanvasRenderingContext2D
const TILE = 16
const OUT = '#1a1420'

interface Look {
  roof: string
  edge: string
  /** The sign's board and its picture's colour. */
  board: string
  ink: string
  word: string
}

const LOOKS: Record<Exclude<BuildingKind, 'home' | 'barn'>, Look> = {
  gym: { roof: '#b8322a', edge: '#e2574a', board: '#f4e3c0', ink: '#b8322a', word: 'GYM' },
  hall: { roof: '#5a3a8a', edge: '#8a64c4', board: '#f0e6ff', ink: '#5a3a8a', word: 'HALL' },
  pen: { roof: '#3f7a34', edge: '#64a852', board: '#f2ead0', ink: '#3f7a34', word: 'PEN' },
  track: { roof: '#2a5aa8', edge: '#4f86d8', board: '#e8f0ff', ink: '#2a5aa8', word: 'TRACK' },
  shop: { roof: '#2a7a8a', edge: '#4fb0c0', board: '#fff4cc', ink: '#a8741a', word: 'SHOP' },
  post: { roof: '#c0452a', edge: '#e86a48', board: '#fff0e0', ink: '#c0452a', word: 'POST' },
  cafe: { roof: '#7a4a2a', edge: '#a8704a', board: '#fff3e6', ink: '#7a4a2a', word: 'CAFÉ' },
}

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

/** A roof of the kind's colour over the two roof rows, with tiles drawn in and a lit ridge. */
function roof(g: G, w: number, l: Look): void {
  box(g, 0, 0, w, 32, OUT)
  box(g, 1, 1, w - 2, 30, l.roof)
  box(g, 1, 1, w - 2, 3, l.edge)
  g.fillStyle = 'rgba(0,0,0,.18)'
  for (let y = 8; y < 32; y += 6) g.fillRect(1, y, w - 2, 1)
}

/** Stripes over the top of the wall: the shop's and café's awning. */
function awning(g: G, w: number, a: string, b: string): void {
  for (let x = 0; x < w; x += 8) box(g, x, 32, 8, 7, (x / 8) % 2 ? b : a)
  for (let x = 0; x < w; x += 8) disc(g, x + 4, 39, 4, (x / 8) % 2 ? b : a)
  box(g, 0, 31, w, 1, OUT)
}

/** The sign's picture, in a 14-pixel square from (x, y). */
function picture(g: G, kind: keyof typeof LOOKS, x: number, y: number, ink: string): void {
  if (kind === 'gym') {
    // a lightning bolt
    g.fillStyle = ink
    g.beginPath()
    g.moveTo(x + 8, y)
    g.lineTo(x + 2, y + 8)
    g.lineTo(x + 6, y + 8)
    g.lineTo(x + 4, y + 14)
    g.lineTo(x + 12, y + 5)
    g.lineTo(x + 8, y + 5)
    g.lineTo(x + 10, y)
    g.closePath()
    g.fill()
  } else if (kind === 'hall') {
    // two Hoggeymon facing off: crossed swords would do, a star is plainer
    g.fillStyle = ink
    g.beginPath()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 3 : 7
      const a = -Math.PI / 2 + (i * Math.PI) / 5
      g.lineTo(x + 7 + Math.cos(a) * r, y + 7 + Math.sin(a) * r)
    }
    g.closePath()
    g.fill()
  } else if (kind === 'pen') {
    // a paw
    disc(g, x + 7, y + 9, 4, ink)
    disc(g, x + 2.5, y + 5, 1.8, ink)
    disc(g, x + 5.5, y + 2.5, 1.8, ink)
    disc(g, x + 8.5, y + 2.5, 1.8, ink)
    disc(g, x + 11.5, y + 5, 1.8, ink)
  } else if (kind === 'track') {
    // an oval track and a stopwatch hand
    g.strokeStyle = ink
    g.lineWidth = 2
    g.beginPath()
    g.ellipse(x + 7, y + 7, 6, 4, 0, 0, Math.PI * 2)
    g.stroke()
    box(g, x + 6, y + 2, 2, 5, ink)
  } else if (kind === 'shop') {
    // a Hogbucks coin
    disc(g, x + 7, y + 7, 6.5, '#7a5210')
    disc(g, x + 7, y + 7, 5.5, '#e8b830')
    box(g, x + 4, y + 4, 2, 6, '#7a5210')
    box(g, x + 8, y + 4, 2, 6, '#7a5210')
    box(g, x + 5, y + 6, 4, 2, '#7a5210')
  } else if (kind === 'post') {
    // an envelope
    box(g, x, y + 2, 14, 10, ink)
    box(g, x + 1, y + 3, 12, 8, '#fff')
    g.strokeStyle = ink
    g.lineWidth = 1
    g.beginPath()
    g.moveTo(x + 1, y + 3)
    g.lineTo(x + 7, y + 8)
    g.lineTo(x + 13, y + 3)
    g.stroke()
  } else {
    // a cup with steam
    box(g, x + 2, y + 6, 8, 7, ink)
    box(g, x + 10, y + 7, 3, 2, ink)
    box(g, x + 11, y + 9, 2, 2, ink)
    box(g, x + 4, y + 1, 1, 3, ink)
    box(g, x + 7, y + 2, 1, 3, ink)
  }
}

/** The sign: a board over the door with the picture and the word. */
function sign(g: G, kind: keyof typeof LOOKS, l: Look, cx: number, top: number): void {
  g.font = 'bold 9px monospace'
  const tw = Math.ceil(g.measureText(l.word).width)
  const w = 14 + 4 + tw + 8
  const x = Math.round(cx - w / 2)
  box(g, x - 1, top - 1, w + 2, 20, OUT)
  box(g, x, top, w, 18, l.board)
  box(g, x, top + 16, w, 2, 'rgba(0,0,0,.15)')
  picture(g, kind, x + 3, top + 2, l.ink)
  g.fillStyle = l.ink
  g.textBaseline = 'middle'
  g.fillText(l.word, x + 3 + 14 + 3, top + 9.5)
}

function shape(g: G, kind: keyof typeof LOOKS, w: number, l: Look): void {
  if (kind === 'hall') {
    // a dome over the middle of the roof, banners at its ends
    g.fillStyle = OUT
    g.beginPath()
    g.ellipse(w / 2, 12, w / 2 - 6, 16, 0, Math.PI, 0)
    g.fill()
    g.fillStyle = l.roof
    g.beginPath()
    g.ellipse(w / 2, 12, w / 2 - 7, 15, 0, Math.PI, 0)
    g.fill()
    g.fillStyle = l.edge
    g.beginPath()
    g.ellipse(w / 2 - 6, 6, (w / 2 - 7) / 2.5, 6, 0, Math.PI, 0)
    g.fill()
    for (const bx of [4, w - 10]) {
      box(g, bx + 2, -14, 1, 20, OUT)
      box(g, bx + 3, -14, 6, 9, '#e8c040')
    }
  } else if (kind === 'gym') {
    // flags at the corners
    for (const [bx, c] of [
      [3, '#e8c040'],
      [w - 4, '#ffffff'],
    ] as const) {
      box(g, bx, -12, 1, 14, OUT)
      box(g, bx + 1, -12, 7, 5, c)
    }
  } else if (kind === 'track') {
    // the oval drawn on the roof
    g.strokeStyle = '#ffffff'
    g.lineWidth = 2
    g.beginPath()
    g.ellipse(w / 2, 13, Math.min(w / 2 - 6, 26), 7, 0, 0, Math.PI * 2)
    g.stroke()
  } else if (kind === 'pen') {
    // fence posts at the wall's ends
    for (const fx of [-3, w - 1]) {
      box(g, fx, 40, 4, 24, OUT)
      box(g, fx + 1, 41, 2, 22, '#c8a46a')
    }
  } else if (kind === 'shop') awning(g, w, '#ffffff', '#2a9aa8')
  else if (kind === 'cafe') awning(g, w, '#ffffff', '#c03a3a')
  else if (kind === 'post') {
    // a postbox by the wall
    box(g, w + 1, 44, 8, 20, OUT)
    box(g, w + 2, 45, 6, 18, '#c0452a')
    box(g, w + 3, 48, 4, 1, OUT)
  }
}

/** Draws every building that isn't a home or barn over the map's picture, `s` canvas pixels to an art pixel. */
export function drawBuildings(g: G, buildings: readonly HubBuilding[], s: number): void {
  for (const b of buildings) {
    if (b.kind === 'home' || b.kind === 'barn') continue
    const l = LOOKS[b.kind]
    const w = b.w * TILE
    g.save()
    g.translate(b.x * TILE * s, b.y * TILE * s)
    g.scale(s, s)
    roof(g, w, l)
    shape(g, b.kind, w, l)
    sign(g, b.kind, l, (b.doorDx + b.doorW / 2) * TILE, 12)
    g.restore()
  }
}
