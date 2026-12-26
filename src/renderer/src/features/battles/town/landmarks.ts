// Each town's landmark (core/battles/hub/landmarks.ts), drawn in the art's own 16-pixel tiles at the town's scale:
// Millbrook's waterwheel turning in the river, the Quay's lighthouse sweeping its beam, the Saltpan's heaps, Crag End's
// Hog Stone, the Summit's cairn with its flags, and Saltpan's land yacht, on her side until a rider rigs her again. Moving parts follow the clock and hold still under Reduce Motion.
import type { Landmark } from '@core/battles/hub/landmarks'
import { NO_LANDMARK_STATE, type LandmarkState } from '@core/battles/hub/quests'

type G = CanvasRenderingContext2D
const TILE = 16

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
function shadow(g: G, x: number, y: number, rx: number, ry: number): void {
  disc(g, x, y, rx, ry, 'rgba(10,20,10,.35)')
}

const OUT = '#1a1420'

function waterwheel(g: G, w: number, h: number, t: number, turning: boolean): void {
  // the wheel hangs out over the river on the left, its lowest paddles in the water; its axle post and housing stand
  // on the bank
  const cx = -12
  const cy = h - 15
  const R = 19
  box(g, 10, 6, 20, h - 6, '#5a3a20')
  box(g, 10, 6, 20, 3, '#7a5230')
  box(g, 12, 12, 16, 2, '#3a2416')
  box(g, 12, 24, 16, 2, '#3a2416')
  box(g, 8, 2, 24, 6, '#8a3a2a')
  box(g, 8, 2, 24, 2, '#b25a3a')
  shadow(g, 20, h - 1, 14, 3)
  // stuck until its side quest frees it (hub/quests.ts), a split paddle hanging; then the river turns it
  const a = turning ? t * 0.9 : 0.2
  g.lineWidth = 2
  g.strokeStyle = '#4a2c16'
  g.beginPath()
  g.arc(cx, cy, R, 0, Math.PI * 2)
  g.stroke()
  g.strokeStyle = '#6a4424'
  g.beginPath()
  g.arc(cx, cy, R - 6, 0, Math.PI * 2)
  g.stroke()
  for (let i = 0; i < 8; i++) {
    const q = a + (i * Math.PI) / 4
    g.lineWidth = 1.5
    g.strokeStyle = '#5a3a20'
    g.beginPath()
    g.moveTo(cx, cy)
    g.lineTo(cx + Math.cos(q) * R, cy + Math.sin(q) * R)
    g.stroke()
    // a paddle at each spoke's end
    g.save()
    g.translate(cx + Math.cos(q) * R, cy + Math.sin(q) * R)
    g.rotate(q)
    box(g, -1, -4, 4, 8, '#7a5230')
    box(g, -1, -4, 1, 8, '#9a7248')
    g.restore()
  }
  disc(g, cx, cy, 3, 3, '#2a1a10')
  box(g, cx, cy - 1, 10 - cx, 2, '#2a1a10')
  // the river breaking round the wheel where it dips in
  box(g, cx - 12, cy + R - 1, 24, 1, 'rgba(232,244,255,.7)')
  // spray where the paddles meet the river, only while it turns
  if (!turning) {
    // the split paddle, hanging off its spoke
    box(g, cx + Math.cos(a + Math.PI / 2) * R - 2, cy + Math.sin(a + Math.PI / 2) * R, 3, 5, '#4a2c16')
    return
  }
  for (let i = 0; i < 6; i++) {
    const p = (t * 1.7 + i / 6) % 1
    const sx = cx - 12 + i * 4 + Math.sin(i * 3.1) * 2
    const sy = cy + R - 2 - p * 8
    g.globalAlpha = 0.7 * (1 - p)
    box(g, sx, sy, 2, 2, '#e8f4ff')
  }
  g.globalAlpha = 1
}

