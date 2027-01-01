import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { HOARFROST_KIT as K } from '@core/wardrobe'
import { add, fused, painted, plain, steps, tube, vec, type P3 } from '../mountaineer/stuff'
import { camoCloth } from './camo'
import { dice, rags } from './rags'

// The long rifle, a design of its own and nobody's: a bolt action in a skeleton stock under a big scope, every part
// bound in white cloth tape, with rags tied on. Built along Y, muzzle up, the scope toward +X, its flat side facing -Z.

/** Cloth tape wound round and round, a little dirty, its edges showing; bare metal where it's been left off. */
const TAPED = painted(K.snow, 0.92, /* glsl */ `
float round = atan(q.z, q.x);
float turn = (q.y + 0.008 * sin(round + 0.6) + 0.003 * nn(q * 40.0)) * 36.0 + round * 0.159;
float f = fract(turn), i = floor(turn);
c = mix(vec3(0.72, 0.77, 0.80), vec3(0.50, 0.56, 0.61), step(0.62, hh(vec3(i, 3.0, 1.0)))) * (0.82 + 0.3 * nn(q * 70.0));
c *= 1.0 - 0.55 * smoothstep(0.84, 1.0, f);
h = 0.0016 * f + 0.0007 * nn(q * 220.0);`)
const GUNMETAL = plain('#3b4248', 0.42, 0.4)
const DARK = plain('#22272b', 0.6, 0.15)
const POLYMER = painted(K.snow, 0.66, 'c *= 0.86 + 0.16 * nn(q * 30.0); c = mix(c, vec3(0.36, 0.42, 0.47), smoothstep(0.60, 0.66, nn(q * vec3(38.0, 22.0, 38.0) + 4.0))); h = 0.0006 * nn(q * 240.0);')
const GLASS = plain('#3f9fd0', 0.08, 0.3, 0.25)

const along = (r: number, from: number, to: number, r2 = r, round = 18) => new THREE.CylinderGeometry(r2, r, to - from, round).translate(0, (from + to) / 2, 0)

