import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { hash } from './scatter'

// The life in the fields: small herds of cows and sheep grazing on the map's grass, lifting their heads
// now and then, and birds wheeling over the valley.

export type Animal = 'cow' | 'sheep'

/** A herd: which stretch of the journey it's beside, which side, how far off, and what's in it. */
export interface Herd {
  /** Its own number, for everything about it that's made up. */
  seed: number
  atM: number
  side: 1 | -1
  offM: number
  animal: Animal
  size: number
}
const HERD_EVERY_M = 240

/** The herds beside a stretch of road, the same every time it's ridden: they still have to find grass to stand on. */
export function herdsAlong(fromM: number, toM: number): Herd[] {
  const out: Herd[] = []
  for (let i = Math.ceil(Math.max(0, fromM) / HERD_EVERY_M); i * HERD_EVERY_M <= toM; i++) {
    if (hash(i + 401) > 0.72) continue
    // herds further along keep to one animal for a kilometre or two, as farms do
    const sheep = hash(Math.floor(i / 6) + 77) < 0.42
    out.push({
      seed: i * 31,
      atM: i * HERD_EVERY_M + hash(i + 9) * 150,
      side: hash(i + 57) < 0.5 ? 1 : -1,
      offM: 13 + hash(i + 23) * 24,
      animal: sheep ? 'sheep' : 'cow',
      size: sheep ? 6 + Math.floor(hash(i + 5) * 7) : 3 + Math.floor(hash(i + 5) * 5),
    })
  }
  return out
}

/** Parts of an animal that move: its head on its neck, and its tail. */
const BODY = 0
const HEAD = 1
const TAIL = 2

