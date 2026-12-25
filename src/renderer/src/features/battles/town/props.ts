// The things left about each place (core/battles/hub/props.ts), drawn in the art's own 16-pixel tiles at the town's
// scale and stood in the picture's depth by their bottom row: market stalls, benches, barrels, café tables, washing on
// a line, a well, carts, and out on the farms a windmill, hay, goats, beehives and a scarecrow. A few move with the
// clock (the windmill's sails, the washing, the goats chewing, the bees); under Reduce Motion `t` holds at 0.
import type { Prop } from '@core/battles/hub/props'
import { PROP_SIZE } from '@core/battles/hub/props'

type G = CanvasRenderingContext2D
const OUT = '#1a1420'

function box(g: G, x: number, y: number, w: number, h: number, c: string): void {
  g.fillStyle = c
  g.fillRect(x, y, w, h)
}
function disc(g: G, x: number, y: number, rx: number, ry: number, c: string): void {
  g.fillStyle = c
  g.beginPath()
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  g.fill()
}
const shadow = (g: G, x: number, y: number, rx: number, ry: number): void => disc(g, x, y, rx, ry, 'rgba(10,20,10,.3)')
/** A box with a dark outline. */
function block(g: G, x: number, y: number, w: number, h: number, c: string, lit?: string): void {
  box(g, x - 1, y - 1, w + 2, h + 2, OUT)
  box(g, x, y, w, h, c)
  if (lit) box(g, x, y, w, 1, lit)
}

const AWNINGS: readonly (readonly [string, string])[] = [
  ['#c8402e', '#f4ece0'],
  ['#3f8a4a', '#f4ece0'],
]

function stall(g: G, look: number): void {
  const [a, b] = AWNINGS[look % AWNINGS.length]!
  shadow(g, 16, 30, 16, 3)
  box(g, 2, 6, 2, 24, OUT)
  box(g, 28, 6, 2, 24, OUT)
  block(g, 1, 17, 30, 12, '#8a5a32', '#b07a48')
  box(g, 1, 22, 30, 1, '#6a4224')
  // what's on the counter: fruit, or bike bits
  const goods = look % 2 ? ['#2a2a32', '#c8c8d0', '#2a2a32', '#e2b040'] : ['#f2c640', '#e2574a', '#7ac04a', '#f08a3a']
  for (let i = 0; i < 9; i++) disc(g, 4 + i * 3, 15, 1.6, 1.6, goods[i % goods.length]!)
  // the awning, striped, scalloped along its front
  box(g, -1, -7, 34, 13, OUT)
  for (let x = 0; x < 32; x += 4) box(g, x, -6, 4, 11, (x / 4) % 2 ? b : a)
  for (let x = 0; x < 32; x += 4) disc(g, x + 2, 5, 2, 2, (x / 4) % 2 ? b : a)
  box(g, 0, -6, 32, 1, 'rgba(255,255,255,.35)')
}

function bench(g: G): void {
  shadow(g, 16, 14, 15, 2.5)
  box(g, 3, 9, 2, 6, OUT)
  box(g, 27, 9, 2, 6, OUT)
  block(g, 1, 1, 30, 3, '#8a5a32', '#b07a48')
  box(g, 3, 4, 2, 4, '#5a3a20')
  box(g, 27, 4, 2, 4, '#5a3a20')
  block(g, 1, 7, 30, 3, '#9a6a3a', '#c08a52')
}

function barrels(g: G): void {
  shadow(g, 8, 15, 8, 2)
  for (const [x, y] of [
    [1, 5],
    [8, 4],
  ] as const) {
    block(g, x, y, 7, 10, '#8a5a32')
    box(g, x, y + 2, 7, 1, '#4a4a52')
    box(g, x, y + 7, 7, 1, '#4a4a52')
    box(g, x + 1, y, 1, 10, '#b07a48')
    disc(g, x + 3.5, y, 3.5, 1.2, '#6a4224')
  }
}

