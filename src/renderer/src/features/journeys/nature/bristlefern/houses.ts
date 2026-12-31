import { pick } from '@core/nature'
import type { House } from '@core/nature/bristlefern-city'
import { MADE, type Made, type Mason, type V3 } from './masonry'

// The old city's houses: a stone or daubed foot, floors that lean out over the
// street on their beams, and a sagging roof. On the street they have shutters,
// shops, signs and barrels; behind it only what shows from the street.

/** A spot of something's own: to its right, up, and out of its front. */
export type Frame = (u: number, h: number, v: number) => V3

export function frame(x: number, y: number, z: number, turn: number, leanU = 0, leanV = 0): Frame {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  return (u, h, v) => {
    const [U, V] = [u + leanU * h, v + leanV * h]
    return [x + U * c + V * s, y + h, z - U * s + V * c]
  }
}

type Span = readonly [from: number, to: number]

/** A box in a frame, so it leans with it. Its underside is left out unless it's seen. */
export function bar(m: Mason, at: Frame, [u0, u1]: Span, [h0, h1]: Span, [v0, v1]: Span, made: Made, shade = 1, under = false): void {
  const [A, B, C, D] = [at(u0, h0, v0), at(u1, h0, v0), at(u1, h0, v1), at(u0, h0, v1)]
  const [E, F, G, H] = [at(u0, h1, v0), at(u1, h1, v0), at(u1, h1, v1), at(u0, h1, v1)]
  m.quad(B, A, E, F, made, shade)
  m.quad(C, B, F, G, made, shade)
  m.quad(D, C, G, H, made, shade)
  m.quad(A, D, H, E, made, shade)
  m.quad(H, G, F, E, made, shade)
  if (under) m.quad(A, B, C, D, made, shade)
}

const SHUTTERS = [4, 5, 6, 12] as const
const GOODS = [7, 4, 14, 10, 12, 15] as const
const oneOf = <T,>(all: readonly T[], p: number): T => all[Math.floor(p * all.length)]!

/** What a house's parts come from: its ground floor, each floor over it and how far each stands out, and its roof. */
function measures(h: House) {
  const r = (k: number) => pick(h.seed, k)
  const ground = 2.6 + 0.5 * r(3)
  const floor = 2.35 + 0.3 * r(4)
  let out = 0
  const floors = Array.from({ length: h.floors }, (_, f) => {
    const from = out
    out += h.detail ? 0.28 + 0.36 * r(10 + f) : 0.3
    return { from, out, h0: ground + f * floor, h1: ground + (f + 1) * floor }
  })
  const eave = ground + h.floors * floor
  // its ridge along the street, or a gable to it
  const along = r(60) < 0.34
  const pitch = (along ? 0.62 : 0.78) + 0.25 * r(62)
  const rise = (along ? (h.deep + out) / 2 : h.wide / 2) * pitch * 1.5
  return { ground, floors, out, eave, along, pitch, rise, at: frame(h.x, h.z, -h.y, h.turn, (r(1) - 0.5) * 0.075, (r(2) - 0.35) * 0.05) }
}

const SMOKES = 0.14
/** Where smoke comes out of a house's chimney; most have no fire lit. */
export function chimneyOf(h: House): V3 | null {
  if (pick(h.seed, 70) >= 0.7 || pick(h.seed, 74) >= SMOKES) return null
  const { eave, rise, at } = measures(h)
  return at((pick(h.seed, 71) < 0.5 ? -1 : 1) * h.wide * 0.31, eave + rise * 0.8 + 1.4 + pick(h.seed, 73), -h.deep * (0.25 + 0.5 * pick(h.seed, 72)))
}

const TORCHES = 0.6
/** Where a torch burns by a house's door, clear of the rooms that stand out over it; some have none. */
export function torchOf(h: House): V3 | null {
  if (h.detail < 2 || pick(h.seed, 130) >= TORCHES) return null
  return measures(h).at(besideDoor(h), TORCH_M, 0.74)
}
const TORCH_M = 2.02
/** The end of the front that has no shop. */
const besideDoor = (h: House) => ((pick(h.seed, 80) - 0.5) * (h.wide - 2.2) > 0 ? 1 : -1) * (h.wide / 2 - 0.3)

