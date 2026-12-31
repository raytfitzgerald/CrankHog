import { pick } from '@core/nature'
import { HOUSE_COUNT, houseAt, inMarket, LENGTH_M, lengthOf, MARKET, streetAt, type House } from '@core/nature/bristlefern-city'
import { TEMPLE, WALL_STRETCHES, WALL_TOWERS } from '@core/nature/bristlefern-city-plan'
import { CITY } from '@core/nature/bristlefern-shape'
import { bar, frame, house, left, torchOf, type Frame } from './houses'
import { MADE, type Mason, type V3 } from './masonry'

// The old city's street, built a length at a time round the length's own
// middle: the houses along it, rooms and washing over it, handcarts and
// braziers, and the market square.

/** The middle of a length, which its shapes are built round. */
export const middleOf = (length: number) => streetAt(CITY.from + (length + 0.5) * LENGTH_M)

export function housesOf(length: number, keep: (h: House) => boolean): House[] {
  const out: House[] = []
  for (let i = 0; i < HOUSE_COUNT; i++) {
    const h = houseAt(i)
    if (lengthOf(h.m) === length && keep(h)) out.push(h)
  }
  return out
}

const near = (length: number, h: House): House => {
  const o = middleOf(length)
  return { ...h, x: h.x - o.x, y: h.y - o.y, z: h.z - o.z }
}

/** The houses on the street, in full or as they look from a way off. */
export function fronts(m: Mason, length: number, full: number): Mason {
  for (const h of housesOf(length, (a) => a.detail === 2)) house(m, { ...near(length, h), detail: full ? 2 : 1 })
  return m
}

/** Every torch on the street, in the country's own metres with y up. */
export const streetTorches = (): V3[] =>
  Array.from({ length: HOUSE_COUNT }, (_, i) => torchOf(houseAt(i))).filter((t) => t !== null)

/** The rows behind, climbing the hill and going down to the cliffs. */
export function rowsBehind(m: Mason, length: number): Mason {
  for (const h of housesOf(length, (a) => a.detail < 2)) house(m, near(length, h))
  return m
}

/** Up the street from a spot on it, its front towards whoever comes up: u is to the rider's right and v back towards them. */
type OnStreet = (m: number, right?: number) => { at: Frame; turn: number; spot: V3 }

function onStreet(length: number): OnStreet {
  const o = middleOf(length)
  return (m, right = 0) => {
    const s = streetAt(m, right)
    const spot: V3 = [s.x - o.x, s.z - o.z, o.y - s.y]
    return { spot, turn: -s.heading, at: frame(...spot, -s.heading) }
  }
}

/** Rooms built across the street, metres round the lap. */
const ROOMS_OVER = [30_868, 31_052, 31_180, 31_395, 31_560] as const

function roomOver(m: Mason, at: Frame, seed: number): void {
  const [h0, h1, w] = [5.2, 8, 4.6]
  m.hue = Math.floor(pick(seed, 1) * 4)
  bar(m, at, [-w, w], [h0, h1], [-2, 2], MADE.daub, 1, true)
  for (const v of [-2.05, 2.05]) {
    bar(m, at, [-w, w], [h0, h0 + 0.3], [v - 0.08, v + 0.08], MADE.timber)
    bar(m, at, [-w, w], [h1 - 0.22, h1], [v - 0.08, v + 0.08], MADE.timber)
    for (let i = 0; i <= 6; i++) bar(m, at, [-w + i * 1.5, -w + 0.2 + i * 1.5], [h0, h1], [v - 0.08, v + 0.08], MADE.timber)
    for (let i = 0; i < 6; i++) if (pick(seed, i + 9) < 0.75) bar(m, at, [-3.95 + i * 1.5, -3.25 + i * 1.5], [h0 + 1, h0 + 2], [v - 0.1, v + 0.1], pick(seed, i + 3) < 0.65 ? MADE.lit : MADE.dark)
  }
  for (let i = 0; i < 8; i++) bar(m, at, [-w + i * 1.3, -w + 0.2 + i * 1.3], [h0 - 0.3, h0], [-2.2, 2.2], MADE.timber, 1, true)
  for (const v of [-1, 1]) m.quad(at(-w, h1 - 0.2, v * 2.5), at(w, h1 - 0.2, v * 2.5), at(w, h1 + 2.2, 0), at(-w, h1 + 2.2, 0), MADE.shingle)
  // brackets, stepping in from the houses
  for (const u of [-1, 1]) {
    for (const v of [-1.6, 1.6]) {
      for (let k = 0; k < 4; k++) bar(m, at, [u * (3.9 - 0.35 * k) - 0.12, u * (3.9 - 0.35 * k) + 0.12], [h0 - 2.1 + 0.5 * k, h0 - 1.5 + 0.5 * k], [v - 0.1, v + 0.1], MADE.timber, 1, true)
    }
  }
}

