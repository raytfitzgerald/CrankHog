import * as THREE from 'three'
import type { Look } from '@core/wardrobe'
import type { Worn } from '../mountaineer'
import { add, fused, loft, steps, strap, vec } from '../mountaineer/stuff'
import { Surface } from '../mountaineer/surface'
import { belt, cowl, neck, valves } from './body'
import { Head } from './head'
import { limb, wind } from './limb'
import { BOOT, HIDE, LINEN } from './stuffs'

// The desert outfit in 3D, earned on Rustback Canyon: each part worn alone too. The suit's quilted cloth is the kit's
// own, padded out and painted (cloth.ts, through kit-paint.ts); what's wound, strapped and laid over it is built here on
// the body as it stands, a piece for each bone it moves with. The cloak is with the other things worn on the back
// (cloak.ts, through extras-3d/items.ts).

type Bones = (name: string) => THREE.Object3D
const where = (o: THREE.Object3D) => o.getWorldPosition(vec())

/** The male body's chest and neck bones, m up: what the pieces' heights were measured on. */
export const CHEST_AT = 1.3109
const NECK_AT = 1.5205

/** The boot's middle line: how far forward of the ankle, half its width and its height there, m. */
const LAST: readonly (readonly [number, number, number])[] = [
  [-0.074, 0.014, 0.07],
  [-0.07, 0.029, 0.105],
  [-0.05, 0.037, 0.135],
  [-0.02, 0.04, 0.15],
  [0.015, 0.041, 0.142],
  [0.05, 0.043, 0.112],
  [0.09, 0.047, 0.088],
  [0.13, 0.046, 0.076],
  [0.16, 0.039, 0.068],
  [0.18, 0.026, 0.058],
  [0.19, 0.01, 0.045],
]

/** A soft hide boot, its sole wrapped up round the edge, two straps over the instep. */
function boot(sx: number): THREE.Group {
  const g = new THREE.Group()
  const line = new THREE.CatmullRomCurve3(LAST.map(([z, w, y]) => vec(z, w, y)))
  const pow = (v: number, p: number) => Math.sign(v) * Math.abs(v) ** (2 / p)
  const rings = steps(0, 1, 50).map((t) => {
    const { x: z, y: half, z: high } = line.getPoint(t)
    const sole = 0.01 + 0.012 * Math.max(0, (z - 0.13) / 0.06) ** 2
    const tall = (high - sole) / 2
    return Array.from({ length: 36 }, (_, j) => {
      const a = (j / 36) * Math.PI * 2
      const [c, s] = [Math.cos(a), Math.sin(a)]
      const square = s > 0 ? 2 : 3.2
      return vec(pow(c, square) * half * (s > 0 ? 1 - 0.18 * s : 1) - sx * 0.01 * Math.max(0, z / 0.19) ** 2, sole + tall + pow(s, square) * tall, z)
    })
  })
  add(g, loft(rings), BOOT)
  const over = (x: number, low: number, mid: number, top: number, z: number, back: number) => [vec(-x, low, z), vec(-0.036, mid, back), vec(0, top, back), vec(0.036, mid, back), vec(x, low, z)]
  add(g, strap(over(0.046, 0.04, 0.09, 0.112, 0.085, 0.064), (p) => vec(p.x, p.y - 0.05, 0.01), 0.02, 0.004), HIDE)
  add(g, strap(over(0.044, 0.045, 0.11, 0.146, 0.03, 0.028), (p) => vec(p.x, p.y - 0.06, 0.01), 0.02, 0.004), LINEN)
  return fused(g)
}

/** What the outfit's parts have besides their cloth, for the body standing in its rest pose; nothing for a `bare` head. */
export function wearDesert(look: Look, skinned: THREE.SkinnedMesh, bone: Bones, bare = false): Worn[] {
  const [suit, legs, hood, visor] = [look.jersey.pattern === 'desert', look.pants.pattern === 'desert', !bare && look.helmet.shape === 'desert', !bare && look.eyewear.shape === 'desert']
  if (!suit && !legs && !hood && !visor) return []
  const body = new Surface(skinned, skinned.matrixWorld)
  const out: Worn[] = []
  if (hood || visor) {
    const head = new Head(body)
    if (hood) out.push({ bone: 'Head', made: head.hood() }, { bone: 'Head', made: head.wrap() })
    if (visor) out.push({ bone: 'Head', made: head.visor() })
  }
  const up = where(bone('neck_01')).y - NECK_AT
  const k = where(bone('spine_03')).y / CHEST_AT
  if (hood || suit) out.push({ bone: 'neck_01', made: neck(body, up) })
  if (suit) out.push({ bone: 'spine_03', made: cowl(body, up) }, { bone: 'spine_03', made: valves(body, k) }, { bone: 'pelvis', made: belt(body, k) })
  for (const s of ['l', 'r'] as const) {
    const at = (name: string) => where(bone(`${name}_${s}`))
    const way = at('foot').x < 0 ? -1 : 1
    const other = way > 0 ? -1 : 1
    if (suit) {
      const elbow = at('lowerarm')
      const fore = new THREE.Group()
      const forearm = limb(body.points, elbow, at('hand'), 0.075)
      wind(fore, forearm, LINEN, { from: 0.4, to: 0.97, turns: 7, wide: 0.032, off: 0.016, way })
      wind(fore, forearm, HIDE, { from: 0.92, to: 0.46, turns: 2.5, wide: 0.012, off: 0.0215, way: other })
      const above = new THREE.Group()
      wind(above, limb(body.points, at('upperarm'), elbow, 0.09), HIDE, { from: 0.6, to: 0.7, turns: 1.6, wide: 0.018, off: 0.017, way })
      out.push({ bone: `lowerarm_${s}`, made: fused(fore) }, { bone: `upperarm_${s}`, made: fused(above) })
    }
    if (!legs) continue
    const [ankle, ball] = [at('foot'), at('ball')]
    const shin = new THREE.Group()
    const calf = limb(body.points, at('calf'), vec(ankle.x, ankle.y - 0.01, ankle.z), 0.1)
    wind(shin, calf, LINEN, { from: 0.36, to: 1, turns: 9, wide: 0.04, off: 0.009, way })
    wind(shin, calf, HIDE, { from: 0.98, to: 0.4, turns: 3, wide: 0.013, off: 0.0155, way: other })
    const foot = boot(way)
    foot.position.set(ankle.x, 0, ankle.z)
    foot.rotation.y = Math.atan2(ball.x - ankle.x, ball.z - ankle.z) * 0.8
    // made for the male's foot, 0.12 m from the ankle to the ball
    foot.scale.setScalar(Math.hypot(ball.x - ankle.x, ball.z - ankle.z) / 0.12)
    out.push({ bone: `calf_${s}`, made: fused(shin) }, { bone: `foot_${s}`, made: foot })
  }
  return out
}