function crates(g: G): void {
  shadow(g, 8, 15, 8, 2)
  block(g, 1, 7, 9, 8, '#b08a52', '#d0aa72')
  block(g, 9, 9, 6, 6, '#a07a42', '#c09a62')
  block(g, 3, 1, 7, 6, '#b08a52', '#d0aa72')
  g.fillStyle = '#6a4a24'
  g.fillRect(1, 10, 9, 1)
  g.fillRect(5, 7, 1, 8)
  g.fillRect(3, 3, 7, 1)
}

function table(g: G): void {
  shadow(g, 8, 15, 7, 2)
  // two chairs, the table, and a parasol over it
  block(g, 0, 9, 3, 5, '#5a5a62')
  block(g, 13, 9, 3, 5, '#5a5a62')
  box(g, 7, 9, 2, 6, OUT)
  disc(g, 8, 9, 6, 2.5, OUT)
  disc(g, 8, 8.5, 5, 1.8, '#e4dccc')
  box(g, 7.5, -8, 1, 17, '#4a4a52')
  g.fillStyle = OUT
  g.beginPath()
  g.moveTo(-3, -4)
  g.lineTo(8, -12)
  g.lineTo(19, -4)
  g.closePath()
  g.fill()
  for (let i = 0; i < 4; i++) {
    g.fillStyle = i % 2 ? '#f4ece0' : '#2a7a8a'
    g.beginPath()
    g.moveTo(8, -11)
    g.lineTo(-2 + i * 5, -5)
    g.lineTo(3 + i * 5, -5)
    g.closePath()
    g.fill()
  }
}

const CLOTHES = ['#e2574a', '#2a5aa8', '#f2c640', '#f4f4ec', '#3f8a4a', '#2a2a32']
function washing(g: G, t: number): void {
  shadow(g, 24, 14, 22, 2)
  box(g, 1, -12, 2, 27, '#6a4224')
  box(g, 45, -12, 2, 27, '#6a4224')
  // the line sags in the middle
  for (let x = 3; x < 45; x++) box(g, x, -10 + Math.round(Math.sin(((x - 3) / 42) * Math.PI) * 3), 1, 1, '#d8d8d0')
  const items: [number, number, number, number][] = [
    [6, 8, 8, 0],
    [16, 6, 10, 1],
    [24, 7, 7, 2],
    [33, 3, 5, 3],
    [37, 6, 8, 4],
  ]
  for (const [x, w, h, c] of items) {
    const top = -10 + Math.round(Math.sin(((x + w / 2 - 3) / 42) * Math.PI) * 3) + 1
    const sway = Math.round(Math.sin(t * 2.4 + x * 0.7) * 1.2)
    block(g, x + sway, top, w, h, CLOTHES[c % CLOTHES.length]!)
    box(g, x + sway, top + h - 2, w, 1, 'rgba(0,0,0,.18)')
    box(g, x + 1, top - 1, 1, 2, '#c8a060')
    box(g, x + w - 2, top - 1, 1, 2, '#c8a060')
  }
}

function well(g: G): void {
  shadow(g, 16, 30, 15, 3)
  // the stone ring
  block(g, 2, 16, 28, 13, '#8a867c', '#b8b4a8')
  for (let y = 19; y < 29; y += 4) for (let x = 2 + ((y / 4) % 2) * 3; x < 30; x += 6) box(g, x, y, 1, 3, '#6a665c')
  disc(g, 16, 16, 12, 3, OUT)
  disc(g, 16, 16, 10, 2, '#24344a')
  // posts, the roof and the bucket on its rope
  box(g, 3, -4, 2, 20, '#5a3a20')
  box(g, 27, -4, 2, 20, '#5a3a20')
  g.fillStyle = OUT
  g.beginPath()
  g.moveTo(-1, -2)
  g.lineTo(16, -12)
  g.lineTo(33, -2)
  g.closePath()
  g.fill()
  g.fillStyle = '#a8432f'
  g.beginPath()
  g.moveTo(1, -3)
  g.lineTo(16, -11)
  g.lineTo(31, -3)
  g.closePath()
  g.fill()
  box(g, 5, 2, 22, 1, '#4a3420')
  box(g, 16, 3, 1, 6, '#c8b890')
  block(g, 14, 8, 5, 4, '#7a5a3a')
}