function lighthouse(g: G, w: number, h: number, t: number, lit: boolean): void {
  const mid = w / 2
  const top = -30
  shadow(g, mid, h - 1, 16, 3)
  // rocks at its foot
  disc(g, mid - 10, h - 4, 7, 4, '#6a6a72')
  disc(g, mid + 11, h - 3, 6, 3, '#5a5a62')
  // the tower, narrowing as it goes up, in red and white bands
  const bands = 6
  const span = h - 4 - (top + 12)
  const half = (y: number) => 6 + ((y - top) / (h - top)) * 6
  for (let i = 0; i < bands; i++) {
    const y0 = top + 12 + (span * i) / bands
    const y1 = top + 12 + (span * (i + 1)) / bands
    g.fillStyle = i % 2 ? '#f2eee4' : '#c23a32'
    g.beginPath()
    g.moveTo(mid - half(y0), y0)
    g.lineTo(mid + half(y0), y0)
    g.lineTo(mid + half(y1), y1)
    g.lineTo(mid - half(y1), y1)
    g.closePath()
    g.fill()
  }
  // shade down the right side
  g.globalAlpha = 0.18
  box(g, mid + 2, top + 12, 10, span, '#000')
  g.globalAlpha = 1
  box(g, mid - 2, h - 14, 4, 10, '#3a2a20')
  // the gallery, the lantern and its cap
  box(g, mid - 9, top + 9, 18, 3, '#2a2a34')
  box(g, mid - 6, top + 1, 12, 8, '#2a2a34')
  if (lit) {
    box(g, mid - 5, top + 2, 10, 6, '#fff2a8')
  } else {
    // dark, the glass caked in salt
    box(g, mid - 5, top + 2, 10, 6, '#4a5058')
    box(g, mid - 4, top + 3, 3, 2, '#8a9098')
    box(g, mid + 1, top + 5, 3, 2, '#7a8088')
  }
  box(g, mid - 7, top - 2, 14, 3, '#c23a32')
  box(g, mid - 1, top - 5, 2, 3, '#2a2a34')
  // lit, the beam swings round: wide to one side, gone behind, wide to the other
  if (!lit) return
  const s = Math.sin(t * 1.2)
  const len = 60
  g.globalAlpha = 0.22 * Math.abs(s)
  g.fillStyle = '#fff6c0'
  g.beginPath()
  g.moveTo(mid, top + 5)
  g.lineTo(mid + Math.sign(s || 1) * len * Math.abs(s), top - 3)
  g.lineTo(mid + Math.sign(s || 1) * len * Math.abs(s), top + 13)
  g.closePath()
  g.fill()
  g.globalAlpha = 1
}

function saltheaps(g: G, w: number, h: number): void {
  const heap = (cx: number, base: number, rw: number, rh: number) => {
    shadow(g, cx + 2, base, rw, 3)
    g.fillStyle = '#e8e4dc'
    g.beginPath()
    g.moveTo(cx - rw, base)
    g.quadraticCurveTo(cx - rw * 0.3, base - rh * 1.2, cx, base - rh)
    g.quadraticCurveTo(cx + rw * 0.3, base - rh * 1.2, cx + rw, base)
    g.closePath()
    g.fill()
    g.fillStyle = '#c8c2b8'
    g.beginPath()
    g.moveTo(cx + 1, base - rh + 1)
    g.quadraticCurveTo(cx + rw * 0.4, base - rh * 1.05, cx + rw, base)
    g.lineTo(cx + 2, base)
    g.closePath()
    g.fill()
    box(g, cx - rw * 0.5, base - rh * 0.55, 2, 1, '#ffffff')
    box(g, cx - rw * 0.2, base - rh * 0.8, 1, 1, '#ffffff')
  }
  heap(11, h - 6, 12, 28)
  heap(w - 12, h - 4, 13, 34)
  heap(w / 2, h - 1, 14, 24)
  // a rake left in the nearest
  g.strokeStyle = '#7a5230'
  g.lineWidth = 1.5
  g.beginPath()
  g.moveTo(w / 2 + 4, h - 10)
  g.lineTo(w / 2 + 16, h - 26)
  g.stroke()
  box(g, w / 2 + 14, h - 28, 6, 2, '#5a3a20')
}

