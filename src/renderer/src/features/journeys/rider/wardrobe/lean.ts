import * as THREE from 'three'

// A cyclist's build. The bodies the riders are made from are heroes out of a game pack, broad in the shoulder and thick
// in the arm, and modelled in flat facets a jersey shouldn't show. This takes one as modelled and gives it back
// slimmer, each part thinner about its own bone, and smoothed; and a second skin over the torso with the muscles
// ironed out of it, for a jersey to hang from (tailor.ts). Worked out once for each body and kept.

export interface LeanBody {
  /** How many corners there are, one for each place on the body (the model's own are doubled along its seams). */
  count: number
  /** The model's place for each, the slimmer body's and its normals, and the jersey's and its normals: x, y, z each. */
  rest: Float32Array
  skin: Float32Array
  skinNormal: Float32Array
  drape: Float32Array
  drapeNormal: Float32Array
  /** Four bones and their weights each. */
  bones: Uint16Array
  weights: Float32Array
  /** The bone that moves each most. */
  main: Uint16Array
  triangles: Uint32Array
}

/** How thick each part is left, about its own bone. `z` is front to back where it differs. */
const BUILD = {
  upperarm: 0.74,
  lowerarm: 0.82,
  clavicle: 0.8,
  thigh: 0.93,
  calf: 0.93,
  spine_01: 0.95,
  spine_02: 0.9,
  spine_03: 0.87,
  neck_01: 0.86,
} as const
const TORSO_DEPTH = 0.93
/** A body that's slim already gives up this much of the change. */
const SLIM_ALREADY = 0.45

const kept = new WeakMap<THREE.BufferGeometry, LeanBody>()

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** One corner for each place: `of[i]` is the first corner standing where `i` does. */
function weld(p: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): { of: Uint32Array; first: number[] } {
  const seen = new Map<string, number>()
  const of = new Uint32Array(p.count)
  const first: number[] = []
  for (let i = 0; i < p.count; i++) {
    const key = `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`
    let at = seen.get(key)
    if (at === undefined) {
      seen.set(key, (at = first.length))
      first.push(i)
    }
    of[i] = at
  }
  return { of, first }
}

/** Each corner moved a share (`by`) of the way to the middle of its neighbours, `times` over. */
function iron(p: Float32Array, next: readonly number[][], times: number, by: Float32Array): Float32Array {
  let from = p.slice()
  for (let t = 0; t < times; t++) {
    const to = from.slice()
    for (let i = 0; i < next.length; i++) {
      const n = next[i]!
      if (!by[i] || !n.length) continue
      for (let k = 0; k < 3; k++) {
        let sum = 0
        for (const j of n) sum += from[j * 3 + k]!
        to[i * 3 + k] = from[i * 3 + k]! + (sum / n.length - from[i * 3 + k]!) * by[i]!
      }
    }
    from = to
  }
  return from
}

function normalsOf(p: Float32Array, tri: Uint32Array): Float32Array {
  const out = new Float32Array(p.length)
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  for (let t = 0; t < tri.length; t += 3) {
    a.fromArray(p, tri[t]! * 3)
    b.fromArray(p, tri[t + 1]! * 3).sub(a)
    c.fromArray(p, tri[t + 2]! * 3).sub(a)
    b.cross(c)
    for (let k = 0; k < 3; k++) {
      const i = tri[t + k]! * 3
      out[i]! += b.x
      out[i + 1]! += b.y
      out[i + 2]! += b.z
    }
  }
  for (let i = 0; i < out.length; i += 3) a.fromArray(out, i).normalize().toArray(out, i)
  return out
}