function cart(g: G, look: number): void {
  shadow(g, 14, 14, 14, 2.5)
  // handles out to the right
  box(g, 22, 8, 10, 1, '#5a3a20')
  box(g, 22, 11, 10, 1, '#5a3a20')
  block(g, 1, 4, 22, 7, '#8a5a32', '#b07a48')
  if (look % 2) {
    for (let i = 0; i < 7; i++) {
      disc(g, 4 + i * 3, 3 - (i % 2), 2, 2, '#e8e0f0')
      box(g, 3 + i * 3, 1 - (i % 2) - 2, 2, 2, '#7ac04a')
      box(g, 4 + i * 3, 3 - (i % 2), 1, 1, '#b07ae0')
    }
  } else {
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < 5; i++) {
        box(g, 2 + i * 4 + r * 2, 1 - r * 3, 5, 3, '#7a5032')
        box(g, 2 + i * 4 + r * 2, 1 - r * 3, 1, 3, '#c8a070')
      }
  }
  disc(g, 8, 12, 4, 4, OUT)
  disc(g, 8, 12, 3, 3, '#6a4224')
  box(g, 7, 11, 2, 2, '#c8a070')
}

function windmill(g: G, t: number): void {
  shadow(g, 16, 46, 14, 3)
  // the tower, whitewashed stone narrowing upward, a door at its foot
  g.fillStyle = OUT
  g.beginPath()
  g.moveTo(2, 47)
  g.lineTo(8, 10)
  g.lineTo(24, 10)
  g.lineTo(30, 47)
  g.closePath()
  g.fill()
  g.fillStyle = '#ece6d8'
  g.beginPath()
  g.moveTo(4, 46)
  g.lineTo(9, 11)
  g.lineTo(23, 11)
  g.lineTo(28, 46)
  g.closePath()
  g.fill()
  box(g, 17, 18, 5, 24, 'rgba(0,0,0,.08)')
  block(g, 13, 38, 6, 8, '#6a4224')
  block(g, 14, 22, 4, 4, '#3a4a6a')
  // its cap
  g.fillStyle = OUT
  g.beginPath()
  g.moveTo(5, 12)
  g.lineTo(16, 1)
  g.lineTo(27, 12)
  g.closePath()
  g.fill()
  g.fillStyle = '#8a3a2a'
  g.beginPath()
  g.moveTo(7, 11)
  g.lineTo(16, 3)
  g.lineTo(25, 11)
  g.closePath()
  g.fill()
  // four sails, turning slowly
  const cx = 16,
    cy = 12
  for (let k = 0; k < 4; k++) {
    const a = t * 0.9 + (k * Math.PI) / 2
    g.save()
    g.translate(cx, cy)
    g.rotate(a)
    box(g, -1, -24, 2, 24, '#5a3a20')
    box(g, 1, -23, 6, 18, OUT)
    box(g, 2, -22, 4, 16, '#e8e0cc')
    for (let y = -20; y < -6; y += 4) box(g, 2, y, 4, 1, '#a89878')
    g.restore()
  }
  disc(g, cx, cy, 2.5, 2.5, OUT)
  disc(g, cx, cy, 1.5, 1.5, '#c8a060')
}

function haybale(g: G): void {
  shadow(g, 8, 15, 8, 2)
  block(g, 1, 4, 14, 10, '#d8b450', '#f0d478')
  disc(g, 4, 9, 3, 5, OUT)
  disc(g, 4, 9, 2.4, 4.4, '#e8c860')
  g.fillStyle = '#b08a30'
  for (let i = 0; i < 4; i++) g.fillRect(7 + i * 2, 5 + (i % 2) * 3, 1, 4)
  box(g, 3.5, 8.5, 1, 1, '#b08a30')
}

