import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { HOARFROST_KIT as K, type Look } from '@core/wardrobe'
import type { Worn } from '../mountaineer'
import { add, fused, loft, painted, plain, steps, strap, tube, vec, type P3 } from '../mountaineer/stuff'
import { Surface } from '../mountaineer/surface'
import { buildSnowBoot } from './boots'
import { camoCloth, FLAP, POUCH, WEBBED } from './camo'
import { dice, places, rags, type Tied } from './rags'
import { buildRifle } from './rifle'

// The snow sniper's outfit in 3D, earned in Operation Hoarfrost: each part worn alone too. The smock's and the
// trousers' cloth is the kit's own, cut loose and painted (camo.ts, through kit-paint.ts); what stands off it is built
// here on the body as it stands, a piece for each bone it moves with.

export { buildHood } from './hood'
export { buildSnowGoggles } from './goggles'

type Bones = (name: string) => THREE.Object3D
const where = (o: THREE.Object3D) => o.getWorldPosition(vec())
/** The chest bone's height on the male body, m. */
const CHEST_AT = 1.3109
const DARK = plain('#22272b', 0.55, 0.1)

/** A thick scarf of camo netting, bunched round the neck and out over the shoulders. */
function cowl(body: Surface, k: number): THREE.Group {
  const g = new THREE.Group()
  const mid = (body.reach(0, 1.53 * k, 1) + body.reach(0, 1.53 * k, -1)) / 2
  const rows = ([[1.462, 0.128, 0.112], [1.486, 0.118, 0.108], [1.5, 0.098, 0.102], [1.496, 0.09, 0.095], [1.522, 0.092, 0.1], [1.548, 0.082, 0.092], [1.552, 0.07, 0.08], [1.566, 0.068, 0.078]] as const).map(([y, a, b], i) =>
    Array.from({ length: 40 }, (_, j) => {
      const t = (j / 40) * Math.PI * 2
      const r = 1 + 0.035 * Math.sin(t * 5 + i * 1.3) + 0.02 * Math.sin(t * 9 - i)
      return vec(Math.sin(t) * a * r, y * k - 0.018 * Math.cos(t) + 0.006 * Math.sin(t * 4 + i * 2), mid + Math.cos(t) * b * r)
    }),
  )
  const shape = loft(rows, false)
  add(g, shape, camoCloth(11, 0.005))
  const roll = dice(77)
  const tied = places(shape, 70, roll)
  for (const t of tied) if (t.out.x * t.at.x + t.out.z * (t.at.z - mid) < 0) t.out.negate()
  g.add(rags(tied, { long: [0.04, 0.1], wide: [0.007, 0.015], wild: 0.5 }, roll))
  return fused(g)
}

/** Rags tied on the cloth itself: over the shoulders, the back and the upper arms, a few down the legs. */
function tiedOn(skinned: THREE.SkinnedMesh, smock: boolean, legs: boolean): Worn[] {
  const from = skinned.geometry
  const [pos, rest, cloth, si, sw] = ['position', 'rest', 'kitCloth', 'skinIndex', 'skinWeight'].map((n) => from.getAttribute(n)!) as [THREE.BufferAttribute, THREE.BufferAttribute, THREE.BufferAttribute, THREE.BufferAttribute, THREE.BufferAttribute]
  const at = new Float32Array(pos.count * 3)
  const p = vec()
  for (let i = 0; i < pos.count; i++) p.fromBufferAttribute(pos, i).applyMatrix4(skinned.matrixWorld).toArray(at, i * 3)
  const index = from.index ? Array.from(from.index.array) : Array.from({ length: pos.count }, (_, i) => i)
  const boneOf = (i: number) => {
    let b = 0
    for (let j = 1; j < 4; j++) if (sw.getComponent(i, j) > sw.getComponent(i, b)) b = j
    return skinned.skeleton.bones[si.getComponent(i, b)]!.name
  }
  const by = new Map<string, THREE.Group>()
  const roll = dice(1234)
  const zone = (n: number, part: number, keep: (x: number, y: number, z: number) => boolean, cut: Parameters<typeof rags>[1]) => {
    const kept: number[] = []
    for (let t = 0; t < index.length; t += 3) {
      const i = index[t]!
      if (Math.round(cloth.getX(i)) === part && keep(rest.getX(i), rest.getY(i), rest.getZ(i))) kept.push(index[t]!, index[t + 1]!, index[t + 2]!)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(at, 3))
    g.setIndex(kept)
    const sorted = new Map<string, Tied[]>()
    for (const t of places(g, n, roll)) {
      const b = boneOf(t.corner!)
      sorted.set(b, [...(sorted.get(b) ?? []), t])
    }
    for (const [b, tied] of sorted) {
      const on = by.get(b) ?? new THREE.Group()
      on.add(rags(tied, cut, roll))
      by.set(b, on)
    }
  }
  if (smock) {
    zone(200, 1, (x, y, z) => Math.abs(x) < 0.2 && y < 1.515 && (z < 0 ? y > 1.24 + 0.05 * Math.sin(x * 40) : y > 1.45), { long: [0.06, 0.16], wide: [0.008, 0.02], wild: 0.34 })
    zone(60, 1, (x, y, z) => Math.abs(x) < 0.2 && y < 1.26 && y > 1.03 && z < 0, { long: [0.05, 0.11], wide: [0.007, 0.016], wild: 0.4 })
    for (const s of [-1, 1]) {
      zone(105, 1, (x) => x * s > 0.17 && x * s < 0.41, { long: [0.05, 0.14], wide: [0.008, 0.018], fall: vec(s, -0.45, -0.1), wild: 0.34 })
      zone(20, 1, (x, y) => x * s > 0.41 && x * s < 0.58 && y > 1.43, { long: [0.04, 0.09], wide: [0.007, 0.014], fall: vec(s, -0.3, 0), wild: 0.4 })
    }
  }
  if (legs) for (const s of [-1, 1]) zone(34, 2, (x, y) => x * s > 0.13 && y > 0.5 && y < 0.88, { long: [0.05, 0.12], wide: [0.008, 0.017], wild: 0.3 })
  return [...by].map(([bone, made]) => ({ bone, made: fused(made) }))
}

