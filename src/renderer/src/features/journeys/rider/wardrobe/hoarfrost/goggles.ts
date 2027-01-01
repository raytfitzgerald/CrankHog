import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { HOARFROST_KIT as K } from '@core/wardrobe'
import { add, fused, loft, painted, plain, steps, strap, tube, vec, type P3 } from '../mountaineer/stuff'
import { mirror } from '../mountaineer/goggles'

// The snow goggles: a thick white frame, vented along the top, on foam, with one ice-blue mirror showing the pines and
// the ridge in front, and a wide strap. Built round a point between the eyes, facing +Z.

const HALF = 0.98
const R = 0.088
const top = (u: number) => 0.036 - 0.007 * (u / HALF) ** 4
const bottom = (u: number) => -0.036 + 0.018 * Math.exp(-((u / 0.17) ** 2)) + 0.009 * (u / HALF) ** 4
const on = (u: number, y: number, out = 0): THREE.Vector3 => vec(Math.sin(u) * (R + out), y, Math.cos(u) * (R + out) - R + 0.034 - 0.08 * y)

/** What the mirror shows: a cold sky over a white ridge, and a line of dark spruces. */
const PINES = /* glsl */ `
  float ridge = 0.16 + 0.15 * (1.0 - zig(az * 0.62 + 0.3)) + 0.035 * (1.0 - zig(az * 2.3));
  float pine = max(0.085 * zig(az * 5.3 + 0.2) * zig(az * 0.9 + 0.4), max(0.06 * zig(az * 8.1 + 0.7), 0.1 * zig(az * 3.7 + 0.1) - 0.045));
  vec3 sky = mix(vec3(0.62, 0.92, 1.0), vec3(0.10, 0.42, 0.80), smoothstep(0.0, 0.42, el));
  sky = mix(sky, vec3(0.03, 0.10, 0.34), smoothstep(0.36, 0.8, el));
  vec3 hill = mix(vec3(0.40, 0.60, 0.78), vec3(0.88, 0.96, 1.0), smoothstep(0.35, 0.65, zig(az * 1.1 + el * 1.6)));
  vec3 below = mix(vec3(0.72, 0.85, 0.94), vec3(0.20, 0.34, 0.48), smoothstep(0.0, -0.55, el));
  float px = fwidth(el) + 1e-4;
  vec3 seen = mix(hill, sky, smoothstep(-px, px, el - ridge));
  seen = mix(vec3(0.02, 0.06, 0.08), seen, smoothstep(-px, px, el - pine));
  seen = mix(below, seen, smoothstep(-px, px, el));`

export function buildSnowGoggles(): THREE.Group {
  const g = new THREE.Group()
  const frame = painted(K.frame, 0.42, 'c *= 0.96 + 0.06 * nn(q * 90.0); h = 0.0002 * nn(q * 300.0);')
  const foam = plain('#2a2f34', 0.95)
  const lens = steps(0, 1, 8).map((k) => steps(-HALF, HALF, 40).map((u) => on(u, bottom(u) + (top(u) - bottom(u)) * k, 0.006 * Math.sin(k * Math.PI))))
  g.add(new THREE.Mesh(loft(lens, false, false), mirror('snow', PINES, [0.55, 0.75, 1.0])))
  const round = (grow: number, out: number): THREE.Vector3[] => [
    ...steps(-HALF, HALF, 26).map((u) => on(u * (1 + grow * 3), top(u) + grow, out)),
    ...steps(HALF, -HALF, 26).map((u) => on(u * (1 + grow * 3), bottom(u) - grow, out)),
  ]
  // the frame: a deep rounded band round the lens, back to the foam on the face
  add(g, loft([round(0.0, 0.003), round(0.0045, 0.0045), round(0.0095, 0.001), round(0.011, -0.008), round(0.01, -0.017)], false), frame)
  add(g, loft([round(0.0095, -0.016), round(0.0085, -0.03)], false), foam)
  const dark = plain('#20262b', 0.6)
  add(g, tube(round(0.0006, 0.0034).map((p) => p.toArray() as P3), 0.0011, 110, 5, true), dark)
  for (let i = -4; i <= 4; i++) {
    const u = i * 0.17
    const p = on(u, top(u) + 0.0095, -0.005)
    add(g, new RoundedBoxGeometry(0.0098, 0.004, 0.006, 2, 0.0015), dark, [p.x, p.y, p.z], [0, u, 0])
  }
  // the strap, a wide white band with a grey stripe, from outriggers at the sides
  for (const sx of [-1, 1]) {
    const e = on(sx * HALF * 1.03, 0, -0.008)
    const path = [vec(e.x - sx * 0.002, 0, e.z), vec(sx * 0.0905, 0.002, e.z - 0.03), vec(sx * 0.092, 0.006, e.z - 0.07)]
    add(g, strap(path, () => vec(sx, 0, 0), 0.036, 0.004, false, 10), plain(K.web, 0.85))
    add(g, strap(path.map((p) => p.clone().add(vec(sx * 0.0022, 0, 0))), () => vec(sx, 0, 0), 0.01, 0.003, false, 10), plain(K.slate, 0.85))
    add(g, new RoundedBoxGeometry(0.009, 0.044, 0.014, 3, 0.003), frame, [e.x + sx * 0.002, 0, e.z - 0.004], [0, sx * 0.35, 0])
  }
  return fused(g)
}