function scarecrow(g: G): void {
  shadow(g, 8, 15, 6, 2)
  box(g, 7, -2, 2, 17, '#6a4224')
  box(g, -1, 2, 18, 2, '#6a4224')
  // an old team jersey, straw at the cuffs, a sack head and a hat
  block(g, 3, 1, 10, 8, '#2a5aa8')
  box(g, 3, 4, 10, 1, '#f2c640')
  box(g, -2, 1, 2, 3, '#e8c860')
  box(g, 16, 1, 2, 3, '#e8c860')
  disc(g, 8, -4, 4, 4, OUT)
  disc(g, 8, -4, 3.2, 3.2, '#d8c898')
  box(g, 6, -5, 1, 1, OUT)
  box(g, 9, -5, 1, 1, OUT)
  box(g, 6, -3, 4, 1, '#8a6a46')
  box(g, 2, -9, 12, 2, OUT)
  box(g, 4, -12, 8, 4, OUT)
  box(g, 5, -11, 6, 3, '#5a4a2a')
  box(g, 3, -8, 10, 1, '#5a4a2a')
}

function goat(g: G, look: number, t: number): void {
  const flip = look % 2 === 1
  if (flip) {
    g.translate(16, 0)
    g.scale(-1, 1)
  }
  shadow(g, 8, 15, 7, 2)
  const coat = look % 2 ? '#c8c0b0' : '#f0ece4'
  const chew = Math.round(Math.sin(t * 5 + look) * 0.6)
  for (const x of [3, 5, 10, 12]) box(g, x, 10, 1, 5, OUT)
  block(g, 2, 5, 12, 6, coat)
  box(g, 2, 10, 12, 1, 'rgba(0,0,0,.12)')
  box(g, 1, 6, 1, 2, coat)
  // head down at the grass, or up and chewing
  block(g, 12, 2 + chew, 4, 4, coat)
  box(g, 14, 3 + chew, 1, 1, OUT)
  box(g, 12, 0 + chew, 1, 2, '#8a7a5a')
  box(g, 14, 0 + chew, 1, 2, '#8a7a5a')
  box(g, 15, 6 + chew, 1, 2, '#e8e0d0')
}

function beehive(g: G, t: number): void {
  shadow(g, 8, 15, 6, 2)
  box(g, 3, 12, 2, 3, '#5a3a20')
  box(g, 11, 12, 2, 3, '#5a3a20')
  block(g, 2, 6, 12, 6, '#f2e6c0', '#fff4d8')
  block(g, 2, 1, 12, 4, '#e8d8a8')
  box(g, 1, -1, 14, 2, '#8a8a92')
  box(g, 6, 10, 4, 1, OUT)
  for (let k = 0; k < 3; k++) {
    const a = t * 2.2 + k * 2.1
    box(g, 8 + Math.round(Math.cos(a) * 6), 4 + Math.round(Math.sin(a * 1.3) * 4) - 4, 1, 1, '#2a2a20')
    box(g, 8 + Math.round(Math.cos(a) * 6) + 1, 4 + Math.round(Math.sin(a * 1.3) * 4) - 4, 1, 1, '#f2c640')
  }
}

function milestone(g: G): void {
  shadow(g, 8, 15, 6, 2)
  box(g, 3, 2, 10, 13, OUT)
  box(g, 4, 3, 8, 12, '#b8b4a8')
  disc(g, 8, 3, 5, 3, OUT)
  disc(g, 8, 3.5, 4, 2.2, '#c8c4b8')
  box(g, 5, 6, 6, 1, '#6a665c')
  box(g, 5, 9, 4, 1, '#6a665c')
  box(g, 4, 12, 3, 3, '#5a8a3a')
  box(g, 10, 13, 2, 2, '#5a8a3a')
}

/** Draws `p` with its footprint's top left at (px, py) on the screen, `scale` screen pixels to an art pixel. */
/* ---------- the harbour city's own ---------- */

const BRICKS = ['#8a4a3a', '#5a6a7a', '#7a6a4a', '#6a4a5a'] as const

