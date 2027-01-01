import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { MOUNTAINEER, SUMMIT } from '@core/wardrobe'
import { ALLOY, BUCKLE, ember, WEB } from './colours'
import { carabiner, iceTool } from './ice-tool'
import { add, fused, loft, oval, painted, plain, steps, strap, tube, vec, type P3 } from './stuff'

// The summit pack: a white roll-top bag of crinkled laminate with a black bottom, compression straps, a laced bungee,
// a rope coiled over the top and an ice tool strapped up each side of its back. Built round its own middle, its back
// (away from the rider) to -Z.

/** Half its width and depth, m, and how far its front stands from its middle. */
const W = 0.138
const D = 0.088
export const PACK_FRONT = D + 0.012

const fabric = (colour: string) => painted(
  colour,
  0.46,
  /* glsl */ `
vec3 w = q + 0.012 * vec3(nn(q * 24.0), nn(q * 21.0 + 5.0), nn(q * 26.0 + 9.0));
float a = 1.0 - abs(nn(w * vec3(17.0, 23.0, 17.0)) * 2.0 - 1.0), b = 1.0 - abs(nn(w * vec3(46.0, 38.0, 46.0) + 3.0) * 2.0 - 1.0);
h = 0.0034 * pow(a, 3.0) + 0.0011 * pow(b, 3.0);
c *= 0.93 + 0.07 * nn(q * 60.0);
// the threads in the laminate, crossing
float t1 = (q.x + q.z) * 62.0 + q.y * 62.0, t2 = (q.x + q.z) * 62.0 - q.y * 62.0;
float px = fwidth(t1) + fwidth(t2);
c *= 1.0 - 0.13 * (smoothstep(0.06 + px, 0.0, abs(fract(t1) - 0.5)) + smoothstep(0.06 + px, 0.0, abs(fract(t2) - 0.5))) / (1.0 + px * 4.0);
float low = q.y + 0.215 - 0.035 * smoothstep(0.0, 0.1, -q.z);
float pb = fwidth(low) + 1e-5;
float k = 1.0 - smoothstep(-pb, pb, low);
c = mix(c, vec3(0.018, 0.02, 0.024), k);
ro = mix(ro, 0.85, k);
h *= 1.0 - 0.6 * k;`,
)
const WHITE = fabric(MOUNTAINEER.pack)
const BLACK = fabric(SUMMIT.shell)
const ROPE = painted('#ffffff', 0.75, 'h = 0.0006 * sin((q.x + q.y) * 900.0) * sin((q.y - q.z) * 900.0);')

/** The bag's outline: height, half its width and depth, and how square it is there. */
const BAG: readonly (readonly [number, number, number, number])[] = [
  [-0.3, 0.1, 0.06, 2.4],
  [-0.292, 0.122, 0.076, 2.8],
  [-0.27, 0.134, 0.086, 3.2],
  [-0.15, W + 0.003, D + 0.004, 3.3],
  [0, W, D + 0.006, 3.2],
  [0.1, W + 0.003, D + 0.002, 3],
  [0.155, W + 0.002, D - 0.008, 2.8],
  [0.185, W + 0.004, D - 0.034, 2.6],
  [0.205, W + 0.008, 0.03, 2.4],
  [0.222, W + 0.01, 0.017, 2.4],
]

