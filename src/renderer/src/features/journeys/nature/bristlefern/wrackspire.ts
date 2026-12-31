import { pick } from '@core/nature'
import { WRACKSPIRE } from '@core/nature/bristlefern-shape'
import { SPIRE_BRIDGE } from '@core/nature/bristlefern-places'
import { MADE, Mason } from './masonry'

// The dark one: a crown of thorned towers on a rock in the sea, at the end of a
// bridge as tall as the cliffs. y 0 is the rock's top.

export function wrackspire(): Mason {
  const m = new Mason()
  const look = { thorns: true, sides: 10, lit: 0.3 }
  m.tower(0, 0, -10, 118, 11.5, { ...look, roof: 42, flag: true, seed: 3, batter: 1.5 })
  m.tower(-13, 9, -14, 88, 7.5, { ...look, roof: 30, seed: 5 })
  m.tower(13, -8, -14, 96, 6.6, { ...look, roof: 32, seed: 8 })
  m.tower(4, 17, -16, 66, 6.5, { ...look, roof: 24, seed: 11 })
  m.tower(-10, -15, -14, 74, 6, { ...look, roof: 27, seed: 14 })
  m.hall(17, 13, -4, 34, 14, 24, 0.5, 19, 0.7)
  m.hall(-22, -6, -4, 30, 13, 22, 1.45, 18, 0.7)
  // the ring of towers on the edge, their feet well down the rock
  const ring = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2 + 0.2
    const r = 43 + 5 * Math.sin(i * 2.3)
    return { x: Math.cos(a) * r, z: Math.sin(a) * r, h: 34 + 16 * pick(i, 4), r: 4.6 + 1.8 * pick(i, 6) }
  })
  ring.forEach((t, i) => {
    m.tower(t.x, t.z, -46, 46 + t.h, t.r, { ...look, roof: pick(i, 9) > 0.45 ? 17 + 8 * pick(i, 3) : 0, seed: 20 + i, flag: i % 4 === 0 })
    const next = ring[(i + 1) % ring.length]!
    m.wall([t.x, t.z], [next.x, next.z], -34, 21, 3.6, true)
  })
  // spurs flying from the ring up to the keep
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.5
    for (let k = 0; k < 9; k++) {
      const t = k / 8
      const r = 30 - 18 * t
      m.box(Math.cos(a) * r, 1 + 46 * t * t + 8 * t, Math.sin(a) * r, 3.6, 9, 1.6, -a, MADE.ashlar, 1, 1, true)
    }
    m.drum(Math.cos(a) * 31, Math.sin(a) * 31, [[-14, 2.4], [26, 1.9], [26, 2.3], [36, 0.05]], 8)
  }
  return m
}

/** The bridge and the gate at its landward end, about the same spot as the castle. */
export function wrackspireBridge(): Mason {
  const m = new Mason()
  const near = ([x, y, z]: readonly [number, number, number]): [number, number, number] => [x - WRACKSPIRE.x, z - WRACKSPIRE.z, WRACKSPIRE.y - y]
  const [a, b] = [near(SPIRE_BRIDGE.from), near(SPIRE_BRIDGE.to)]
  m.bridge(a, b, 34, 7, -WRACKSPIRE.z - 8, 6)
  m.arch([a[0] + 3, a[1], a[2]], Math.PI / 2, { w: 16, h: 17, thick: 7 }, { w: 6, h: 8 }, { foot: -6 })
  for (const s of [-1, 1]) m.tower(a[0] + 3, a[2] + s * 10, a[1] - 10, 36, 5, { thorns: true, sides: 10, roof: 16, seed: 5 + s, lit: 0.7 })
  return m
}