function dynamo(g: G, w: number, h: number, t: number, running: boolean): void {
  // the cave lamps' dynamo, bolted to the quarry face: a green drum on a plate, a flywheel for the belt, a dial, and the
  // cables away to the cave mouth with a lamp on a bracket; dead until a rider charges it, then the wheel spins, the
  // needle sits on full and the lamp burns
  shadow(g, w / 2, h - 2, 14, 3)
  box(g, 3, h - 20, 26, 18, OUT)
  box(g, 4, h - 19, 24, 16, '#5a5e66')
  box(g, 4, h - 19, 24, 2, '#7a7e88')
  for (const bx of [6, 25]) for (const by of [h - 17, h - 6]) box(g, bx, by, 1, 1, '#2a2e36')
  // the drum
  box(g, 8, h - 16, 12, 10, OUT)
  box(g, 9, h - 15, 10, 8, '#3f7a4a')
  box(g, 9, h - 15, 10, 2, '#5a9a64')
  for (let k = 0; k < 3; k++) box(g, 11 + k * 3, h - 12, 1, 4, '#2a5a34')
  // the flywheel, and its belt hanging off when dead
  const cx = 22,
    cy = h - 11
  disc(g, cx, cy, 5, 5, OUT)
  disc(g, cx, cy, 4, 4, '#8a8e96')
  disc(g, cx, cy, 1.5, 1.5, OUT)
  const a = running ? t * 0.012 : 0.4
  g.strokeStyle = '#2a2e36'
  g.lineWidth = 1
  for (let k = 0; k < 3; k++) {
    const r = a + (k * Math.PI * 2) / 3
    g.beginPath()
    g.moveTo(cx, cy)
    g.lineTo(cx + Math.cos(r) * 4, cy + Math.sin(r) * 4)
    g.stroke()
  }
  if (running) {
    box(g, 12, cy - 5, 10, 1, '#2a2018')
    box(g, 12, cy + 4, 10, 1, '#2a2018')
  } else {
    box(g, cx + 3, cy + 2, 1, 7, '#2a2018')
    box(g, cx + 2, cy + 8, 3, 1, '#2a2018')
  }
  // the dial over the drum: the needle on empty, or on full
  disc(g, 14, h - 23, 4, 4, OUT)
  disc(g, 14, h - 23, 3, 3, '#f4f0e6')
  box(g, 11, h - 23, 1, 1, '#d8402e')
  box(g, 17, h - 23, 1, 1, '#3f8a3a')
  g.strokeStyle = OUT
  g.beginPath()
  g.moveTo(14, h - 23)
  g.lineTo(running ? 16.5 : 11.5, h - 24.5)
  g.stroke()
  // cables away to the cave, and the lamp over them
  box(g, 28, h - 9, w - 28, 1, OUT)
  box(g, 28, h - 6, w - 28, 1, '#3a2e22')
  box(g, w - 4, h - 26, 1, 17, OUT)
  box(g, w - 7, h - 26, 4, 1, OUT)
  box(g, w - 8, h - 25, 3, 3, OUT)
  if (running) {
    const glow = 0.28 + 0.06 * Math.sin(t * 0.003)
    g.fillStyle = `rgba(255,230,150,${glow})`
    g.beginPath()
    g.arc(w - 6.5, h - 23, 9, 0, Math.PI * 2)
    g.fill()
    box(g, w - 7, h - 24, 2, 2, '#fff2b0')
  } else box(g, w - 7, h - 24, 2, 2, '#4a4438')
}

