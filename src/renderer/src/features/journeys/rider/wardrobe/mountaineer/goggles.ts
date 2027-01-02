import * as THREE from 'three'
import { trueEye } from '../extras-3d/pets/surface'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { SUMMIT } from '@core/wardrobe'
import { ember } from './colours'
import { add, fused, loft, plain, steps, strap, tube, vec, type P3 } from './stuff'

// The glacier goggles: one mirrored lens from the brow to the cheeks, wrapped round to the temples, with a nose guard,
// side shields and a strap. Built round a point between the eyes, facing +Z.

/** The lens's curve, m, and how far round to each side it goes, radians. */
const CURVE = 0.083
const HALF = 1.22
/** Its edges by the angle round: swept up at the temples, cut away over the nose. */
const top = (u: number) => 0.032 + 0.004 * Math.cos(u * 1.6)
const bottom = (u: number) => -0.046 + 0.036 * Math.exp(-((u / 0.2) ** 2)) + (0.02 * Math.max(0, Math.abs(u) - 0.55)) / 0.67
function onLens(u: number, y: number, out = 0): THREE.Vector3 {
  const r = CURVE + out
  return vec(Math.sin(u) * r * 0.96, y, Math.cos(u) * r * 1.02 - CURVE + 0.032 - 0.1 * y - 0.012 * Math.max(0, Math.abs(u) - 0.9))
}

/** Sky over a line of peaks, in fire colours: sets `seen` from `az` (round) and `el` (up). `dim` changes the colours. */
const peaks = (dim = '') => /* glsl */ `
  float peak = 0.05 + 0.17 * (1.0 - zig(az * 1.05 + 0.18)) * (0.6 + 0.4 * zig(az * 0.37)) + 0.045 * (1.0 - zig(az * 3.3 + 0.4)) + 0.018 * (1.0 - zig(az * 9.7));
  vec3 sky = mix(vec3(1.25, 0.50, 0.05), vec3(0.85, 0.10, 0.008), smoothstep(-0.05, 0.34, el));
  sky = mix(sky, vec3(0.045, 0.045, 0.22), smoothstep(0.30, 0.72, el));
  vec3 hill = mix(vec3(0.055, 0.018, 0.03), vec3(1.1, 0.62, 0.28), smoothstep(-0.075, -0.01, el - peak) * step(0.5, zig(az * 6.1 + el * 3.0)));
  vec3 below = mix(vec3(0.16, 0.05, 0.02), vec3(0.03, 0.012, 0.015), smoothstep(0.0, -0.5, el));
  ${dim}
  float px = fwidth(el - peak) + 1e-4;
  vec3 seen = mix(below, mix(hill, sky, smoothstep(-px, px, el - peak)), smoothstep(-0.03, 0.03, el));`
const PEAKS = peaks()
/** The same in the summit suit's dark glass, all but black. */
const DARK_PEAKS = peaks('sky = vec3(dot(sky, vec3(0.3, 0.5, 0.2))) * vec3(0.5, 0.62, 0.8); hill *= vec3(0.25, 0.35, 0.5); below = vec3(0.01);')

/**
 * The mirror: what's in front of the rider in fire colours, sky over a line of peaks. It's worked out from the way the
 * light bounces, in the head's own frame, as the map's camera has no world to give.
 */
export function mirror(name = 'lens', shows = PEAKS, edge: readonly number[] = [0.1, 0.12, 0.2]): THREE.Material {
  const m = new THREE.MeshStandardMaterial({ color: '#000000', roughness: 0.12, side: THREE.DoubleSide })
  m.onBeforeCompile = (s) => {
    const ways = 'varying vec3 vRight;\nvarying vec3 vUpward;\nvarying vec3 vAhead;'
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${ways}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRight = normalMatrix * vec3(1.0, 0.0, 0.0); vUpward = normalMatrix * vec3(0.0, 1.0, 0.0); vAhead = normalMatrix * vec3(0.0, 0.0, 1.0);')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${ways}\nfloat zig(float x) { return abs(fract(x) - 0.5) * 2.0; }`)
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `{
  vec3 look = normalize(-vViewPosition);
  vec3 off = reflect(look, normal);
  vec3 r = vec3(dot(off, normalize(vRight)), dot(off, normalize(vUpward)), dot(off, normalize(vAhead)));
  float az = atan(r.x, r.z), el = r.y;
${shows}
  // as bright as the day is, so it goes dark at night
  float day = clamp(dot(irradiance, vec3(0.3333)) * 0.9, 0.05, 1.0);
  float rim = pow(1.0 - abs(dot(look, normal)), 3.0);
  outgoingLight = outgoingLight * 0.8 + day * (seen * 0.62 + rim * vec3(${edge.map((n) => n.toFixed(2)).join(', ')}));
}
#include <opaque_fragment>`,
      )
    trueEye(s)
  }
  m.customProgramCacheKey = () => `crankhog-mountaineer-${name}`
  return m
}