const WASHING = [8, 15, 3, 4, 6, 14, 1, 2] as const

/** A line across the street with the week's wash on it. */
function washing(m: Mason, at: Frame, i: number): void {
  const [h, slant] = [5.6 + 2.4 * pick(i, 2), (pick(i, 3) - 0.5) * 9]
  const on = (t: number, down = 0, blown = 0): V3 => at(-4 + 8 * t, h - 3 * t * (1 - t) - down, slant * (t - 0.5) + blown)
  m.hue = 8
  for (let k = 0; k < 12; k++) m.quad(on(k / 12), on((k + 1) / 12), on((k + 1) / 12, -0.03), on(k / 12, -0.03), MADE.skin)
  for (let k = 0; k < 6; k++) {
    if (pick(i, k + 10) < 0.22) continue
    const from = 0.09 + k * 0.14
    const to = from + 0.07 + 0.05 * pick(i, k + 20)
    const long = 0.6 + 0.9 * pick(i, k + 30)
    const blown = 0.12 * (pick(i, k + 50) - 0.5)
    m.hue = WASHING[Math.floor(pick(i, k + 40) * WASHING.length)]!
    m.quad(on(from, long, blown), on(to, long * (0.92 + 0.1 * pick(k, i)), blown * 1.4), on(to), on(from), MADE.cloth)
  }
}

/** An iron basket on a leg, for a fire. */
export function brazier(m: Mason, [x, y, z]: V3): void {
  m.drum(x, z, [[y, 0.12], [y + 0.8, 0.1], [y + 0.8, 0.32], [y + 1.05, 0.42]], 8, MADE.timber, 0.6, false)
}
/** How high its fire sits. */
export const FIRE_M = 1.05

function handcart(m: Mason, { at, turn, spot }: ReturnType<OnStreet>, hay: boolean): void {
  // it stands along the street, its handles up the hill
  const along = frame(...spot, turn + Math.PI / 2)
  bar(m, along, [-1, 1], [0.65, 0.75], [-0.45, 0.45], MADE.boards, 1.1, true)
  for (const v of [-0.45, 0.45]) bar(m, along, [-1, 1], [0.75, 1.1], [v - 0.03, v + 0.03], MADE.boards, 1.1)
  for (const v of [-0.37, 0.37]) bar(m, along, [1, 2.1], [0.7, 0.76], [v - 0.03, v + 0.03], MADE.timber, 1, true)
  const rim = (a: number, r: number, v: number) => along(Math.cos(a) * r, 0.55 + Math.sin(a) * r, v)
  for (const v of [-0.55, 0.55]) {
    for (let k = 0; k < 14; k++) {
      const [a, b] = [(k / 14) * Math.PI * 2, ((k + 1) / 14) * Math.PI * 2]
      m.quad(rim(a, 0.5, v), rim(b, 0.5, v), rim(b, 0.6, v), rim(a, 0.6, v), MADE.timber)
      if (k % 2) m.quad(rim(a - 0.06, 0.06, v), rim(a + 0.06, 0.06, v), rim(a + 0.05, 0.5, v), rim(a - 0.05, 0.5, v), MADE.timber)
    }
  }
  m.hue = 1
  for (let k = 0; k < 5; k++) {
    const [x, y, z] = at(0, 0, -0.8 + k * 0.4)
    m.drum(x, z, [[y + 0.75, 0.34], [y + 1.15, 0.36], [y + 1.4, 0.12]], 7, hay ? MADE.thatch : MADE.cloth)
  }
}

const CARTS = 16
/** Where the carts and braziers stand, every third a fire. */
export const carts = (): { m: number; right: number; kind: 'fire' | 'hay' | 'sacks' }[] =>
  Array.from({ length: CARTS }, (_, i) => ({
    m: CITY.from + 45 + i * 61 + 20 * pick(i, 1), right: (i % 2 ? 1 : -1) * 3.05, kind: i % 3 ? (i % 3 === 1 ? 'hay' as const : 'sacks' as const) : ('fire' as const),
  })).filter((c) => c.m < CITY.to - 30 && !inMarket(c.m, c.right))

const LINES = 34

/** Everything over and along a length of the street that isn't a house. */
export function streetLife(m: Mason, length: number): Mason {
  const on = onStreet(length)
  const mine = (spot: number) => lengthOf(spot) === length
  ROOMS_OVER.forEach((spot, i) => mine(spot) && roomOver(m, on(spot).at, i + 1))
  for (let i = 0; i < LINES; i++) {
    const spot = CITY.from + 40 + i * 29 + 9 * pick(i, 1)
    const over = ROOMS_OVER.some((r) => Math.abs(r - spot) < 8)
    if (!mine(spot) || over || (spot > MARKET.from - 6 && spot < MARKET.to + 6) || spot > CITY.to - 30) continue
    washing(m, on(spot).at, i)
  }
  for (const c of carts()) {
    if (!mine(c.m)) continue
    const here = on(c.m, c.right)
    if (c.kind === 'fire') brazier(m, here.spot)
    else handcart(m, here, c.kind === 'hay')
  }
  if (mine(MARKET.from)) market(m, on)
  m.hue = 0
  return m
}