/** A tall harbour warehouse, three floors of windows, a loading door with a hoist over it, its name board. */
function warehouse(g: G, look: number): void {
  const wall = BRICKS[look % BRICKS.length]!
  shadow(g, 40, 63, 40, 3)
  // a steep gable roof, slate
  g.fillStyle = OUT
  g.beginPath()
  g.moveTo(-1, 14)
  g.lineTo(40, -14)
  g.lineTo(81, 14)
  g.closePath()
  g.fill()
  g.fillStyle = '#4a5462'
  g.beginPath()
  g.moveTo(2, 13)
  g.lineTo(40, -12)
  g.lineTo(78, 13)
  g.closePath()
  g.fill()
  box(g, 36, -6, 8, 6, '#c8d0dc')
  block(g, 1, 13, 78, 50, wall)
  // brick courses
  g.fillStyle = 'rgba(0,0,0,.12)'
  for (let y = 16; y < 62; y += 4) g.fillRect(1, y, 78, 1)
  // windows, three floors, the loading bay up the middle
  for (const y of [18, 32]) for (const x of [6, 18, 54, 66]) {
    block(g, x, y, 8, 9, '#2a3a52')
    box(g, x + 1, y + 1, 3, 3, '#6a8ab8')
    box(g, x, y + 4, 8, 1, '#c8c0b0')
  }
  for (const x of [6, 66]) block(g, x, 47, 8, 9, '#2a3a52')
  block(g, 32, 18, 16, 12, '#5a3a22', '#7a5a3a')
  block(g, 31, 40, 18, 23, '#5a3a22', '#7a5a3a')
  box(g, 39, 40, 2, 23, '#3a2414')
  // the hoist beam and its hook
  block(g, 38, 8, 4, 10, '#3a2414')
  box(g, 40, 18, 1, 14, '#2a2a2a')
  box(g, 38, 31, 5, 2, '#9a9aa2')
  // the name board
  block(g, 22, 4 + 30, 36, 5, '#f4ece0')
  box(g, 25, 36, 30, 1, wall)
}

const HOUSE_PAINT = ['#e8d8b8', '#c8dce8', '#e8c8c0', '#d0e4c4', '#f0e0a8', '#d8c8e8'] as const
const DOOR_PAINT = ['#2a5a3a', '#7a2a2a', '#2a3a6a', '#1a1420'] as const

/** Three narrow townhouses in a row, each painted its own colour, steep roofs and chimneys, steps to the doors. */
function terrace(g: G, look: number): void {
  shadow(g, 48, 63, 48, 3)
  for (let i = 0; i < 3; i++) {
    const x = i * 32
    const paint = HOUSE_PAINT[(i + look * 3) % HOUSE_PAINT.length]!
    // roof
    g.fillStyle = OUT
    g.beginPath()
    g.moveTo(x - 1, 18)
    g.lineTo(x + 16, 0)
    g.lineTo(x + 33, 18)
    g.closePath()
    g.fill()
    g.fillStyle = i % 2 ? '#7a3a2e' : '#5a4a52'
    g.beginPath()
    g.moveTo(x + 1, 17)
    g.lineTo(x + 16, 2)
    g.lineTo(x + 31, 17)
    g.closePath()
    g.fill()
    block(g, x + 22, 2, 4, 8, '#7a4a3a')
    block(g, x + 1, 17, 30, 46, paint)
    // two floors of windows over the door, a bay at the bottom
    for (const y of [21, 34]) {
      block(g, x + 5, y, 7, 8, '#2a3a52')
      block(g, x + 20, y, 7, 8, '#2a3a52')
      box(g, x + 6, y + 1, 2, 3, '#7a9ac8')
      box(g, x + 21, y + 1, 2, 3, '#7a9ac8')
    }
    block(g, x + 4, 48, 10, 10, '#2a3a52')
    box(g, x + 5, 49, 3, 4, '#7a9ac8')
    block(g, x + 19, 46, 8, 15, DOOR_PAINT[(i + look) % DOOR_PAINT.length]!)
    box(g, x + 25, 54, 1, 1, '#e8c040')
    box(g, x + 17, 61, 12, 2, '#9a9488')
    box(g, x + 1, 17, 1, 46, 'rgba(0,0,0,.2)')
  }
}

