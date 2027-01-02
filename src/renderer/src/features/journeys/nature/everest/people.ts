import { pick } from '@core/nature/noise'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { COUNTRY_PLACE, countryMaterial, type CountryUniforms } from '../country-shaders'

// Everyone else on the mountain: one figure in a down suit, drawn as many times
// as there are people, each in a colour of their own and walking by themselves.

/** Which part of them moves: nothing, a leg or an arm. */
const BODY = 0
const LEFT_LEG = 1
const RIGHT_LEG = 2
const LEFT_ARM = 3
const RIGHT_ARM = 4
const HIP_M = 0.93
const SUITS = [0xc8321a, 0xd98a12, 0x1f5fa8, 0xd4581a, 0x3d7a4c, 0x17808a, 0xa8202c, 0x2a3d78] as const

export interface Person {
  x: number
  y: number
  z: number
  /** Which way they face, radians clockwise from north. */
  heading: number
  /** How far along a step they are, radians, and how big their steps are, 0 to 1. */
  step: number
  going: number
  /** Leaning into the hill, radians. */
  lean: number
  /** A hand on a rope, 0 or 1. */
  roped: number
  seed: number
}

interface Piece {
  g: THREE.BufferGeometry
  colour: number
  limb?: number
  /** In the suit's own colour, `colour` being how light a shade of it. */
  suit?: boolean
}

function figure(): THREE.BufferGeometry {
  const ball = (r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 14, 10).scale(sx, sy, sz).translate(x, y, z)
  const tube = (r: number, from: [number, number, number], to: [number, number, number], puffs = 0) => {
    const [a, b] = [new THREE.Vector3(...from), new THREE.Vector3(...to)]
    const g = new THREE.CapsuleGeometry(r, a.distanceTo(b), 4, 12, 10)
    if (puffs) {
      // the down's quilting
      const at = g.getAttribute('position')
      for (let i = 0; i < at.count; i++) {
        const k = 1 + 0.07 * Math.abs(Math.sin((at.getY(i) / a.distanceTo(b)) * Math.PI * puffs))
        at.setXYZ(i, at.getX(i) * k, at.getY(i), at.getZ(i) * k)
      }
      g.computeVertexNormals()
    }
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()))
    return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
  }
  const pieces: Piece[] = [
    { g: tube(0.185, [0, 1.06, 0], [0, 1.34, 0.01], 3).scale(1.12, 1, 0.86), colour: 1, suit: true },
    { g: ball(0.19, 0, 0.97, 0.01, 1.02, 0.75, 0.9), colour: 0.8, suit: true },
    { g: ball(0.135, 0, 1.63, 0.01, 0.98, 1.1, 1.05), colour: 0.9, suit: true },
    { g: ball(0.1, 0, 1.62, -0.07, 1, 1.05, 0.8), colour: 0x2a211c },
    { g: ball(0.075, 0, 1.645, -0.115, 1.15, 0.55, 0.6), colour: 0x0c0d10 },
    { g: new THREE.BoxGeometry(0.31, 0.5, 0.2, 3, 4, 3).translate(0, 1.23, 0.26), colour: 0x23262c },
    { g: tube(0.07, [-0.14, 1.53, 0.25], [0.14, 1.53, 0.25]), colour: 0x8a3b16 },
    { g: new THREE.TorusGeometry(0.19, 0.018, 6, 20).rotateX(Math.PI / 2).translate(0, 0.98, 0.01), colour: 0x15171b },
  ]
  for (const [side, leg, arm] of [[-1, LEFT_LEG, LEFT_ARM], [1, RIGHT_LEG, RIGHT_ARM]] as const) {
    pieces.push(
      { g: tube(0.1, [side * 0.1, 0.86, 0], [side * 0.11, 0.56, -0.01], 2), colour: 0.88, suit: true, limb: leg },
      { g: tube(0.082, [side * 0.11, 0.5, 0], [side * 0.115, 0.24, 0.01], 2), colour: 0.8, suit: true, limb: leg },
      { g: ball(0.1, side * 0.115, 0.09, -0.035, 0.72, 0.9, 1.5), colour: 0xb38a14, limb: leg },
      { g: new THREE.BoxGeometry(0.11, 0.03, 0.3).translate(side * 0.115, 0.015, -0.035), colour: 0x55595f, limb: leg },
      { g: tube(0.07, [side * 0.235, 1.37, 0], [side * 0.285, 1.1, -0.01], 2), colour: 0.95, suit: true, limb: arm },
      { g: tube(0.06, [side * 0.29, 1.06, -0.02], [side * 0.28, 0.84, -0.1], 2), colour: 0.9, suit: true, limb: arm },
      { g: ball(0.065, side * 0.28, 0.77, -0.125, 0.9, 1.25, 0.9), colour: 0x15171b, limb: arm },
    )
  }
  const c = new THREE.Color()
  return mergeGeometries(
    pieces.map(({ g, colour, limb = BODY, suit = false }) => {
      const flat = g.index ? g.toNonIndexed() : g
      flat.deleteAttribute('uv')
      const n = flat.getAttribute('position').count
      if (suit) c.setRGB(colour, colour, colour)
      else c.set(colour)
      const color = new Float32Array(n * 3)
      for (let i = 0; i < n; i++) color.set([c.r, c.g, c.b], i * 3)
      flat.setAttribute('color', new THREE.BufferAttribute(color, 3))
      flat.setAttribute('limb', new THREE.BufferAttribute(new Float32Array(n * 2).map((_, i) => (i % 2 ? Number(suit) : limb)), 2))
      return flat
    }),
  )
}