export function house(m: Mason, h: House): void {
  const { ground, floors, eave, along, pitch, rise, at } = measures(h)
  const r = (k: number) => pick(h.seed, k)
  const { detail, deep, wide } = h
  const W = wide / 2
  const wall: Made = r(5) < 0.3 ? MADE.boards : MADE.daub
  const hue = Math.floor(r(6) * 4)
  const wood = 0.75 + 0.5 * r(8)
  const beam = (u: Span, hh: Span, v: number, out = 0.09) => bar(m, at, u, hh, [v - 0.05, v + out], MADE.timber, wood)

  m.hue = r(7) < 0.55 ? 0 : hue
  bar(m, at, [-W, W], [-h.foot, ground], [-deep, 0], r(7) < 0.55 ? MADE.ashlar : wall, 0.9)
  let front = 0
  floors.forEach(({ from, out: v, h0, h1 }, f) => {
    m.hue = hue
    front = v
    const w = W + 0.1 * f
    bar(m, at, [-w, w], [h0, h1], [-deep - 0.15 * f, v], wall, 0.95 + 0.12 * r(20 + f), true)
    const bays = Math.max(2, Math.round(wide / 1.35))
    const bay = (2 * w - 0.2) / bays
    const post = (i: number) => -w + 0.1 + bay * i
    if (!detail) {
      // from across the city, two windows a floor
      for (const q of [-1, 1]) if (r(30 + f * 7 + q) < 0.6) pane(m, at, q * w * 0.5, [h0 + 0.8, h0 + 1.8], v + 0.06, r(50 + f * 7 + q) < 0.45)
      return
    }
    beam([-w, w], [h0, h0 + 0.24], v)
    beam([-w, w], [h1 - 0.2, h1], v)
    for (let i = 0; i <= bays; i++) beam([post(i) - 0.1, post(i) + 0.1], [h0, h1], v)
    for (const q of [-1, 1]) {
      const side: Span = q > 0 ? [w - 0.05, w + 0.09] : [-w - 0.09, -w + 0.05]
      bar(m, at, side, [h0, h0 + 0.22], [-deep, v], MADE.timber)
      if (detail < 2) continue
      for (let i = 0; i < 4; i++) {
        const b = -deep + ((deep + v) * (i + 0.5)) / 4
        bar(m, at, side, [h0, h1], [b - 0.09, b + 0.09], MADE.timber)
      }
    }
    for (let i = 0; i < bays; i++) {
      const u = post(i + 0.5)
      const e = r(30 + f * 7 + i)
      const lit = r(50 + f * 7 + i) < 0.5
      if (e < 0.58) {
        if (detail > 1) window(m, at, u, h0, v, lit, e < 0.3 ? oneOf(SHUTTERS, r(9)) : null, e > 0.5)
        else pane(m, at, u, [h0 + 0.85, h0 + 1.75], v + 0.05, lit)
      } else if (e < 0.85 && detail > 1) {
        // a brace across the bay, one way or the other
        const q = e < 0.7 ? 1 : -1
        const reach = q * (bay / 2 - 0.1)
        const on = (x: number, y: number) => at(x, y, v + 0.075)
        m.quad(on(u - reach - 0.13, h0 + 0.24), on(u - reach + 0.13, h0 + 0.24), on(u + reach + 0.13, h1 - 0.2), on(u + reach - 0.13, h1 - 0.2), MADE.timber, 0.9)
      }
    }
    // the ends of the beams it stands out on
    if (detail > 1) for (let i = 0; i <= bays * 2; i++) bar(m, at, [post(i / 2) - 0.08, post(i / 2) + 0.08], [h0 - 0.18, h0], [from - 0.1, v + 0.12], MADE.timber, 0.8, true)
  })

  roof(m, h, { at, eave, along, pitch, rise, front, wall, hue })

  if (r(70) < 0.7) {
    const u = (r(71) < 0.5 ? -1 : 1) * W * 0.62
    const v = -deep * (0.25 + 0.5 * r(72))
    const top = eave + rise * 0.8 + 1.1 + r(73)
    m.hue = 0
    bar(m, at, [u - 0.42, u + 0.42], [eave - 0.5, top], [v - 0.42, v + 0.42], MADE.ashlar, 0.85)
    if (detail) bar(m, at, [u - 0.5, u + 0.5], [top, top + 0.25], [v - 0.5, v + 0.5], MADE.ashlar, 0.7)
  }
  if (detail > 1) doorstep(m, h, at, ground)
  m.hue = 0
}