/** A wooden harbour crane: its post, the jib reaching out over the water, and a load on the hook. */
function crane(g: G): void {
  shadow(g, 16, 46, 12, 3)
  block(g, 8, 36, 16, 10, '#6a6a72', '#8a8a92')
  block(g, 13, 2, 6, 34, '#8a5a32', '#b07a48')
  // the jib, out to the right and down
  g.strokeStyle = OUT
  g.lineWidth = 4
  g.beginPath()
  g.moveTo(16, 8)
  g.lineTo(34, -6)
  g.stroke()
  g.strokeStyle = '#b07a48'
  g.lineWidth = 2
  g.beginPath()
  g.moveTo(16, 8)
  g.lineTo(34, -6)
  g.stroke()
  g.strokeStyle = '#2a2a2a'
  g.lineWidth = 1
  g.beginPath()
  g.moveTo(16, 2)
  g.lineTo(34, -6)
  g.moveTo(33, -5)
  g.lineTo(33, 14)
  g.stroke()
  block(g, 28, 14, 10, 7, '#a07a42', '#c09a62')
  box(g, 28, 17, 10, 1, '#6a4a24')
  // the winch
  disc(g, 16, 30, 4, 4, OUT)
  disc(g, 16, 30, 3, 3, '#c8a46a')
}

/** A boat up on wooden stocks, half painted, a ladder against her. */
function boatstocks(g: G): void {
  shadow(g, 24, 30, 22, 3)
  for (const x of [8, 22, 36]) block(g, x, 22, 4, 8, '#6a4a2a')
  g.fillStyle = OUT
  g.beginPath()
  g.moveTo(0, 8)
  g.lineTo(48, 8)
  g.lineTo(42, 24)
  g.lineTo(8, 24)
  g.closePath()
  g.fill()
  g.fillStyle = '#e8e0d0'
  g.beginPath()
  g.moveTo(2, 9)
  g.lineTo(46, 9)
  g.lineTo(41, 23)
  g.lineTo(9, 23)
  g.closePath()
  g.fill()
  // painted as far as the middle
  g.fillStyle = '#2e5a8a'
  g.beginPath()
  g.moveTo(24, 9)
  g.lineTo(46, 9)
  g.lineTo(41, 23)
  g.lineTo(24, 23)
  g.closePath()
  g.fill()
  box(g, 2, 9, 44, 2, '#8a5a32')
  box(g, 30, 14, 10, 2, '#f4ece0')
  // the ladder
  box(g, 4, 6, 1, 24, '#b07a48')
  box(g, 8, 6, 1, 24, '#b07a48')
  for (let y = 9; y < 30; y += 5) box(g, 4, y, 5, 1, '#b07a48')
}

/** Nets slung between poles to dry, floats along the top. */
function netpoles(g: G): void {
  shadow(g, 24, 15, 22, 2)
  for (const x of [1, 23, 45]) block(g, x, -4, 2, 19, '#6a4a2a')
  g.fillStyle = 'rgba(46,74,52,.85)'
  g.fillRect(3, -1, 42, 11)
  g.fillStyle = '#6a8a6a'
  for (let x = 3; x < 45; x += 3) g.fillRect(x, -1, 1, 11)
  for (let y = -1; y < 10; y += 3) g.fillRect(3, y, 42, 1)
  for (let x = 6; x < 45; x += 7) disc(g, x, -1, 1.6, 1.6, '#e8702e')
}

/** A stack of lobster pots. */
function lobsterpots(g: G): void {
  shadow(g, 8, 15, 8, 2)
  for (const [x, y] of [
    [1, 8],
    [8, 8],
    [4, 2],
  ] as const) {
    block(g, x, y, 7, 6, '#7a5a32')
    g.fillStyle = '#c8a46a'
    for (let i = 1; i < 7; i += 2) g.fillRect(x + i, y, 1, 6)
    g.fillRect(x, y + 3, 7, 1)
  }
}

const HUTS = ['#e8402e', '#3a8ad8', '#4ab04a', '#e8c040', '#d870b0', '#f4ece0'] as const

