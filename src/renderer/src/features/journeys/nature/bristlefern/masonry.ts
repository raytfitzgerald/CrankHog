import { noise, pick, smooth } from '@core/nature'
import * as THREE from 'three'

// What the coast's castles, ruins and houses are put together from: boxes,
// drums, walls, arches and roofs, all in metres round a spot of their own (y
// up). One Mason's work comes out as a few meshes, one for each block of
// ground, so what's behind the rider isn't drawn.

export type V3 = [number, number, number]

/** What a face is made of; stone.ts draws each. */
export const MADE = {
  ashlar: 0, slate: 1, dark: 2, lit: 3, cloth: 4, timber: 5, daub: 6, shingle: 7, thatch: 8, skin: 9, boards: 10,
} as const
export type Made = (typeof MADE)[keyof typeof MADE]

export interface Flag {
  x: number
  y: number
  z: number
  w: number
  h: number
  turn: number
}

interface TowerLook {
  /** How tall a pointed roof stands on it; none is a flat top. */
  roof?: number
  /** Thorns on its battlements. */
  thorns?: boolean
  flag?: boolean
  seed?: number
  /** How many of its windows are lit, 0 to 1. */
  lit?: number
  sides?: number
  /** How much wider its foot is. */
  batter?: number
}

export class Mason {
  private readonly at: number[] = []
  private readonly facing: number[] = []
  /** A face's shade, what it's made of, and which colour of that. */
  private readonly made: number[] = []
  readonly flags: Flag[] = []
  /** The next faces' colour (cloth, daub and boards have several). */
  hue = 0

  get triangles(): number {
    return this.at.length / 9
  }

  tri(a: V3, b: V3, c: V3, na: V3, nb: V3, nc: V3, made: Made, shade: number): void {
    this.at.push(...a, ...b, ...c)
    this.facing.push(...na, ...nb, ...nc)
    for (let i = 0; i < 3; i++) this.made.push(shade, made, this.hue)
  }

  quad(a: V3, b: V3, c: V3, d: V3, made: Made = MADE.ashlar, shade = 1, smoothly?: readonly [V3, V3, V3, V3]): void {
    let n = smoothly
    if (!n) {
      const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const
      const v = [d[0] - b[0], d[1] - b[1], d[2] - b[2]] as const
      const f: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
      const l = Math.hypot(...f) || 1
      const flat: V3 = [f[0] / l, f[1] / l, f[2] / l]
      n = [flat, flat, flat, flat]
    }
    this.tri(a, b, c, n[0], n[1], n[2], made, shade)
    this.tri(a, c, d, n[0], n[2], n[3], made, shade)
  }

  /** Standing on y, w along its turn and d across; `top` narrows it upwards. Its underside is left out unless it's seen. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, turn = 0, made: Made = MADE.ashlar, shade = 1, top = 1, under = false): void {
    const c = Math.cos(turn)
    const s = Math.sin(turn)
    const at = (i: number, j: number, k: number): V3 => {
      const q = j ? top : 1
      const X = ((i * w) / 2) * q
      const Z = ((k * d) / 2) * q
      return [x + X * c + Z * s, y + j * h, z - X * s + Z * c]
    }
    const [A, B, C, D] = [at(-1, 0, 1), at(1, 0, 1), at(1, 0, -1), at(-1, 0, -1)]
    const [E, F, G, H] = [at(-1, 1, 1), at(1, 1, 1), at(1, 1, -1), at(-1, 1, -1)]
    this.quad(A, B, F, E, made, shade)
    this.quad(B, C, G, F, made, shade)
    this.quad(C, D, H, G, made, shade)
    this.quad(D, A, E, H, made, shade)
    if (top > 0.1) this.quad(E, F, G, H, made, shade)
    if (under) this.quad(D, C, B, A, made, shade)
  }

  /** Turned on a wheel: rows of height and radius from the foot up. */
  drum(x: number, z: number, rows: readonly (readonly [number, number])[], sides = 24, made: Made = MADE.ashlar, shade = 1, capped = true): void {
    const on = (a: number, y: number, r: number): V3 => [x + Math.cos(a) * r, y, z + Math.sin(a) * r]
    for (let i = 0; i + 1 < rows.length; i++) {
      const [y0, r0] = rows[i]!
      const [y1, r1] = rows[i + 1]!
      const lean = (r0 - r1) / Math.max(0.01, Math.hypot(y1 - y0, r0 - r1))
      const out = (a: number): V3 => [Math.cos(a), lean, Math.sin(a)]
      for (let j = 0; j < sides; j++) {
        const a = (j / sides) * Math.PI * 2
        const b = ((j + 1) / sides) * Math.PI * 2
        const m = out((a + b) / 2)
        this.quad(on(b, y0, r0), on(a, y0, r0), on(a, y1, r1), on(b, y1, r1), made, shade, sides <= 8 ? [m, m, m, m] : [out(b), out(a), out(a), out(b)])
      }
    }
    if (!capped) return
    const [y, r] = rows[rows.length - 1]!
    const up: V3 = [0, 1, 0]
    for (let j = 0; j < sides; j++) this.tri([x, y, z], on(((j + 1) / sides) * Math.PI * 2, y, r), on((j / sides) * Math.PI * 2, y, r), up, up, up, made, shade)
  }

