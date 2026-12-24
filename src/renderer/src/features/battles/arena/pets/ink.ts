// How the arena's pets are drawn: shapes, not pixels, so they're sharp at any size. A pet lists its shapes back to
// front; they're all outlined first and filled after, so the outline goes round the whole pet and never between two
// parts that touch. paint.ts then makes one lit, grained body of them; without WebGL 2, each shape gets a lit edge and a
// shaded one of its own.
import { canPaint, type Hide, HIDES, paint } from './paint'

type Matrix = readonly [number, number, number, number, number, number]
const ONE: Matrix = [1, 0, 0, 1, 0, 0]
const mul = (m: Matrix, n: Matrix): Matrix => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
]

/** The outline's colour: the brand's Night, as round every pet in the Locker. */
const NIGHT = '#0b1428'

const rgb = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number]
/** `a` moved `k` of the way (0 to 1) to `b`. */
export function mix(a: string, b: string, k: number): string {
  const [p, q] = [rgb(a), rgb(b)]
  return `#${p.map((v, i) => Math.round(v + (q[i]! - v) * k).toString(16).padStart(2, '0')).join('')}`
}

interface Shape {
  kind: 'body' | 'mark' | 'line' | 'glow'
  path: string
  m: Matrix
  fill: string
  hi: string
  lo: string
  /** How wide the lit and shaded edges are. */
  depth: number
  width: number
  alpha: number
  outline: boolean
  /** A darker line round this shape alone, to part it from what's behind it. */
  edge: boolean
  /** Laid on last and left as it is: an eye, a tooth. */
  sharp: boolean
  /** What this part is covered in, when it isn't what the rest is. */
  hide?: Hide
}

export interface BodyOptions {
  hi?: string
  lo?: string
  depth?: number
  alpha?: number
  outline?: boolean
  edge?: boolean
  hide?: Hide
}

const BIG = 'M-500,-500H500V500H-500Z'
const paths = new Map<string, Path2D>()
/** Paths that never change are kept; moving ones are made afresh once there are a few hundred. */
function path2d(d: string): Path2D {
  let p = paths.get(d)
  if (!p) {
    if (paths.size > 600) paths.clear()
    p = new Path2D(d)
    paths.set(d, p)
  }
  return p
}

type Point = [number, number]
const walked = new Map<string, { ends: Point[]; all: Point[] }>()
/** A path's points: where each piece of it ends, and those with enough along the curves between to know how far it reaches. */
function walk(d: string): { ends: Point[]; all: Point[] } {
  const had = walked.get(d)
  if (had) return had
  const ends: Point[] = []
  const all: Point[] = []
  const parts = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? []
  let [x, y, i] = [0, 0, 0]
  let start: Point = [0, 0]
  let c = 'M'
  const num = () => Number(parts[i++])
  while (i < parts.length) {
    if (/[a-zA-Z]/.test(parts[i]!)) c = parts[i++]!
    const C = c.toUpperCase()
    if (C === 'Z') {
      ;[x, y] = start
      continue
    }
    const [ox, oy] = c === C ? [0, 0] : [x, y]
    const from: Point = [x, y]
    const at = (): Point => [num() + ox, num() + oy]
    if (C === 'H') x = num() + ox
    else if (C === 'V') y = num() + oy
    else if (C === 'A') {
      const [rx, ry] = [num(), num()]
      i += 3
      ;[x, y] = at()
      // no further than its radius either side of the middle of the chord
      const [mx, my] = [(from[0] + x) / 2, (from[1] + y) / 2]
      all.push([mx, my - ry], [mx, my + ry], [mx - rx, my], [mx + rx, my])
    } else {
      const bends = Array.from({ length: C === 'C' ? 2 : C === 'Q' ? 1 : 0 }, at)
      ;[x, y] = at()
      if (bends.length)
        for (const t of [0.25, 0.5, 0.75]) {
          let line: Point[] = [from, ...bends, [x, y]]
          while (line.length > 1) line = line.slice(1).map((p, j) => [line[j]![0] + (p[0] - line[j]![0]) * t, line[j]![1] + (p[1] - line[j]![1]) * t])
          all.push(line[0]!)
        }
    }
    if (C === 'M') {
      start = [x, y]
      c = c === 'm' ? 'l' : 'L'
    }
    ends.push([x, y])
    all.push([x, y])
  }
  if (walked.size > 600) walked.clear()
  const out = { ends, all }
  walked.set(d, out)
  return out
}

/** Up to four points along a path, enough to tell whether it lies on the body. */
function along(d: string): Point[] {
  const { ends } = walk(d)
  const step = Math.max(1, Math.floor(ends.length / 4))
  return ends.filter((_, j) => j % step === 0).slice(0, 4)
}