function hogstone(g: G, w: number, h: number): void {
  const mid = w / 2
  shadow(g, mid, h - 2, 18, 4)
  // the pillar it balances on
  g.fillStyle = '#6a625a'
  g.beginPath()
  g.moveTo(mid - 9, h - 2)
  g.lineTo(mid - 4, h - 18)
  g.lineTo(mid + 5, h - 18)
  g.lineTo(mid + 10, h - 2)
  g.closePath()
  g.fill()
  box(g, mid + 3, h - 17, 3, 14, '#4a443e')
  // the boulder: a hog's head, if you squint
  const cy = h - 34
  disc(g, mid, cy, 22, 17, '#8a8278')
  disc(g, mid + 6, cy + 4, 16, 12, '#7a7268')
  disc(g, mid - 6, cy - 6, 12, 7, '#a49c92')
  // ears
  g.fillStyle = '#7a7268'
  g.beginPath()
  g.moveTo(mid - 16, cy - 10)
  g.lineTo(mid - 20, cy - 24)
  g.lineTo(mid - 8, cy - 15)
  g.closePath()
  g.fill()
  g.beginPath()
  g.moveTo(mid + 8, cy - 15)
  g.lineTo(mid + 18, cy - 24)
  g.lineTo(mid + 17, cy - 9)
  g.closePath()
  g.fill()
  // snout and its two holes, and the crack that might be an eye
  disc(g, mid + 2, cy + 6, 8, 6, '#9a9288')
  disc(g, mid - 1, cy + 6, 1.5, 2, OUT)
  disc(g, mid + 5, cy + 6, 1.5, 2, OUT)
  box(g, mid - 10, cy - 3, 4, 1, '#3a3430')
  box(g, mid + 8, cy - 3, 4, 1, '#3a3430')
  // moss on its top
  disc(g, mid - 4, cy - 14, 7, 2.5, '#5a7a3a')
}

function landyacht(g: G, w: number, h: number, t: number, home: boolean): void {
  // the Salt Hog: a red hull on three wheels, a mast and a striped sail; on her side in the dunes until she's rigged
  const hull = () => {
    g.fillStyle = OUT
    g.beginPath()
    g.moveTo(4, -5)
    g.lineTo(40, -4)
    g.lineTo(46, -1)
    g.lineTo(40, 2)
    g.lineTo(6, 2)
    g.closePath()
    g.fill()
    g.fillStyle = '#c83a2a'
    g.beginPath()
    g.moveTo(5, -4)
    g.lineTo(40, -3)
    g.lineTo(44, -1)
    g.lineTo(40, 1)
    g.lineTo(7, 1)
    g.closePath()
    g.fill()
    box(g, 6, -4, 33, 1, '#e8604a')
    box(g, 14, -3, 6, 2, '#3a2a2a')
  }
  const wheel = (x: number, y: number) => {
    disc(g, x, y, 3.5, 3.5, OUT)
    disc(g, x, y, 2.5, 2.5, '#4a4a52')
    disc(g, x, y, 1, 1, '#9a9aa2')
  }
  const base = h - 7
  if (!home) {
    shadow(g, w / 2, h - 3, 26, 3)
    // the mast lies off to the right in the sand, the hull tipped over beside it, two wheels in the air
    box(g, 30, h - 6, 28, 2, '#5a4a3a')
    box(g, 30, h - 6, 28, 1, '#7a6a52')
    g.save()
    g.translate(8, base)
    g.rotate(-0.28)
    hull()
    wheel(10, -8)
    wheel(38, -7)
    g.restore()
    // sand drifted against her
    disc(g, 10, h - 3, 9, 3, '#e0cc98')
    disc(g, 26, h - 2, 7, 2, '#e0cc98')
    return
  }
  shadow(g, w / 2, h - 3, 28, 3)
  const sway = Math.sin(t * 1.3) * 1.5
  // the sail, full, its boom out over the hull
  g.fillStyle = OUT
  g.beginPath()
  g.moveTo(27, 3)
  g.lineTo(27, base - 6)
  g.lineTo(47 + sway, base - 6)
  g.closePath()
  g.fill()
  g.fillStyle = '#f4f0e6'
  g.beginPath()
  g.moveTo(28, 5)
  g.lineTo(28, base - 7)
  g.lineTo(45 + sway, base - 7)
  g.closePath()
  g.fill()
  g.fillStyle = '#e86a8a'
  g.beginPath()
  g.moveTo(28, base - 16)
  g.lineTo(28, base - 12)
  g.lineTo(39 + sway * 0.7, base - 12)
  g.lineTo(36 + sway * 0.6, base - 16)
  g.closePath()
  g.fill()
  box(g, 25, base - 6, 24, 1, '#5a4a3a')
  // the mast and its pennant, snapping in the wind
  box(g, 25, 1, 2, base - 6, '#5a4a3a')
  const flap = Math.sin(t * 6) * 1.5
  g.fillStyle = '#f2c23a'
  g.beginPath()
  g.moveTo(26, 1)
  g.lineTo(33, 2.5 + flap)
  g.lineTo(26, 4)
  g.closePath()
  g.fill()
  g.save()
  g.translate(8, base)
  hull()
  g.restore()
  wheel(14, base + 3)
  wheel(22, base + 4)
  wheel(50, base + 3)
}