  /** Four walls' worth of narrow windows up a round tower, most of them dark. */
  private slits(x: number, z: number, r: number, from: number, to: number, seed: number, lit: number): void {
    let i = 0
    for (let y = from; y < to; y += 6.2) {
      for (let k = 0; k < 4; k++) {
        i++
        if (pick(seed + i, 3) > 0.62) continue
        const a = (k / 4) * Math.PI * 2 + pick(seed + i, 5) * 1.1 + y * 0.13
        const made = pick(seed + i, 7) < lit ? MADE.lit : MADE.dark
        this.box(x + Math.cos(a) * (r - 0.12), y + pick(seed + i, 9) * 2, z + Math.sin(a) * (r - 0.12), 0.75, 2.6, 0.5, -a + Math.PI / 2, made)
      }
    }
  }

  /** A round tower standing on y, h to its walk. */
  tower(x: number, z: number, y: number, h: number, r: number, look: TowerLook = {}): void {
    const seed = look.seed ?? Math.round(x * 7 + z * 13)
    const lit = look.lit ?? 0.35
    const sides = look.sides ?? 22
    const shade = 0.92 + 0.16 * pick(seed, 1)
    const top = y + h
    this.drum(x, z, [[y, r * (look.batter ?? 1.28)], [y + h * 0.16, r * 1.08], [y + h * 0.3, r], [top - 3.4, r * 0.97]], sides, MADE.ashlar, shade, false)
    const belt = y + h * 0.55
    this.drum(x, z, [[belt, r + 0.05], [belt + 0.1, r + 0.4], [belt + 0.7, r + 0.4], [belt + 0.9, r]], sides, MADE.ashlar, shade * 1.08, false)
    // the walk stands out on brackets
    const out = r + 1.5
    const brackets = Math.round(out * 2.2)
    for (let i = 0; i < brackets; i++) {
      const a = (i / brackets) * Math.PI * 2
      this.box(x + Math.cos(a) * (r + 0.55), top - 3.6, z + Math.sin(a) * (r + 0.55), 0.7, 1.8, 1.5, -a + Math.PI / 2, MADE.ashlar, shade * 0.9)
    }
    this.drum(x, z, [[top - 2, r], [top - 2, out], [top + 0.8, out], [top + 0.8, out - 0.9]], sides, MADE.ashlar, shade)
    const merlons = Math.max(8, Math.round(out * 2))
    for (let i = 0; i < merlons; i++) {
      const a = (i / merlons) * Math.PI * 2
      const w = ((Math.PI * 2 * out) / merlons) * 0.56
      const [X, Z] = [x + Math.cos(a) * (out - 0.4), z + Math.sin(a) * (out - 0.4)]
      this.box(X, top + 0.8, Z, w, 1.9, 0.9, -a + Math.PI / 2)
      if (look.thorns) this.box(X, top + 2.7, Z, w, 2.2, 0.9, -a + Math.PI / 2, MADE.ashlar, 1, 0.08)
    }
    this.slits(x, z, r, y + h * 0.32, top - 5, seed, lit)
    let tip = top + 3
    if (look.roof) {
      const R = r * 0.92
      const eave = top + 4.2
      this.drum(x, z, [[top + 0.8, R], [top + 4.6, R]], sides, MADE.ashlar, shade, false)
      const cone = [[eave, R + 1.1], [eave + look.roof * 0.12, R * 0.86], [eave + look.roof * 0.5, R * 0.42], [eave + look.roof, 0.05]] as const
      this.drum(x, z, cone, sides, MADE.slate, 0.9 + 0.2 * pick(seed, 2), false)
      tip = eave + look.roof
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + seed
        this.box(x + Math.cos(a) * R, top + 1.6, z + Math.sin(a) * R, 0.8, 2.1, 0.3, -a + Math.PI / 2, pick(seed, i + 30) < lit ? MADE.lit : MADE.dark)
      }
    }
    if (!look.flag) return
    this.drum(x, z, [[tip - 1, 0.14], [tip + 7.5, 0.09]], 6, MADE.timber)
    this.flags.push({ x, y: tip + 7.2, z, w: 7, h: 3, turn: 0.5 + pick(seed, 8) * 0.4 })
  }

  /** A wall with battlements from a to b, on one foot, its walk level. */
  wall(a: readonly [number, number], b: readonly [number, number], foot: number, top: number, thick = 3.2, thorns = false): void {
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]]
    const l = Math.hypot(dx, dz)
    const n = Math.max(1, Math.round(l / 3.1))
    const turn = Math.atan2(-dz, dx)
    const long = l / n
    this.box((a[0] + b[0]) / 2, foot, (a[1] + b[1]) / 2, l, top - foot, thick, turn)
    for (const s of [-1, 1]) {
      const [ox, oz] = [(-dz / l) * s, (dx / l) * s]
      const edge = thick / 2 - 0.3
      this.box((a[0] + b[0]) / 2 + ox * edge, top, (a[1] + b[1]) / 2 + oz * edge, l, 0.9, 0.6, turn)
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n
        const [x, z] = [a[0] + dx * t, a[1] + dz * t]
        this.box(x + ox * edge, top + 0.9, z + oz * edge, long * 0.55, 1.4, 0.6, turn)
        if (thorns) this.box(x + ox * edge, top + 2.3, z + oz * edge, long * 0.55, 1.5, 0.6, turn, MADE.ashlar, 1, 0.08)
        if (i % 3 === 1) this.box(x + ox * (thick / 2 + 0.05), top - 4, z + oz * (thick / 2 + 0.05), 0.5, 1.7, 0.3, turn, MADE.dark)
      }
    }
  }

  /** A hall: tall windows down both sides between buttresses, and a steep roof along its length. */
  hall(x: number, z: number, y: number, long: number, wide: number, high: number, turn: number, roof: number, lit = 0.6): void {
    this.box(x, y, z, long, high, wide, turn)
    const c = Math.cos(turn)
    const s = Math.sin(turn)
    const at = (u: number, h: number, v: number): V3 => [x + u * c + v * s, h, z - u * s + v * c]
    const eave = y + high - 0.3
    const [end, side] = [long / 2 + 0.6, wide / 2 + 1.1]
    this.quad(at(-end, eave, side), at(end, eave, side), at(end, eave + roof, 0), at(-end, eave + roof, 0), MADE.slate)
    this.quad(at(end, eave, -side), at(-end, eave, -side), at(-end, eave + roof, 0), at(end, eave + roof, 0), MADE.slate)
    const window = (seed: number, more: number) => (pick(seed, more) < lit ? MADE.lit : MADE.dark)
    for (const q of [-1, 1]) {
      const n: V3 = [q * c, 0, -q * s]
      this.tri(at((q * long) / 2, eave, (q * wide) / 2), at((q * long) / 2, eave, (-q * wide) / 2), at((q * long) / 2, eave + roof - 0.3, 0), n, n, n, MADE.ashlar, 1)
      const w = at(q * (long / 2 + 0.02), y + high * 0.62, 0)
      this.box(...w, 0.4, high * 0.3, 3, turn, window(Math.round(long), Math.round(wide)))
    }
    const bays = Math.round(long / 6)
    for (let i = 0; i <= bays; i++) {
      for (const q of [-1, 1]) {
        const u = -long / 2 + (long * i) / bays
        this.box(...at(u, y - 6, q * (wide / 2 + 0.6)), 1.3, high * 0.82 + 6, 1.8, turn, MADE.ashlar, 1, 0.8)
        if (i === bays) continue
        const w = at(u + long / bays / 2, y + high * 0.35, q * (wide / 2 + 0.02))
        const made = window(i + 7, q + 3)
        this.box(...w, 1.5, high * 0.42, 0.4, turn, made)
        this.box(w[0], w[1] + high * 0.42, w[2], 1.5, 1.3, 0.4, turn, made, 1, 0.05)
      }
    }
  }

  /** A row of pointed arches carrying a road from a to b, its piers down to `foot`. */
  bridge(a: V3, b: V3, span: number, wide: number, foot: number, pier = 5): void {
    const [dx, dz] = [b[0] - a[0], b[2] - a[2]]
    const l = Math.hypot(dx, dz)
    const n = Math.max(1, Math.round(l / span))
    const bay = l / n
    const turn = Math.atan2(-dz, dx)
    const [ux, uz] = [dx / l, dz / l]
    const at = (u: number, y: number, v: number): V3 => [a[0] + ux * u - uz * v, y, a[2] + uz * u + ux * v]
    const deck = (u: number) => a[1] + ((b[1] - a[1]) * u) / l
    for (let i = 1; i < n; i++) {
      const u = i * bay
      this.box(...at(u, foot, 0), pier, deck(u) - foot, wide, turn, MADE.ashlar, 0.95, 0.92)
      for (const q of [-1, 1]) this.box(...at(u, foot, (q * wide) / 2), pier * 0.6, deck(u) - foot + 1.2, 2.6, turn, MADE.ashlar, 0.95, 0.75)
    }
    const steps = 12
    for (let i = 0; i < n; i++) {
      const from = i * bay + (pier / 2) * 0.95
      const gap = bay - pier * 0.95
      const rise = gap * 0.62
      const under = (t: number) => deck(from + gap * t) - 2.6 - rise + rise * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(t * 2 - 1), 1.7)))
      for (let j = 0; j < steps; j++) {
        const [t0, t1] = [j / steps, (j + 1) / steps]
        const [u0, u1] = [from + gap * t0, from + gap * t1]
        const v = wide / 2
        this.quad(at(u0, under(t0), v), at(u1, under(t1), v), at(u1, deck(u1), v), at(u0, deck(u0), v))
        this.quad(at(u1, under(t1), -v), at(u0, under(t0), -v), at(u0, deck(u0), -v), at(u1, deck(u1), -v))
        this.quad(at(u0, under(t0), -v), at(u1, under(t1), -v), at(u1, under(t1), v), at(u0, under(t0), v), MADE.ashlar, 0.8)
      }
    }
    const rails = Math.round(l / 2.4)
    for (const q of [-1, 1]) {
      const v = q * (wide / 2 - 0.3)
      const [f, t] = [at(0, deck(0), v), at(l, deck(l), v)]
      for (let i = 0; i < rails; i++) {
        const p = at(((i + 0.5) * l) / rails, 0, v)
        const y = f[1] + ((t[1] - f[1]) * (i + 0.5)) / rails - 0.2
        this.box(p[0], y, p[2], l / rails + 0.02, i % 2 ? 2.1 : 1.3, 0.7, turn)
      }
    }
    const [f0, f1, t0, t1] = [at(0, deck(0), -wide / 2), at(0, deck(0), wide / 2), at(l, deck(l), -wide / 2), at(l, deck(l), wide / 2)]
    this.quad(f1, t1, t0, f0)
  }

  /** A wall with a pointed way through it, standing on y. `broken` metres of it have come down. */
  arch(
    [x, y, z]: V3, turn: number, size: { w: number; h: number; thick: number }, way: { w: number; h: number }, more: { broken?: number; foot?: number } = {},
  ): void {
    const { w: W, h: H, thick: T } = size
    const c = Math.cos(turn)
    const s = Math.sin(turn)
    const at = (u: number, h: number, v: number): V3 => [x + u * c + v * s, y + h, z - u * s + v * c]
    const foot = more.foot ?? -4
    const broken = more.broken ?? 0
    const spring = way.h * 0.45
    const under = (u: number) => {
      const q = Math.abs(u) / (way.w / 2)
      return q >= 1 ? foot : spring + (way.h - spring) * Math.sqrt(Math.max(0, 1 - Math.pow(q, 1.55)))
    }
    // a ruin comes down in steps, a course of stone at a time
    const over = (u: number) => {
      if (!broken) return H
      const h = H - broken * (0.15 + 0.85 * noise(u * 0.31 + x, 3)) * (smooth(-0.2, 1, (u / W) * 2) * 0.9 + 0.25)
      return Math.round(h / 0.62) * 0.62
    }
    const stepM = broken ? 0.55 : Math.max(0.55, way.w / 16)
    const across: number[] = [-W / 2]
    if (broken) for (let u = -W / 2 + stepM; u < W / 2 - 0.1; u += stepM) across.push(u)
    else for (let i = 0; i <= 16; i++) across.push(((i / 8 - 1) * way.w) / 2)
    across.push(W / 2)
    for (let i = 0; i + 1 < across.length; i++) {
      const [u0, u1] = [across[i]!, across[i + 1]!]
      if (u1 - u0 < 0.01) continue
      const m = (u0 + u1) / 2
      const top = over(m)
      const inside = Math.abs(m) < way.w / 2
      const [b0, b1] = inside ? [under(u0) === foot ? spring : under(u0), under(u1) === foot ? spring : under(u1)] : [foot, foot]
      if (top < Math.max(b0, b1) + 0.2) continue
      this.quad(at(u0, b0, T / 2), at(u1, b1, T / 2), at(u1, top, T / 2), at(u0, top, T / 2))
      this.quad(at(u1, b1, -T / 2), at(u0, b0, -T / 2), at(u0, top, -T / 2), at(u1, top, -T / 2))
      this.quad(at(u0, top, T / 2), at(u1, top, T / 2), at(u1, top, -T / 2), at(u0, top, -T / 2))
      if (inside) this.quad(at(u0, b0, -T / 2), at(u1, b1, -T / 2), at(u1, b1, T / 2), at(u0, b0, T / 2), MADE.ashlar, 0.8)
      const before = i ? over((across[i - 1]! + u0) / 2) : foot
      const after = i + 2 < across.length ? over((u1 + across[i + 2]!) / 2) : foot
      if (before < top) this.quad(at(u0, before, -T / 2), at(u0, before, T / 2), at(u0, top, T / 2), at(u0, top, -T / 2))
      if (after < top) this.quad(at(u1, after, T / 2), at(u1, after, -T / 2), at(u1, top, -T / 2), at(u1, top, T / 2))
    }
    const jamb = way.w / 2
    this.quad(at(-jamb, foot, T / 2), at(-jamb, foot, -T / 2), at(-jamb, spring, -T / 2), at(-jamb, spring, T / 2), MADE.ashlar, 0.85)
    this.quad(at(jamb, foot, -T / 2), at(jamb, foot, T / 2), at(jamb, spring, T / 2), at(jamb, spring, -T / 2), MADE.ashlar, 0.85)
    // the arch's own stones, standing a little proud
    const stones = 15
    for (let i = 0; i < stones; i++) {
      const u = (((i + 0.5) / stones) * 2 - 1) * jamb * 0.99
      if (broken && under(u) > over(u)) continue
      for (const v of [-1, 1]) this.box(...at(u * 1.05, under(u) - 0.1, v * (T / 2 + 0.08)), (way.w / stones) * 1.02, 1.15, 0.35, turn, MADE.ashlar, 1.12, 1, true)
    }
  }

  /** What's been built, a piece for each `cellM` of ground. */
  pieces(cellM = 60): THREE.BufferGeometry[] {
    const cells = new Map<string, number[]>()
    for (let t = 0; t < this.at.length; t += 9) {
      const x = (this.at[t]! + this.at[t + 3]! + this.at[t + 6]!) / 3
      const z = (this.at[t + 2]! + this.at[t + 5]! + this.at[t + 8]!) / 3
      const id = `${Math.round(x / cellM)}/${Math.round(z / cellM)}`
      const has = cells.get(id)
      if (has) has.push(t)
      else cells.set(id, [t])
    }
    return [...cells.values()].map((all) => {
      const at = new Float32Array(all.length * 9)
      const facing = new Int8Array(all.length * 9)
      const made = new Uint8Array(all.length * 9)
      all.forEach((t, k) => {
        for (let i = 0; i < 9; i++) {
          at[k * 9 + i] = this.at[t + i]!
          facing[k * 9 + i] = Math.round(Math.max(-1, Math.min(1, this.facing[t + i]!)) * 127)
          made[k * 9 + i] = i % 3 ? this.made[t + i]! : Math.round(Math.min(2, this.made[t + i]!) * 127)
        }
      })
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(at, 3))
      g.setAttribute('normal', new THREE.BufferAttribute(facing, 3, true))
      g.setAttribute('made', new THREE.BufferAttribute(made, 3))
      g.computeBoundingSphere()
      return g
    })
  }
}