function shine(g: CanvasRenderingContext2D, s: Shape): void {
  const [r, gr, b] = rgb(s.fill)
  const light = g.createRadialGradient(0, 0, 0, 0, 0, s.width)
  const pale = rgb(mix(s.fill, '#ffffff', 0.75))
  light.addColorStop(0, `rgba(${pale.join()},1)`)
  light.addColorStop(0.22, `rgba(${r},${gr},${b},0.85)`)
  light.addColorStop(0.5, `rgba(${r},${gr},${b},0.28)`)
  light.addColorStop(1, `rgba(${r},${gr},${b},0)`)
  g.fillStyle = light
  g.beginPath()
  g.arc(0, 0, s.width, 0, 7)
  g.fill()
}

/** Whether a colour is a shade or a tint of another. */
const shades = new Map<string, boolean>()
function shadeOf(c: string, tone: string): boolean {
  const key = c + tone
  const had = shades.get(key)
  if (had !== undefined) return had
  let near = false
  for (const end of [NIGHT, '#ffffff'])
    for (let k = 0; k <= 0.5; k += 0.1) if (Math.hypot(...rgb(mix(tone, end, k)).map((v, i) => v - rgb(c)[i]!)) < 26) near = true
  shades.set(key, near)
  return near
}

/**
 * Three canvases kept for painting on: the colours, which part is which, and what goes on last. They only ever grow, so
 * two Hoggeymon of different sizes in one frame don't have them made again twice over.
 */
const boards: HTMLCanvasElement[] = []
function board(i: number, w: number, h: number): CanvasRenderingContext2D | null {
  const c = (boards[i] ??= document.createElement('canvas'))
  if (c.width < w || c.height < h) {
    const [cw, ch] = [c.width, c.height]
    c.width = Math.max(cw, Math.ceil(w / 64) * 64)
    c.height = Math.max(ch, Math.ceil(h / 64) * 64)
  }
  const g = c.getContext('2d')
  g?.setTransform(1, 0, 0, 1, 0, 0)
  g?.clearRect(0, 0, c.width, c.height)
  return g
}

export class Ink {
  private readonly shapes: Shape[] = []
  private m: Matrix = ONE
  private last = false
  /** What it's covered in, and the colour that's its own: parts in shades of that wear the hide, and a beak or a bottle doesn't. */
  hide: Hide = 'skin'
  tone: string | null = null
  /** Colours that never wear it. */
  bare = ''

  /** Whatever `fn` draws is laid on last and kept sharp: eyes, teeth, a buckle. */
  sharp(fn: () => void): void {
    const was = this.last
    this.last = true
    fn()
    this.last = was
  }

  /** Draws `fn`'s shapes moved to (x, y), turned by `rot` radians and sized. */
  at(x: number, y: number, rot: number, fn: () => void, sx = 1, sy = sx): void {
    const was = this.m
    const c = Math.cos(rot)
    const s = Math.sin(rot)
    this.m = mul(was, [c * sx, s * sx, -s * sy, c * sy, x, y])
    fn()
    this.m = was
  }

  /** A solid part, lit and shaded. */
  body(path: string, fill: string, o: BodyOptions = {}): void {
    this.shapes.push({
      kind: 'body',
      path,
      m: this.m,
      fill,
      hi: o.hi ?? mix(fill, '#fff4d8', 0.38),
      lo: o.lo ?? mix(fill, '#141a3c', 0.36),
      depth: o.depth ?? 2.4,
      width: 0,
      alpha: o.alpha ?? 1,
      outline: o.outline ?? true,
      edge: o.edge ?? false,
      sharp: this.last,
      ...(o.hide ? { hide: o.hide } : {}),
    })
  }

  /** A flat patch on top: a marking, an eye. */
  mark(path: string, fill: string, alpha = 1): void {
    this.shapes.push({ kind: 'mark', path, m: this.m, fill, hi: '', lo: '', depth: 0, width: 0, alpha, outline: false, edge: false, sharp: this.last })
  }

  line(path: string, fill: string, width: number, alpha = 1): void {
    this.shapes.push({ kind: 'line', path, m: this.m, fill, hi: '', lo: '', depth: 0, width, alpha, outline: false, edge: false, sharp: this.last })
  }

  /** A light: bright in the middle and fading out to `r`. */
  glow(x: number, y: number, r: number, fill: string, alpha = 1): void {
    this.at(x, y, 0, () => this.shapes.push({ kind: 'glow', path: '', m: this.m, fill, hi: '', lo: '', depth: 0, width: r, alpha, outline: false, edge: false, sharp: true }))
  }

