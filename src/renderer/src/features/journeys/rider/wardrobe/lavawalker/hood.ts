import * as THREE from 'three'
import { add, fused, loft, oval, steps, tube, vec, type P3 } from '../mountaineer/stuff'
import { block, CRUST_GLSL, crust, glowing, HOT, plain, rock } from './crust'
import { trueEye } from '../extras-3d/pets/surface'

/** The hood's shell, from the crown to the shoulders: height, half as wide, half as deep, how far forward, m. */
const SHELL: readonly (readonly [number, number, number, number])[] = [
  [0.15, 0.012, 0.014, -0.012],
  [0.146, 0.045, 0.052, -0.012],
  [0.13, 0.078, 0.092, -0.012],
  [0.1, 0.103, 0.122, -0.011],
  [0.06, 0.118, 0.137, -0.01],
  [0.015, 0.122, 0.14, -0.009],
  [-0.035, 0.119, 0.134, -0.007],
  [-0.08, 0.111, 0.123, -0.004],
  [-0.12, 0.104, 0.112, -0.002],
  [-0.15, 0.108, 0.112, -0.006],
  [-0.172, 0.122, 0.122, -0.012],
]
/** The visor goes this far round to each side, rad. */
const HALF = 1.12
const top = (u: number) => 0.052 - 0.018 * (Math.abs(u) / HALF) ** 3.2
const bottom = (u: number) => -0.088 + 0.05 * (Math.abs(u) / HALF) ** 2.4
const onVisor = (u: number, y: number, out: number): THREE.Vector3 => {
  const r = 0.1245 + out - 0.1 * Math.max(0, -y - 0.02) - 0.35 * Math.max(0, y - 0.02) ** 1.3
  return vec(Math.sin(u) * r * 1.03, y, Math.cos(u) * r * 1.16 - 0.008)
}

/** Gold glass, with the island and its lava mirrored in it. */
function visorGlass(): THREE.Material {
  const m = new THREE.MeshStandardMaterial({ color: '#000', roughness: 0.14, side: THREE.DoubleSide })
  const heat = glowing(m)
  m.onBeforeCompile = (s) => {
    trueEye(s)
    s.uniforms.lavaHeat = heat
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${CRUST_GLSL}`).replace(
      '#include <opaque_fragment>',
      /* glsl */ `
{
  vec3 vd = normalize(-vViewPosition), rr = inverseTransformDirection(reflect(vd, normal), viewMatrix);
  float az = atan(rr.x, rr.z), el = rr.y;
  vec3 sky = mix(vec3(1.5, 0.82, 0.20), vec3(0.62, 0.27, 0.035), smoothstep(-0.02, 0.42, el));
  sky = mix(sky, vec3(0.20, 0.075, 0.012), smoothstep(0.35, 0.95, el));
  float cone = max(0.0, 0.30 - 0.42 * abs(mod(az + 0.35, 2.4) - 1.2)) + 0.02 * ln3(vec3(az * 14.0, 2.0, 1.0));
  cone = min(cone, 0.215 + 0.012 * ln3(vec3(az * 30.0, 1.0, 5.0)));
  float px = fwidth(el - cone) + 1e-4;
  vec3 hill = mix(vec3(0.10, 0.035, 0.010), vec3(0.32, 0.12, 0.02), smoothstep(-0.1, 0.2, el));
  float crack = lavaPlate(vec3(az * 3.2, el * 9.0, 1.0)).x;
  vec3 ground = vec3(0.10, 0.03, 0.008) + vec3(1.7, 0.55, 0.05) * (1.0 - smoothstep(0.0, 0.10, crack)) * lavaHeat * (1.0 - smoothstep(-0.12, -0.02, el));
  vec3 mirrored = mix(ground, mix(hill, sky, smoothstep(-px, px, el - cone)), smoothstep(-0.02, 0.02, el));
  outgoingLight = outgoingLight * 0.9 + mirrored * 0.95 + pow(1.0 - abs(dot(vd, normal)), 3.0) * vec3(0.35, 0.20, 0.06);
}
#include <opaque_fragment>`,
    )
  }
  m.customProgramCacheKey = () => 'crankhog-lavawalker-visor'
  return m
}

/** The hood and its visor, about the middle of the head. */
export function buildHood(): THREE.Group {
  const g = new THREE.Group()
  const shape = new THREE.CatmullRomCurve3(SHELL.map((q) => vec(q[0], q[1], q[2])))
  const fore = new THREE.CatmullRomCurve3(SHELL.map((q) => vec(q[3], 0, 0)))
  add(
    g,
    loft(
      steps(0, 1, 40).map((t) => {
        const q = shape.getPoint(t)
        return oval(q.x, q.y, q.z, { z: fore.getPoint(t).x, square: 2.15, n: 56 })
      }),
    ),
    crust(1.3),
  )
  // the glass, wrapped from temple to temple
  const glass = steps(0, 1, 12).map((k) => steps(-HALF, HALF, 48).map((u) => onVisor(u, bottom(u) + (top(u) - bottom(u)) * k, 0.006 + 0.008 * Math.sin(k * Math.PI))))
  g.add(new THREE.Mesh(loft(glass, false, false), visorGlass()))
  // its frame, and a line of heat round it
  const edge = (f: (u: number) => number, a: number, b: number): P3[] => steps(a, b, 28).map((u) => onVisor(u, f(u), 0.006).toArray() as unknown as P3)
  const rim = [...edge(top, -HALF, HALF), ...edge(bottom, HALF, -HALF)]
  add(g, tube(rim, 0.0075, 120, 8, true), plain('#1b1a1a', 0.45, 0.5))
  add(g, tube(rim.map(([x, y, z]) => [x * 1.012, y, z * 1.012 + 0.004]), 0.0022, 120, 5, true), HOT)
  // a brow of broken blocks, and a low crest running back
  for (let i = -3; i <= 3; i++) add(g, rock(0.027, 0.017, 0.018, i + 9), block(i + 9), onVisor(i * 0.3, 0.072 - 0.006 * Math.abs(i), 0.004).toArray() as unknown as P3, [-0.35, i * 0.3, 0.12 * i])
  for (const [a, tall, k] of [[0.62, 0.03, 1], [0.22, 0.038, 2], [-0.2, 0.042, 3], [-0.62, 0.038, 4], [-1.02, 0.03, 5]] as const)
    add(g, rock(0.017, tall, 0.026, k + 20, 11), block(k + 20), [0, Math.cos(a) * 0.146 + 0.004, Math.sin(a) * 0.14 - 0.012], [a - 0.45, 0, 0])
  // the hinges at the temples
  for (const s of [1, -1]) {
    add(g, new THREE.CylinderGeometry(0.021, 0.024, 0.018, 24), plain('#25262a', 0.35, 0.8), [s * 0.124, -0.02, -0.022], [0, 0, Math.PI / 2])
    add(g, new THREE.TorusGeometry(0.0165, 0.0022, 6, 28), HOT, [s * 0.1345, -0.02, -0.022], [0, Math.PI / 2, 0])
  }
  return fused(g)
}
