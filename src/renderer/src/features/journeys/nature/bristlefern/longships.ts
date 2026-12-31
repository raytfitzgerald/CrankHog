import { MADE, Mason, type V3 } from './masonry'

// The harbor's longships, tied up and riding at anchor under striped sails, and
// the jetty they're worked from. y 0 is the water.

const [CREAM, BONE, GREEN, GREY] = [0, 8, 5, 11]

export function longship(m: Mason, X: number, Z: number, turn: number, size: number, stripe: 'green' | 'grey', sailing: boolean): void {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const at = (u: number, h: number, v: number): V3 => [X + (u * c + v * s) * size, h * size, Z + (v * c - u * s) * size]
  // the hull: 26 m from stem to stern, its sheer sweeping up at both
  const [along, round] = [26, 10]
  const hull = (i: number, q: number): V3 => {
    const t = Math.abs((i / along) * 2 - 1)
    const a = (q / round) * Math.PI
    const [wide, sheer, keel] = [2.5 * Math.pow(Math.max(0, 1 - Math.pow(t, 2.6)), 0.75), 1.5 + 3.6 * Math.pow(t, 5), -0.9 + 1.5 * Math.pow(t, 4)]
    return at(((i / along) * 2 - 1) * 13, sheer - (sheer - keel) * Math.pow(Math.sin(a), 0.65), Math.cos(a) * wide)
  }
  m.hue = 9
  for (let i = 0; i < along; i++) for (let q = 0; q < round; q++) m.quad(hull(i, q), hull(i + 1, q), hull(i + 1, q + 1), hull(i, q + 1), MADE.boards, 0.8)
  m.quad(at(-11, 0.6, 1.8), at(11, 0.6, 1.8), at(11, 0.6, -1.8), at(-11, 0.6, -1.8), MADE.boards)
  // the stem and the stern curl over
  const curl: readonly [number, number][] = [[12.6, 3.6], [13.5, 4.9], [13.9, 6.1], [13.8, 6.9], [13.2, 7.4], [12.7, 6.9]]
  for (const q of [-1, 1]) {
    for (let i = 0; i + 1 < curl.length; i++) {
      const [[u0, h0], [u1, h1]] = [curl[i]!, curl[i + 1]!]
      for (const v of [-0.2, 0.2]) m.quad(at(q * (u0 - 0.25), h0, v), at(q * (u0 + 0.25), h0, v), at(q * (u1 + 0.2), h1, v), at(q * (u1 - 0.2), h1, v), MADE.timber)
      m.quad(at(q * (u0 + 0.25), h0, 0.2), at(q * (u0 + 0.25), h0, -0.2), at(q * (u1 + 0.2), h1, -0.2), at(q * (u1 + 0.2), h1, 0.2), MADE.timber)
    }
  }
  const mast = at(0, 0.3, 0)
  m.box(...mast, 0.3 * size, 13 * size, 0.3 * size, turn, MADE.timber)
  m.box(...at(0, 12.3, 0), 0.22 * size, 0.22 * size, 10.5 * size, turn, MADE.timber, 1, 1, true)
  const cloth = stripe === 'green' ? [CREAM, GREEN] : [BONE, GREY]
  const [strips, rows] = [8, 6]
  for (let i = 0; i < strips; i++) {
    m.hue = cloth[i % 2]!
    if (!sailing) {
      m.box(...at(0, 11.7, ((i + 0.5) / strips - 0.5) * 9.8), 0.8 * size, 0.75 * size, (9.8 / strips) * size, turn, MADE.cloth, 1, 1, true)
      continue
    }
    const sail = (a: number, b: number): V3 => {
      const [v, h] = [(a / strips - 0.5) * 10, (b / rows - 0.5) * 8]
      return at(0.3 + 1.7 * Math.cos(v * 0.29) * Math.cos((h + 1) * 0.32), 8.3 + h, v)
    }
    for (let b = 0; b < rows; b++) m.quad(sail(i, b), sail(i + 1, b), sail(i + 1, b + 1), sail(i, b + 1), MADE.cloth, 1.05)
  }
  // shields along the rail
  for (const q of [-1, 1]) {
    for (let i = 0; i < 13; i++) {
      m.hue = i % 2 ? 7 : GREEN
      const u = -9 + i * 1.5
      const [h, v] = [1.55 + 0.5 * Math.pow(Math.abs(u) / 13, 3), q * (2.62 - 0.9 * Math.pow(Math.abs(u) / 11, 4))]
      const rim = (k: number): V3 => at(u + Math.cos((k / 10) * Math.PI * 2) * 0.52, h + Math.sin((k / 10) * Math.PI * 2) * 0.52, v)
      const n: V3 = [q * s, 0, q * c]
      for (let k = 0; k < 10; k++) m.tri(at(u, h, v + q * 0.1), rim(k), rim(k + 1), n, n, n, MADE.cloth, 1.2)
    }
  }
  m.hue = 0
}

/** Planks on piles, `long` metres out along +x from (x, z), its deck at y. */
export function jetty(m: Mason, x: number, z: number, y: number, long: number, wide = 3.4): void {
  m.box(x + long / 2, y - 0.16, z, long, 0.16, wide, 0, MADE.boards, 1, 1, true)
  for (let u = 0; u <= long; u += 5) for (const q of [-1, 1]) m.box(x + u, y - 9, z + (q * wide) / 2, 0.32, 9.8, 0.32, 0, MADE.timber)
}

/** Along the road from HARBOR, z back and x to the right, the water at 0. */
export function harbor(): Mason {
  const m = new Mason()
  const ships = [[78, 92, 0.5, 1.2, 'green', true], [165, 118, 0.25, 1.25, 'grey', true], [62, 170, 0.9, 1.1, 'grey', false], [250, 205, -0.2, 1.3, 'green', true], [140, 250, 0.4, 1.2, 'green', true]] as const
  for (const [on, right, turn, size, stripe, sailing] of ships) longship(m, right, -on, turn, size, stripe, sailing)
  jetty(m, 52, -108, 2.2, 74)
  return m
}