/** Four beach huts in a row, each its own colour, striped doors. */
function beachhuts(g: G, look: number): void {
  shadow(g, 48, 31, 48, 2)
  for (let i = 0; i < 4; i++) {
    const x = 2 + i * 24
    const c = HUTS[(i + look * 2) % HUTS.length]!
    g.fillStyle = OUT
    g.beginPath()
    g.moveTo(x - 2, 10)
    g.lineTo(x + 10, 0)
    g.lineTo(x + 22, 10)
    g.closePath()
    g.fill()
    g.fillStyle = '#f4ece0'
    g.beginPath()
    g.moveTo(x, 9)
    g.lineTo(x + 10, 2)
    g.lineTo(x + 20, 9)
    g.closePath()
    g.fill()
    block(g, x, 9, 20, 21, c)
    for (let k = 0; k < 20; k += 4) box(g, x + k, 9, 2, 21, 'rgba(255,255,255,.18)')
    block(g, x + 6, 15, 8, 15, '#f4ece0')
    box(g, x + 6, 20, 8, 1, c)
    box(g, x + 6, 25, 8, 1, c)
  }
}

/** A deckchair, its stripes. */
function deckchair(g: G, look: number): void {
  const c = HUTS[look % HUTS.length]!
  shadow(g, 8, 15, 6, 2)
  box(g, 3, 4, 1, 11, '#8a5a32')
  box(g, 12, 4, 1, 11, '#8a5a32')
  block(g, 4, 3, 8, 10, c)
  box(g, 4, 6, 8, 2, '#f4ece0')
  box(g, 4, 10, 8, 2, '#f4ece0')
}

/** A rowing boat pulled up on the sand, oars in. */
function beachboat(g: G): void {
  shadow(g, 16, 14, 15, 2)
  g.fillStyle = OUT
  g.beginPath()
  g.moveTo(0, 6)
  g.lineTo(32, 4)
  g.lineTo(28, 14)
  g.lineTo(4, 14)
  g.closePath()
  g.fill()
  g.fillStyle = '#3f7a46'
  g.beginPath()
  g.moveTo(2, 7)
  g.lineTo(30, 5)
  g.lineTo(27, 13)
  g.lineTo(5, 13)
  g.closePath()
  g.fill()
  box(g, 6, 7, 20, 3, '#8a5a32')
  box(g, 2, 6, 28, 1, '#f4ece0')
  box(g, 8, 2, 16, 1, '#b07a48')
  box(g, 10, 1, 2, 3, '#c8a070')
}

export function drawProp(g: G, p: Prop, px: number, py: number, scale: number, t: number): void {
  const look = p.look ?? 0
  g.save()
  g.translate(px, py)
  g.scale(scale, scale)
  switch (p.kind) {
    case 'stall':
      stall(g, look)
      break
    case 'bench':
      bench(g)
      break
    case 'barrels':
      barrels(g)
      break
    case 'crates':
      crates(g)
      break
    case 'table':
      table(g)
      break
    case 'washing':
      washing(g, t)
      break
    case 'well':
      well(g)
      break
    case 'cart':
      cart(g, look)
      break
    case 'windmill':
      windmill(g, t)
      break
    case 'haybale':
      haybale(g)
      break
    case 'scarecrow':
      scarecrow(g)
      break
    case 'goat':
      goat(g, look, t)
      break
    case 'beehive':
      beehive(g, t)
      break
    case 'milestone':
      milestone(g)
      break
    case 'warehouse':
      warehouse(g, look)
      break
    case 'terrace':
      terrace(g, look)
      break
    case 'crane':
      crane(g)
      break
    case 'boatstocks':
      boatstocks(g)
      break
    case 'netpoles':
      netpoles(g)
      break
    case 'lobsterpots':
      lobsterpots(g)
      break
    case 'beachhuts':
      beachhuts(g, look)
      break
    case 'deckchair':
      deckchair(g, look)
      break
    case 'beachboat':
      beachboat(g)
      break
  }
  g.restore()
}

/** The row a prop stands on, for the picture's depth. */
export const propFoot = (p: Prop): number => p.y + PROP_SIZE[p.kind][1] - 1
