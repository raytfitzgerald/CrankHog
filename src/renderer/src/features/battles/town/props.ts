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
  }
  g.restore()
}

/** The row a prop stands on, for the picture's depth. */
export const propFoot = (p: Prop): number => p.y + PROP_SIZE[p.kind][1] - 1
