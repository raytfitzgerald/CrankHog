// Pets asleep on the rug, for the couch after a ride (features/ride/clarity/): each one curled up its own way, from the
// bones, wings and lamps it already has. A pet with nothing here lies down as it is, so a new one is never missing; give
// it a pose of its own all the same.
import * as THREE from 'three'
import type { Pet } from './pet'
import { v3, type P3 } from './math'

/** One body of a pet's, still and with every bone at rest: the pet itself, or a duckling. */
class Sleeper {
  private readonly bones = new Map<string, THREE.Bone>()
  /** What holds the bones; for one with none, the whole of it. */
  readonly top: THREE.Object3D

  constructor(top: THREE.Object3D) {
    this.top = top
    top.traverse((o) => {
      if ((o as THREE.Bone).isBone) this.bones.set(o.name, o as THREE.Bone)
    })
    for (const b of this.bones.values()) b.rotation.set(0, 0, 0)
    this.b('root')?.position.setY(0)
    if (this.bones.size) top.rotation.set(0, 0, 0)
  }
  b(name: string): THREE.Bone | undefined {
    return this.bones.get(name)
  }
  turn(name: string, x: number, y = 0, z = 0): this {
    this.b(name)?.rotation.set(x, y, z)
    return this
  }
  /** Both sides alike: `l` and `r` after the name, the right one mirrored. */
  both(name: string, x: number, y = 0, z = 0): this {
    return this.turn(`${name}l`, x, y, z).turn(`${name}r`, x, -y, -z)
  }
  /** A folded wing takes up less room than an open one. */
  size(name: string, k: number): this {
    for (const side of ['l', 'r']) this.b(name + side)?.scale.setScalar(k)
    return this
  }
  /** Out of the way inside the body: a sitting bird's legs. */
  tuck(...names: string[]): this {
    for (const n of names) this.b(n)?.scale.setScalar(0.001)
    return this
  }
  private facing(o: THREE.Object3D): THREE.Quaternion {
    const q = new THREE.Quaternion()
    for (let p: THREE.Object3D | null = o; p; p = p === this.top ? null : p.parent) q.premultiply(p.quaternion)
    return q
  }
  /** Bends a chain of bones so each points the way given, in the body's own frame, with no more twist than that takes. */
  lay(names: string[], ways: P3[]): this {
    ways.forEach((way, i) => {
      const [bone, next] = [this.b(names[i]!), this.b(names[i + 1]!)]
      if (!bone?.parent || !next) return
      const to = v3(way).normalize().applyQuaternion(this.facing(bone.parent).invert())
      bone.quaternion.setFromUnitVectors(next.position.clone().normalize(), to)
    })
    return this
  }
  /** Turns a bone (a head) to look `way`, `up` its upper side. */
  look(name: string, way: P3, up: P3 = [0, 1, 0]): this {
    const bone = this.b(name)
    if (!bone?.parent) return this
    const z = v3(way).normalize()
    const x = v3(up).cross(z).normalize()
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z))
    bone.quaternion.copy(this.facing(bone.parent).invert().multiply(q))
    return this
  }
}

/** Level, `deg` round from straight ahead (+z) toward its left (+x), and up a little by `rise`. */
const way = (deg: number, rise = 0): P3 => [Math.sin((deg * Math.PI) / 180), rise, Math.cos((deg * Math.PI) / 180)]

interface Curl {
  pose: (s: Sleeper) => void
  /** Which way it lies on the rug, radians round from facing the room. */
  turn: number
  /** The hide its eyelids are cut from. */
  lid?: string
  /** Theirs, where the others that come with it wear another colour. */
  lids?: string
  /** The others that come with it: where each lies about it (m, before any turn) and which way. */
  others?: { x: number; z: number; turn: number }[]
  /** One that's switched off rather than asleep. */
  machine?: boolean
}

/** On its side of the ring: its left, where the head and tail come round to, faces the room. */
const SIDE = -Math.PI / 2

const named = (o: THREE.Object3D, name: string, fn: (o: THREE.Object3D) => void): void => o.traverse((q) => void (q.name === name && fn(q)))

/** A bird sitting, legs under it, its bill turned back over its shoulder. */
const roost = (long: boolean) => (s: Sleeper) => {
  s.tuck('lal', 'lar').turn('body', -0.05).turn('tail', 0.1)
  if (long) s.lay(['n0', 'n1', 'n2', 'head'], [way(40, 0.75), way(100, 0.8), way(165, -0.12)]).look('head', way(168, -0.32))
  else s.lay(['n0', 'n1', 'head'], [way(60, 0.9), way(130, 0.5)]).look('head', way(150, -0.3))
}

