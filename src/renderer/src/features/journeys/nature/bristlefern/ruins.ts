import { noise, pick } from '@core/nature'
import { MADE, Mason, type V3 } from './masonry'

// What's older than the castles: the gate that's come down over the road, and
// the stones on the ridge with their beacon.

/** The broken gate. The road goes through it along z. */
export function oldGate(): Mason {
  const m = new Mason()
  m.arch([0, 0, 0], 0, { w: 30, h: 23, thick: 3.4 }, { w: 10.4, h: 13.5 }, { broken: 7, foot: -5 })
  m.arch([-21, 0, 2.5], 0.25, { w: 14, h: 12, thick: 2.6 }, { w: 4, h: 7 }, { broken: 9, foot: -5 })
  m.arch([22, 0, 3], -0.3, { w: 16, h: 14, thick: 2.6 }, { w: 4.4, h: 8 }, { broken: 9, foot: -5 })
  for (let i = 0; i < 34; i++) {
    const a = pick(i, 1) * Math.PI * 2
    const r = 8 + 12 * pick(i, 2)
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r * 0.6]
    if (Math.abs(x) > 5.5) m.box(x, -0.5, z, 1 + pick(i, 3), 0.9 + pick(i, 4) * 0.6, 0.9, pick(i, 5) * 3)
  }
  return m
}

/** Eleven tall stones in a ring, none quite upright. `ground` is how far the turf is over the middle's. */
export function stoneRing(ground: (x: number, z: number) => number): Mason {
  const m = new Mason()
  // raw stone, no courses in it
  m.hue = 1
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2
    const [X, Z] = [Math.cos(a) * 15, -Math.sin(a) * 15]
    const h = 4.4 + 2.6 * pick(i, 3)
    const wide = 1.9 * (1 + 0.3 * pick(i, 5))
    const [lean, tip] = [(pick(i, 8) - 0.5) * 0.22, (pick(i, 9) - 0.5) * 0.2]
    const turn = -a + Math.PI / 2
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    const [sides, up] = [14, 12]
    const at = (j: number, k: number): V3 => {
      const t = k / up
      const b = (j / sides) * Math.PI * 2
      const [co, si] = [Math.cos(b), Math.sin(b)]
      // a squared slab, narrower at the top, one shoulder worn lower than the other
      const sq = Math.pow(Math.abs(co) ** 5 + Math.abs(si) ** 5, -0.2)
      const taper = 1 - 0.34 * t * t - 0.12 * noise(t * h * 1.3 + i, 3)
      const rough = 1 + (noise(co * 1.7 + i * 3, t * h * 1.2 + si * 1.3) - 0.5) * 0.3
      const u = (co * sq * wide * taper * rough) / 2 + (noise(t * h * 0.5, i) - 0.5) * 0.5
      const v = si * sq * 0.42 * taper * rough
      const y = t * h - (t > 0.8 ? (t - 0.8) * 2 * (0.9 + u * (i % 2 ? 1.1 : -1.1)) : 0)
      return [X + (u + y * lean) * c + (v + y * tip) * s, ground(X, Z) - 0.4 + y, Z - (u + y * lean) * s + (v + y * tip) * c]
    }
    for (let k = 0; k < up; k++) for (let j = 0; j < sides; j++) m.quad(at(j + 1, k), at(j, k), at(j, k + 1), at(j + 1, k + 1), MADE.ashlar, 0.8 + 0.3 * pick(i, 6))
    const top: V3 = [0, 0, 0]
    for (let j = 0; j < sides; j++) for (let q = 0; q < 3; q++) top[q] = top[q]! + at(j, up)[q]! / sides
    top[1] += 0.12
    const n: V3 = [0, 1, 0]
    for (let j = 0; j < sides; j++) m.tri(top, at(j + 1, up), at(j, up), n, n, n, MADE.ashlar, 0.95)
  }
  return m
}

/** Its fire is BEACON_FIRE_M up. */
export const BEACON_FIRE_M = 24.6
export function beaconTower(): Mason {
  const m = new Mason()
  m.tower(0, 0, -3, 25, 4.6, { seed: 4, lit: 0.2 })
  m.drum(0, 0, [[23, 1.2], [BEACON_FIRE_M, 2.1]], 12, MADE.timber, 1, false)
  return m
}
