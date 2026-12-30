import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { MOUNTAINEER } from '@core/wardrobe'
import { add, loft, painted, plain, steps, tube, vec, vec3, type P3 } from './stuff'

// A technical ice tool, head up: a bent alloy shaft, a toothed pick that drops at the tip, an adze or a hammer behind
// it, a moulded grip with two rests and a spike. +X is the way the pick points; about 0.5 m long.

const STEEL = plain('#dde1e6', 0.28, 0.4)
const DARK = plain('#3a3f46', 0.35, 0.45)
const RUBBER = plain('#15171a', 0.85)
const GRIP = painted('#15171a', 0.85, 'h = 0.0011 * step(0.5, fract(q.y * 95.0));')
/** The shaft's middle line: bowing back from the pick, then kicking forward at the grip. */
const SHAFT: readonly P3[] = [[0, 0.235, 0], [-0.004, 0.17, 0], [-0.02, 0.06, 0], [-0.03, -0.04, 0], [-0.026, -0.115, 0], [-0.004, -0.185, 0], [0.02, -0.245, 0]]
/** How many teeth under the pick. */
const TEETH = 13

function pick(): THREE.Shape {
  const s = new THREE.Shape()
  s.moveTo(-0.012, 0.262)
  s.lineTo(0.018, 0.264)
  s.bezierCurveTo(0.075, 0.272, 0.125, 0.262, 0.186, 0.205)
  for (const k of steps(0, 1, TEETH)) {
    const [x, y] = [0.183 - 0.15 * k, 0.206 + 0.036 * Math.sin(k * 1.75) - 0.01 * k * k]
    const deep = k < 2 / TEETH ? 0.009 : 0.0055
    s.lineTo(x - 0.001, y - deep * 0.2)
    s.lineTo(x - 0.0085, y + deep * 0.9 - 0.001)
  }
  s.lineTo(0.016, 0.222)
  s.lineTo(-0.012, 0.218)
  s.closePath()
  const slot = new THREE.Path()
  slot.moveTo(0.036, 0.249)
  slot.lineTo(0.085, 0.253)
  slot.lineTo(0.1, 0.243)
  slot.lineTo(0.04, 0.239)
  slot.closePath()
  s.holes.push(slot)
  return s
}

export function iceTool(hammer: boolean): THREE.Group {
  const a = new THREE.Group()
  const curve = new THREE.CatmullRomCurve3(SHAFT.map(vec3))
  const length = (from: number, to: number, wide: number, deep: number, n: number) =>
    loft(
      steps(from, to, n).map((t) => {
        const [p, d] = [curve.getPoint(t), curve.getTangent(t)]
        const side = vec(-d.y, d.x, 0)
        const e = (k: number) => Math.sign(k) * Math.abs(k) ** 0.75
        return Array.from({ length: 12 }, (_, j) => {
          const q = (j / 12) * Math.PI * 2
          return p.clone().addScaledVector(side, e(Math.cos(q)) * wide).add(vec(0, 0, e(Math.sin(q)) * deep))
        })
      }),
    )
  add(a, length(0, 0.72, 0.0145, 0.0095, 18), plain(MOUNTAINEER.tool, 0.32, 0.4))
  add(a, length(0.02, 0.13, 0.0152, 0.0102, 5), DARK)
  add(a, length(0.66, 0.985, 0.0178, 0.0135, 12), GRIP)
  for (const t of [0.8, 0.985]) {
    const p = curve.getPoint(t)
    add(a, new RoundedBoxGeometry(0.05, 0.01, 0.026, 2, 0.004), RUBBER, [p.x + 0.012, p.y, 0], [0, 0, 0.25])
  }
  const end = curve.getPoint(1)
  add(a, new THREE.ConeGeometry(0.0085, 0.036, 4), STEEL, [end.x + 0.006, end.y - 0.02, 0], [Math.PI, 0, 0.32])
  add(a, new THREE.ExtrudeGeometry(pick(), { depth: 0.0052, bevelEnabled: true, bevelSize: 0.0011, bevelThickness: 0.0011, bevelSegments: 1, curveSegments: 10 }), STEEL, [0, 0, -0.0026])
  add(a, new RoundedBoxGeometry(0.034, 0.058, 0.025, 3, 0.006), DARK, [0, 0.238, 0])
  for (const y of [0.225, 0.252]) add(a, new THREE.CylinderGeometry(0.0055, 0.0055, 0.028, 6), STEEL, [0.002, y, 0], [Math.PI / 2, 0, 0])
  if (hammer) {
    add(a, new RoundedBoxGeometry(0.05, 0.02, 0.02, 2, 0.004), STEEL, [-0.036, 0.25, 0], [0, 0, 0.12])
    add(a, new THREE.CylinderGeometry(0.0155, 0.0155, 0.013, 16), STEEL, [-0.066, 0.2465, 0], [0, 0, Math.PI / 2 + 0.12])
  } else {
    const blade = steps(0, 1, 8).map((k) => {
      const wide = 0.008 + 0.024 * k
      return ([[-1, 1], [1, 1], [1, -1], [-1, -1]] as const).map(([z, y]) => vec(-0.012 - 0.068 * k, 0.252 - 0.03 * k * k + y * (0.004 - 0.003 * k), z * wide))
    })
    add(a, loft(blade), STEEL)
  }
  return a
}

/** A carabiner hung from a loop at the origin, flat across X. */
export const carabiner = (): THREE.BufferGeometry => tube([[0, 0.03, -0.012], [0, 0.034, 0.008], [0, 0.012, 0.019], [0, -0.022, 0.014], [0, -0.034, 0], [0, -0.022, -0.013]], 0.0036, 28, 6, true)