  /** Drops whatever was laid down before the body: a legendary one's light, which would leave it tiny in a small picture. */
  withoutHalo(): this {
    const start = this.shapes.findIndex((s) => s.kind === 'body')
    if (start > 0) this.shapes.splice(0, start)
    return this
  }

  /** The box round everything drawn so far: left, top, right, bottom. */
  bounds(): [number, number, number, number] {
    const b: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity]
    for (const s of this.shapes) {
      const [a, q, c, d, e, f] = s.m
      const r = s.kind === 'glow' ? s.width : s.kind === 'line' ? s.width / 2 : 0
      const [rx, ry] = [r * Math.hypot(a, c), r * Math.hypot(q, d)]
      for (const [x, y] of s.kind === 'glow' ? [[0, 0] as Point] : walk(s.path).all) {
        const [u, v] = [a * x + c * y + e, q * x + d * y + f]
        b[0] = Math.min(b[0], u - rx)
        b[1] = Math.min(b[1], v - ry)
        b[2] = Math.max(b[2], u + rx)
        b[3] = Math.max(b[3], v + ry)
      }
    }
    return b
  }

  /** Puts it all down on `g`, whose transform says where and how big. */
  draw(g: CanvasRenderingContext2D, outline = 1.5): void {
    if (!canPaint() || !this.painted(g, outline)) this.plain(g, outline)
  }

  private painted(g: CanvasRenderingContext2D, outline: number): boolean {
    const { width: w, height: h } = g.canvas
    const m = g.getTransform()
    const [col, part, top] = [board(0, w, h), board(1, w, h), board(2, w, h)]
    if (!col || !part || !top || !(m.a * m.d - m.b * m.c)) return false
    const on = (c: CanvasRenderingContext2D, s: Shape, fn: (p: Path2D) => void) => {
      c.save()
      c.setTransform(m)
      c.transform(...s.m)
      c.lineJoin = c.lineCap = 'round'
      fn(path2d(s.path))
      c.restore()
    }
    const size = (s: Shape) => Math.sqrt(Math.abs(s.m[0] * s.m[3] - s.m[1] * s.m[2]))
    const put = (c: CanvasRenderingContext2D, s: Shape, alpha: number) =>
      on(c, s, (p) => {
        c.globalAlpha = alpha
        if (s.kind === 'glow') shine(c, s)
        else if (s.kind === 'line') {
          c.strokeStyle = s.fill
          c.lineWidth = s.width
          c.stroke(p)
        } else {
          c.fillStyle = s.fill
          c.fill(p)
        }
      })
    // glows and the like behind it all
    const start = this.shapes.findIndex((s) => s.kind === 'body')
    g.save()
    for (const s of this.shapes.slice(0, start < 0 ? undefined : start)) {
      g.save()
      g.transform(...s.m)
      g.globalAlpha *= s.alpha
      g.fillStyle = g.strokeStyle = s.fill
      g.lineWidth = s.width
      g.lineCap = 'round'
      if (s.kind === 'glow') shine(g, s)
      else if (s.kind === 'line') g.stroke(path2d(s.path))
      else g.fill(path2d(s.path))
      g.restore()
    }
    g.restore()
    if (start < 0) return true
    const shapes = this.shapes.slice(start)
    // the contour: in the part's own colour gone dark, and heavier underneath, where the light isn't
    for (const [dx, dy, k] of [[-0.1, 0.55, 0.85], [0, 0, 0.62]] as const)
      for (const s of shapes)
        if (s.outline)
          on(col, s, (p) => {
            const f = size(s)
            const [a, b, c, d] = s.m
            const det = a * d - b * c
            col.translate(((d * dx - c * dy) * outline) / det, ((a * dy - b * dx) * outline) / det)
            col.strokeStyle = mix(s.fill, NIGHT, 0.86)
            col.lineWidth = (outline * 2 * k) / f
            col.stroke(p)
          })
    const hues = new Map<string, number>()
    const bodies: { s: Shape; p: Path2D }[] = []
    const lies = (s: Shape): boolean => {
      const pts = along(s.path).map(([x, y]) => [s.m[0] * x + s.m[2] * y + s.m[4], s.m[1] * x + s.m[3] * y + s.m[5]] as const)
      let inside = 0
      for (const [x, y] of pts) {
        for (let i = bodies.length - 1; i >= 0; i--) {
          const { s: o, p } = bodies[i]!
          const [a, b, c, d, e, f] = o.m
          const det = a * d - b * c
          const [u, v] = [(d * (x - e) - c * (y - f)) / det, (a * (y - f) - b * (x - e)) / det]
          if (part.isPointInPath(p, u, v)) {
            inside++
            break
          }
        }
      }
      return inside * 2 >= pts.length && inside > 0
    }
    // isPointInPath looks through the canvas's own transform, so it's kept plain
    let n = 0
    for (const s of shapes) {
      if (s.sharp) {
        put(top, s, s.alpha)
        continue
      }
      const solid = s.kind === 'body'
      const inside = !solid && lies(s)
      const thick = s.kind === 'line' && !inside && s.width * size(s) > 2 && s.alpha > 0.7
      // a line drawn on it (a mouth, a scar), and anything loose beside it, stays as sharp as it was drawn
      if (!solid && !thick && (!inside || s.kind === 'line' || s.fill === NIGHT)) {
        put(top, s, s.alpha * (inside ? 0.85 : 1))
        continue
      }
      // a stripe or a spot stays on the body it's painted on
      col.globalCompositeOperation = inside ? 'source-atop' : 'source-over'
      put(col, s, s.alpha * (inside ? 0.9 : 1))
      if (!solid && !thick) continue
      n = Math.min(254, n + 1)
      if (!hues.has(s.fill)) hues.set(s.fill, (hues.size * 9 + 9) % 251)
      put(part, { ...s, fill: `rgb(${n},${hues.get(s.fill)},${HIDES.indexOf(s.hide ?? ((this.tone && !shadeOf(s.fill, this.tone)) || this.bare.includes(s.fill) ? 'plain' : this.hide)) * 20 + (s.edge ? 10 : 0)})` }, 1)
      if (solid) bodies.push({ s, p: path2d(s.path) })
    }
    col.globalCompositeOperation = 'source-over'
    const done = paint(col.canvas, part.canvas, m, w, h)
    if (!done) return false
    g.save()
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.drawImage(done, 0, 0, w, h, 0, 0, w, h)
    g.drawImage(top.canvas, 0, 0, w, h, 0, 0, w, h)
    g.restore()
    return true
  }

  private plain(g: CanvasRenderingContext2D, outline: number): void {
    g.lineJoin = 'round'
    g.lineCap = 'round'
    g.strokeStyle = NIGHT
    for (const s of this.shapes) {
      if (!s.outline) continue
      g.save()
      g.transform(...s.m)
      g.lineWidth = (outline * 2) / Math.sqrt(Math.abs(s.m[0] * s.m[3] - s.m[1] * s.m[2]))
      g.stroke(path2d(s.path))
      g.restore()
    }
    for (const s of this.shapes) {
      const p = path2d(s.path)
      g.save()
      g.transform(...s.m)
      g.globalAlpha *= s.alpha
      if (s.kind === 'glow') shine(g, s)
      else if (s.kind === 'line') {
        g.strokeStyle = s.fill
        g.lineWidth = s.width
        g.stroke(p)
      } else {
        if (s.edge) {
          g.strokeStyle = mix(s.lo, NIGHT, 0.55)
          g.lineWidth = 1.5
          g.stroke(p)
        }
        g.fillStyle = s.fill
        g.fill(p)
        if (s.kind === 'body' && s.depth > 0) {
          g.clip(p)
          // the edge away from the light: what the shape, moved toward the light, leaves uncovered
          for (const [dx, dy, c] of [
            [-0.25, -1, s.lo],
            [-0.3, 0.55, s.hi],
          ] as const) {
            const rim = new Path2D(BIG)
            rim.addPath(p, { a: 1, b: 0, c: 0, d: 1, e: dx * s.depth, f: dy * s.depth })
            g.fillStyle = c
            g.fill(rim, 'evenodd')
          }
        }
      }
      g.restore()
    }
  }
}