function pane(m: Mason, at: Frame, u: number, [h0, h1]: Span, v: number, lit: boolean): void {
  m.quad(at(u - 0.36, h0, v), at(u + 0.36, h0, v), at(u + 0.36, h1, v), at(u - 0.36, h1, v), lit ? MADE.lit : MADE.dark)
}

function window(m: Mason, at: Frame, u: number, h0: number, v: number, lit: boolean, shutters: number | null, box: boolean): void {
  pane(m, at, u, [h0 + 0.85, h0 + 1.75], v + 0.06, lit)
  bar(m, at, [u - 0.03, u + 0.03], [h0 + 0.85, h0 + 1.75], [v, v + 0.1], MADE.timber)
  bar(m, at, [u - 0.45, u + 0.45], [h0 + 0.74, h0 + 0.85], [v, v + 0.2], MADE.timber)
  if (shutters !== null) {
    m.hue = shutters
    for (const q of [-1, 1]) bar(m, at, [u + q * 0.58 - 0.19, u + q * 0.58 + 0.19], [h0 + 0.8, h0 + 1.8], [v, v + 0.09], MADE.skin)
  }
  if (box) {
    m.hue = 14
    bar(m, at, [u - 0.42, u + 0.42], [h0 + 0.85, h0 + 1], [v + 0.05, v + 0.34], MADE.skin)
  }
}

interface RoofOf {
  at: Frame
  eave: number
  along: boolean
  pitch: number
  rise: number
  front: number
  wall: Made
  hue: number
}

const OVER = 0.45

function roof(m: Mason, h: House, { at, eave, along, pitch, rise, front, wall, hue }: RoofOf): void {
  const r = (k: number) => pick(h.seed, k)
  const { detail } = h
  const cover: Made = r(61) < 0.3 ? MADE.thatch : MADE.shingle
  const shade = cover === MADE.thatch ? 1.15 : 0.95
  const [w, back] = [h.wide / 2 + 0.1 * h.floors, -h.deep - 0.15 * h.floors]
  const [mid, half] = [(back + front) / 2, (front - back) / 2]
  const [steps, rows] = detail ? [4, 2] : [1, 1]
  // it sags between its ends, and curves out over the eaves
  const up = (t: number, e: number) => eave + rise * e - rise * 0.1 * Math.sin(Math.PI * t) * (0.4 + r(63)) * e - (e ? 0 : OVER * pitch) - 0.048 * Math.sin(Math.PI * e) * rise
  for (const q of [-1, 1]) {
    const on = (t: number, e: number): V3 =>
      along
        ? at(q * (w + OVER) * (2 * t - 1), up(t, e), mid + q * (half + OVER) * (1 - e))
        : at(q * (w + OVER) * (1 - e), up(t, e), mid - q * (half + OVER) * (2 * t - 1))
    for (let i = 0; i < steps; i++) {
      for (let k = 0; k < rows; k++) {
        const [t0, t1, e0, e1] = [i / steps, (i + 1) / steps, k / rows, (k + 1) / rows]
        m.quad(on(t0, e0), on(t1, e0), on(t1, e1), on(t0, e1), cover, shade)
      }
    }
  }
  m.hue = hue
  const gable = (a: V3, b: V3, top: V3) => m.quad(a, b, top, top, wall)
  if (along) {
    for (const q of [-1, 1]) gable(at(q * w, eave, q * front + (q < 0 ? back + front : 0)), at(q * w, eave, q > 0 ? back : front), at(q * w, eave + rise * 0.95, mid))
    if (detail > 1 && h.wide > 5) dormer(m, at, (r(64) - 0.5) * h.wide * 0.4, eave, rise, mid, half, front, cover)
    return
  }
  gable(at(-w, eave, front), at(w, eave, front), at(0, eave + rise * 0.95, front))
  gable(at(w, eave, back), at(-w, eave, back), at(0, eave + rise * 0.95, back))
  if (!detail) return
  bar(m, at, [-0.1, 0.1], [eave, eave + rise * 0.9], [front - 0.05, front + 0.09], MADE.timber)
  bar(m, at, [-w * 0.62, w * 0.62], [eave + rise * 0.32, eave + rise * 0.32 + 0.2], [front - 0.05, front + 0.09], MADE.timber)
  if (detail > 1) {
    for (const [q, k] of [[-1, 65], [1, 66]] as const) {
      const [a, b] = [eave + rise * 0.02 + 0.2, eave + rise * 0.3]
      m.quad(at(q * 0.625 - 0.32, a, front + 0.05), at(q * 0.625 + 0.32, a, front + 0.05), at(q * 0.625 + 0.32, b, front + 0.05), at(q * 0.625 - 0.32, b, front + 0.05), r(k) < 0.6 ? MADE.lit : MADE.dark)
    }
    // the hoist's beam
    bar(m, at, [-0.1, 0.1], [eave + rise * 0.6, eave + rise * 0.72], [front, front + 0.9], MADE.timber, 1, true)
  }
  // boards down the edges of the roof
  const boards = detail > 1 ? 5 : 2
  const edge = front + OVER + 0.02
  for (const q of [-1, 1]) {
    for (let k = 0; k < boards; k++) {
      const [e0, e1] = [k / boards, (k + 1) / boards]
      const [x0, x1] = [q * (w + OVER) * (1 - e0), q * (w + OVER) * (1 - e1)]
      const [y0, y1] = [up(0, e0), up(0, e1)]
      m.quad(at(x0, y0 - 0.22, edge), at(x1, y1 - 0.22, edge), at(x1, y1 + 0.05, edge), at(x0, y0 + 0.05, edge), MADE.timber)
    }
  }
}

