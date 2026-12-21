// A story ride's instruments, drawn on the game's grid the way the app's full-window ride lays its own out (ExpandedHud):
// a small title chip top left, the road ahead top right where the ride has a grade, a cue banner in the sky for what's
// said on the road, and along the bottom the cockpit: readouts with a small uppercase label, a short rule in the
// metric's colour and the number in Saira, power in the middle with how it sits against the band, and the ride's
// progress under them. Colours are the app's theme tokens, read from the page.

import { gradeClass } from '../../routes/grade'

/** A canvas font: Atkinson for words, Saira (`display`) for numbers and labels. */
export function hudFont(size: number, weight = 400, display = false): string {
  return `${weight === 400 ? '' : `${weight} `}${size}px ${display ? '"Saira Condensed"' : '"Atkinson Hyperlegible"'}, system-ui, sans-serif`
}

const FALLBACK: Record<string, string> = {
  bg: '#111d36', panel: '#182740', 'panel-2': '#1f2f49', line: '#32425a', ink: '#eff4fa', 'ink-dim': '#bdccde', 'ink-faint': '#9aadc4',
  accent: '#77c3ff', good: '#6add88', warn: '#fdc357', power: '#cf8020', hr: '#dc374f', cadence: '#348dd7', speed: '#2f9e71', sprinter: '#e0383b',
  'grade-0': '#8b5339', 'grade-1': '#ac603d', 'grade-2': '#ce6e40', 'grade-3': '#ec7f4b', 'grade-4': '#ff9e72', 'grade-5': '#ffc2a3',
}
let read: { at: number; theme: string; vals: Map<string, string> } | null = null

/** A theme token's colour (`--color-<name>`), as the page has it now: the light or night theme's. */
export function tok(name: string): string {
  const now = typeof performance === 'undefined' ? 0 : performance.now()
  const root = typeof document === 'undefined' ? null : document.documentElement
  const theme = root ? `${root.className}|${root.dataset.theme ?? ''}` : ''
  if (!read || read.theme !== theme || now - read.at > 1000) read = { at: now, theme, vals: new Map() }
  let v = read.vals.get(name)
  if (v === undefined) {
    v = (root ? getComputedStyle(root).getPropertyValue(`--color-${name}`).trim() : '') || FALLBACK[name] || '#888'
    read.vals.set(name, v)
  }
  return v
}