export function buildRifle(): THREE.Group {
  const g = new THREE.Group()
  // the action, its rail and the bolt
  add(g, new RoundedBoxGeometry(0.04, 0.25, 0.034, 3, 0.007), GUNMETAL, [0, 0.055, 0])
  add(g, new THREE.BoxGeometry(0.008, 0.24, 0.018), DARK, [0.024, 0.07, 0])
  for (let i = 0; i < 11; i++) add(g, new THREE.BoxGeometry(0.004, 0.009, 0.02), DARK, [0.029, -0.03 + i * 0.02, 0])
  add(g, new THREE.CylinderGeometry(0.0085, 0.0085, 0.09, 12), plain(K.steel, 0.25, 0.6), [0.008, -0.06, -0.006])
  add(g, tube([[0.008, -0.085, -0.014], [-0.002, -0.088, -0.034], [-0.014, -0.082, -0.05]], 0.0042, 12, 8), plain(K.steel, 0.25, 0.6))
  add(g, new THREE.SphereGeometry(0.0105, 14, 10), DARK, [-0.016, -0.081, -0.054])
  // the barrel: a taped fore-end, bare steel, and a fat taped suppressor
  add(g, new RoundedBoxGeometry(0.046, 0.27, 0.042, 4, 0.014), TAPED, [-0.002, 0.305, 0])
  add(g, along(0.0115, 0.42, 0.66, 0.0095), GUNMETAL)
  for (let i = 0; i < 4; i++) add(g, along(0.0125, 0.47 + i * 0.022, 0.478 + i * 0.022), DARK)
  add(g, along(0.0205, 0.62, 0.81), TAPED)
  add(g, along(0.021, 0.804, 0.816), DARK)
  add(g, along(0.021, 0.614, 0.624), DARK)
  add(g, along(0.0062, 0.81, 0.8175), plain('#050607', 0.9))
  // the magazine, the trigger in its guard, and the grip
  add(g, new RoundedBoxGeometry(0.06, 0.075, 0.024, 3, 0.005), DARK, [-0.042, 0.075, 0], [0, 0, 0.1])
  add(g, tube([[-0.02, 0.022, 0], [-0.045, 0.014, 0], [-0.045, -0.024, 0], [-0.02, -0.032, 0]], 0.0032, 20, 6), DARK)
  add(g, tube([[-0.018, -0.004, 0], [-0.03, -0.007, 0], [-0.037, 0.001, 0]], 0.0026, 8, 6), plain(K.steel, 0.3, 0.5))
  add(g, new RoundedBoxGeometry(0.095, 0.042, 0.032, 4, 0.012), TAPED, [-0.056, -0.066, 0], [0, 0, 0.42])
  // the stock: a frame with the middle cut away, a raised cheek rest and a rubber butt
  const s = new THREE.Shape()
  for (const [i, [x, y]] of ([[0.016, -0.06], [0.02, -0.2], [0.02, -0.375], [-0.075, -0.375], [-0.078, -0.3], [-0.03, -0.12], [-0.022, -0.06]] as const).entries()) s[i ? 'lineTo' : 'moveTo'](x, y)
  const cut = new THREE.Path()
  for (const [i, [x, y]] of ([[0.002, -0.17], [0.002, -0.325], [-0.052, -0.325], [-0.05, -0.285], [-0.018, -0.17]] as const).entries()) cut[i ? 'lineTo' : 'moveTo'](x, y)
  s.holes.push(cut)
  add(g, new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 3 }).translate(0, 0, -0.011), POLYMER)
  add(g, new RoundedBoxGeometry(0.022, 0.135, 0.038, 4, 0.009), camoCloth(8, 0.002), [0.034, -0.235, 0])
  add(g, new RoundedBoxGeometry(0.112, 0.02, 0.036, 4, 0.008), plain(K.rubber, 0.9), [-0.027, -0.388, 0])
  // the scope in its two rings: a bell at the front, drums on the side and top, both lenses blue
  const x = 0.066
  const turned = (r: number, a: number, b: number, r2 = r) => along(r, a, b, r2, 24).translate(x, 0, 0)
  add(g, turned(0.0155, -0.06, 0.2), TAPED)
  add(g, turned(0.0155, 0.2, 0.25, 0.0285), GUNMETAL)
  add(g, turned(0.0285, 0.25, 0.335), TAPED)
  add(g, turned(0.0298, 0.33, 0.342), DARK)
  add(g, turned(0.0155, -0.06, -0.085, 0.0155), GUNMETAL)
  add(g, turned(0.0215, -0.15, -0.08, 0.02), GUNMETAL)
  add(g, turned(0.0228, -0.16, -0.146), DARK)
  add(g, turned(0.0262, 0.3422, 0.3432), GLASS)
  add(g, turned(0.0185, -0.1612, -0.1602), GLASS)
  add(g, new THREE.CylinderGeometry(0.0125, 0.0135, 0.026, 18).rotateZ(-Math.PI / 2), DARK, [x + 0.026, 0.07, 0])
  add(g, new THREE.CylinderGeometry(0.0125, 0.0135, 0.026, 18).rotateX(-Math.PI / 2), DARK, [x, 0.07, -0.026])
  for (const y of [0.0, 0.145]) {
    add(g, new THREE.TorusGeometry(0.0175, 0.0045, 8, 26).rotateX(Math.PI / 2).scale(1, 2.2, 1), DARK, [x, y, 0])
    add(g, new RoundedBoxGeometry(0.03, 0.02, 0.022, 2, 0.003), DARK, [0.04, y, 0])
  }
  // a folded bipod along the fore-end
  for (const z of [-1, 1]) {
    const leg: P3[] = [[-0.032, 0.42, z * 0.014], [-0.039, 0.3, z * 0.019], [-0.04, 0.2, z * 0.021]]
    add(g, tube(leg, 0.0052, 12, 8), DARK)
    add(g, new THREE.SphereGeometry(0.009, 12, 8), plain(K.rubber, 0.9), [-0.04, 0.196, z * 0.021])
  }
  add(g, new RoundedBoxGeometry(0.026, 0.03, 0.046, 3, 0.005), DARK, [-0.03, 0.425, 0])
  // rags, most on the fore-end and the scope
  const roll = dice(99)
  const tied = steps(0, 1, 46).map((_, i) => {
    const a = roll() * Math.PI * 2
    const out = vec(Math.cos(a), 0, -Math.abs(Math.sin(a)))
    const scoped = i % 3 === 0
    const at = scoped ? vec(x + out.x * 0.024, 0.02 + roll() * 0.3, out.z * 0.024) : vec(out.x * 0.024, 0.19 + roll() * 0.56, out.z * 0.022)
    return { at, out }
  })
  g.add(rags(tied, { long: [0.03, 0.085], wide: [0.006, 0.013], fall: vec(0, -1, -0.25), wild: 0.55, lift: 0.003 }, roll))
  return fused(g)
}