function dormer(m: Mason, at: Frame, u: number, eave: number, rise: number, mid: number, half: number, front: number, cover: Made): void {
  const [top, inside] = [eave + rise * 0.55, mid + half * 0.1]
  bar(m, at, [u - 0.8, u + 0.8], [eave - 0.1, top], [mid + half * 0.35, front - 0.05], MADE.daub)
  bar(m, at, [u - 0.4, u + 0.4], [eave + rise * 0.16, eave + rise * 0.42], [front - 0.1, front + 0.02], MADE.lit)
  const peak = [at(u, top + 0.95, front + 0.3), at(u, top + 0.95, inside)] as const
  for (const q of [-1, 1]) m.quad(at(u + q * 1.15, top - rise * 0.1, front + 0.3), peak[0], peak[1], at(u + q * 1.15, top - rise * 0.1, inside), cover)
  const face = at(u, top + 0.8, front - 0.05)
  m.quad(at(u - 0.8, top, front - 0.05), at(u + 0.8, top, front - 0.05), face, face, MADE.daub)
}

/** What's at the foot of a house on the street: its door, a shop or a window, a sign, a lamp, and what's been left outside. */
function doorstep(m: Mason, h: House, at: Frame, ground: number): void {
  const r = (k: number) => pick(h.seed, k)
  const W = h.wide / 2
  const door = (r(80) - 0.5) * (h.wide - 2.2)
  bar(m, at, [door - 0.55, door + 0.55], [0, 2.05], [-0.02, 0.05], MADE.timber, 0.5)
  for (const q of [-1, 1]) bar(m, at, [door + q * 0.625 - 0.075, door + q * 0.625 + 0.075], [0, 2.2], [0, 0.1], MADE.timber)
  bar(m, at, [door - 0.75, door + 0.75], [2.05, 2.25], [0, 0.14], MADE.timber)
  m.hue = 0
  bar(m, at, [door - 0.7, door + 0.7], [-0.4, 0.14], [0, 0.45], MADE.ashlar, 1.1)

  const shop = door > 0 ? -W * 0.45 : W * 0.45
  if (r(81) < 0.55) {
    // a hatch, a counter with what's for sale, and an awning
    bar(m, at, [shop - 1.05, shop + 1.05], [0.95, 2.05], [-0.02, 0.04], r(82) < 0.7 ? MADE.lit : MADE.dark)
    bar(m, at, [shop - 1.15, shop + 1.15], [0.8, 0.92], [0, 0.7], MADE.timber, 1.3, true)
    for (let i = 0; i < 6; i++) {
      m.hue = oneOf(GOODS, r(90 + i))
      const q = shop - 0.9 + i * 0.36
      bar(m, at, [q - 0.13, q + 0.13], [0.92, 1.08 + 0.14 * r(95 + i)], [0.25, 0.55], MADE.skin)
    }
    const stripe = 4 + Math.floor(r(83) * 5)
    for (let i = 0; i < 6; i++) {
      m.hue = i % 2 ? 8 : stripe
      const [a, b] = [shop - 1.3 + i * 0.434, shop - 1.3 + (i + 1) * 0.434]
      m.quad(at(a, 1.95, 1.35), at(b, 1.95, 1.35), at(b, 2.45, 0.05), at(a, 2.45, 0.05), MADE.cloth)
      m.quad(at(a, 1.72, 1.37), at(b, 1.72, 1.37), at(b, 1.95, 1.35), at(a, 1.95, 1.35), MADE.cloth, 0.85)
    }
  } else {
    bar(m, at, [shop - 0.4, shop + 0.4], [1, 1.8], [-0.02, 0.05], r(84) < 0.55 ? MADE.lit : MADE.dark)
    bar(m, at, [shop - 0.5, shop + 0.5], [0.88, 1], [0, 0.16], MADE.timber)
  }
  if (r(85) < 0.42) {
    const u = door + (door > 0 ? -1.1 : 1.1)
    const y = ground - 0.35
    bar(m, at, [u - 0.04, u + 0.04], [y, y + 0.08], [0, 1.35], MADE.timber, 1, true)
    m.hue = oneOf([4, 5, 6, 7, 9], r(86))
    bar(m, at, [u - 0.035, u + 0.035], [y - 0.85, y - 0.1], [0.5, 1.25], MADE.skin, 1, true)
    m.hue = 8
    bar(m, at, [u - 0.05, u + 0.05], [y - 0.62, y - 0.33], [0.72, 1.02], MADE.skin)
  }
  if (torchOf(h)) {
    // an iron arm with a basket on its end
    const u = besideDoor(h)
    bar(m, at, [u - 0.04, u + 0.04], [TORCH_M - 0.42, TORCH_M - 0.34], [0, 0.78], MADE.timber, 0.4, true)
    bar(m, at, [u - 0.13, u + 0.13], [TORCH_M - 0.36, TORCH_M], [0.61, 0.87], MADE.timber, 0.4, true)
  } else if (r(87) < 0.45) {
    const u = door + (door > 0 ? 0.95 : -0.95)
    bar(m, at, [u - 0.03, u + 0.03], [2.3, 2.36], [0, 0.45], MADE.timber)
    bar(m, at, [u - 0.11, u + 0.11], [1.95, 2.28], [0.33, 0.55], MADE.lit, 1, true)
    bar(m, at, [u - 0.14, u + 0.14], [2.28, 2.34], [0.3, 0.58], MADE.timber)
  }
  for (let i = 0; i < 5; i++) {
    if (r(100 + i) > 0.42) continue
    const u = -W + 0.4 + (h.wide - 0.8) * r(105 + i)
    if (Math.abs(u - door) < 1) continue
    left(m, at(u, 0, 0.45 + 0.3 * r(110 + i)), r(115 + i), r(120 + i) * 3)
  }
}

/** A barrel, a crate or a basket. */
export function left(m: Mason, [x, y, z]: V3, which: number, turn: number): void {
  if (which < 0.45) m.drum(x, z, [[y - 0.1, 0.26], [y + 0.4, 0.34], [y + 0.85, 0.27]], 10, MADE.boards, 0.9)
  else if (which < 0.75) m.box(x, y - 0.05, z, 0.7, 0.6, 0.6, turn, MADE.boards, 1.1)
  else {
    m.hue = 12
    m.drum(x, z, [[y - 0.05, 0.34], [y + 0.3, 0.38], [y + 0.62, 0.16]], 8, MADE.cloth, 1.3)
  }
}
