import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { DESERT } from '@core/wardrobe'
import { add, fused, loft, steps, strap, tubeAlong, vec } from '../mountaineer/stuff'
import type { Surface } from '../mountaineer/surface'
import { limb, type Limb } from './limb'
import { BRASS, DARK, HIDE, HOSE, LINEN, SAND } from './stuffs'

// The desert outfit's head: a cloth hood with a soft point, linen wound over the nose and mouth with a tube from the
// nose, and a slim blue visor. Laid on the head as it stands in the rest pose, so it fits either rider.

/** How far under the crown the eyes are, m. */
const EYES = 0.118

export class Head {
  private readonly eyes: number
  /** The middle of the head, front to back, at the eyes. */
  private readonly mid: number
  private readonly round: Limb

  constructor(body: Surface) {
    this.eyes = body.top() - EYES
    this.mid = body.reach(0, this.eyes, 1) - 0.098
    this.round = limb(body.points, vec(0, this.eyes - 0.16, this.mid), vec(0, this.eyes + 0.09, this.mid), 0.16, 20, 28)
  }

  /** On the face, `angle` round from the nose, `up` m from the eyes, `off` m out. */
  private on(angle: number, up: number, off: number): THREE.Vector3 {
    return this.round.on((up + 0.16) / 0.25, angle, off)
  }

  /** The wrap over the nose and mouth, and the breathing tube from the nose to the collar. */
  wrap(): THREE.Group {
    const g = new THREE.Group()
    const rows = steps(0, 1, 16).map((k) =>
      steps(-1.95, 1.95, 56).map((a) => {
        const top = -0.02 + 0.0144 * Math.exp(-((a / 0.35) ** 2)) - 0.01 * Math.min(1, Math.abs(a))
        const up = -0.15 + (top + 0.15) * k
        const slack = 0.006 * Math.sin(Math.PI * Math.min(1, k * 1.2)) * Math.max(0, Math.cos(a)) + 0.0024 * Math.sin(k * 17 + a * 2.2) + 0.003 * Math.sin(k * 9 - a * 3)
        const p = this.on(a, up, 0.0105 + slack)
        p.y = this.eyes + up
        return p
      }),
    )
    add(g, loft(rows, false, false), LINEN)
    add(g, tubeAlong(rows.at(-1)!, 0.0038, 70, 7), LINEN)
    const nose = this.on(0, -0.036, 0.014)
    add(g, new RoundedBoxGeometry(0.022, 0.014, 0.014, 3, 0.005), DARK, [nose.x, nose.y, nose.z])
    const pipe = [vec(0.012, nose.y - 0.002, nose.z + 0.004), this.on(0.42, -0.04, 0.014), this.on(0.85, -0.052, 0.013), this.on(1.15, -0.085, 0.012), this.on(1.25, -0.128, 0.012)]
    add(g, tubeAlong(pipe, 0.0048, 60, 10), HOSE)
    for (const i of [1, 3]) add(g, new THREE.TorusGeometry(0.0058, 0.0017, 8, 18), BRASS, pipe[i]!.toArray(), [0, 0.9, 0])
    return fused(g)
  }

  /** The hood, up over the head and open at the face, its edge rolled. */
  hood(): THREE.Group {
    const g = new THREE.Group()
    const mid = this.mid - 0.006
    const rows = steps(-0.165, 0.15, 34).map((up) => {
      const q = up / 0.15
      const dome = Math.sqrt(Math.max(0, 1 - Math.max(0, q) ** 2.3))
      const low = Math.max(0, (-0.03 - up) / 0.135)
      const [wide, deep] = [(0.112 + 0.02 * low) * dome + 0.0005, (0.128 + 0.012 * low) * dome + 0.0005]
      const open = q > 0.27 ? 0 : (0.86 + 0.95 * low ** 1.4) * Math.sqrt(Math.max(0, 1 - (Math.max(0, q) / 0.27) ** 2.4))
      return steps(-1, 1, 72).map((u) => {
        const angle = Math.PI + u * (Math.PI - open)
        const edge = Math.max(0, Math.abs(u) - 0.72) / 0.28
        const fold = 0.0045 * Math.sin(angle * 9 + (this.eyes + up) * 38) * (low * 1.1 + 0.35) + 0.004 * Math.sin(angle * 4 - (this.eyes + up) * 55)
        const back = Math.max(0, -Math.cos(angle))
        const brow = 0.03 * Math.max(0, Math.cos(angle)) ** 2 * dome * Math.exp(-(((q - 0.34) / 0.28) ** 2))
        return vec(
          Math.sin(angle) * (wide + fold),
          this.eyes + up + 0.004 * Math.sin(angle * 3) - 0.018 * back * low + 0.012 * back * dome * Math.max(0, q),
          mid + Math.cos(angle) * (deep + fold + 0.02 * back * (1 - Math.abs(q - 0.3))) + 0.03 * edge * dome * (1 - low * 0.8) + brow,
        )
      })
    })
    add(g, loft(rows, false, false), SAND)
    const sides = rows.slice(0, 24)
    const edge = [...sides.map((r) => r[0]!), ...[...sides].reverse().map((r) => r.at(-1)!)].filter((_, i) => i % 2 === 0)
    add(g, tubeAlong(edge, 0.0052, 120, 8), SAND)
    return fused(g)
  }