/** The rope's flecks, spiralling along it. */
function flecked(g: THREE.TubeGeometry): THREE.BufferGeometry {
  const round = g.parameters.radialSegments
  const [base, fleck] = [new THREE.Color(MOUNTAINEER.rope), new THREE.Color(MOUNTAINEER.ropeFleck)]
  const n = g.getAttribute('position').count
  const col = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    const [ring, j] = [Math.floor(i / (round + 1)), i % (round + 1)]
    ;((ring + j) % 6 < 1 ? fleck : base).toArray(col, i * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  return g
}

function rope(p: THREE.Group): void {
  // a butterfly coil: every loop goes over the top and hangs down both sides
  for (let i = 0; i < 9; i++) {
    const [r1, r2] = [Math.sin(i * 12.9) * 0.5 + 0.5, Math.sin(i * 7.3 + 1) * 0.5 + 0.5]
    const lay = 0.009 * (i % 4)
    const z = -0.052 + 0.0165 * ((i * 5) % 6)
    const down = 0.15 + 0.055 * r1
    const side = (sx: 1 | -1): P3[] => {
      const l = down * (sx > 0 ? 1 : 0.86 + 0.2 * r2)
      const x = W + 0.032 + lay
      const at: P3[] = [[0.05, 0.272 + lay, z], [W - 0.02, 0.262 + lay, z], [x, 0.205, z + 0.004], [x + 0.006, 0.205 - l * 0.6, z + 0.006 * r1], [x + 0.001, 0.205 - l, z - 0.012], [x + 0.004, 0.205 - l * 0.62, z - 0.026], [x - 0.002, 0.2, z - 0.022], [W - 0.03, 0.258 + lay, z - 0.016], [0.05, 0.268 + lay, z - 0.014]]
      return at.map(([a, b, c]) => [a * sx, b, c] as const)
    }
    add(p, flecked(tube([...side(1), ...side(-1).reverse()], 0.0058, 110, 6, true)), ROPE)
  }
  // and is wrapped round at its middle
  for (let i = 0; i < 6; i++) {
    const ring = Array.from({ length: 12 }, (_, j): P3 => {
      const t = (j / 12) * Math.PI * 2
      return [(i - 2.5) * 0.0115 + 0.002 * Math.sin(t), 0.28 + 0.027 * Math.sin(t), -0.02 + 0.058 * Math.cos(t)]
    })
    add(p, flecked(tube(ring, 0.006, 32, 6, true)), ROPE)
  }
}

/** The top of the oxygen bottle's valve, where the hose goes on, about the pack's middle. */
export const BOTTLE_TOP = vec(W + 0.062, 0.12, 0.03)

/** A bottle of oxygen held down the left side by two straps, its valve and gauge at the top. */
function bottle(p: THREE.Group): void {
  const [x, z, r] = [BOTTLE_TOP.x, BOTTLE_TOP.z, 0.052]
  const side: [number, number][] = [[0, -0.37], [0.03, -0.368], [0.046, -0.355], [r, -0.33], [r, 0.02], [0.046, 0.048], [0.03, 0.066], [0.016, 0.074], [0.016, 0.086], [0, 0.086]]
  add(p, new THREE.LatheGeometry(side.map(([a, b]) => new THREE.Vector2(a, b)), 28), plain(SUMMIT.bottle, 0.34, 0.1), [x, 0, z])
  add(p, new THREE.CylinderGeometry(0.02, 0.02, 0.026, 16), ALLOY, [x, 0.098, z])
  add(p, new THREE.CylinderGeometry(0.015, 0.015, 0.014, 18), BUCKLE, [x + 0.02, 0.1, z + 0.012], [Math.PI / 2, 0, 0])
  for (const y of [-0.27, -0.06]) add(p, new THREE.CylinderGeometry(r + 0.003, r + 0.003, 0.018, 28, 1, true), WEB, [x, y, z])
}

/** `oxygen` is the summit suit's: the same pack in black, with a bottle down its side. */
export function buildPack(oxygen = false): THREE.Group {
  const p = new THREE.Group()
  const cloth = oxygen ? BLACK : WHITE
  // the bag
  const line = new THREE.CatmullRomCurve3(BAG.map(([y, a, b]) => vec(y, a, b)))
  const rings = steps(0, 1, 36).map((t) => {
    const at = line.getPoint(t)
    const k = t * (BAG.length - 1)
    const i = Math.min(BAG.length - 2, Math.floor(k))
    return oval(at.x, at.y, at.z, { square: BAG[i]![3] + (BAG[i + 1]![3] - BAG[i]![3]) * (k - i), n: 48 })
  })
  add(p, loft(rings), cloth)
  // its rolled top, the ends pulled down the sides
  const wide = W + 0.012
  const roll = steps(-1, 1, 14).map((k) =>
    Array.from({ length: 16 }, (_, j) => {
      const t = (j / 16) * Math.PI * 2
      const r = 0.023 + 0.0045 * Math.sin(t + 1)
      return vec(k * wide, 0.236 + Math.sin(t) * r * 0.95 - 0.01 * Math.abs(k) ** 3, Math.cos(t) * r * 1.12)
    }),
  )
  add(p, loft(roll), cloth)
  for (const sx of [-1, 1]) {
    add(p, new RoundedBoxGeometry(0.016, 0.03, 0.04, 2, 0.005), BUCKLE, [sx * (W + 0.018), 0.222, 0])
    add(p, strap([vec(sx * (W + 0.02), 0.21, 0), vec(sx * (W + 0.01), 0.15, 0), vec(sx * (W + 0.006), 0.05, 0)], () => vec(sx, 0, 0), 0.016, 0.003, false, 10), WEB)
    // two compression straps a side, and a daisy chain down the back
    for (const y of [0.085, -0.1]) {
      const path = [vec(sx * (W - 0.035), y, D + 0.004), vec(sx * (W - 0.002), y, D - 0.025), vec(sx * (W + 0.007), y, 0), vec(sx * (W - 0.002), y, -D + 0.025), vec(sx * (W - 0.035), y, -D - 0.009), vec(sx * 0.08, y, -D - 0.01)]
      add(p, strap(path, (q) => vec(q.x, 0, q.z * 1.4).normalize(), 0.015, 0.003, false, 20), WEB)
      add(p, new RoundedBoxGeometry(0.012, 0.026, 0.03, 2, 0.004), BUCKLE, [sx * (W + 0.011), y, -0.02])
    }
    add(p, strap([vec(sx * 0.07, 0.135, -D - 0.002), vec(sx * 0.07, 0.02, -D - 0.011), vec(sx * 0.07, -0.1, -D - 0.01), vec(sx * 0.07, -0.215, -D - 0.006)], () => vec(0, 0, -1), 0.019, 0.003, false, 14), WEB)
    for (let i = 0; i < 8; i++) add(p, new THREE.BoxGeometry(0.021, 0.005, 0.005), BUCKLE, [sx * 0.07, 0.115 - i * 0.044, -D - 0.0145])
    // a carabiner low on each side
    add(p, carabiner(), sx > 0 ? ember(0.3, 0.45) : ALLOY, [sx * (W + 0.018), -0.145, 0.01])
    // and a tool up each side of the back, its pick out
    const tool = iceTool(sx < 0)
    tool.scale.set(sx * 1.08, 1.08, 1.08)
    tool.position.set(sx * 0.073, -0.07, -D - 0.037)
    tool.rotation.z = -sx * 0.1
    p.add(tool)
    for (const y of [0.085, -0.085]) {
      const [a, b] = y > 0 ? [0.082, 0.112] : [0.062, 0.098]
      const over = [vec(sx * 0.035, y, -D - 0.012), vec(sx * 0.04, y, -D - 0.044), vec(sx * a, y, -D - 0.055), vec(sx * b, y, -D - 0.044), vec(sx * 0.106, y, -D - 0.006)]
      add(p, strap(over, (q) => vec((q.x - sx * 0.07) * 0.6, 0, -0.05).normalize(), 0.014, 0.003, false, 16), WEB)
    }
  }
  // the bungee, laced corner to corner
  const heights = [-0.2, -0.135, -0.07, -0.005]
  const there = heights.map((y, i): P3 => [i % 2 ? 0.062 : -0.062, y, -D - 0.016])
  const back = heights.map((y, i): P3 => [i % 2 ? -0.062 : 0.062, y, -D - 0.018]).reverse()
  add(p, tube([...there, ...back], 0.0032, 80, 5), WEB)
  add(p, new RoundedBoxGeometry(0.016, 0.022, 0.012, 2, 0.004), BUCKLE, [0, 0.012, -D - 0.02])
  rope(p)
  if (oxygen) bottle(p)
  // one strap over the rope and down
  const over = [vec(0, 0.15, D + 0.002), vec(0, 0.235, D - 0.02), vec(0, 0.305, 0.045), vec(0, 0.317, -0.02), vec(0, 0.3, -0.078), vec(0, 0.2, -D - 0.012), vec(0, 0.1, -D - 0.014)]
  add(p, strap(over, (q) => vec(0, q.y - 0.16, q.z * 1.2).normalize(), 0.017, 0.003, false, 30), WEB)
  add(p, new RoundedBoxGeometry(0.028, 0.034, 0.012, 2, 0.004), BUCKLE, [0, 0.15, -D - 0.018])
  return fused(p)
}