/** The chest rig: a harness over the shoulders, three flapped pouches, a radio with its aerial, a compass and a strobe. */
function rig(body: Surface, k: number): Worn[] {
  const h = (y: number) => y * k
  const g = new THREE.Group()
  const ahead = (x: number, y: number) => body.reach(Math.abs(x), h(y), 1)
  for (const s of [-1, 1]) {
    const top = body.shoulder(0.1, h(1.53))
    const path = [
      vec(s * 0.07, h(1.2), ahead(0.07, 1.2) + 0.006),
      vec(s * 0.085, h(1.3), ahead(0.085, 1.3) + 0.005),
      vec(s * 0.1, h(1.39), ahead(0.1, 1.39) + 0.005),
      vec(s * 0.105, top - 0.012, body.reach(0.105, top - 0.02, 1) + 0.006),
      vec(s * 0.1, top + 0.01, -0.03),
      vec(s * 0.07, h(1.4), body.reach(0.07, h(1.4), -1) - 0.006),
      vec(s * 0.02, h(1.26), body.reach(0.02, h(1.26), -1) - 0.006),
      vec(-s * 0.08, h(1.14), body.reach(0.08, h(1.14), -1) - 0.006),
    ]
    add(g, strap(path, (p) => vec(0, Math.max(0, p.y - h(1.38)) * 2.5, p.z + 0.03).normalize(), 0.036, 0.006, false, 44), WEBBED)
  }
  // the panel they hang from, then the pouches, each a little turned to lie round the chest
  const line = steps(-0.135, 0.135, 10)
  for (const y of [1.235, 1.15]) add(g, strap(line.map((x) => vec(x, h(y), ahead(x, y) + 0.006)), (p) => vec(p.x * 2, 0, 0.3).normalize(), 0.03, 0.006, false, 20), WEBBED)
  for (const x of [-0.088, 0, 0.088]) {
    const z = ahead(x, 1.19) + 0.024
    const p = new THREE.Group()
    p.position.set(x, h(1.188), z)
    p.rotation.y = x * 4.2
    add(p, new RoundedBoxGeometry(0.074, 0.112, 0.036, 4, 0.01), POUCH)
    add(p, new RoundedBoxGeometry(0.078, 0.046, 0.042, 4, 0.01), FLAP, [0, 0.038, 0.001])
    add(p, new RoundedBoxGeometry(0.018, 0.062, 0.005, 2, 0.002), WEBBED, [0, 0.022, 0.0225])
    add(p, new RoundedBoxGeometry(0.024, 0.014, 0.007, 2, 0.002), DARK, [0, 0.008, 0.0245])
    g.add(p)
  }
  // the radio on the left strap, its coiled lead and a whip aerial; a compass on the right
  const radio = new THREE.Group()
  radio.position.set(0.104, h(1.338), ahead(0.104, 1.338) + 0.024)
  radio.rotation.set(-0.12, 0.35, 0)
  add(radio, new RoundedBoxGeometry(0.05, 0.09, 0.03, 3, 0.006), DARK)
  add(radio, new RoundedBoxGeometry(0.056, 0.03, 0.035, 3, 0.006), WEBBED, [0, -0.02, 0])
  add(radio, new RoundedBoxGeometry(0.03, 0.016, 0.003, 2, 0.001), plain('#79b9d6', 0.3, 0, 0.35), [0, 0.022, 0.0155])
  for (const x of [-0.014, 0.004]) add(radio, new THREE.CylinderGeometry(0.0052, 0.0058, 0.012, 12), plain('#14171a', 0.6), [x, 0.05, 0])
  add(radio, tube([[0.018, 0.045, 0], [0.019, 0.1, -0.002], [0.025, 0.17, -0.012]], 0.0032, 16, 6), plain('#14171a', 0.7))
  g.add(radio)
  const coil: P3[] = steps(0, 1, 60).map((t) => [0.095 - 0.03 * t + 0.0055 * Math.cos(t * 75), h(1.295) - 0.045 * t, ahead(0.09, 1.28) + 0.018 + 0.0055 * Math.sin(t * 75)] as const)
  add(g, tube(coil, 0.0016, 260, 5), plain('#14171a', 0.7))
  const dial = vec(-0.09, h(1.335), ahead(0.09, 1.335) + 0.014)
  add(g, new THREE.CylinderGeometry(0.02, 0.021, 0.01, 24).rotateX(Math.PI / 2), DARK, [dial.x, dial.y, dial.z])
  add(g, new THREE.CylinderGeometry(0.0158, 0.0158, 0.002, 24).rotateX(Math.PI / 2), plain('#dfe7ea', 0.3), [dial.x, dial.y, dial.z + 0.0052])
  add(g, new THREE.BoxGeometry(0.0025, 0.024, 0.001), plain('#b3392c', 0.5), [dial.x, dial.y, dial.z + 0.0066], [0, 0, 0.6])

  // the belt over the smock, two pouches behind each hip, and the smock's skirt under it
  const b = new THREE.Group()
  const at = h(1.0)
  const [wide, front, rear] = [body.wide(at) + 0.006, body.reach(0, at, 1) + 0.006, body.reach(0, at, -1) - 0.006]
  const ring = (y: number, grow: number, n: number, wave = 0, from = 0, to = Math.PI * 2) =>
    Array.from({ length: n }, (_, i) => {
      const a = from + ((to - from) * i) / (from === 0 ? n : n - 1)
      const [x, z] = [Math.sin(a), Math.cos(a)]
      const w = grow + wave * Math.sin(a * 11 + y * 9)
      return vec(Math.sign(x) * Math.abs(x) ** 0.86 * (wide + w), y, z > 0 ? z ** 0.86 * (front + w) : -(Math.abs(z) ** 0.86) * (w - rear))
    })
  add(b, strap(ring(at, 0, 22), (p) => vec(p.x / wide, 0, p.z / 0.13).normalize(), 0.042, 0.007, true, 60), WEBBED)
  add(b, new RoundedBoxGeometry(0.052, 0.038, 0.012, 3, 0.004), DARK, [0, at, front + 0.01])
  const skirt = steps(0, 1, 6).map((t) => ring(at - 0.005 - h(0.085) * t, 0.002 + 0.017 * t, 46, 0.006 * t, 0.62, Math.PI * 2 - 0.62))
  add(b, loft(skirt, false, false), camoCloth(40, 0.004))
  for (const s of [-1, 1]) {
    const p = new THREE.Group()
    p.position.set(s * (wide + 0.008), at - 0.045, -0.045)
    p.rotation.y = s * 1.75
    add(p, new RoundedBoxGeometry(0.085, 0.105, 0.045, 4, 0.012), POUCH)
    add(p, new RoundedBoxGeometry(0.089, 0.04, 0.05, 4, 0.012), FLAP, [0, 0.036, 0.001])
    add(p, new RoundedBoxGeometry(0.018, 0.055, 0.005, 2, 0.002), WEBBED, [0, 0.02, 0.026])
    b.add(p)
  }
  return [
    { bone: 'spine_03', made: fused(g) },
    { bone: 'pelvis', made: fused(b) },
  ]
}