function part(g: THREE.BufferGeometry, colour: string, limb: number): THREE.BufferGeometry {
  const c = new THREE.Color(colour)
  const n = g.getAttribute('position').count
  const p = g.getAttribute('position')
  g.computeBoundingBox()
  const { min, max } = g.boundingBox!
  const col = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    // darker underneath, as if painted
    const k = 0.72 + 0.36 * ((p.getY(i) - min.y) / Math.max(0.001, max.y - min.y))
    col.set([c.r * k, c.g * k, c.b * k], i * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.setAttribute('limb', new THREE.BufferAttribute(new Float32Array(n).fill(limb), 1))
  g.deleteAttribute('uv')
  return g
}

const ball = (x: number, y: number, z: number, a: number, b: number, c: number, colour: string, limb = BODY, tilt = 0, fine = 12): THREE.BufferGeometry =>
  part(new THREE.SphereGeometry(1, fine, Math.round(fine * 0.7)).scale(a, b, c).rotateX(tilt).translate(x, y, z), colour, limb)
const post = (x: number, y: number, z: number, top: number, foot: number, h: number, colour: string, limb = BODY): THREE.BufferGeometry => part(new THREE.CylinderGeometry(top, foot, h, 7).translate(x, y, z), colour, limb)

/** A brown cow with a pale face and belly, head down to the grass, nose toward +z. */
export function cow(): THREE.BufferGeometry {
  const hide = '#93613a'
  const pale = '#ead9bf'
  const parts = [
    ball(0, 1.02, 0, 0.36, 0.4, 0.8, hide, BODY, 0, 16),
    ball(0, 1.08, -0.55, 0.33, 0.36, 0.36, hide),
    ball(0, 1.06, 0.5, 0.31, 0.39, 0.36, hide),
    ball(0, 0.74, -0.4, 0.17, 0.13, 0.18, pale),
    ball(0.03, 1.13, -0.1, 0.352, 0.33, 0.25, pale),
    ball(0, 0.8, 0.94, 0.16, 0.2, 0.42, hide, HEAD, 0.95),
    ball(0, 0.42, 1.2, 0.14, 0.15, 0.27, hide, HEAD, 0.9),
    ball(0, 0.27, 1.34, 0.1, 0.09, 0.1, pale, HEAD),
    part(new THREE.CylinderGeometry(0.02, 0.025, 0.75, 5).rotateX(0.12).translate(0, 0.85, -0.92), hide, TAIL),
    ball(0, 0.46, -0.97, 0.045, 0.1, 0.045, '#4a3322', TAIL, 0, 6),
  ]
  for (const x of [-1, 1]) {
    parts.push(
      part(
        new THREE.ConeGeometry(0.022, 0.2, 5)
          .rotateZ(-x * 0.7)
          .translate(x * 0.13, 0.62, 1.08),
        pale,
        HEAD,
      ),
      ball(x * 0.2, 0.52, 1.08, 0.11, 0.04, 0.06, hide, HEAD, 0, 6),
    )
    for (const z of [-0.55, 0.5]) parts.push(post(x * 0.19, 0.42, z, 0.085, 0.055, 0.8, hide), post(x * 0.19, 0.05, z, 0.06, 0.07, 0.1, '#2b211b'))
  }
  return joined(parts)
}

/** A sheep: a lumpy fleece on dark legs. */
export function sheep(): THREE.BufferGeometry {
  const fleece = '#f1ebdc'
  const dark = '#4b423a'
  const parts = [ball(0, 0.62, 0, 0.27, 0.28, 0.46, fleece, BODY, 0, 14)]
  for (let k = 0; k < 11; k++) {
    const a = k * 2.4
    const z = -0.36 + (k / 10) * 0.72
    parts.push(ball(Math.cos(a) * 0.17, 0.66 + Math.sin(a) * 0.15, z, 0.15, 0.15, 0.16, fleece, BODY, 0, 7))
  }
  parts.push(ball(0, 0.52, 0.5, 0.12, 0.13, 0.2, fleece, HEAD, 0.9), ball(0, 0.3, 0.64, 0.08, 0.09, 0.15, dark, HEAD, 0.9), ball(0, 0.58, -0.47, 0.06, 0.11, 0.06, fleece, TAIL, 0, 6))
  for (const x of [-1, 1]) {
    parts.push(ball(x * 0.11, 0.38, 0.57, 0.07, 0.025, 0.035, dark, HEAD, 0, 6))
    for (const z of [-0.28, 0.27]) parts.push(post(x * 0.13, 0.21, z, 0.04, 0.032, 0.44, dark))
  }
  return joined(parts)
}

function joined(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const whole = mergeGeometries(parts)!
  for (const p of parts) p.dispose()
  return whole
}

/** Where the neck and the tail turn, for each animal: [y, z]. */
const JOINTS: Record<Animal, { neck: [number, number]; tail: [number, number]; lift: number }> = {
  cow: { neck: [1.12, 0.66], tail: [1.2, -0.88], lift: 1.05 },
  sheep: { neck: [0.68, 0.36], tail: [0.68, -0.44], lift: 0.95 },
}

function hideMaterial(animal: Animal, time: { value: number }): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true })
  const { neck, tail, lift } = JOINTS[animal]
  const v2 = (p: readonly [number, number]) => `vec2(${p[0].toFixed(3)}, ${p[1].toFixed(3)})`
  m.onBeforeCompile = (s) => {
    s.uniforms.time = time
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        uniform float time;
        attribute float limb;
        // each its own clock, from where it stands
        float own() { return fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453); }
        // how far its head is up: mostly grazing, now and then a look round
        float headUp() { float t = fract(time / 13.0 + own()); return smoothstep(0.68, 0.74, t) * (1.0 - smoothstep(0.92, 0.98, t)); }
        vec2 turned(vec2 v, float a) { return vec2(v.x * cos(a) + v.y * sin(a), v.y * cos(a) - v.x * sin(a)); }`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        /* glsl */ `#include <beginnormal_vertex>
        float nod = limb > 0.5 && limb < 1.5 ? headUp() * ${lift.toFixed(2)} + sin(time * 2.4 + own() * 20.0) * 0.035 : 0.0;
        objectNormal.yz = turned(objectNormal.yz, nod);`,
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `#include <begin_vertex>
        transformed.yz = turned(transformed.yz - ${v2(neck)}, nod) + ${v2(neck)};
        if (limb > 1.5) transformed.x += sin(time * 1.9 + own() * 9.0) * 0.35 * max(0.0, ${tail[0].toFixed(3)} - transformed.y);`,
      )
  }
  m.customProgramCacheKey = () => `ch-herd-${animal}`
  return m
}

/** One animal set down: where, which way it faces, and its size. */
export interface Grazer {
  animal: Animal
  x: number
  y: number
  z: number
  yaw: number
  size: number
}
const MAX_OF_EACH = 72

export class Herds {
  readonly group = new THREE.Group()
  private readonly time = { value: 0 }
  private readonly meshes: Record<Animal, THREE.InstancedMesh>

  constructor() {
    const mesh = (animal: Animal, g: THREE.BufferGeometry) => {
      const m = new THREE.InstancedMesh(g, hideMaterial(animal, this.time), MAX_OF_EACH)
      m.count = 0
      m.frustumCulled = false
      m.castShadow = true
      this.group.add(m)
      return m
    }
    this.meshes = { cow: mesh('cow', cow()), sheep: mesh('sheep', sheep()) }
  }

  lay(grazers: readonly Grazer[]): void {
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const colour = new THREE.Color()
    for (const [animal, mesh] of Object.entries(this.meshes) as [Animal, THREE.InstancedMesh][]) {
      const here = grazers.filter((g) => g.animal === animal).slice(0, MAX_OF_EACH)
      here.forEach((g, i) => {
        mesh.setMatrixAt(i, m.compose(new THREE.Vector3(g.x, g.y, g.z), q.setFromAxisAngle(UP, g.yaw), new THREE.Vector3().setScalar(g.size)))
        // no two quite the same shade
        mesh.setColorAt(i, colour.setScalar(0.86 + hash(g.yaw * 100) * 0.26))
      })
      mesh.count = here.length
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }

  update(seconds: number): void {
    this.time.value = seconds
  }
}
const UP = new THREE.Vector3(0, 1, 0)

const BIRDS = 14
/** Two flocks' circles: how wide, m, how high over the rider, how fast round, and how many of the birds. */
const FLOCKS = [
  { wide: 34, up: 34, turn: 0.21, birds: 9 },
  { wide: 60, up: 58, turn: -0.12, birds: 5 },
] as const

/** A bird from above: a slim body and two wings, whose tips the shader beats. */
function bird(): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry()
  // body, then each wing in two pieces, the outer one swept back
  const p = [0, 0, 0.34, -0.05, 0.02, 0, 0.05, 0.02, 0, 0, 0, -0.36, 0.05, 0.02, 0, -0.05, 0.02, 0]
  for (const x of [-1, 1]) p.push(0, 0.02, 0.14, x * 0.42, 0.02, 0.16, 0, 0.02, -0.1, 0, 0.02, -0.1, x * 0.42, 0.02, 0.16, x * 0.4, 0.02, -0.06, x * 0.42, 0.02, 0.16, x * 0.95, 0.02, -0.12, x * 0.4, 0.02, -0.06)
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.computeVertexNormals()
  return g
}

export class Birds {
  readonly mesh: THREE.InstancedMesh
  private readonly time = { value: 0 }
  private readonly middle = new THREE.Vector3()
  private placed = false
  private readonly m = new THREE.Matrix4()
  private readonly q = new THREE.Quaternion()
  private readonly at = new THREE.Vector3()
  private readonly e = new THREE.Euler()

  constructor() {
    const material = new THREE.MeshBasicMaterial({ color: '#39404a', side: THREE.DoubleSide })
    material.onBeforeCompile = (s) => {
      s.uniforms.time = this.time
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float time;').replace(
        '#include <begin_vertex>',
        /* glsl */ `#include <begin_vertex>
        // a few beats, then a glide, each bird in its own time
        float n = float(gl_InstanceID);
        float beat = smoothstep(-0.2, 0.4, sin(time * 0.7 + n * 1.9));
        transformed.y += abs(position.x) * (0.16 + 0.55 * beat * sin(time * 9.0 + n * 2.4 - abs(position.x) * 1.2));`,
      )
    }
    this.mesh = new THREE.InstancedMesh(bird(), material, BIRDS)
    this.mesh.frustumCulled = false
  }

  /** The scene's origin has moved by `by`: the flocks stay where they were. */
  moved(move: (p: THREE.Vector3) => void): void {
    if (this.placed) move(this.middle)
  }

  /** Once a frame: they keep over a spot ahead of the rider, drifting after it (under Reduce Motion too, or they'd be left behind; only their wings and circling stop). */
  update(rider: THREE.Vector3, heading: number, seconds: number, dt: number): void {
    const h = (heading * Math.PI) / 180
    this.at.set(rider.x + Math.sin(h) * 130, rider.y, rider.z - Math.cos(h) * 130)
    if (this.placed) this.middle.lerp(this.at, 1 - Math.exp(-dt * 0.25))
    else this.middle.copy(this.at)
    this.placed = true
    this.time.value = seconds
    let i = 0
    for (const [k, f] of FLOCKS.entries())
      for (let b = 0; b < f.birds; b++) {
        const own = hash(k * 50 + b)
        const a = seconds * f.turn + own * 1.5 + k * 2
        const wide = f.wide * (0.8 + hash(b + 13) * 0.4)
        this.at.set(this.middle.x + Math.cos(a) * wide, this.middle.y + f.up + hash(b + 31) * 9 + Math.sin(seconds * 0.5 + b) * 1.5, this.middle.z + Math.sin(a) * wide)
        // facing along the circle, banked into it
        const way = Math.sign(f.turn)
        this.e.set(0, Math.atan2(-Math.sin(a) * way, Math.cos(a) * way), way * 0.35, 'YXZ')
        this.mesh.setMatrixAt(i++, this.m.compose(this.at, this.q.setFromEuler(this.e), SIZE))
      }
    this.mesh.instanceMatrix.needsUpdate = true
  }
}
const SIZE = new THREE.Vector3(1.15, 1.15, 1.15)