/** A theme colour at some opacity. */
export function tokA(name: string, a: number): string {
  const c = tok(name)
  const m = /^#([0-9a-f]{6})$/i.exec(c)
  if (!m) return c
  const n = parseInt(m[1]!, 16)
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`
}

function rounded(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  g.beginPath()
  g.moveTo(x + r, y)
  g.arcTo(x + w, y, x + w, y + h, r)
  g.arcTo(x + w, y + h, x, y + h, r)
  g.arcTo(x, y + h, x, y, r)
  g.arcTo(x, y, x + w, y, r)
  g.closePath()
}

/** The app's glass: the panel at 85 %, a thin line round it, rounded (ExpandedHud's `glass`). */
export function glass(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r = 5): void {
  rounded(g, x, y, w, h, r)
  g.fillStyle = tokA('panel', 0.88)
  g.fill()
  g.lineWidth = 0.5
  g.strokeStyle = tokA('line', 0.9)
  g.stroke()
}

/** A small uppercase label, tracked out (the `eyebrow` utility). */
export function eyebrow(g: CanvasRenderingContext2D, s: string, x: number, y: number, align: CanvasTextAlign = 'left', colour = tok('ink-faint'), size = 4.5): void {
  g.font = hudFont(size, 600, true)
  g.letterSpacing = `${(size * 0.09).toFixed(2)}px`
  g.fillStyle = colour
  g.textAlign = align
  g.textBaseline = 'top'
  g.fillText(s.toUpperCase(), x, y)
  g.letterSpacing = '0px'
  g.textAlign = 'left'
}

/** A chip of words on glass: the title top left, the keys and the place bottom left and right. `x` is its left, or its right with `right`. */
export function chip(g: CanvasRenderingContext2D, words: string, x: number, y: number, o: { right?: boolean; dot?: string; size?: number } = {}): number {
  const size = o.size ?? 6
  g.font = hudFont(size, 600)
  const tw = Math.ceil(g.measureText(words).width)
  const w = tw + 10 + (o.dot ? 6 : 0), h = size + 6
  const left = o.right ? x - w : x
  glass(g, left, y, w, h, 3)
  if (o.dot) {
    g.fillStyle = o.dot
    g.beginPath()
    g.arc(left + 6.5, y + h / 2, 1.6, 0, Math.PI * 2)
    g.fill()
  }
  g.fillStyle = tok('ink')
  g.textBaseline = 'middle'
  g.fillText(words, left + 5 + (o.dot ? 6 : 0), y + h / 2 + 0.3)
  return w
}

export interface Readout {
  label: string
  value: string | null
  unit?: string
  sub?: string
  /** The metric's colour: the short rule under the label. */
  accent: string
  /** The colour the number wears, where it says something (a grade's). */
  tone?: string
  /** A glyph before the number (a grade's arrow). */
  lead?: string
  /** A bar under the number, 0 to 1 (Fury). */
  bar?: { fill: number; colour: string }
}

export interface PowerPod {
  value: string
  unit: string
  /** On target, Too easy, Too hard; Your pace on an open ride. */
  words: string
  tone: string
  /** The band, beside the words. */
  band?: string
  /** Where power sits on the meter, 0 to 1, and the band's part of it; none on an open ride. */
  meter?: { at: number; from: number; to: number }
}

export interface Progress {
  /** 0 to 1. */
  share: number
  left: string
  right: string
}

/** One readout in the cockpit, centred in its column. */
function readout(g: CanvasRenderingContext2D, r: Readout, cx: number, y: number, w: number): void {
  eyebrow(g, r.label, cx, y + 3, 'center')
  g.fillStyle = r.accent
  g.fillRect(Math.round(cx - 5), y + 9, 10, 1)
  const shown = r.value ?? '\u2014'
  g.font = hudFont(11.5, 700, true)
  const vw = g.measureText(shown).width
  g.font = hudFont(5)
  const uw = r.unit ? g.measureText(r.unit).width + 1.5 : 0
  g.font = hudFont(8, 700, true)
  const lw = r.lead ? g.measureText(r.lead).width + 1.5 : 0
  let x = cx - (vw + uw + lw) / 2
  g.textBaseline = 'alphabetic'
  if (r.lead) {
    g.fillStyle = r.tone ?? tok('ink')
    g.fillText(r.lead, x, y + 21.5)
    x += lw
  }
  g.font = hudFont(11.5, 700, true)
  g.fillStyle = r.value !== null && r.tone ? r.tone : tok('ink')
  g.fillText(shown, x, y + 22)
  x += vw + 1.5
  if (r.unit) {
    g.font = hudFont(5)
    g.fillStyle = tok('ink-dim')
    g.fillText(r.unit, x, y + 22)
  }
  if (r.bar) {
    const bw = Math.min(w - 12, 34)
    g.fillStyle = tok('panel-2')
    g.fillRect(Math.round(cx - bw / 2), y + 25.5, bw, 2)
    g.fillStyle = r.bar.colour
    g.fillRect(Math.round(cx - bw / 2), y + 25.5, Math.round(bw * Math.max(0, Math.min(1, r.bar.fill))), 2)
  } else if (r.sub) {
    g.font = hudFont(4.5)
    g.fillStyle = tok('ink-dim')
    g.textAlign = 'center'
    g.textBaseline = 'top'
    g.fillText(r.sub, cx, y + 24.5, w - 4)
    g.textAlign = 'left'
  }
}

/** Power, bigger than the rest, with its colour across the top and where it sits against the band. */
function powerPod(g: CanvasRenderingContext2D, p: PowerPod, x: number, y: number, w: number, h: number): void {
  g.fillStyle = p.tone
  g.fillRect(x, y, w, 1.5)
  const cx = x + w / 2
  eyebrow(g, 'Power', cx, y + 3, 'center')
  g.font = hudFont(15, 700, true)
  const vw = g.measureText(p.value).width
  g.font = hudFont(5.5)
  const uw = g.measureText(p.unit).width
  const left = cx - (vw + 2 + uw) / 2
  g.textBaseline = 'alphabetic'
  g.font = hudFont(15, 700, true)
  g.fillStyle = tok('power')
  g.fillText(p.value, left, y + 21)
  g.font = hudFont(5.5)
  g.fillStyle = tok('ink-dim')
  g.fillText(p.unit, left + vw + 2, y + 21)
  g.textBaseline = 'top'
  g.textAlign = 'center'
  g.font = hudFont(5, 600)
  const words = p.band ? `${p.words} \u00b7 ` : p.words
  const ww = g.measureText(words).width
  g.font = hudFont(5)
  const bw = p.band ? g.measureText(p.band).width : 0
  g.textAlign = 'left'
  let tx = cx - (ww + bw) / 2
  g.font = hudFont(5, 600)
  g.fillStyle = p.tone
  g.fillText(words, tx, y + 22.5)
  tx += ww
  if (p.band) {
    g.font = hudFont(5)
    g.fillStyle = tok('ink-dim')
    g.fillText(p.band, tx, y + 22.5)
  }
  if (p.meter) {
    const mw = Math.min(56, w - 16), mx = Math.round(cx - mw / 2), my = y + h - 3.5
    g.fillStyle = tok('panel-2')
    g.fillRect(mx, my, mw, 2)
    g.fillStyle = tokA('good', 0.4)
    g.fillRect(mx + Math.round(mw * p.meter.from), my, Math.max(1, Math.round(mw * (p.meter.to - p.meter.from))), 2)
    g.fillStyle = tok('ink')
    g.fillRect(Math.round(mx + mw * p.meter.at) - 1, my - 1, 2, 4)
  }
}

/**
 * The bar along the bottom, from `top` to the foot of the screen: the night under it, the cockpit on glass across the
 * middle, readouts either side of power, and the progress line beneath.
 */
export function cockpit(g: CanvasRenderingContext2D, top: number, W: number, H: number, left: readonly Readout[], power: PowerPod, right: readonly Readout[], progress: Progress): void {
  g.fillStyle = tok('bg')
  g.fillRect(0, top, W, H - top)
  const x = 20, w = W - 40, y = top + 2, h = H - top - 4
  glass(g, x, y, w, h, 5)
  const tileH = h - 9
  const powerW = 76
  const n = left.length + right.length
  const each = (w - powerW) / n
  let at = x
  const divider = (dx: number) => { g.fillStyle = tokA('line', 0.6); g.fillRect(Math.round(dx), y + 2, 0.5, tileH - 2) }
  left.forEach((r, i) => { readout(g, r, at + each / 2, y, each); at += each; if (i < left.length) divider(at) })
  powerPod(g, power, at, y, powerW, tileH)
  at += powerW
  right.forEach((r) => { divider(at); readout(g, r, at + each / 2, y, each); at += each })
  // the progress line: where the ride is, the ride's name and what's left
  const py = y + tileH + 1.5
  g.fillStyle = tokA('line', 0.6)
  g.fillRect(x + 1, y + tileH, w - 2, 0.5)
  const lx = x + 6, lw = w - 12
  g.fillStyle = tok('panel-2')
  g.fillRect(lx, py, lw, 1)
  g.fillStyle = tok('accent')
  g.fillRect(lx, py, Math.round(lw * Math.max(0, Math.min(1, progress.share))), 1)
  g.beginPath()
  g.arc(lx + lw * Math.max(0, Math.min(1, progress.share)), py + 0.5, 1.6, 0, Math.PI * 2)
  g.fill()
  g.textBaseline = 'top'
  g.font = hudFont(4.75, 600)
  g.fillStyle = tok('ink')
  g.fillText(progress.left, lx, py + 2)
  g.font = hudFont(4.75)
  g.fillStyle = tok('ink-dim')
  g.textAlign = 'right'
  g.fillText(progress.right, lx + lw, py + 2)
  g.textAlign = 'left'
}

/** A grade as the app writes it: "6.2 %", "−3.0 %" with a real minus. */
export function gradeWords(g: number): string {
  const v = Math.round(g * 10) / 10
  return `${v < 0 ? '\u2212' : ''}${Math.abs(v).toFixed(1)}`
}

/** A grade's colour, the map's grade classes. */
export const gradeTok = (g: number): string => tok(`grade-${gradeClass(g)}`)

/**
 * The road ahead, top right (ExpandedHud's RoadAhead): the grade now, big, in its class's colour; the next stretch of
 * road drawn in grade colours, with where the rider is; and how much it climbs.
 */
export function roadAhead(g: CanvasRenderingContext2D, right: number, y: number, gradeNow: number, pts: readonly { d: number; ele: number; g: number }[], rise: string): void {
  const w = 108, h = 41, x = right - w
  glass(g, x, y, w, h, 4)
  eyebrow(g, 'Road ahead', x + 6, y + 5)
  g.font = hudFont(10, 700, true)
  g.fillStyle = gradeTok(gradeNow)
  g.textAlign = 'right'
  g.textBaseline = 'top'
  g.fillText(`${gradeWords(gradeNow)} %`, x + w - 6, y + 2)
  g.textAlign = 'left'
  if (pts.length > 1) {
    const px = x + 6, pw = w - 12, py = y + 15, ph = 15
    const last = pts[pts.length - 1]!
    const lo = Math.min(...pts.map((p) => p.ele)), hi = Math.max(...pts.map((p) => p.ele))
    // at least 40 m of height, so a gentle road doesn't look like a wall
    const span = Math.max(40, hi - lo)
    const X = (d: number) => px + (d / last.d) * pw
    const Y = (e: number) => py + ph - 1 - ((e - lo) / span) * (ph - 4)
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1]!, b = pts[i]!
      g.fillStyle = gradeTok(b.g)
      g.beginPath()
      g.moveTo(X(a.d), py + ph)
      g.lineTo(X(a.d), Y(a.ele))
      g.lineTo(X(b.d), Y(b.ele))
      g.lineTo(X(b.d), py + ph)
      g.closePath()
      g.fill()
    }
    g.fillStyle = tok('ink')
    g.strokeStyle = tok('panel')
    g.lineWidth = 0.75
    g.beginPath()
    g.arc(X(0) + 1.5, Y(pts[0]!.ele), 1.8, 0, Math.PI * 2)
    g.fill()
    g.stroke()
  }
  g.font = hudFont(4.5)
  g.fillStyle = tok('ink-dim')
  g.textBaseline = 'top'
  g.fillText('Now', x + 6, y + 32)
  g.textAlign = 'right'
  g.fillText(rise, x + w - 6, y + 32)
  g.textAlign = 'left'
}
