import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { LAVAWALKER as L, type Look } from '@core/wardrobe'
import type { Worn } from '../mountaineer'
import { add, fused, loft, oval, steps, strap, tubeAlong, vec, type P3 } from '../mountaineer/stuff'
import { Surface } from '../mountaineer/surface'
import { buildCrustBoot } from './boots'
import { block, HOT, plain, QUILT, rock, slab } from './crust'

// The Lavawalker in 3D, earned on Cindermaw Island: each part worn alone too. The suit's crust and cloth are painted on
// the kit (cloth.ts, through kit-paint.ts); the blocks, belt and boots that stand off it are built here on the body as
// it stands, a piece for each bone it moves with. The hood (hood.ts) goes on with the helmets, the canister
// (canister.ts) with the other things worn on the back. How brightly it all glows goes by the ride (`Glow`).

export { wearCanister } from './canister'
export { Glow } from './crust'
export { buildHood } from './hood'

type Bones = (name: string) => THREE.Object3D
const where = (o: THREE.Object3D) => o.getWorldPosition(vec())
const p3 = (v: THREE.Vector3): P3 => [v.x, v.y, v.z]

/** Along a limb from `a` to `b`: the way, what's up from it, and how to turn a block to lie on it. */
function limb(a: THREE.Vector3, b: THREE.Vector3) {
  const d = b.clone().sub(a).normalize()
  const u = vec(0, 1, 0).addScaledVector(d, -d.y).normalize()
  const w = vec().crossVectors(d, u)
  return { d, u, w, turn: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, u, w)) }
}

/** The collar of blocks and quilting, and the chest plates; heights are the male body's, moved by `h`. */
function chest(body: Surface, h: (y: number) => number): THREE.Group {
  const g = new THREE.Group()
  const neck = (body.reach(0, h(1.53), 1) + body.reach(0, h(1.53), -1)) / 2
  add(g, loft([1.44, 1.47, 1.5, 1.525].map((y, i) => oval(h(y), 0.112 - 0.01 * i, 0.118 - 0.01 * i, { z: neck - 0.004, square: 2.1, n: 40, tilt: 0.1 })), false), QUILT)
  for (let i = 0; i < 9; i++) {
    const a = (i - 4) * 0.62
    add(g, rock(0.04, 0.03, 0.022, 80 + i, 12), block(80 + i), [Math.sin(a) * 0.112, h(1.492) - 0.012 * Math.cos(a), neck + Math.cos(a) * 0.112], [-0.35 * Math.cos(a), a, 0])
  }
  for (const s of [1, -1]) add(g, rock(0.078, 0.062, 0.017, 92 + s, 17), block(92 + s), [s * 0.068, h(1.375), body.reach(0.068, h(1.375), 1) + 0.012], [0, s * 0.28, s * 0.1])
  return fused(g)
}

function belt(body: Surface, at: number): THREE.Group {
  const g = new THREE.Group()
  const [wide, ahead, back] = [body.wide(at) + 0.018, body.reach(0, at, 1) + 0.018, body.reach(0, at, -1) - 0.018]
  const e = (q: number) => Math.sign(q) * Math.abs(q) ** 0.86
  const round = Array.from({ length: 20 }, (_, i) => {
    const a = (i / 20) * Math.PI * 2
    const z = Math.cos(a)
    return vec(e(Math.sin(a)) * wide, at + 0.006 * (1 - z), z > 0 ? e(z) * ahead : -e(z) * back)
  })
  add(g, strap(round, (p) => vec(p.x / wide, 0, p.z / 0.13).normalize(), 0.04, 0.008, true, 60), plain(L.strap, 0.75))
  add(g, new THREE.CylinderGeometry(0.03, 0.032, 0.014, 8), plain(L.brass, 0.32, 0.7), [0, at, ahead + 0.012], [Math.PI / 2, 0, 0])
  add(g, new THREE.CylinderGeometry(0.018, 0.018, 0.006, 20), HOT, [0, at, ahead + 0.02], [Math.PI / 2, 0, 0])
  for (const s of [1, -1]) {
    add(g, new RoundedBoxGeometry(0.034, 0.072, 0.064, 2, 0.01), QUILT, [s * (wide + 0.016), at - 0.028, 0.012])
    add(g, new RoundedBoxGeometry(0.038, 0.024, 0.068, 2, 0.008), plain('#3a2415', 0.7), [s * (wide + 0.017), at + 0.004, 0.012])
  }
  return fused(g)
}

