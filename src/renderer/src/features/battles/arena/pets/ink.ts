// How the arena's pets are drawn: shapes, not pixels, so they're sharp at any size. A pet lists its shapes back to
// front; they're all outlined first and filled after, so the outline goes round the whole pet and never between two
// parts that touch. Each shape gets a lit edge and a shaded one, the light coming from above and in front.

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
  kind: 'body' | 'mark' | 'line'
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
}

export interface BodyOptions {
  hi?: string
  lo?: string
  depth?: number
  alpha?: number
  outline?: boolean
  edge?: boolean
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

export class Ink {
  private readonly shapes: Shape[] = []
  private m: Matrix = ONE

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
    })
  }

  /** A flat patch on top: a marking, an eye. */
  mark(path: string, fill: string, alpha = 1): void {
    this.shapes.push({ kind: 'mark', path, m: this.m, fill, hi: '', lo: '', depth: 0, width: 0, alpha, outline: false, edge: false })
  }

  line(path: string, fill: string, width: number, alpha = 1): void {
    this.shapes.push({ kind: 'line', path, m: this.m, fill, hi: '', lo: '', depth: 0, width, alpha, outline: false, edge: false })
  }

  /** Puts it all down on `g`, whose transform says where and how big. */
  draw(g: CanvasRenderingContext2D, outline = 1.5): void {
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
      if (s.kind === 'line') {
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
export function eye(k: Ink, x: number, y: number, r: number, m: Mood, o: { iris?: string; white?: string; lid: string; brow?: number }): void {
  const shut = m.hurt || (m.t > 0 && (m.t + x) % 3.7 < 0.12)
  if (shut) {
    k.line(m.hurt ? `M${n(x - r)},${n(y - r * 0.8)}L${n(x + r * 0.7)},${n(y)}L${n(x - r)},${n(y + r * 0.8)}` : `M${n(x - r)},${n(y)}Q${n(x)},${n(y + r * 0.6)} ${n(x + r)},${n(y)}`, NIGHT, r * 0.42)
    return
  }
  k.mark(oval(x, y, r * 1.22), NIGHT)
  k.mark(oval(x, y, r), o.white ?? '#fbfdff')
  k.mark(oval(x + r * 0.28, y + r * 0.08, r * 0.68, r * 0.76), o.iris ?? '#3a2412')
  k.mark(oval(x + r * 0.36, y + r * 0.1, r * 0.36, r * 0.46), '#05070f')
  k.mark(oval(x + r * 0.02, y - r * 0.34, r * 0.26), '#ffffff')
  const drop = o.brow ?? (m.tired ? -0.1 : 0.3)
  // the lid: straight across the top, lower toward the beak or the nose when it's cross
  k.mark(`M${n(x - r * 1.35)},${n(y - r * 1.35)}H${n(x + r * 1.35)}V${n(y - r * (0.72 - drop))}L${n(x - r * 1.35)},${n(y - r * (0.72 + drop * 0.6))}Z`, o.lid)
  k.line(`M${n(x - r * 1.2)},${n(y - r * (0.72 + drop * 0.6))}L${n(x + r * 1.25)},${n(y - r * (0.72 - drop))}`, NIGHT, r * 0.32)
}
