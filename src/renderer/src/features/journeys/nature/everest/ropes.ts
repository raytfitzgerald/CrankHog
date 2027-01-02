import { pathAt, type RoadPath } from '@core/nature'
import { CREVASSES, ICEFALL } from '@core/nature/everest'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { COUNTRY_PLACE, countryMaterial, type CountryUniforms } from '../country-shaders'
import type { KitContext } from '../kits'

// The fixed rope the climber's clipped to, from the foot of the icefall to the
// top, and the ladders over the cracks.

/** How far left of the way it's laid, and how high it hangs at its anchors. */
export const ROPE_LEFT_M = 0.5
/** The rope down, right of the way: still on the trodden snow, as the banks beside it would swallow it here and there. */
export const GREEN_RIGHT_M = 0.5
/** Its stakes stand between the other rope's. */
export const GREEN_ON_M = 10
const ANCHOR_M = 24
const ANCHOR_UP_M = 0.92
const SAG_UP_M = 0.56
/** How far down a stake goes: to the snow, wherever that is beside the way. */
const STAKE_DOWN_M = -1.3
/** The nearest to a stake the rope gives to a hand, m: it's tied there. */
const TIED_M = 2.5
const STEP_M = 2
const CHUNK_M = 120
/** How far off the rope and the ladders are worth drawing. */
const SEEN_M = 420
/** Where the rope begins. */
export const ROPE_FROM_M = ICEFALL[0] - 20
const FROM_M = ROPE_FROM_M
/** The snow stamped down round the foot of a stake: how far off one is still worth having, how many that is, and how many find their ground each frame. */
const HEAP_SEEN_M = 150
const HEAPS = 40
const HEAPS_A_FRAME = 3
/** Where the way's over bare rock, m, as the track has it (ground.ts): nothing there to stamp down. */
const BARE_ROCK = [[9478, 9768], [10085, 10395], [12496, 12511]] as const
const UP = new THREE.Vector3(0, 1, 0)
const SIZE = new THREE.Vector3(1, 1, 1)

/** How high over the way the rope hangs at a distance along it. */
export function ropeUpAt(m: number): number {
  const t = ((((m - FROM_M) % ANCHOR_M) + ANCHOR_M) % ANCHOR_M) / ANCHOR_M
  return SAG_UP_M + (ANCHOR_UP_M - SAG_UP_M) * (2 * t - 1) ** 2
}

/** The stakes either side of a place on a rope, for how far along it a hand can lift it. */
export function tiedAbout(m: number): { from: number; to: number } {
  const k = FROM_M + Math.floor((m - FROM_M) / ANCHOR_M) * ANCHOR_M
  return { from: Math.min(k, m - TIED_M), to: Math.max(k + ANCHOR_M, m + TIED_M) }
}

/** Where it is there, in the scene's own axes (x east, y up, z south). */
export function ropeAt(path: RoadPath, m: number, left = ROPE_LEFT_M, up = ropeUpAt(m)): THREE.Vector3 {
  const p = pathAt(path, m)
  return new THREE.Vector3(p.x - Math.cos(p.heading) * left, p.z + up, -(p.y + Math.sin(p.heading) * left))
}

/** How far along something that isn't the climber's rope is. The rope down counts from under nothing, so the two are never one. */
export const NO_ROPE = 1e7