/** Where the oxygen hose goes on, by name: the pack's hose finds it on the head (extras-3d/items.ts). */
export const MASK_PORT = 'oxygen-port'

/** The oxygen mask under the summit goggles: a soft grey cup from the nose to the chin, a valve each side, one below. */
function mask(g: THREE.Group): void {
  const rubber = plain(SUMMIT.mask, 0.7)
  const dark = plain(SUMMIT.hose, 0.6)
  const cup = steps(0, 1, 10).map((t) => {
    const out = Math.sin(t * Math.PI * 0.5)
    const r = Math.cos(t * Math.PI * 0.5)
    return Array.from({ length: 24 }, (_, j) => {
      const a = (j / 24) * Math.PI * 2
      const [c, s] = [Math.cos(a), Math.sin(a)]
      // narrower over the nose than round the mouth
      return vec(c * (0.043 - 0.011 * Math.max(0, s)) * (0.25 + 0.75 * r), -0.075 + s * 0.043 * (0.25 + 0.75 * r), 0.006 + 0.052 * out + 0.01 * (1 - out) * (1 - Math.abs(c)))
    })
  })
  add(g, loft(cup), rubber)
  for (const sx of [-1, 1]) {
    add(g, new THREE.CylinderGeometry(0.0125, 0.015, 0.012, 18), dark, [sx * 0.027, -0.075, 0.05], [1.2, 0, -sx * 0.55])
    add(g, strap([vec(sx * 0.038, -0.07, 0.012), vec(sx * 0.07, -0.062, -0.03), vec(sx * 0.088, -0.045, -0.085)], () => vec(sx, 0, 0), 0.013, 0.002, false, 12), dark)
  }
  add(g, new THREE.CylinderGeometry(0.0135, 0.0135, 0.03, 18), dark, [0, -0.108, 0.05], [-0.5, 0, 0])
}

/** The climb's own mask, for a rider in the mountaineer's goggles: there from Camp 3 up (nature/everest/climber.ts). */
export const CLIMB_MASK = 'climb-mask'

/** `climb` has a mask with them too, off until it's wanted. */
export function buildGoggles(oxygen = false, climb = false): THREE.Group {
  const g = new THREE.Group()
  const frame = plain('#101216', 0.38, 0.1)
  const rings = steps(0, 1, 8).map((k) => steps(-HALF, HALF, 40).map((u) => onLens(u, bottom(u) + (top(u) - bottom(u)) * k, 0.0045 * Math.sin(k * Math.PI))))
  g.add(new THREE.Mesh(loft(rings, false, false), oxygen ? mirror('lens-dark', DARK_PEAKS) : mirror()))
  const edge = (y: (u: number) => number, a: number, b: number): P3[] => steps(a, b, 28).map((u) => onLens(u, y(u), 0.001).toArray() as [number, number, number])
  add(g, tube([...edge(top, -HALF, HALF), ...edge(bottom, HALF, -HALF)], 0.0042, 110, 6, true), frame)
  add(g, tube(edge((u) => top(u) + 0.004, -0.95, 0.95), 0.0034, 40, 6), ember(0.45))
  // the nose guard
  const nose = [
    [vec(-0.013, -0.012, 0.036), vec(0, -0.006, 0.041), vec(0.013, -0.012, 0.036)],
    [vec(-0.0165, -0.03, 0.036), vec(0, -0.027, 0.052), vec(0.0165, -0.03, 0.036)],
    [vec(-0.0195, -0.046, 0.032), vec(0, -0.047, 0.0565), vec(0.0195, -0.046, 0.032)],
  ]
  add(g, loft(nose, false, false), frame)
  for (const sx of [-1, 1]) {
    const e = onLens(sx * HALF, 0)
    add(g, strap([vec(e.x, 0.003, e.z + 0.004), vec(sx * 0.088, 0.004, e.z - 0.022), vec(sx * 0.091, 0.006, e.z - 0.05)], () => vec(sx, 0, 0), 0.058, 0.004, false, 8), frame)
    add(g, new RoundedBoxGeometry(0.006, 0.013, 0.024, 2, 0.002), ember(0.45), [sx * 0.0935, 0.005, e.z - 0.032])
  }
  if (!oxygen) {
    const out = fused(g)
    if (!climb) return out
    const m = new THREE.Group()
    mask(m)
    // its hose goes in at the collar
    add(m, tube([[0, -0.118, 0.056], [0.004, -0.15, 0.058], [0.016, -0.185, 0.042], [0.03, -0.22, 0.012]], 0.0095, 24, 8), plain(SUMMIT.hose, 0.6))
    const worn = fused(m)
    worn.name = CLIMB_MASK
    worn.visible = false
    out.add(worn)
    return out
  }
  mask(g)
  const out = fused(g)
  const port = new THREE.Object3D()
  port.name = MASK_PORT
  port.position.set(0, -0.122, 0.057)
  out.add(port)
  return out
}