/** A dragon in a ring, chin by its tail, wings shut along its back. */
const dragon =
  (neck: number, tail: number) =>
  (s: Sleeper): void => {
    s.lay(['n0', 'n1', 'n2', 'head'], [way(neck * 0.45, 0.1), way(neck * 0.85, -0.25), way(neck * 1.15, -0.4)]).look('head', way(neck * 1.3, -0.06))
    s.turn('jaw', 0)
    s.lay(
      ['t0', 't1', 't2', 't3', 't4', 't5', 't6'],
      [1, 2, 3, 4, 5, 6].map((i) => way(180 - tail * i, i < 3 ? -0.18 : 0)),
    ).turn('t6', 0, (-tail * Math.PI) / 180)
    s.both('w0', 0.1, 1.3, -0.3).both('w1', 0, 0.12, -0.1).both('w2', 0, 0.3).size('w0', 0.68)
    s.both('fa', -1.15, 0.25).both('fb', -0.35).both('fc', 1.4)
    s.both('ba', -1.0, 0.35).both('bb', 1.9).both('bc', -0.9)
  }

/** A big fish curled on its belly, nose to tail. */
const whaleWays = (deg: number): P3[] => [1, 2, 3, 4].map((i) => way(180 - deg * i))

const CURLS: Record<string, Curl> = {
  'pet.dog': {
    turn: SIDE,
    lid: '#8a4a24',
    pose: (s) => {
      s.lay(['hip', 'mid', 'chest', 'neck', 'head'], [way(-30), way(45), way(100, -0.35), way(140, -0.5)]).look('head', way(172, -0.1))
      s.lay(['t0', 't1', 't2'], [way(100, -0.75), way(40, -0.45)]).turn('t2', 0.2, -0.7)
      s.both('e0', 0.1, 0, -0.25)
      s.both('fa', 1.25).both('fb', -2.5).both('fc', 1.3)
      s.both('ba', -1.3).both('bb', 2.5).both('bc', -1.2)
    },
  },
  'pet.pigeon': { turn: SIDE + 0.5, lid: '#5d6672', pose: roost(false) },
  'pet.goose': { turn: SIDE + 0.4, lid: '#e9e6dc', pose: roost(true) },
  'pet.geese': {
    turn: SIDE + 0.4,
    lid: '#e9e6dc',
    pose: roost(true),
    others: [
      { x: -0.3, z: 0.12, turn: 0.5 },
      { x: -0.22, z: -0.42, turn: -0.5 },
    ],
  },
  'pet.ducks': {
    turn: SIDE + 0.4,
    lid: '#80613f',
    lids: '#e3b81d',
    pose: (s) => {
      if (s.b('n0')) return roost(false)(s)
      s.tuck('fl', 'fr').turn('head', 0.35, 0.5)
    },
    others: [
      { x: 0.2, z: 0.12, turn: 0.3 },
      { x: 0.22, z: 0, turn: -0.4 },
      { x: 0.2, z: -0.12, turn: 0.6 },
      { x: 0.31, z: 0.07, turn: -1 },
    ],
  },
  'pet.crab': {
    turn: 0.35,
    lid: '#b5371f',
    pose: (s) => {
      for (const i of [0, 1, 2, 3]) {
        s.turn(`al${i}`, 0, 0, 0.5).turn(`ar${i}`, 0, 0, -0.5)
        s.turn(`bl${i}`, 0, 0, -1.5).turn(`br${i}`, 0, 0, 1.5)
        s.turn(`cl${i}`, 0, 0, -0.9).turn(`cr${i}`, 0, 0, 0.9)
      }
      s.both('ca', 0.3, -0.35).both('cb', 0.9, -1.3).both('cc', 0.8, 0).both('cd', 0)
      s.both('ey', 1.1)
    },
  },
  'pet.hatchling': { turn: SIDE, lid: '#2f8a45', pose: dragon(105, 26) },
  'pet.drake': { turn: SIDE, lid: '#1f6b3a', pose: dragon(120, 29) },
  'pet.dragon': { turn: SIDE, lid: '#185a30', pose: dragon(125, 30) },
  'pet.elder': { turn: SIDE, lid: '#a87a22', pose: dragon(125, 30) },
  'pet.phoenix': {
    turn: SIDE,
    lid: '#c8401a',
    pose: (s) => {
      s.lay(['n0', 'n1', 'head'], [way(60, 0.5), way(120, 0.2)]).look('head', way(140, -0.25))
      s.lay(
        ['t0', 't1', 't2', 't3', 't4', 't5'],
        [1, 2, 3, 4, 5].map((i) => way(180 - 28 * i, i < 2 ? -0.25 : 0)),
      ).turn('t5', 0, -0.5)
      s.both('w0', 0.1, 1.3, -0.25).both('w1', 0, 0.2).both('w2', 0, 0.2).size('w0', 0.75)
    },
  },
  'pet.shark': {
    turn: SIDE,
    lid: '#5f7f9c',
    pose: (s) => {
      s.lay(['s2', 's1', 's0'], [way(28), way(58)]).turn('s0', 0, 0.45)
      s.lay(['s3', 's4', 's5', 's6'], whaleWays(32)).turn('s6', 0, -0.4, 1.35)
      s.turn('jaw', 0)
      // its legs folded beside it, and the tail laid flat
      s.lay(['th_l', 'sh_l', 'ft_l'], [way(70, 0.3), way(150, -0.05)]).look('ft_l', way(80))
      s.lay(['th_r', 'sh_r', 'ft_r'], [way(-70, 0.3), way(-150, -0.05)]).look('ft_r', way(-80))
      s.lay(['th_b', 'sh_b', 'ft_b'], [way(140, 0.35), way(110, 0.1)]).look('ft_b', way(100, 0.3))
    },
  },
  'pet.orca': {
    turn: SIDE,
    lid: '#0b0e14',
    pose: (s) => {
      s.lay(['s2', 's1', 's0'], [way(24), way(50)]).turn('s0', 0, 0.4)
      s.lay(['s3', 's4', 's5', 's6'], whaleWays(32)).turn('s6', 0, -0.5)
      s.turn('jaw', 0).both('p_', 0, 0, 0.35)
    },
  },
  'pet.croc': {
    turn: SIDE,
    lid: '#3f7f34',
    pose: (s) => {
      s.turn('jaw', -0.02).turn('head', 0.08, 0.5)
      s.lay(['t0', 't1', 't2'], [way(140), way(90)]).turn('t2', 0, -0.8)
      // wings up, as a carrier's planes are put away
      s.turn('wl', 0, 0, 1.9).turn('wr', 0, 0, -1.9)
    },
  },
  'pet.sandworm': {
    turn: 0,
    pose: (s) => {
      // no curl but a coil, chin on the front of it
      const whole = COIL.getLength()
      const forward = new THREE.Vector3(0, 0, 1)
      for (let i = 0, b = s.b('b0'); b; b = s.b(`b${++i}`)) {
        const u = Math.min(1, (i * LINK) / whole)
        COIL.getPointAt(u, b.position)
        b.quaternion.setFromUnitVectors(forward, COIL.getTangentAt(u).negate())
      }
      for (let i = 0; i < 7; i++) s.turn(`p${i}`, 0)
    },
  },
  'pet.ghost': {
    turn: 0.25,
    pose: (s) => {
      const g = s.top.children[0]!
      g.position.set(0, 0, 0)
      g.rotation.set(0.04, 0, 0.1)
      g.scale.set(1.3, 0.5, 1.25)
      named(g, 'ghost-eye', (e) => {
        e.scale.y = 0.007
        e.scale.x = 0.032
        e.position.y -= 0.012
      })
      named(g, 'ghost-mouth', (m) => m.scale.set(0.011, 0.012, 0.01))
      named(g, 'ghost-spark', (h) => void (h.visible = false))
      named(g, 'ghost-arm-l', (a) => void (a.rotation.z = -0.3))
      named(g, 'ghost-arm-r', (a) => void (a.rotation.z = 0.3))
    },
  },
  'pet.drone': {
    turn: 0.5,
    machine: true,
    pose: (s) => {
      s.top.children[0]!.position.set(0, 0, 0)
      s.top.children[0]!.rotation.set(0, 0, 0)
      named(s.top, 'gimbal', (g) => void (g.rotation.x = 0.75))
    },
  },
  'pet.ufo': {
    turn: 0.3,
    machine: true,
    pose: (s) => {
      s.top.children[0]!.position.set(0, 0, 0)
      s.top.children[0]!.rotation.set(0.12, 0, -0.17)
    },
  },
}