/** A line with sides, each point knowing the way out from its middle so the shader can keep it thick enough to see. */
function line(at: readonly THREE.Vector3[], from: THREE.Vector3, radius: number, colour: number, along?: readonly number[]): THREE.BufferGeometry {
  const SIDES = 5
  const position: number[] = []
  const normal: number[] = []
  const thick: number[] = []
  const by: number[] = []
  const color: number[] = []
  const idx: number[] = []
  const c = new THREE.Color(colour)
  const up = new THREE.Vector3(0, 1, 0)
  at.forEach((p, i) => {
    const go = (at[i + 1] ?? p).clone().sub(at[i - 1] ?? p).normalize()
    const u = go.clone().cross(Math.abs(go.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : up).normalize()
    const v = u.clone().cross(go)
    for (let s = 0; s < SIDES; s++) {
      const a = (s / SIDES) * Math.PI * 2
      const n = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a))
      position.push(p.x - from.x, p.y - from.y, p.z - from.z)
      normal.push(n.x, n.y, n.z)
      thick.push(radius)
      by.push(along?.[i] ?? NO_ROPE)
      color.push(c.r, c.g, c.b)
      if (i > 0) {
        const [e, f] = [(i - 1) * SIDES, i * SIDES]
        const t = (s + 1) % SIDES
        idx.push(e + s, e + t, f + s, e + t, f + t, f + s)
      }
    }
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
  g.setAttribute('thick', new THREE.Float32BufferAttribute(thick, 1))
  g.setAttribute('along', new THREE.Float32BufferAttribute(by, 1))
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3))
  g.setIndex(idx)
  return g
}

/** The climber's hand on a rope: how far up it, between which stakes (m along, under nothing on the rope down), and how far it's moved there from where it hangs. */
export interface RopeHold {
  at: { value: THREE.Vector3 }
  pull: { value: THREE.Vector3 }
}

const ROPE_R = 0.0075

/** Ropes, ladders, poles and strings: lines that never get thinner on the screen than can be seen. */
export const lineMaterial = (u: CountryUniforms, hold: RopeHold): THREE.MeshLambertMaterial =>
  countryMaterial(
    u,
    {
      name: 'everest-lines',
      uniforms: { ropeAt: hold.at, ropePull: hold.pull },
      vertexHead: 'attribute float thick,along;varying float vAlong;uniform vec3 ropeAt;uniform vec3 ropePull;',
      // a rope lies down in the snow where the view would go through it, and a stake with the knot on it, rather than being cut off in the air
      vertex: `{vec3 w=(modelMatrix*vec4(position,1.)).xyz;transformed+=objectNormal*max(thick,length(w-eye)*.00105);vAlong=dot(w,vec3(1.,1.3,.8));if(along>ropeAt.y&&along<ropeAt.z)transformed+=ropePull*(along<ropeAt.x?(along-ropeAt.y)/(ropeAt.x-ropeAt.y):(ropeAt.z-along)/(ropeAt.z-ropeAt.x));if(thick<.01)transformed.y-=.8*smoothstep(3.6,1.4,distance(w.xz,eye.xz));if((thick>.016&&thick<.018)||(thick>.029&&thick<.031))transformed.y-=2.8*smoothstep(3.,2.,distance(w.xz,eye.xz));}`,
      head: 'varying float vAlong;uniform float sunBack;',
      // the twist of it, close by
      colour: 'diffuseColor.rgb*=1.-.28*step(.5,fract(vAlong*26.))*exp(-length(vWorld-eye)/9.);',
      light: 'reflectedLight.directDiffuse*=sunBack;',
    },
    { vertexColors: true },
  )

const RED = 0xd0420f
const GREEN = 0x1c8f78
const METAL = 0xa9adb2
const YELLOW = 0xc9a227

function ladder(path: RoadPath, c: (typeof CREVASSES)[number], from: THREE.Vector3): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = []
  const half = c.wide / 2 + 1.1
  const mid = pathAt(path, c.m)
  const rise = (pathAt(path, c.m + half).z - pathAt(path, c.m - half).z) / (2 * half)
  // one straight line, whatever the way does under it
  const at = (on: number, right: number, up: number) =>
    new THREE.Vector3(mid.x + Math.sin(mid.heading) * on + Math.cos(mid.heading) * right, mid.z + rise * on + up, -(mid.y + Math.cos(mid.heading) * on - Math.sin(mid.heading) * right))
  for (const side of [-1, 1]) {
    out.push(line([at(-half, side * 0.21, -0.05), at(half, side * 0.21, -0.05)], from, 0.026, METAL))
    // a rope to hold on each side, off poles in the snow
    for (const end of [-1, 1]) out.push(line([at(end * half, side * 0.75, -0.4), at(end * half, side * 0.75, 0.95)], from, 0.022, METAL))
    const hold: THREE.Vector3[] = []
    for (let k = 0; k <= 10; k++) hold.push(at(-half + (k / 10) * 2 * half, side * 0.75, 0.9 - 0.28 * (1 - (k / 5 - 1) ** 2)))
    out.push(line(hold, from, 0.007, side < 0 ? RED : GREEN))
  }
  const rungs = Math.round((half * 2) / 0.3)
  for (let k = 0; k <= rungs; k++) {
    const on = -half + 0.06 + ((half * 2 - 0.12) * k) / rungs
    out.push(line([at(on, -0.21, -0.045), at(on, 0.21, -0.045)], from, 0.015, METAL))
  }
  // two lashed end to end over the wide ones
  if (c.wide > 4) for (const side of [-1, 1]) out.push(line([at(-0.35, side * 0.21, -0.05), at(0.35, side * 0.21, -0.05)], from, 0.036, YELLOW))
  return out
}