/** Three slabs stepping down from the shoulder, their undersides still hot. */
function shoulder(sh: THREE.Vector3, el: THREE.Vector3, sx: number): THREE.Group {
  const g = new THREE.Group()
  const f = limb(sh, el)
  for (const [t, r, x, y, z, i] of [[-0.005, 0.072, 0.066, 0.03, 0.078, 1], [0.06, 0.062, 0.052, 0.026, 0.07, 2], [0.118, 0.054, 0.044, 0.022, 0.058, 3]] as const) {
    const seed = 100 + i * 3 + sx
    const m = add(g, rock(x, y, z, seed, 14), slab(seed, y * 0.72), p3(sh.clone().addScaledVector(f.d, t).addScaledVector(f.u, r)))
    m.quaternion.copy(f.turn)
    m.rotateZ(-0.2)
  }
  return fused(g)
}

/** Blocks down the forearm, and a quilted cuff with a hot edge over the glove. */
function forearm(el: THREE.Vector3, ha: THREE.Vector3, sx: number): THREE.Group {
  const g = new THREE.Group()
  const f = limb(el, ha)
  const long = el.distanceTo(ha)
  for (let i = 0; i < 4; i++) {
    const seed = 130 + i * 3 + sx
    const m = add(g, rock(0.04, 0.017, 0.04 - 0.004 * i, seed, 12), block(seed), p3(el.clone().addScaledVector(f.d, long * (0.22 + 0.2 * i)).addScaledVector(f.u, 0.054 - 0.0065 * i)))
    m.quaternion.copy(f.turn)
    m.rotateZ(-0.14)
  }
  const cuff = steps(0, 1, 6).map((t) => {
    const [at, r] = [ha.clone().addScaledVector(f.d, 0.04 - 0.085 * t), 0.033 + 0.013 * t]
    return Array.from({ length: 24 }, (_, j) => {
      const a = (j / 24) * Math.PI * 2
      return at.clone().addScaledVector(f.u, Math.cos(a) * r * 0.9).addScaledVector(f.w, Math.sin(a) * r)
    })
  })
  add(g, loft(cuff, false), QUILT)
  add(g, tubeAlong(cuff.at(-1)!.map((p) => p.clone()), 0.0035, 32, 5, true), HOT)
  return fused(g)
}

/** What the suit's top and legs have besides their paint, for the body standing in its rest pose. */
export function wearLavawalker(look: Look, skinned: THREE.SkinnedMesh, bone: Bones): Worn[] {
  const [top, legs] = [look.jersey.pattern === 'crust', look.pants.pattern === 'crust']
  if (!top && !legs) return []
  const body = new Surface(skinned, skinned.matrixWorld)
  const k = where(bone('spine_03')).y / CHEST_AT
  const out: Worn[] = []
  if (top) out.push({ bone: 'spine_03', made: chest(body, (y) => y * k) })
  if (legs) out.push({ bone: 'pelvis', made: belt(body, 1.035 * k) })
  for (const s of ['l', 'r'] as const) {
    if (top) {
      const [sh, el, ha] = [where(bone(`upperarm_${s}`)), where(bone(`lowerarm_${s}`)), where(bone(`hand_${s}`))]
      const sx = Math.sign(sh.x) || 1
      out.push({ bone: `upperarm_${s}`, made: shoulder(sh, el, sx) }, { bone: `lowerarm_${s}`, made: forearm(el, ha, sx) })
    }
    if (!legs) continue
    const [knee, ankle, ball] = [where(bone(`calf_${s}`)), where(bone(`foot_${s}`)), where(bone(`ball_${s}`))]
    const sx = Math.sign(ankle.x) || 1
    // made for the male's foot, 0.12 m from the ankle to the ball
    const size = Math.hypot(ball.x - ankle.x, ball.z - ankle.z) / 0.12
    const calf = body.leg(sx, 0.32 * size)
    const yaw = Math.atan2(ball.x - ankle.x, ball.z - ankle.z) * 0.8
    const { foot, shaft } = buildCrustBoot(sx, vec((calf.x - ankle.x) / size, 0, (calf.z - ankle.z) / size))
    for (const [part, turn, on] of [[foot, yaw, `foot_${s}`], [shaft, yaw * 0.5, `calf_${s}`]] as const) {
      part.position.set(ankle.x, 0, ankle.z)
      part.rotation.y = turn
      part.scale.setScalar(size)
      out.push({ bone: on, made: part })
    }
    const cap = new THREE.Group()
    add(cap, rock(0.056, 0.056, 0.03, 150 + sx), block(150 + sx), [knee.x, knee.y + 0.004, body.reach(knee.x, knee.y, 1) + 0.012])
    out.push({ bone: `calf_${s}`, made: fused(cap) })
    const plate = new THREE.Group()
    const y = 0.745 * k
    add(plate, rock(0.064, 0.105, 0.02, 163 + sx, 18), block(163 + sx), [knee.x + sx * 0.008, y, body.reach(knee.x, y, 1) + 0.01], [-0.06, sx * 0.12, 0])
    out.push({ bone: `thigh_${s}`, made: fused(plate) })
  }
  return out
}
/** The chest bone's height on the male body, m. */
const CHEST_AT = 1.3109