/** The sandworm's coil, from its head, laid over the front of it, back across the middle and once round to its tail. */
const COIL = new THREE.CatmullRomCurve3(
  (
    [
      [0.1, 0.43, 0.62],
      [0.07, 0.47, 0.4],
      [0, 0.42, 0.12],
      [-0.16, 0.29, -0.2],
      [-0.4, 0.17, -0.27],
      [-0.52, 0.15, 0.06],
      [-0.33, 0.15, 0.4],
      [0.08, 0.15, 0.5],
      [0.44, 0.15, 0.3],
      [0.5, 0.15, -0.08],
      [0.3, 0.14, -0.4],
      [0.02, 0.12, -0.5],
      [-0.3, 0.1, -0.58],
    ] as P3[]
  ).map(v3),
)
/** From one of its bones to the next, m. */
const LINK = 3.1 / 25

/** Shuts every eye with a lid cut from its hide, and the line where it meets. */
function shutEyes(pet: THREE.Object3D, lid: string): void {
  const skin = new THREE.MeshStandardMaterial({ color: lid, roughness: 0.7 })
  const line = new THREE.MeshStandardMaterial({ color: '#0d0f14', roughness: 0.8 })
  named(pet, 'eye', (eye) => {
    const { r, dir } = eye.userData as { r: number; dir: P3 }
    for (const c of eye.children) c.visible = false
    const shut = new THREE.Group()
    shut.add(new THREE.Mesh(new THREE.SphereGeometry(r * 1.03, 20, 14), skin))
    // sagging a little at the middle, as a sleeping eye does
    const lash = new THREE.Mesh(new THREE.TorusGeometry(r * 1.03, r * 0.11, 6, 24, 2.1), line)
    lash.rotation.set(Math.PI / 2 + 0.35, 0, Math.PI / 2 - 1.05)
    shut.add(lash)
    const z = v3(dir).normalize()
    const x = new THREE.Vector3(0, 1, 0).cross(z).normalize()
    shut.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z))
    eye.add(shut)
  })
}