/** Snow stamped down round a stake, with a hollow where the stake's worked loose, and level with the ground at its edge. */
function heapShape(): THREE.BufferGeometry {
  const g = new THREE.LatheGeometry([[0.001, 0.05], [0.05, 0.06], [0.1, 0.13], [0.16, 0.12], [0.25, 0.05], [0.36, -0.03], [0.46, -0.14]].map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 12)
  const at = g.getAttribute('position') as THREE.BufferAttribute
  for (let i = 0; i < at.count; i++) {
    const a = Math.atan2(at.getZ(i), at.getX(i))
    const k = 1 + 0.16 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 5)
    at.setXYZ(i, at.getX(i) * k, at.getY(i), at.getZ(i) * k)
  }
  g.computeVertexNormals()
  return g
}

const heapMaterial = (u: CountryUniforms): THREE.MeshLambertMaterial =>
  countryMaterial(u, {
    name: 'everest-heaps',
    vertexHead: 'varying float vOut;',
    vertex: 'vOut=length(position.xz);',
    vertexEnd: 'vWorld=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;',
    head: `varying float vOut;uniform sampler2D shade;uniform float boxM,sunBack,bare;${COUNTRY_PLACE}`,
    facing: `vec3 at=placeOf(vWorld);float n=fb2(at.xy*9.);normal=normalize(normalize(normal)+vec3(n-.5,0.,fb2(at.yx*9.+3.)-.5)*1.5);
      diffuseColor.rgb=mix(vec3(.76,.815,.885)*(.72+.42*n),vec3(.3),bare)*mix(.3,1.,smoothstep(.04,.15,vOut));`,
    light: 'reflectedLight.directDiffuse*=texture2D(shade,placeOf(vWorld).xy/boxM+.5).r*sunBack;',
  })

export class Ropes {
  readonly group = new THREE.Group()
  private readonly chunks: { mesh: THREE.Mesh; mid: number }[] = []
  private readonly stakes: { m: number; x: number; y: number; z: number | null; lie: THREE.Quaternion }[] = []
  private readonly heaps: THREE.InstancedMesh
  private readonly at = new THREE.Vector3()
  private readonly facing = new THREE.Vector3()
  private readonly turned = new THREE.Quaternion()
  private readonly m4 = new THREE.Matrix4()
  private turn = 0