const FOUNTAIN = { m: 31_260, right: 16 }
const STALLS = [4, 5, 6, 7] as const
const FOR_SALE = [7, 4, 14, 10, 12, 15] as const

function market(m: Mason, on: OnStreet): void {
  for (let i = 0; i < 24; i++) {
    const [spot, right] = [MARKET.from + 4 + (i % 6) * 8.4 + 1.6 * pick(i, 1), 6.6 + Math.floor(i / 6) * 5.6]
    if (Math.hypot(spot - FOUNTAIN.m, right - FOUNTAIN.right) < 4.5) continue
    const here = on(spot, right)
    // its front looks at the street
    const at = frame(here.spot[0], here.spot[1] - 0.2, here.spot[2], here.turn - Math.PI / 2 + (pick(i, 2) - 0.5) * 0.3)
    bar(m, at, [-1.5, 1.5], [0, 0.85], [-0.6, 0.6], MADE.boards, 1.1)
    for (const u of [-1.5, 1.5]) for (const v of [-0.9, 0.9]) bar(m, at, [u - 0.05, u + 0.05], [0, v > 0 ? 2.2 : 2.6], [v - 0.05, v + 0.05], MADE.timber)
    for (let k = 0; k < 8; k++) {
      m.hue = k % 2 ? 8 : STALLS[i % 4]!
      const [a, b] = [-1.8 + k * 0.45, -1.35 + k * 0.45]
      m.quad(at(a, 2.1, 1.3), at(b, 2.1, 1.3), at(b, 2.7, -1.1), at(a, 2.7, -1.1), MADE.cloth)
      m.quad(at(a, 1.88, 1.32), at(b, 1.88, 1.32), at(b, 2.1, 1.3), at(a, 2.1, 1.3), MADE.cloth, 0.85)
    }
    for (let k = 0; k < 12; k++) {
      m.hue = FOR_SALE[Math.floor(pick(i, k) * FOR_SALE.length)]!
      bar(m, at, [-1.35 + k * 0.22, -1.19 + k * 0.22], [0.85, 0.98 + 0.12 * pick(k, i)], [-0.3, 0.4], MADE.skin)
    }
    m.hue = 0
    left(m, at(2.1, 0, 0.3), pick(i, 40), pick(i, 41) * 3)
  }
  m.hue = 0
  const [x, y, z] = on(FOUNTAIN.m, FOUNTAIN.right).spot
  m.drum(x, z, [[y - 0.7, 2.3], [y + 0.6, 2.3], [y + 0.6, 1.9]], 16, MADE.ashlar, 1, false)
  m.drum(x, z, [[y + 0.42, 1.95], [y + 0.42, 0.01]], 16, MADE.dark, 1, false)
  m.drum(x, z, [[y, 0.5], [y + 3.4, 0.38], [y + 3.4, 0.8], [y + 3.8, 0.8]], 10, MADE.ashlar, 1.1)
  m.drum(x, z, [[y + 3.8, 0.35], [y + 5.1, 0.28], [y + 5.6, 0.05]], 8, MADE.ashlar, 1.2)
}

/** The wall round the city and the temple over its square, about the city's middle. */
export const CITY_MIDDLE = { x: -3440, y: -2760 }

export function cityWall(m: Mason): Mason {
  const [ox, oy] = [CITY_MIDDLE.x, CITY_MIDDLE.y]
  const inner = WALL_TOWERS.length
  WALL_TOWERS.forEach(([x, y, z], i) => {
    // the ends of the walls run into the two gates
    if (i === 0 || i === 2 || i === inner - 1) return
    m.tower(x! - ox, oy - y!, z! - 20, 33, 4.8, { seed: 300 + i, lit: 0.4, roof: i % 2 ? 14 : 0, sides: 14 })
  })
  for (const [x0, y0, x1, y1, foot, top] of WALL_STRETCHES) m.wall([x0! - ox, oy - y0!], [x1! - ox, oy - y1!], foot!, top!, 2.6)
  const turn = -TEMPLE.heading + Math.PI / 2
  const [x, z] = [TEMPLE.x - ox, oy - TEMPLE.y]
  m.hall(x, z, TEMPLE.z - 3, 34, 14, 17, turn, 14, 0.9)
  m.tower(x - Math.cos(turn) * 20, z + Math.sin(turn) * 20, TEMPLE.z - 6, 42, 4.6, { roof: 22, seed: 7, lit: 0.6, sides: 12 })
  return m
}