/** The body in `mesh`, standing as modelled (`joint` gives a bone's place there), made lean. */
export function leanBody(mesh: THREE.SkinnedMesh, joint: (bone: string) => THREE.Vector3, slim = false): LeanBody {
  const g = mesh.geometry
  const had = kept.get(g)
  if (had) return had
  const names = mesh.skeleton.bones.map((b) => b.name)
  const P = g.getAttribute('position')
  const SI = g.getAttribute('skinIndex')
  const SW = g.getAttribute('skinWeight')
  const { of, first } = weld(P)
  const count = first.length
  const rest = new Float32Array(count * 3)
  const bones = new Uint16Array(count * 4)
  const weights = new Float32Array(count * 4)
  const main = new Uint16Array(count)
  first.forEach((from, i) => {
    for (let k = 0; k < 3; k++) rest[i * 3 + k] = P.getComponent(from, k)
    let best = 0
    for (let k = 0; k < 4; k++) {
      bones[i * 4 + k] = SI.getComponent(from, k)
      weights[i * 4 + k] = SW.getComponent(from, k)
      if (weights[i * 4 + k]! > weights[i * 4 + best]!) best = k
    }
    main[i] = bones[i * 4 + best]!
  })
  const index = g.getIndex()!
  const tri: number[] = []
  for (let t = 0; t < index.count; t += 3) {
    const [a, b, c] = [of[index.getX(t)]!, of[index.getX(t + 1)]!, of[index.getX(t + 2)]!]
    if (a !== b && b !== c && c !== a) tri.push(a, b, c)
  }
  const triangles = Uint32Array.from(tri)

  // ---- slimmer, each part about its own bone ----
  const parts = new Map<number, { a: THREE.Vector3; axis: THREE.Vector3; k: number; z: number }>()
  const part = (bone: string, a: string, b: string, k0: number, z0 = k0) => {
    const from = joint(a)
    const ease = (k: number) => (slim ? 1 - (1 - k) * SLIM_ALREADY : k)
    parts.set(names.indexOf(bone), { a: from, axis: joint(b).sub(from).normalize(), k: ease(k0), z: ease(z0) })
  }
  for (const s of ['l', 'r']) {
    part(`upperarm_${s}`, `upperarm_${s}`, `lowerarm_${s}`, BUILD.upperarm)
    part(`lowerarm_${s}`, `lowerarm_${s}`, `hand_${s}`, BUILD.lowerarm)
    part(`clavicle_${s}`, `clavicle_${s}`, `upperarm_${s}`, BUILD.clavicle)
    part(`thigh_${s}`, `thigh_${s}`, `calf_${s}`, BUILD.thigh)
    part(`calf_${s}`, `calf_${s}`, `foot_${s}`, BUILD.calf)
  }
  for (const s of ['spine_01', 'spine_02', 'spine_03'] as const) part(s, 'pelvis', 'neck_01', BUILD[s], TORSO_DEPTH)
  part('neck_01', 'neck_01', 'Head', BUILD.neck_01)
  const slimmed = new Float32Array(count * 3)
  const [v, foot, off, sum] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  for (let i = 0; i < count; i++) {
    v.fromArray(rest, i * 3)
    sum.set(0, 0, 0)
    let total = 0
    for (let k = 0; k < 4; k++) {
      const w = weights[i * 4 + k]!
      if (!w) continue
      total += w
      const s = parts.get(bones[i * 4 + k]!)
      if (!s) {
        sum.addScaledVector(v, w)
        continue
      }
      foot.copy(s.a).addScaledVector(s.axis, off.copy(v).sub(s.a).dot(s.axis))
      off.copy(v).sub(foot)
      off.set(off.x * s.k, off.y * s.k, off.z * s.z)
      sum.addScaledVector(foot.add(off), w)
    }
    sum.divideScalar(total || 1).toArray(slimmed, i * 3)
  }

  // ---- smoothed, the face and hands left as they are; then the jersey's own shape over the torso ----
  const near: Set<number>[] = Array.from({ length: count }, () => new Set())
  for (let t = 0; t < triangles.length; t += 3) {
    const [a, b, c] = [triangles[t]!, triangles[t + 1]!, triangles[t + 2]!]
    near[a]!.add(b).add(c)
    near[b]!.add(a).add(c)
    near[c]!.add(a).add(b)
  }
  const next = near.map((s) => [...s])
  const share = (i: number, of: RegExp) => {
    let s = 0
    for (let k = 0; k < 4; k++) if (of.test(names[bones[i * 4 + k]!]!)) s += weights[i * 4 + k]!
    return s
  }
  const by = (f: (i: number) => number) => Float32Array.from({ length: count }, (_, i) => f(i))
  const skin = iron(slimmed, next, 5, by((i) => (share(i, /arm|clavicle|thigh|calf|spine|pelvis/) > 0.5 ? 0.45 : 0)))
  const skinNormal = normalsOf(skin, triangles)
  const drape = iron(skin, next, 26, by((i) => (share(i, /spine|clavicle|pelvis/) > 0.4 ? 0.55 : share(i, /upperarm/) > 0.4 ? 0.3 : 0)))
  // below the waist it's the body's own shape again
  const waist = joint('spine_01').y
  for (let i = 0; i < count; i++) {
    const k = smoothstep(waist - 0.02, waist + 0.07, skin[i * 3 + 1]!)
    for (let a = 0; a < 3; a++) drape[i * 3 + a] = skin[i * 3 + a]! + (drape[i * 3 + a]! - skin[i * 3 + a]!) * k
  }
  const out: LeanBody = { count, rest, skin, skinNormal, drape, drapeNormal: normalsOf(drape, triangles), bones, weights, main, triangles }
  kept.set(g, out)
  return out
}
