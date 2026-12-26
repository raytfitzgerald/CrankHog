import * as THREE from 'three'
import type { LeanBody } from './lean'

// Cuts clothes out of the body: each piece is the part of the body inside its hems, cut clean along them, stood a few
// millimetres off the skin and turned under at the edge, so a sleeve ends at a cuff instead of fading into the arm.
// All the pieces go in one mesh on the body's own bones: one draw, and it moves as the body does.

/** How far inside a hem a place on the body is, m (negative outside). `p` is in the paint's frame (kit-paint.ts). */
export type Hem = (p: { x: number; y: number; z: number }) => number

export interface Piece {
  /** What it's cut from: the skin itself, or the jersey's own ironed shape. */
  from: 'skin' | 'drape'
  hems: readonly Hem[]
  /** How far off that it stands, m, given how far in from the nearest hem, and where. */
  off: (inside: number, p: { x: number; y: number; z: number }) => number
  /** How deep its edge turns under, m; 0 leaves it open. */
  lip: number
  /** Written on every corner: which part of the kit it is, and whether the jersey's pattern paints it. */
  part: number | ((corner: number) => number)
  jersey: boolean | ((corner: number) => boolean)
  /** Its colour, given the corner on the body it came from (a corner made by a cut takes its two ends' own mix). */
  colour: (corner: number) => THREE.Color
}

/** A corner a cut made: the way along from one to another. */
interface Cut {
  a: number
  b: number
  t: number
}

/**
 * The pieces, cut and sewn into one geometry, `frame` being where the paint has each corner (hems are cut there, so they
 * run straight on the body as it's drawn): position, normal, colour, bones, and what the kit's
 * shader reads.
 */