const n = (v: number) => Math.round(v * 100) / 100
/** An ellipse as a path. */
export const oval = (x: number, y: number, rx: number, ry = rx): string => `M${n(x - rx)},${n(y)}a${n(rx)},${n(ry)} 0 1,0 ${n(rx * 2)},0a${n(rx)},${n(ry)} 0 1,0 ${n(-rx * 2)},0Z`
/** A tapering limb along points, `r` wide at each. */
export function limb(pts: readonly (readonly [number, number, number])[]): string {
  const left: string[] = []
  const right: string[] = []
  pts.forEach(([x, y, r], i) => {
    const [ax, ay] = pts[Math.max(0, i - 1)]!
    const [bx, by] = pts[Math.min(pts.length - 1, i + 1)]!
    const len = Math.hypot(bx - ax, by - ay) || 1
    const nx = -(by - ay) / len
    const ny = (bx - ax) / len
    left.push(`${n(x + nx * r)},${n(y + ny * r)}`)
    right.unshift(`${n(x - nx * r)},${n(y - ny * r)}`)
  })
  const smooth = (p: string[]) => {
    const v = p.map((s) => s.split(',').map(Number) as [number, number])
    let d = ''
    for (let i = 1; i < v.length - 1; i++) d += `Q${v[i]![0]},${v[i]![1]} ${n((v[i]![0] + v[i + 1]![0]) / 2)},${n((v[i]![1] + v[i + 1]![1]) / 2)}`
    return `${d}L${v[v.length - 1]![0]},${v[v.length - 1]![1]}`
  }
  const end = Math.max(0.1, pts[pts.length - 1]![2])
  const start = Math.max(0.1, pts[0]![2])
  return `M${left[0]}${smooth(left)}A${end},${end} 0 0,0 ${right[0]}${smooth(right)}A${start},${start} 0 0,0 ${left[0]}Z`
}