/** A padded mitten's cuff over the end of the sleeve, drawn in with a strap. */
function cuff(hand: THREE.Vector3, elbow: THREE.Vector3): THREE.Group {
  const g = new THREE.Group()
  const d = hand.clone().sub(elbow).normalize()
  const u = vec(0, 1, 0).addScaledVector(d, -d.y).normalize()
  const w = vec().crossVectors(d, u)
  const ring = (t: number, grow = 0) => {
    const p = hand.clone().addScaledVector(d, 0.05 - 0.135 * t)
    const r = 0.033 + 0.02 * t + 0.003 * Math.sin(t * 16) + grow
    return Array.from({ length: 22 }, (_, j) => {
      const q = (j / 22) * Math.PI * 2
      return p.clone().addScaledVector(u, Math.cos(q) * r * 0.92).addScaledVector(w, Math.sin(q) * r)
    })
  }
  add(g, loft([...steps(0, 1, 12).map((t) => ring(t)), ring(0.97, -0.005)], false), painted(K.glove, 0.88, 'h = 0.0022 * nn(q * 55.0) + 0.0005 * nn(q * 260.0); c *= 0.85 + 0.3 * nn(q * 24.0);'))
  add(g, strap(ring(0.36, 0.001), (p) => p.clone().sub(hand.clone().addScaledVector(d, 0.05 - 0.135 * 0.36)).normalize(), 0.018, 0.003, true, 32), plain(K.web, 0.85))
  return fused(g)
}