function cairn(g: G, w: number, h: number, t: number): void {
  const mid = w / 2
  shadow(g, mid, h - 2, 14, 3)
  const stones: [number, number, number, number, string][] = [
    [-9, -4, 8, 4, '#7a7a82'],
    [8, -4, 7, 4, '#6a6a72'],
    [0, -6, 9, 5, '#8a8a92'],
    [-4, -12, 7, 4, '#6a6a72'],
    [5, -12, 6, 4, '#7a7a82'],
    [0, -18, 7, 4, '#8a8a92'],
    [1, -24, 5, 3, '#6a6a72'],
    [0, -29, 4, 3, '#9a9aa2'],
  ]
  for (const [dx, dy, rx, ry, c] of stones) {
    disc(g, mid + dx, h + dy, rx, ry, c)
    box(g, mid + dx - rx * 0.5, h + dy - ry * 0.6, rx * 0.6, 1, '#b4b4bc')
  }
  // a pole out of the top, and a line of flags down to a stake on each side
  box(g, mid - 1, h - 52, 2, 22, '#5a3a20')
  const colours = ['#c23a32', '#e8c95a', '#3a8a4a', '#3a6aba', '#f2eee4']
  for (const side of [-1, 1]) {
    const ex = mid + side * (w / 2 + 6)
    const ey = h - 6
    box(g, ex - 1, ey - 4, 2, 6, '#5a3a20')
    for (let i = 0; i < 5; i++) {
      const k = (i + 0.5) / 5
      const fx = mid + (ex - mid) * k
      const fy = h - 50 + (ey - 4 - (h - 50)) * k + Math.sin(k * Math.PI) * 5
      const flap = Math.sin(t * 6 + i * 1.3 + side) * 1.5
      box(g, fx - 2, fy, 4, 5 + flap, colours[i % colours.length]!)
    }
    g.strokeStyle = 'rgba(40,30,20,.6)'
    g.lineWidth = 0.5
    g.beginPath()
    g.moveTo(mid, h - 50)
    g.quadraticCurveTo((mid + ex) / 2, h - 50 + (ey - 4 - (h - 50)) / 2 + 10, ex, ey - 4)
    g.stroke()
  }
}

function glowcaps(g: G, w: number, h: number, t: number, lit: boolean): void {
  // a ring of mushrooms the size of umbrellas, their caps glowing softly and slowly, never blinking
  const caps: [number, number, number][] = [
    [10, h - 10, 9],
    [w - 12, h - 9, 10],
    [w / 2 - 2, h - 28, 12],
    [18, h - 30, 7],
    [w - 16, h - 32, 8],
    [w / 2 + 4, h - 6, 6],
  ]
  shadow(g, w / 2, h - 4, w / 2 - 4, 5)
  for (const [i, [cx, cy, r]] of caps.map((c, k) => [k, c] as const)) {
    // dim until a rider wakes the ring (quests.ts RING), then glowing softly and slowly, never blinking
    const glow = lit ? 0.25 + 0.12 * Math.sin(t * 0.8 + i * 1.7) : 0.05
    disc(g, cx, cy - r * 0.4, r * 1.8, r * 1.1, `rgba(120,255,210,${glow * 0.5})`)
    box(g, cx - r * 0.18, cy - r * 0.4, r * 0.36, r * 0.9, '#e8e2c8')
    box(g, cx - r * 0.18, cy - r * 0.4, r * 0.1, r * 0.9, '#c8c0a0')
    disc(g, cx, cy - r * 0.45, r, r * 0.55, lit ? '#3aa88a' : '#3e5a52')
    disc(g, cx, cy - r * 0.6, r * 0.8, r * 0.35, lit ? '#6ae0b8' : '#5a7a70')
    disc(g, cx - r * 0.4, cy - r * 0.6, r * 0.14, r * 0.1, '#d8fff0')
    disc(g, cx + r * 0.3, cy - r * 0.7, r * 0.12, r * 0.09, '#d8fff0')
  }
}

