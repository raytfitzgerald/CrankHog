import { pick } from '@core/nature'
import { MADE, Mason, type V3 } from './masonry'

// Someone of the city, in one of a few figures: a robe with a belt, a hood or
// a bare head, arms at their work, sometimes a basket. What's the robe's own
// colour is hue 0 here; crowd.ts gives each of them theirs.

type Ring = readonly [h: number, wide: number, deep: number, ahead: number]
const ROUND = 9

export function figure(which: number): Mason {
  const m = new Mason()
  const r = (k: number) => pick(which * 13 + 3, k)
  const tube = (rows: readonly Ring[], made: typeof MADE.cloth | typeof MADE.skin, shade = 1) => {
    for (let i = 0; i + 1 < rows.length; i++) {
      const [a, b] = [rows[i]!, rows[i + 1]!]
      for (let k = 0; k < ROUND; k++) {
        const [p, q] = [(k / ROUND) * Math.PI * 2, ((k + 1) / ROUND) * Math.PI * 2]
        const on = (e: number, s: Ring): V3 => [Math.cos(e) * s[1], s[0], s[3] + Math.sin(e) * s[2]]
        const out = (e: number): V3 => [Math.cos(e), 0.15, Math.sin(e)]
        m.quad(on(q, a), on(p, a), on(p, b), on(q, b), made, shade, [out(q), out(p), out(p), out(q)])
      }
    }
  }
  const lean = 0.03 + 0.05 * r(3)
  m.hue = 0
  tube([[0.02, 0.27, 0.25, 0], [0.35, 0.24, 0.21, 0], [0.85, 0.185, 0.155, 0], [1.05, 0.19, 0.15, lean * 0.5], [1.32, 0.225, 0.14, lean], [1.45, 0.12, 0.11, lean + 0.01]], MADE.cloth)
  m.hue = [12, 9, 13][which % 3]!
  tube([[0.93, 0.2, 0.17, 0], [1, 0.2, 0.17, 0.01]], MADE.cloth)
  if (which % 3 === 1) {
    m.hue = 8
    m.quad([-0.13, 0.4, 0.24], [0.13, 0.4, 0.24], [0.11, 0.95, 0.175], [-0.11, 0.95, 0.175], MADE.cloth)
  }
  m.hue = 10
  tube([[1.43, 0.05, 0.05, lean + 0.02], [1.5, 0.07, 0.08, lean + 0.04], [1.58, 0.085, 0.1, lean + 0.045], [1.67, 0.08, 0.095, lean + 0.04], [1.73, 0.03, 0.04, lean + 0.03]], MADE.skin)
  if (which % 2) {
    m.hue = 0
    tube([[1.36, 0.17, 0.14, lean], [1.5, 0.11, 0.115, lean], [1.62, 0.115, 0.12, lean], [1.73, 0.09, 0.1, lean - 0.01], [1.79, 0.02, 0.03, lean - 0.04]], MADE.cloth, 0.85)
  } else {
    m.hue = [13, 12, 9][(which / 2) % 3]!
    tube([[1.55, 0.095, 0.09, lean], [1.66, 0.095, 0.1, lean + 0.02], [1.74, 0.06, 0.06, lean + 0.02], [1.76, 0.01, 0.01, lean + 0.02]], MADE.skin)
  }
  const carries = which % 3 === 2
  for (const q of [-1, 1]) {
    // reaching forward, or down at their side
    const fore = carries || r(8 + q) < 0.45 ? 0.32 : 0.05 + 0.1 * r(9)
    const up = fore > 0.2
    const [shoulder, elbow, wrist]: [V3, V3, V3] = [[q * 0.21, 1.36, lean], [q * 0.27, 1.08, lean + fore * 0.4], [q * (up ? 0.12 : 0.25), up ? 1.05 : 0.82, lean + fore]]
    const hand: V3 = [wrist[0] * 0.98, wrist[1] - 0.03, wrist[2] + 0.09]
    for (const [a, b, wa, wb, hue] of [[shoulder, elbow, 0.065, 0.055, 0], [elbow, wrist, 0.055, 0.04, 0], [wrist, hand, 0.036, 0.03, 10]] as const) {
      m.hue = hue
      for (let k = 0; k < 5; k++) {
        const on = (i: number, w: number, p: V3): V3 => {
          const e = (i / 5) * Math.PI * 2
          return [p[0] + Math.cos(e) * w, p[1] + Math.sin(e) * w * 0.8, p[2] + Math.sin(e) * w * 0.5]
        }
        m.quad(on(k, wa, a), on(k + 1, wa, a), on(k + 1, wb, b), on(k, wb, b), hue ? MADE.skin : MADE.cloth)
      }
    }
  }
  if (carries) {
    m.hue = 12
    m.drum(0, 0.38, [[0.84, 0.17], [1.02, 0.23]], 9, MADE.thatch)
    m.hue = which % 2 ? 7 : 14
    m.drum(0, 0.38, [[1.02, 0.2], [1.1, 0.1]], 8, MADE.skin)
  }
  return m
}
