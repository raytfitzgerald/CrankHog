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

function shape(g: G, kind: keyof typeof LOOKS, w: number, l: Look, theme?: string): void {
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
    if (theme) gymTheme(g, theme, w)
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

/** Each gym's own outside, over the red roof every gym has: what its leader is about. */
function gymTheme(g: G, gymId: string, w: number): void {
  const mid = w / 2
  if (gymId === 'gym.quay') {
    // Rook's harbour: a rope along the eaves, life rings on the wall, an anchor on the roof and the ship's bell
    for (let x = 2; x < w - 2; x += 4) box(g, x, 31, 3, 2, (x / 4) % 2 ? '#c8a46a' : '#8a6a3a')
    for (const rx of [4, w - 12]) {
      disc(g, rx + 4, 45, 5, OUT)
      disc(g, rx + 4, 45, 4, '#e8402e')
      for (const [dx, dy] of [[-4, 0], [3, 0], [0, -4], [0, 3]] as const) box(g, rx + 4 + dx, 45 + dy, 1, 1, '#f4ece0')
      disc(g, rx + 4, 45, 2, '#3a6a9a')
    }
    box(g, mid - 1, 4, 2, 14, OUT)
    box(g, mid - 6, 8, 12, 2, OUT)
    g.strokeStyle = OUT
    g.lineWidth = 2
    g.beginPath()
    g.arc(mid, 13, 6, 0.15 * Math.PI, 0.85 * Math.PI)
    g.stroke()
    disc(g, mid, 3, 2, OUT)
    box(g, w - 18, -8, 2, 10, OUT)
    box(g, w - 21, -9, 8, 2, OUT)
    box(g, w - 20, -7, 6, 6, '#d8a830')
    box(g, w - 18, -1, 2, 1, '#7a5210')
  } else if (gymId === 'gym.mast') {
    // Iris's mast: a lattice tower off the roof with a red light, and a dish
    const tx = mid - 4
    box(g, tx, -40, 1, 44, OUT)
    box(g, tx + 7, -40, 1, 44, OUT)
    for (let y = -38; y < 4; y += 6) {
      box(g, tx, y, 8, 1, OUT)
      g.strokeStyle = '#5a5a6a'
      g.lineWidth = 1
      g.beginPath()
      g.moveTo(tx, y)
      g.lineTo(tx + 8, y + 6)
      g.stroke()
    }
    box(g, tx + 3, -48, 2, 8, OUT)
    disc(g, tx + 4, -49, 2.5, '#e83a3a')
    g.fillStyle = OUT
    g.beginPath()
    g.ellipse(w - 16, 10, 7, 9, -0.5, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#c8ccd8'
    g.beginPath()
    g.ellipse(w - 16, 10, 6, 8, -0.5, 0, Math.PI * 2)
    g.fill()
    box(g, w - 17, 9, 3, 3, OUT)
  } else if (gymId === 'gym.yard') {
    // Nell's barn: a weathervane and hay bales by the wall
    box(g, mid, -14, 1, 18, OUT)
    box(g, mid - 6, -10, 13, 2, OUT)
    box(g, mid + 4, -12, 3, 6, OUT)
    for (const bx of [-6, w - 2]) {
      box(g, bx, 54, 10, 10, OUT)
      box(g, bx + 1, 55, 8, 8, '#e0c060')
      box(g, bx + 1, 58, 8, 1, '#b89a3a')
    }
  } else if (gymId === 'gym.green') {
    // Mags's green: bunting along the eaves
    for (let x = 2; x < w - 4; x += 6) {
      g.fillStyle = ['#e8402e', '#e8c040', '#3a8ad8', '#4ab04a'][(x / 6) % 4]!
      g.beginPath()
      g.moveTo(x, 32)
      g.lineTo(x + 5, 32)
      g.lineTo(x + 2.5, 37)
      g.fill()
    }
    // a clipped hedge either side of the wall, and two of the geese out front, watching the door
    for (const hx of [-8, w - 2]) {
      box(g, hx, 50, 10, 14, OUT)
      box(g, hx + 1, 51, 8, 12, '#3a7a32')
      box(g, hx + 1, 51, 8, 2, '#5a9a4a')
    }
    for (const [gx, flip] of [
      [6, 1],
      [w - 14, -1],
    ] as const) {
      box(g, gx, 58, 8, 6, OUT)
      box(g, gx + 1, 59, 6, 4, '#f4f2ec')
      const nx = flip > 0 ? gx + 6 : gx
      box(g, nx, 52, 3, 8, OUT)
      box(g, nx + 1, 53, 1, 6, '#f4f2ec')
      box(g, flip > 0 ? nx + 2 : nx - 2, 53, 3, 2, '#e8902e')
    }
  } else if (gymId === 'gym.mill') {
    // Otto's mill: sails turned on the gable
    for (const a of [0.3, 1.87, 3.44, 5.01]) {
      g.strokeStyle = OUT
      g.lineWidth = 3
      g.beginPath()
      g.moveTo(mid, 6)
      g.lineTo(mid + Math.cos(a) * 18, 6 + Math.sin(a) * 18)
      g.stroke()
    }
    disc(g, mid, 6, 3, '#8a6a42')
    // the sack hoist over the loft door, a sack on its rope, and more sacks stacked by the wall
    box(g, w - 14, 18, 12, 2, OUT)
    box(g, w - 5, 20, 1, 12, OUT)
    box(g, w - 8, 31, 7, 7, OUT)
    box(g, w - 7, 32, 5, 5, '#efe6d2')
    for (const [sx, sy] of [
      [-6, 56],
      [-2, 56],
      [-4, 50],
    ] as const) {
      box(g, sx, sy, 7, 8, OUT)
      box(g, sx + 1, sy + 1, 5, 6, '#e8dcc4')
      box(g, sx + 2, sy + 3, 3, 1, '#b07a48')
    }
  } else if (gymId === 'gym.quarry') {
    // Brannock's quarry: crossed picks over the door's sign
    g.strokeStyle = OUT
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(mid - 10, 0)
    g.lineTo(mid + 10, 20)
    g.moveTo(mid + 10, 0)
    g.lineTo(mid - 10, 20)
    g.stroke()
  } else if (gymId === 'gym.flats') {
    // Wren's salt flats: a windsock
    box(g, w - 8, -16, 1, 20, OUT)
    for (let i = 0; i < 4; i++) box(g, w - 7 + i * 3, -16 + i, 3, 5 - i, i % 2 ? '#ffffff' : '#e8602e')
  } else if (gymId === 'gym.peak') {
    // the Warden's hut: snow on the roof
    box(g, 1, 0, w - 2, 5, '#f4f6fa')
    for (let x = 3; x < w - 3; x += 7) box(g, x, 5, 3, 2 + (x % 3), '#f4f6fa')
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
    shape(g, b.kind, w, l, b.theme)
    sign(g, b.kind, l, (b.doorDx + b.doorW / 2) * TILE, 12)
    g.restore()
  }
}