export function tailor(body: LeanBody, frame: { skin: Float32Array; drape: Float32Array }, pieces: readonly Piece[]): THREE.BufferGeometry {
  const position: number[] = []
  const normal: number[] = []
  const colour: number[] = []
  const rest: number[] = []
  const jersey: number[] = []
  const cloth: number[] = []
  const skinIndex: number[] = []
  const skinWeight: number[] = []
  const index: number[] = []

  for (const piece of pieces) {
    // corners: the body's own first, then the ones the cuts make
    const cuts: Cut[] = []
    const paintRest = frame[piece.from]
    const p3 = (id: number): [number, number, number] => {
      if (id < body.count) return [paintRest[id * 3]!, paintRest[id * 3 + 1]!, paintRest[id * 3 + 2]!]
      return placed[id - body.count]!
    }
    const placed: [number, number, number][] = []
    let tris: number[] = Array.from(body.triangles)
    for (const hem of piece.hems) {
      const known = new Map<number, number>()
      const inside = (id: number) => {
        let f = known.get(id)
        if (f === undefined) {
          const [x, y, z] = p3(id)
          known.set(id, (f = hem({ x, y, z })))
        }
        return f
      }
      const made = new Map<string, number>()
      const between = (i: number, j: number) => {
        const [a, b] = i < j ? [i, j] : [j, i]
        const key = `${a}_${b}`
        let id = made.get(key)
        if (id === undefined) {
          const [fa, fb] = [inside(a), inside(b)]
          const t = fa / (fa - fb)
          const [pa, pb] = [p3(a), p3(b)]
          id = body.count + cuts.length
          cuts.push({ a, b, t })
          placed.push([pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t, pa[2] + (pb[2] - pa[2]) * t])
          known.set(id, 0)
          made.set(key, id)
        }
        return id
      }
      const out: number[] = []
      for (let t = 0; t < tris.length; t += 3) {
        const q = [tris[t]!, tris[t + 1]!, tris[t + 2]!] as const
        const ins = q.map((i) => inside(i) >= 0)
        const n = ins.filter(Boolean).length
        if (n === 0) continue
        if (n === 3) {
          out.push(...q)
          continue
        }
        // turned so the odd one out comes first
        const r = n === 1 ? ins.indexOf(true) : ins.indexOf(false)
        const [a, b, c] = [q[r]!, q[(r + 1) % 3]!, q[(r + 2) % 3]!]
        const [ab, ac] = [between(a, b), between(a, c)]
        if (n === 1) out.push(a, ab, ac)
        else out.push(ab, b, c, ab, c, ac)
      }
      tris = out
    }

    // ---- sewn on: every corner used, written once ----
    const [pos, nor] = piece.from === 'drape' ? [body.drape, body.drapeNormal] : [body.skin, body.skinNormal]
    interface Made {
      p: THREE.Vector3
      n: THREE.Vector3
      c: THREE.Color
      w: Map<number, number>
    }
    const making = new Map<number, Made>()
    const make = (id: number): Made => {
      const had = making.get(id)
      if (had) return had
      let m: Made
      if (id < body.count) {
        const w = new Map<number, number>()
        for (let k = 0; k < 4; k++) {
          const x = body.weights[id * 4 + k]!
          if (x) w.set(body.bones[id * 4 + k]!, (w.get(body.bones[id * 4 + k]!) ?? 0) + x)
        }
        m = { p: new THREE.Vector3().fromArray(pos, id * 3), n: new THREE.Vector3().fromArray(nor, id * 3), c: piece.colour(id), w }
      } else {
        const { a, b, t } = cuts[id - body.count]!
        const [A, B] = [make(a), make(b)]
        const w = new Map<number, number>()
        for (const [k, x] of A.w) w.set(k, x * (1 - t))
        for (const [k, x] of B.w) w.set(k, (w.get(k) ?? 0) + x * t)
        m = { p: A.p.clone().lerp(B.p, t), n: A.n.clone().lerp(B.n, t).normalize(), c: A.c.clone().lerp(B.c, t), w }
      }
      making.set(id, m)
      return m
    }
    const sewn = new Map<number, number>()
    const write = (id: number, under: boolean): number => {
      const m = make(id)
      const [x, y, z] = p3(id)
      let inside = Infinity
      for (const h of piece.hems) inside = Math.min(inside, h({ x, y, z }))
      if (!Number.isFinite(inside)) inside = 1
      const at = position.length / 3
      const out = piece.off(Math.max(0, inside), { x, y, z }) - (under ? piece.lip : 0)
      position.push(m.p.x + m.n.x * out, m.p.y + m.n.y * out, m.p.z + m.n.z * out)
      const s = under ? -0.4 : 1
      normal.push(m.n.x * s, m.n.y * s, m.n.z * s)
      colour.push(m.c.r, m.c.g, m.c.b)
      rest.push(x, y, z)
      let from = id
      while (from >= body.count) from = cuts[from - body.count]!.a
      jersey.push((typeof piece.jersey === 'function' ? piece.jersey(from) : piece.jersey) ? 1 : 0)
      cloth.push(typeof piece.part === 'function' ? piece.part(from) : piece.part, under ? 0 : Math.max(0, inside))
      const top = [...m.w].sort((p, q) => q[1] - p[1]).slice(0, 4)
      const sum = top.reduce((n, [, w]) => n + w, 0) || 1
      for (let k = 0; k < 4; k++) {
        skinIndex.push(top[k]?.[0] ?? 0)
        skinWeight.push((top[k]?.[1] ?? 0) / sum)
      }
      return at
    }
    const top = (id: number) => {
      let at = sewn.get(id)
      if (at === undefined) sewn.set(id, (at = write(id, false)))
      return at
    }
    for (const id of tris) index.push(top(id))
    if (piece.lip) {
      // an edge only one triangle has is the piece's own: turned under
      const edges = new Map<string, [number, number] | null>()
      for (let t = 0; t < tris.length; t += 3)
        for (let k = 0; k < 3; k++) {
          const [a, b] = [tris[t + k]!, tris[t + ((k + 1) % 3)]!]
          const key = a < b ? `${a}_${b}` : `${b}_${a}`
          edges.set(key, edges.has(key) ? null : [a, b])
        }
      const folded = new Map<number, number>()
      const under = (id: number) => {
        let at = folded.get(id)
        if (at === undefined) folded.set(id, (at = write(id, true)))
        return at
      }
      for (const e of edges.values()) if (e) index.push(top(e[1]), top(e[0]), under(e[0]), top(e[1]), under(e[0]), under(e[1]))
    }
  }

  const g = new THREE.BufferGeometry()
  const f32 = (name: string, a: number[], n: number) => g.setAttribute(name, new THREE.Float32BufferAttribute(a, n))
  f32('position', position, 3)
  f32('normal', normal, 3)
  f32('color', colour, 3)
  f32('rest', rest, 3)
  f32('kitJersey', jersey, 1)
  f32('kitCloth', cloth, 2)
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndex, 4))
  f32('skinWeight', skinWeight, 4)
  g.setIndex(index)
  return g
}
