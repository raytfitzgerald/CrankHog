import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Look } from '@core/wardrobe'
import { buildBoot } from './boots'
import { BUCKLE, ALLOY, ember, WEB } from './colours'
import { carabiner } from './ice-tool'
import { BOTTLE_TOP, buildPack, PACK_FRONT } from './pack'
import { add, fused, loft, painted, plain, steps, strap, tube, tubeAlong, vec, type P3, type Stuff } from './stuff'
import { Surface } from './surface'

// The mountaineer's outfit in 3D, earned on the Tuskhorn Loop: each part worn alone too. The jacket's and the
// trousers' cloth is the kit's own, cut fuller and painted (cloth.ts, through kit-paint.ts); what stands off it is
// built here on the body as it stands, a piece for each bone it moves with. The helmet (helmet.ts) and the goggles
// (goggles.ts) are built with the other helmets and shades, the pack with the other things worn on the back.

export { buildClimbingHelmet } from './helmet'
export { buildGoggles, CLIMB_MASK, MASK_PORT } from './goggles'
export { Surface } from './surface'

export interface Worn {
  bone: string
  made: THREE.Group
}
type Bones = (name: string) => THREE.Object3D
const where = (o: THREE.Object3D) => o.getWorldPosition(vec())

const WRINKLED = 'h = 0.004 * pow(1.0 - abs(nn(q * vec3(16.0, 30.0, 16.0)) * 2.0 - 1.0), 2.0);'
const KNITTED = 'h = 0.003 * sin(q.y * 330.0 + 3.0 * nn(q * 20.0));'
const MESHED = 'h = 0.0009 * step(0.5, fract((q.x + q.y) * 150.0)) * step(0.5, fract((q.x - q.y) * 150.0));'
const PAD = painted('#1b1e23', 0.85, MESHED)

/** A neck tube, a collar standing open at the throat and the hood lying behind it. */
function collar(body: Surface, neckY: number, shell: Stuff): Worn[] {
  // measured on the male body, whose neck starts 1.47 m up
  const up = neckY - 1.47
  const mid = (body.reach(0, 1.53 + up, 1) + body.reach(0, 1.53 + up, -1)) / 2
  const wide = 0.062
  const tubeOf = new THREE.Group()
  const rows = [1.47, 1.5, 1.53, 1.555, 1.575].map((y, i) => {
    const [a, b, z] = [wide + 0.01 - i * 0.0012, 0.07 - i * 0.001, mid + 0.004 + i * 0.004]
    return Array.from({ length: 28 }, (_, j) => {
      const t = (j / 28) * Math.PI * 2
      return vec(a * Math.cos(t), y + up + 0.12 * b * Math.sin(t), z + b * Math.sin(t))
    })
  })
  add(tubeOf, loft(rows, false), painted('#1c1f24', 0.9, KNITTED))

  const g = new THREE.Group()
  const stand = steps(0, 1, 7).map((t) =>
    steps(-Math.PI + 0.16, Math.PI - 0.16, 36).map((a) => {
      const back = Math.cos(a)
      return vec(Math.sin(a) * (wide + 0.034 - 0.012 * t), 1.468 + up + 0.062 * t + 0.022 * back * (1 - t) + 0.012 * t * back, mid - back * (0.088 - 0.008 * t) + 0.004)
    }),
  )
  add(g, loft(stand, false, false), shell)
  add(g, tubeAlong(stand.at(-1)!.map((p) => p.clone()), 0.004, 50, 6), WEB)
  const nape = body.reach(0, 1.45 + up, -1)
  const hood = steps(-1.45, 1.45, 18).map((a, i) => {
    const r = 0.02 + 0.024 * Math.cos(a * 0.95)
    const [cx, cz] = [Math.sin(a) * 0.108, nape + 0.084 - Math.cos(a) * 0.092]
    return Array.from({ length: 14 }, (_, j) => {
      const t = (j / 14) * Math.PI * 2
      const rr = r * (1 + 0.13 * Math.sin(t * 3 + i))
      return vec(cx + Math.sin(a) * Math.cos(t) * rr, 1.5 + up - 0.012 * Math.cos(a) + Math.sin(t) * rr * 1.05, cz - Math.cos(a) * Math.cos(t) * rr)
    })
  })
  add(g, loft(hood), shell)
  return [
    { bone: 'neck_01', made: fused(tubeOf) },
    { bone: 'spine_03', made: fused(g) },
  ]
}