  /** The visor from temple to temple, in a brass rim, its strap going back under whatever's on the head. */
  visor(): THREE.Group {
    const g = new THREE.Group()
    const top = (a: number) => 0.0185 - 0.004 * Math.abs(a)
    const bottom = (a: number) => -0.0165 + 0.007 * Math.exp(-((a / 0.16) ** 2)) + 0.004 * Math.abs(a)
    // stood off over the eyes themselves
    const off = (a: number) => 0.0125 + 0.009 * Math.exp(-(((Math.abs(a) - 0.38) / 0.22) ** 2))
    const rows = steps(0, 1, 10).map((k) => steps(-1.18, 1.18, 60).map((a) => this.on(a, bottom(a) + (top(a) - bottom(a)) * k, off(a) + 0.004 * Math.sin(k * Math.PI))))
    g.add(new THREE.Mesh(loft(rows, false, false), glass()))
    add(g, tubeAlong([...rows[0]!, ...[...rows.at(-1)!].reverse()], 0.0036, 200, 8, true), BRASS)
    for (const s of [-1, 1])
      add(g, strap([1.1, 1.4, 1.8, 2.2].map((a) => this.on(s * a, 0.001, 0.012)), (p) => vec(p.x, 0, p.z - this.mid), 0.022, 0.003, false, 20), HIDE)
    return fused(g)
  }
}

/**
 * Dark blue glass with the sky's light over a dark desert in it. Worked out from the way the light bounces, in the head's
 * own frame, as the goggles' mirror is (mountaineer/goggles.ts).
 */
function glass(): THREE.Material {
  const m = new THREE.MeshStandardMaterial({ color: DESERT.lens, roughness: 0.08, metalness: 0.25, side: THREE.DoubleSide })
  m.onBeforeCompile = (s) => {
    const ways = 'varying vec3 vRight;\nvarying vec3 vUpward;\nvarying vec3 vAhead;'
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${ways}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRight = normalMatrix * vec3(1.0, 0.0, 0.0); vUpward = normalMatrix * vec3(0.0, 1.0, 0.0); vAhead = normalMatrix * vec3(0.0, 0.0, 1.0);')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${ways}`).replace(
      '#include <opaque_fragment>',
      /* glsl */ `{
  vec3 look = normalize(-vViewPosition);
  vec3 off = reflect(look, normal);
  vec3 r = vec3(dot(off, normalize(vRight)), dot(off, normalize(vUpward)), dot(off, normalize(vAhead)));
  float az = atan(r.x, r.z);
  float el = r.y + 0.03 * sin(az * 5.0) + 0.015 * sin(az * 13.0);
  vec3 sky = mix(vec3(0.10, 0.34, 0.95), vec3(0.008, 0.035, 0.26), smoothstep(0.0, 0.55, el));
  vec3 land = mix(vec3(0.012, 0.025, 0.10), vec3(0.002, 0.004, 0.03), smoothstep(0.0, -0.5, el));
  float px = fwidth(el) + 1e-3;
  // as bright as the day is, so it goes dark at night
  float day = clamp(dot(irradiance, vec3(0.3333)) * 0.9, 0.05, 1.0);
  float rim = pow(1.0 - abs(dot(look, normal)), 3.0);
  outgoingLight = outgoingLight * 0.35 + day * (mix(land, sky, smoothstep(-px, px, el)) + rim * vec3(0.06, 0.14, 0.4));
}
#include <opaque_fragment>`,
    )
  }
  m.customProgramCacheKey = () => 'crankhog-desert-visor'
  return m
}