  constructor(
    private readonly c: KitContext,
    path: RoadPath,
    topM: number,
    readonly material: THREE.Material,
  ) {
    this.heaps = new THREE.InstancedMesh(heapShape(), heapMaterial(c.u), HEAPS)
    this.heaps.frustumCulled = false
    this.heaps.receiveShadow = true
    // one of no size until the first is found, so what it takes to draw them is ready from the start
    this.heaps.setMatrixAt(0, this.m4.makeScale(0, 0, 0))
    this.heaps.count = 1
    this.group.add(this.heaps)
    for (let a = FROM_M; a < topM; a += CHUNK_M) {
      const b = Math.min(topM - 0.6, a + CHUNK_M)
      if (b - a < 1) break
      const from = ropeAt(path, a)
      const parts: THREE.BufferGeometry[] = []
      const red: THREE.Vector3[] = []
      const green: THREE.Vector3[] = []
      const upBy: number[] = []
      const downBy: number[] = []
      for (let m = a; m < b + STEP_M - 0.01; m += STEP_M) {
        const at = Math.min(m, b)
        red.push(ropeAt(path, at))
        // two lines all the way: one up, one down
        green.push(ropeAt(path, at, -GREEN_RIGHT_M, ropeUpAt(at + GREEN_ON_M)))
        upBy.push(at)
        downBy.push(-at)
      }
      parts.push(line(red, from, ROPE_R, RED, upBy), line(green, from, ROPE_R, GREEN, downBy))
      const stake = (m: number, left: number, up: number): void => {
        const top = ropeAt(path, m, left, up)
        if (!BARE_ROCK.some(([a, b]) => m > a && m < b)) this.stakes.push({ m, x: top.x, y: -top.z, z: null, lie: new THREE.Quaternion() })
        const head = top.clone().setY(top.y + 0.06)
        parts.push(line([ropeAt(path, m, left, STAKE_DOWN_M), head], from, 0.017, METAL))
        // the knot it's tied with
        parts.push(line([top.clone().setY(top.y - 0.045), top.clone().setY(top.y + 0.03)], from, 0.03, left > 0 ? RED : GREEN))
      }
      for (const [left, on] of [[ROPE_LEFT_M, 0], [-GREEN_RIGHT_M, ANCHOR_M - GREEN_ON_M]] as const)
        for (let m = a + on; m < b - 1; m += ANCHOR_M) stake(m, left, ANCHOR_UP_M)
      // at the top each is tied off to a stake of its own
      if (b < a + CHUNK_M)
        for (const [left, up] of [[ROPE_LEFT_M, ropeUpAt(b)], [-GREEN_RIGHT_M, ropeUpAt(b + GREEN_ON_M)]] as const) stake(b, left, up)
      for (const c of CREVASSES) if (c.m >= a && c.m < b) parts.push(...ladder(path, c, from))
      const g = mergeGeometries(parts)
      for (const p of parts) p.dispose()
      const mesh = new THREE.Mesh(g, material)
      mesh.position.copy(from)
      mesh.castShadow = mesh.receiveShadow = true
      mesh.frustumCulled = false
      mesh.updateMatrix()
      mesh.matrixAutoUpdate = false
      this.chunks.push({ mesh, mid: (a + b) / 2 })
      this.group.add(mesh)
    }
  }

  update(m: number): void {
    for (const c of this.chunks) c.mesh.visible = Math.abs(c.mid - m) < SEEN_M + CHUNK_M / 2
    // a few a frame look where the ground is, as it comes in finer
    const near = this.stakes.filter((s) => Math.abs(s.m - m) < HEAP_SEEN_M)
    for (let k = 0; k < HEAPS_A_FRAME && near.length; k++) {
      const s = near[this.turn++ % near.length]!
      s.z = this.c.groundAt(s.x, s.y)
      // it lies as the slope does
      const [e, w, no, so] = [this.c.groundAt(s.x + 0.5, s.y), this.c.groundAt(s.x - 0.5, s.y), this.c.groundAt(s.x, s.y + 0.5), this.c.groundAt(s.x, s.y - 0.5)]
      if (e !== null && w !== null && no !== null && so !== null) s.lie.setFromUnitVectors(UP, this.facing.set(w - e, 1, no - so).normalize()).multiply(this.turned.setFromAxisAngle(UP, s.m))
    }
    let n = 0
    for (const s of near) {
      if (s.z === null || n >= HEAPS) continue
      this.heaps.setMatrixAt(n++, this.m4.compose(this.at.set(s.x, s.z, -s.y), s.lie, SIZE))
    }
    if (n === 0) this.heaps.setMatrixAt(0, this.m4.makeScale(0, 0, 0))
    this.heaps.count = Math.max(1, n)
    this.heaps.instanceMatrix.needsUpdate = true
  }

  dispose(): void {
    for (const c of this.chunks) c.mesh.geometry.dispose()
    this.heaps.geometry.dispose()
    ;(this.heaps.material as THREE.Material).dispose()
    this.heaps.dispose()
  }
}

export { line }