const material = (u: CountryUniforms): THREE.MeshLambertMaterial =>
  countryMaterial(
    u,
    {
      name: 'everest-people',
      vertexHead: /* glsl */ `
        attribute vec2 limb;attribute vec4 pose;attribute vec3 suit;
        // about a joint across them at height h, forwards for a>0
        vec3 swing(vec3 p,float h,float a){float y=p.y-h;return vec3(p.x,h+y*cos(a)+p.z*sin(a),p.z*cos(a)-(-y)*sin(a));}`,
      vertex: /* glsl */ `{
        vColor.rgb*=mix(vec3(1.),suit,limb.y);
        float k=floor(limb.x+.5),s=mod(k,2.)*2.-1.,t=pose.x*1.+(s>0.?0.:3.14159);
        if(k>.5&&k<2.5){
          transformed=swing(transformed,.53,-pose.y*(.15+.75*max(0.,cos(t)))*smoothstep(.57,.5,transformed.y));
          transformed=swing(transformed,${HIP_M.toFixed(2)},pose.y*(.12+.42*sin(t)));
        }else{
          if(k>2.5){
            float rope=k<3.5?pose.w:0.;
            transformed=swing(transformed,1.08,(.35+.5*rope)*smoothstep(1.12,1.04,transformed.y));
            transformed=swing(transformed,1.38,mix(pose.y*.3*-sin(t),.55,rope));
          }
          transformed=swing(transformed,${HIP_M.toFixed(2)},-pose.z);
          // breathing, and the lift of each step
          transformed.y+=.012*pose.y*abs(sin(pose.x));
        }}`,
      vertexEnd: 'vWorld=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;',
      head: `uniform sampler2D shade;uniform float boxM,sunBack;${COUNTRY_PLACE}`,
      light: 'float lit=texture2D(shade,placeOf(vWorld).xy/boxM+.5).r;reflectedLight.directDiffuse*=sunBack*lit;reflectedLight.indirectDiffuse*=1.3;',
    },
    { vertexColors: true },
  )

/** How far boots go into the snow: stood on top of it, they looked to hang over it. */
const BOOTS_IN_M = 0.06

/** Room for so many people, laid out afresh each frame. */
export class People {
  readonly mesh: THREE.InstancedMesh
  private readonly pose: THREE.InstancedBufferAttribute
  private readonly suit: THREE.InstancedBufferAttribute
  private readonly m4 = new THREE.Matrix4()
  private readonly q = new THREE.Quaternion()
  private readonly p = new THREE.Vector3()
  private readonly s = new THREE.Vector3()
  private readonly c = new THREE.Color()

  constructor(
    u: CountryUniforms,
    private readonly room: number,
  ) {
    const g = figure()
    this.pose = new THREE.InstancedBufferAttribute(new Float32Array(room * 4), 4)
    this.suit = new THREE.InstancedBufferAttribute(new Float32Array(room * 3), 3)
    g.setAttribute('pose', this.pose)
    g.setAttribute('suit', this.suit)
    this.mesh = new THREE.InstancedMesh(g, material(u), room)
    this.mesh.frustumCulled = false
    this.mesh.castShadow = this.mesh.receiveShadow = true
    this.lay([])
  }

  lay(all: readonly Person[]): void {
    const n = Math.min(all.length, this.room)
    for (let i = 0; i < n; i++) {
      const a = all[i]!
      const tall = 0.95 + 0.1 * pick(a.seed, 21)
      this.q.setFromAxisAngle(this.p.set(0, 1, 0), -a.heading)
      this.m4.compose(this.p.set(a.x, a.z - BOOTS_IN_M, -a.y), this.q, this.s.set(tall, tall, tall))
      this.mesh.setMatrixAt(i, this.m4)
      this.pose.setXYZW(i, a.step, a.going, a.lean, a.roped)
      this.c.set(SUITS[Math.floor(pick(a.seed, 22) * SUITS.length)]!)
      this.suit.setXYZ(i, this.c.r, this.c.g, this.c.b)
    }
    // one of no size when there's nobody, so what it takes to draw them is ready before anyone's met
    if (n === 0) this.mesh.setMatrixAt(0, this.m4.makeScale(0, 0, 0))
    this.mesh.count = Math.max(1, n)
    this.mesh.instanceMatrix.needsUpdate = this.pose.needsUpdate = this.suit.needsUpdate = true
  }

  dispose(): void {
    this.mesh.geometry.dispose()
    ;(this.mesh.material as THREE.Material).dispose()
    this.mesh.dispose()
  }
}