function aurora(g: G, w: number, h: number, t: number, lit: boolean): void {
  // northern lights pouring down through an arch of old ice, a bell hanging under it; the light drifts slowly. Only
  // once a rider rings the bell (quests.ts BELL): until then the arch stands dark
  // Lit, it's the payoff for a long ride, so it's big and bright: curtains wider than the arch, reaching high over
  // it, each fading out at its top and swaying slowly (a curtain drifts a few pixels over several seconds, and its
  // light swells and dims over about ten, never flashing), with a glow pooled on the ground under the arch
  if (lit) {
    const curtains = 9
    for (let i = 0; i < curtains; i++) {
      const x = -10 + (i * (w + 20)) / (curtains - 1) + Math.sin(t * 0.35 + i * 1.3) * 4
      const top = -64 - (i % 3) * 10
      const a = 0.32 + Math.sin(t * 0.6 + i) * 0.08
      const col = i % 3 === 1 ? '190,150,255' : i % 3 === 2 ? '120,230,255' : '120,255,170'
      const grad = g.createLinearGradient(0, top, 0, h)
      grad.addColorStop(0, `rgba(${col},0)`)
      grad.addColorStop(0.35, `rgba(${col},${a.toFixed(3)})`)
      grad.addColorStop(1, `rgba(${col},${(a * 0.6).toFixed(3)})`)
      g.fillStyle = grad
      g.fillRect(x - 5, top, 10, h - top)
      g.fillStyle = `rgba(255,255,255,${(a * 0.5).toFixed(3)})`
      g.fillRect(x - 1, top + 20, 2, h - top - 20)
    }
    g.fillStyle = 'rgba(150,255,200,0.25)'
    g.beginPath()
    g.ellipse(w / 2, h - 3, w / 2 + 6, 6, 0, 0, Math.PI * 2)
    g.fill()
  }
  shadow(g, w / 2, h - 2, w / 2 - 2, 4)
  // the two legs and the curve over them
  box(g, 4, 10, 9, h - 10, '#bcdcf0')
  box(g, w - 13, 10, 9, h - 10, '#bcdcf0')
  box(g, 4, 10, 3, h - 10, '#e8f6ff')
  box(g, w - 13, 10, 3, h - 10, '#e8f6ff')
  g.fillStyle = '#bcdcf0'
  g.beginPath()
  g.ellipse(w / 2, 14, w / 2 - 4, 18, 0, Math.PI, 0)
  g.ellipse(w / 2, 14, w / 2 - 13, 10, 0, 0, Math.PI, true)
  g.fill()
  box(g, 6, h - 3, w - 12, 3, '#9ac0dc')
  // the bell
  box(g, w / 2 - 0.5, 4, 1, 8, '#5a5a62')
  disc(g, w / 2, 16, 4, 4, '#c8a040')
  box(g, w / 2 - 4, 16, 8, 3, '#c8a040')
  disc(g, w / 2, 19, 1.2, 1.2, '#7a5a20')
}

/** Draws `l` with its footprint's top left at `px`, `py` on the screen, `scale` screen pixels to an art pixel. */
export function drawLandmark(g: G, l: Landmark, px: number, py: number, scale: number, t: number, marks: LandmarkState = NO_LANDMARK_STATE): void {
  const w = l.w * TILE
  const h = l.h * TILE
  g.save()
  g.translate(px, py)
  g.scale(scale, scale)
  if (l.kind === 'waterwheel') waterwheel(g, w, h, t, marks.turning)
  else if (l.kind === 'lighthouse') lighthouse(g, w, h, t, marks.lit)
  else if (l.kind === 'landyacht') landyacht(g, w, h, t, marks.yacht)
  else if (l.kind === 'saltheaps') saltheaps(g, w, h)
  else if (l.kind === 'dynamo') dynamo(g, w, h, t, marks.caves)
  else if (l.kind === 'hogstone') hogstone(g, w, h)
  else if (l.kind === 'glowcaps') glowcaps(g, w, h, t, marks.glow)
  else if (l.kind === 'aurora') aurora(g, w, h, t, marks.aurora)
  else cairn(g, w, h, t)
  g.restore()
}
