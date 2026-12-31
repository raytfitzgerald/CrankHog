import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { HelmetLook } from '@core/wardrobe'
import { glsl } from './colours'
import { add, fused, loft, painted, plain, steps, strap, tubeAlong, vec, vec3, type P3 } from './stuff'

// The climbing helmet: a low shell with three raised spines and deep vents between them, longer at the nape, a headlamp
// on its band, and straps under the chin. Built round the middle of the head, facing +Z.

/** Three vents a side over the top and three lower down, and a stripe along each spine. */
const shellPaint = (stripe: string) => /* glsl */ `
float az = abs(q.x);
float vent = 0.0;
for (int i = 0; i < 3; i++) {
  float z0 = 0.052 - 0.052 * float(i);
  vec2 d = vec2((az - 0.047 - 0.010 * float(i == 1)) / 0.0085, (q.z - z0) / 0.021);
  d.x += d.y * 0.25;
  vent = max(vent, smoothstep(1.0, 0.86, length(d)) * step(0.05, q.y));
  vec2 e = vec2((q.y - 0.052) / 0.0075, (q.z - z0 + 0.012) / 0.020);
  vent = max(vent, smoothstep(1.0, 0.86, length(e)) * step(0.085, az));
}
float band = smoothstep(0.0012, -0.0012, abs(az - 0.021 - 0.08 * q.z) - 0.0045) * step(0.03, q.y);
c = mix(c, ${stripe}, band);
c = mix(c, vec3(0.012), vent);
ro = mix(ro, 0.9, vent);
h = -0.006 * vent + 0.0012 * smoothstep(0.021, 0.017, az);`

export function buildClimbingHelmet(look: HelmetLook): THREE.Group {
  const h = new THREE.Group()
  const dark = plain('#17191d', 0.8)
  const N = 48
  const rings = steps(0, 1, 18).map((a) => {
    const down = 0.02 + a * 1.62
    const [y, r] = [Math.cos(down) * 0.118, Math.sin(down)]
    return Array.from({ length: N }, (_, j) => {
      const u = (j / N) * Math.PI * 2
      const [sx, cz] = [Math.sin(u), Math.cos(u)]
      const ridge = 1 + 0.018 * Math.cos(sx * r * 7.5) * (1 - a * 0.6)
      const nape = a > 0.7 ? (a - 0.7) * (-0.09 * Math.max(0, -cz) + 0.035 * Math.max(0, cz)) : 0
      return vec(sx * r * 0.1165 * ridge, y * ridge + nape + 0.022, cz * r * 0.137 * ridge - 0.012)
    })
  })
  add(h, loft(rings), painted(look.shell, 0.38, shellPaint(glsl(look.trim))))
  add(h, tubeAlong(rings.at(-1)!.map((p) => p.clone()), 0.0045, 64, 6, true), plain('#15171b', 0.6))

  // the headlamp on its band
  const round = rings[14]!.map((p) => vec(p.x * 1.012, p.y, p.z * 1.012))
  const band = round.filter((_, i) => i % 3 === 0)
  add(h, strap(band, (p) => vec(p.x, 0, p.z + 0.012).normalize(), 0.017, 0.003, true, 48), dark)
  const lamp = new THREE.Group()
  lamp.position.set(0, round[0]!.y + 0.002, round[0]!.z + 0.012)
  lamp.rotation.x = -0.12
  h.add(lamp)
  add(lamp, new RoundedBoxGeometry(0.052, 0.034, 0.022, 3, 0.008), plain('#17191d', 0.5))
  add(lamp, new RoundedBoxGeometry(0.054, 0.006, 0.018, 2, 0.002), plain(look.trim, 0.5), [0, 0.015, 0])
  for (const [x, r] of [[-0.011, 0.01], [0.013, 0.0065]] as const) {
    add(lamp, new THREE.CylinderGeometry(r + 0.002, r + 0.002, 0.004, 18), plain('#8f959c', 0.3, 0.45), [x, -0.003, 0.0115], [Math.PI / 2, 0, 0])
    add(lamp, new THREE.CylinderGeometry(r, r, 0.005, 18), plain('#ffeebc', 0.4, 0, 0.7), [x, -0.003, 0.0125], [Math.PI / 2, 0, 0])
  }

  // the straps, meeting under the chin
  for (const s of [-1, 1]) {
    const front: P3[] = [[s * 0.104, 0.006, 0.03], [s * 0.088, -0.054, 0.02], [s * 0.055, -0.109, 0.025], [0, -0.132, 0.035]]
    const rear: P3[] = [[s * 0.1, -0.004, -0.05], [s * 0.09, -0.049, -0.005], [s * 0.08, -0.07, 0.018]]
    add(h, strap(front.map(vec3), (p) => vec(p.x, p.y * 0.4, 0.01).normalize(), 0.012, 0.002, false, 16), dark)
    add(h, strap(rear.map(vec3), () => vec(s, 0, 0), 0.01, 0.002, false, 10), dark)
  }
  return fused(h)
}