/** A gauntlet's cuff over the end of the sleeve, edged. */
function gauntlet(hand: THREE.Vector3, elbow: THREE.Vector3, edge: string): THREE.Group {
  const g = new THREE.Group()
  const d = hand.clone().sub(elbow).normalize()
  const u = vec(0, 1, 0).addScaledVector(d, -d.y).normalize()
  const w = vec().crossVectors(d, u)
  const rings = steps(0, 1, 8).map((t) => {
    const p = hand.clone().addScaledVector(d, 0.046 - 0.107 * t)
    const r = 0.03 + 0.014 * t
    return Array.from({ length: 20 }, (_, j) => {
      const q = (j / 20) * Math.PI * 2
      return p.clone().addScaledVector(u, Math.cos(q) * r * 0.9).addScaledVector(w, Math.sin(q) * r)
    })
  })
  add(g, loft(rings, false), painted('#191b20', 0.8, 'h = 0.002 * nn(q * 60.0);'))
  add(g, tubeAlong(rings.at(-1)!.map((p) => p.clone()), 0.0035, 28, 5, true), plain(edge, 0.6))
  return fused(g)
}

/** The mountaineer's own, and the summit suit, which goes on over the same collar, gauntlets and boots. */
const CLIMBS: ReadonlySet<string> = new Set(['alpine', 'down'])

/** What the jacket and the trousers have besides their cloth, for `body` standing in its rest pose. */
export function wearMountaineer(look: Look, skinned: THREE.SkinnedMesh, bone: Bones): Worn[] {
  const [jacket, trousers] = [CLIMBS.has(look.jersey.pattern), CLIMBS.has(look.pants.pattern)]
  if (!jacket && !trousers) return []
  const body = new Surface(skinned, skinned.matrixWorld)
  const out: Worn[] = []
  if (jacket) out.push(...collar(body, where(bone('neck_01')).y - NECK_OVER, painted(look.jersey.base, 0.74, WRINKLED)))
  for (const s of ['l', 'r'] as const) {
    if (jacket) out.push({ bone: `lowerarm_${s}`, made: gauntlet(where(bone(`hand_${s}`)), where(bone(`lowerarm_${s}`)), look.jersey.base) })
    if (!trousers) continue
    const [ankle, ball] = [where(bone(`foot_${s}`)), where(bone(`ball_${s}`))]
    const sx = Math.sign(ankle.x) || 1
    // made for the male's foot, 0.12 m from the ankle to the ball
    const size = Math.hypot(ball.x - ankle.x, ball.z - ankle.z) / 0.12
    const calf = body.leg(sx, 0.3 * size)
    const yaw = Math.atan2(ball.x - ankle.x, ball.z - ankle.z) * 0.8
    const { foot, shaft } = buildBoot(look.pants, sx, vec((calf.x - ankle.x) / size, 0, (calf.z - ankle.z) / size))
    for (const [part, turn, on] of [[foot, yaw, `foot_${s}`], [shaft, yaw * 0.5, `calf_${s}`]] as const) {
      part.position.set(ankle.x, 0, ankle.z)
      part.rotation.y = turn
      part.scale.setScalar(size)
      out.push({ bone: on, made: part })
    }
  }
  return out
}
/** The neck bone over the bottom of the collar on the male body, m. */
const NECK_OVER = 0.0505