/** Puts out what a pet only has in the air or on the road: sparks, smoke, a beam, spinning blades, its sand. */
function settle(pet: THREE.Object3D): void {
  pet.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.Material | undefined
    if ((o as THREE.Points).isPoints || (o as THREE.Light).isLight || (m as THREE.ShaderMaterial | undefined)?.isShaderMaterial || m?.customProgramCacheKey?.() === 'pet-sand') o.visible = false
  })
}

/** The box round what's seen of it as it's posed (a skin's own box is the one it was sculpted in). */
export function posedBox(root: THREE.Object3D, out = new THREE.Box3()): THREE.Box3 {
  out.makeEmpty()
  root.updateMatrixWorld(true)
  const p = new THREE.Vector3()
  root.traverseVisible((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    const n = m.geometry.getAttribute('position').count
    // every vertex of something small, one in a few of a hide's
    for (let i = 0, step = Math.max(1, Math.floor(n / 4000)); i < n; i += step) out.expandByPoint(m.getVertexPosition(i, p).applyMatrix4(m.matrixWorld))
  })
  return out
}

/** Every body in it: what holds each set of bones, or the whole of something with none. */
function bodies(o: THREE.Object3D): Sleeper[] {
  const tops: THREE.Object3D[] = []
  o.traverse((q) => void ((q as THREE.Bone).isBone && !(q.parent as THREE.Bone).isBone && !tops.includes(q.parent!) && tops.push(q.parent!)))
  return (tops.length ? tops : [o]).map((t) => new Sleeper(t))
}

export interface Curled {
  /** The pet and all that come with it, on the ground at their own middle, facing the room (+z). */
  obj: THREE.Group
  /** Asleep: `t` in seconds. */
  breathe: (t: number) => void
}

export const hasCurl = (id: string): boolean => id in CURLS

/** Curls `pet` up asleep. It isn't updated again: from here on it only breathes. */
export function curlUp(id: string, pet: Pet): Curled {
  pet.update(0, 0)
  settle(pet.obj)
  if (pet.rest) settle(pet.rest)
  const curl: Curl = CURLS[id] ?? { turn: 0.4, pose: () => undefined }
  const obj = new THREE.Group()
  const sleepers: THREE.Group[] = []
  const lie = (s: Sleeper, whole: THREE.Object3D, spot: { x: number; z: number; turn: number }) => {
    curl.pose(s)
    const g = new THREE.Group()
    g.add(whole)
    whole.position.set(0, 0, 0)
    whole.position.y = -posedBox(whole).min.y
    const at = new THREE.Group()
    at.add(g)
    at.position.set(spot.x, 0, spot.z)
    at.rotation.y = spot.turn
    obj.add(at)
    sleepers.push(g)
  }
  const [first] = bodies(pet.obj)
  lie(first!, pet.obj, { x: 0, z: 0, turn: 0 })
  if (pet.rest)
    bodies(pet.rest).forEach((s, i) => {
      s.top.position.set(0, 0, 0)
      lie(s, s.top, curl.others?.[i] ?? { x: 0.35 * (i % 2 ? 1 : -1), z: -0.3 * (1 + (i >> 1)), turn: 0 })
    })
  if (curl.lid) sleepers.forEach((g, i) => shutEyes(g, i && curl.lids ? curl.lids : curl.lid!))
  const turned = new THREE.Group()
  obj.rotation.y = curl.turn
  turned.add(obj)
  const box = posedBox(turned)
  obj.position.set(-(box.min.x + box.max.x) / 2, 0, -(box.min.z + box.max.z) / 2)
  return {
    obj: turned,
    breathe: (t) => {
      if (curl.machine) return
      // slow, and each in its own time
      sleepers.forEach((g, i) => {
        const b = Math.sin(t * 1.5 + i * 1.7)
        g.scale.set(1 + 0.008 * b, 1 + 0.022 * b, 1 + 0.004 * b)
      })
    },
  }
}