/** How a pet is feeling, for its eyes and its breath. */
export interface Mood {
  /** Seconds, for whatever moves; 0 and still under Reduce Motion. */
  readonly t: number
  /** Just been hit. */
  readonly hurt: boolean
  /** Under a quarter of its Legs left. */
  readonly tired: boolean
}

/** An eye looking forward, with a lid that says it means business. It blinks, and screws shut when hit. */
export function eye(k: Ink, x: number, y: number, r: number, m: Mood, o: EyeOptions): void {
  k.sharp(() => eyeOn(k, x, y, r, m, o))
}

interface EyeOptions {
  iris?: string
  white?: string
  lid: string
  brow?: number
}

function eyeOn(k: Ink, x: number, y: number, r: number, m: Mood, o: EyeOptions): void {
  const shut = m.hurt || (m.t > 0 && (m.t + x) % 3.7 < 0.12)
  if (shut) {
    k.line(m.hurt ? `M${n(x - r)},${n(y - r * 0.8)}L${n(x + r * 0.7)},${n(y)}L${n(x - r)},${n(y + r * 0.8)}` : `M${n(x - r)},${n(y)}Q${n(x)},${n(y + r * 0.6)} ${n(x + r)},${n(y)}`, NIGHT, r * 0.42)
    return
  }
  const iris = o.iris ?? '#5a3416'
  k.mark(oval(x + r * 0.04, y + r * 0.06, r * 1.26, r * 1.24), NIGHT, 0.95)
  k.mark(oval(x, y, r), mix(o.white ?? '#fbfdff', '#6a7894', 0.42))
  k.mark(oval(x + r * 0.03, y + r * 0.1, r * 0.92, r * 0.86), o.white ?? '#fbfdff')
  // the iris: dark at its rim, lit from below, as light through it falls
  k.mark(oval(x + r * 0.26, y + r * 0.08, r * 0.7, r * 0.76), mix(iris, NIGHT, 0.6))
  k.mark(oval(x + r * 0.27, y + r * 0.12, r * 0.6, r * 0.64), iris)
  k.mark(oval(x + r * 0.28, y + r * 0.34, r * 0.44, r * 0.38), mix(iris, '#ffc46a', 0.5))
  k.mark(oval(x + r * 0.32, y + r * 0.1, r * 0.34, r * 0.46), '#05070f')
  k.mark(oval(x + r * 0.06, y - r * 0.22, r * 0.23), '#ffffff')
  k.mark(oval(x + r * 0.5, y + r * 0.4, r * 0.11), '#ffffff', 0.75)
  // the lid comes down over the top of the ball, lower toward the nose when it's cross
  const drop = o.brow ?? (m.tired ? -0.1 : 0.3)
  const [ya, yb] = [-0.62 - drop * 0.6, -0.62 + drop].map((v) => Math.max(-0.98, Math.min(0.6, v))) as [number, number]
  const R = r * 1.3
  const [xa, xb] = [-Math.sqrt(1 - ya * ya * 0.6), Math.sqrt(1 - yb * yb * 0.6)]
  const lid = (fill: string, dy: number) =>
    k.mark(`M${n(x + xa * R)},${n(y + ya * r + dy)}C${n(x + xa * R * 0.9)},${n(y - R * 1.12)} ${n(x + xb * R * 0.9)},${n(y - R * 1.12)} ${n(x + xb * R)},${n(y + yb * r + dy)}Q${n(x)},${n(y + ((ya + yb) / 2 - 0.2) * r + dy)} ${n(x + xa * R)},${n(y + ya * r + dy)}Z`, fill)
  lid(NIGHT, r * 0.14)
  lid(o.lid, -r * 0.1)
}