/** What the smock and the trousers have besides their cloth, for `body` standing in its rest pose. */
export function wearHoarfrost(look: Look, skinned: THREE.SkinnedMesh, bone: Bones): Worn[] {
  const [smock, legs] = [look.jersey.pattern === 'snowcamo', look.pants.pattern === 'snowcamo']
  if (!smock && !legs) return []
  const body = new Surface(skinned, skinned.matrixWorld)
  const k = where(bone('spine_03')).y / CHEST_AT
  const out: Worn[] = tiedOn(skinned, smock, legs)
  if (smock) out.push({ bone: 'neck_01', made: cowl(body, k) }, ...rig(body, k))
  for (const s of ['l', 'r'] as const) {
    if (smock) out.push({ bone: `lowerarm_${s}`, made: cuff(where(bone(`hand_${s}`)), where(bone(`lowerarm_${s}`))) })
    if (!legs) continue
    const [ankle, ball] = [where(bone(`foot_${s}`)), where(bone(`ball_${s}`))]
    const sx = Math.sign(ankle.x) || 1
    // made for the male's foot, 0.12 m from the ankle to the ball
    const size = Math.hypot(ball.x - ankle.x, ball.z - ankle.z) / 0.12
    const calf = body.leg(sx, 0.33 * size)
    const yaw = Math.atan2(ball.x - ankle.x, ball.z - ankle.z) * 0.8
    const { foot, shaft } = buildSnowBoot(sx, vec((calf.x - ankle.x) / size, 0, (calf.z - ankle.z) / size))
    for (const [part, turn, on] of [[foot, yaw, `foot_${s}`], [shaft, yaw * 0.5, `calf_${s}`]] as const) {
      part.position.set(ankle.x, 0, ankle.z)
      part.rotation.y = turn
      part.scale.setScalar(size)
      out.push({ bone: on, made: part })
    }
  }
  return out
}

/** The rifle slung across the back, muzzle over the left shoulder, on a sling round the chest. */
export function wearRifle(body: Surface, chest: number): Worn[] {
  const k = chest / CHEST_AT
  const h = (y: number) => y * k
  const rifle = buildRifle()
  rifle.position.set(0.0, h(1.24), body.reach(0, h(1.3), -1) - 0.062)
  rifle.rotation.set(0.0, 0, -0.62)
  const g = new THREE.Group()
  const ahead = (x: number, y: number) => vec(x, h(y), body.reach(Math.abs(x), h(y), 1) + 0.016)
  const top = body.shoulder(0.12, h(1.53))
  const path = [vec(0.2, h(1.5), rifle.position.z + 0.02), vec(0.13, top + 0.012, -0.02), vec(0.11, top - 0.02, body.reach(0.11, top - 0.03, 1) + 0.014), ahead(0.05, 1.36), ahead(-0.04, 1.27), ahead(-0.1, 1.2), vec(-body.wide(h(1.12)) - 0.006, h(1.11), 0.0), vec(-0.13, h(1.06), rifle.position.z + 0.02)]
  add(g, strap(path, (p) => vec(p.x * 0.8, Math.max(0, p.y - h(1.4)) * 3, p.z + 0.02).normalize(), 0.032, 0.004, false, 44), plain(K.slate, 0.88))
  return [
    { bone: 'spine_03', made: rifle },
    { bone: 'spine_03', made: fused(g) },
  ]
}