/** The pack on the back, its straps over the shoulders and its belt round the hips. */
export function wearPack(body: Surface, chest: number, oxygen = false): Worn[] {
  // heights on the male body, whose chest bone is 1.31 m up, moved to this one's
  const k = chest / CHEST_AT
  const h = (y: number) => y * k
  const behind = body.reach(0, h(1.32), -1)
  const pack = buildPack(oxygen)
  pack.position.set(0, h(1.258), behind - PACK_FRONT)

  const g = new THREE.Group()
  const off = 0.003
  for (const s of [-1, 1]) {
    const front = (x: number, y: number) => vec(s * x, h(y), body.reach(x, h(y), 1) + off)
    const top = body.shoulder(0.108, h(1.53))
    const path = [
      vec(s * 0.08, h(1.36), body.reach(0.08, h(1.36), -1) - 0.006),
      vec(s * 0.09, top - 0.045, body.reach(0.09, top - 0.045, -1) - 0.005),
      vec(s * 0.1, top + 0.006, -0.035),
      vec(s * 0.106, top - 0.026, body.reach(0.105, top - 0.026, 1) + off),
      front(0.108, 1.38),
      front(0.108, 1.33),
      front(0.122, 1.25),
      vec(s * (body.wide(h(1.17)) + 0.003), h(1.165), 0.035),
      vec(s * (body.wide(h(1.13)) - 0.03), h(1.115), behind - 0.01),
    ]
    add(g, strap(path, (p, t) => (t < 0.52 ? vec(0, p.y - h(1.33), (p.z + 0.03) * 1.5) : vec((p.x - s * 0.05) * 0.9, 0, p.z + 0.02)).normalize(), 0.05, 0.009, false, 36), PAD)
    add(g, strap(path.slice(4, 7).map((p) => p.clone().add(vec(0, 0, 0.009))), () => vec(0, 0, 1), 0.012, 0.003, false, 10), WEB)
    const z = body.reach(0.115, h(1.31), 1) + 0.018
    const link: P3[] = [[s * 0.112, h(1.335), z], [s * 0.122, h(1.325), z], [s * 0.122, h(1.285), z], [s * 0.11, h(1.28), z]]
    add(g, tube(link, 0.0034, 24, 6, true), s > 0 ? ALLOY : ember(0.3, 0.45))
  }
  const y = h(1.345)
  add(g, strap([-0.085, -0.04, 0, 0.04, 0.085].map((x) => vec(x, y, body.reach(Math.abs(x), y, 1) + 0.012)), () => vec(0, 0, 1), 0.014, 0.003, false, 14), WEB)
  add(g, new RoundedBoxGeometry(0.032, 0.022, 0.01, 2, 0.004), ember(0.5), [0, y, body.reach(0, y, 1) + 0.018])

  // the belt
  const b = new THREE.Group()
  const at = h(1.035)
  // (under a cape, where the pack is over it)
  const [wide, ahead, back] = [body.wide(at) + 0.005, body.reach(0, at, 1) + 0.005, body.reach(0, at, -1) + body.room - 0.005]
  const pow = (q: number) => Math.sign(q) * Math.abs(q) ** 0.86
  const round = Array.from({ length: 20 }, (_, i) => {
    const a = (i / 20) * Math.PI * 2
    const [x, z] = [Math.sin(a), Math.cos(a)]
    return vec(pow(x) * wide, at + 0.006 * (1 - z), z > 0 ? pow(z) * ahead : -pow(z) * back)
  })
  add(b, strap(round, (p) => vec(p.x / wide, 0, p.z / 0.13).normalize(), 0.034, 0.007, true, 56), PAD)
  add(b, new RoundedBoxGeometry(0.05, 0.034, 0.014, 3, 0.005), BUCKLE, [0, at, ahead + 0.01])
  for (const s of [-1, 1])
    for (const [i, stuff] of [ALLOY, ember(0.3, 0.45), plain('#0f8f86', 0.3, 0.45)].entries()) add(b, carabiner(), stuff, [s * (wide + 0.013), at - 0.042, 0.045 - i * 0.032])
  return [
    { bone: 'spine_03', made: pack },
    { bone: 'spine_03', made: fused(g) },
    { bone: 'pelvis', made: fused(b) },
  ]
}
/** Where the oxygen hose goes from the mask, in the body's space: over the chest, under the arm and up to the bottle. */
export function hoseWay(body: Surface, chest: number): THREE.Vector3[] {
  const k = chest / CHEST_AT
  const h = (y: number) => y * k
  const pack = vec(0, h(1.258), body.reach(0, h(1.32), -1) - PACK_FRONT)
  return [
    vec(0.055, h(1.4), body.reach(0.055, h(1.4), 1) + 0.045),
    vec(0.1, h(1.27), body.reach(0.1, h(1.27), 1) + 0.035),
    vec(body.wide(h(1.2)) + 0.03, h(1.17), 0.02),
    pack.add(BOTTLE_TOP),
  ]
}
/** The chest bone's height on the male body, m. */
const CHEST_AT = 1.3109
