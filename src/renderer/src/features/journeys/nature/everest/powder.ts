import { pick, smooth } from '@core/nature/noise'
import * as THREE from 'three'
import { COUNTRY_PLACE, countryMaterial, type CountryUniforms } from '../country-shaders'
import type { KitContext } from '../kits'

// Snow in the air a long way off: the plume the wind tears off the summit, and
// now and then an avalanche going down a face across the valley.

const PLUME = 22
const SLIDE = 26
const PLUME_LONG_M = 900
const PLUME_MPS = 17
/** The plume's only seen from below: up there you'd be stood in it. */
const PLUME_TO_M = [10_700, 11_500] as const
const FIRST_S = 45
const EVERY_S = 210
const LASTS_S = 34
/** How far off an avalanche comes down. */
const NEAR_M = 1_100
const FAR_M = 2_600
const STEEP = 0.7
/** How wide and how high the climber sees ahead: radians from side to side, and up for each metre off. */
const LOOK = 1.05
const HIGH = 0.45
const STEP_M = 50
const STEPS = 14
const LEAST_DROP_M = 260

const material = (u: CountryUniforms): THREE.MeshLambertMaterial =>
  countryMaterial(
    u,
    {
      name: 'everest-powder',
      vertexHead: 'attribute vec4 puff;varying vec2 vPuff;varying vec3 vSeed;',
      // each faces the camera from where it is, as the camera itself is only a matrix
      vertex: /* glsl */ `
        vec3 mid=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz,off=normalize(mid-eye),right=normalize(cross(off,vec3(0.,1.,0.))),over=cross(right,off);
        vPuff=position.xy*2.;vSeed=puff.xyz;`,
      vertexEnd: /* glsl */ `
        vec3 on=mid+right*position.x*puff.w*1.25+over*position.y*puff.w;vWorld=on;
        mvPosition=viewMatrix*vec4(on,1.);gl_Position=projectionMatrix*mvPosition;`,
      head: `varying vec2 vPuff;varying vec3 vSeed;uniform sampler2D shade;uniform float boxM,sunBack;${COUNTRY_PLACE}`,
      colour: /* glsl */ `
        vec2 q=vPuff*.42+vSeed.yz*7.;float n=fb(q)*.45+fb(q*2.3+3.)*.3+fb(q*6.1+5.)*.25,r=length(vPuff);
        diffuseColor.rgb=vec3(.86,.885,.92);
        diffuseColor.a=vSeed.x*(1.-smoothstep(.35,1.,r+(n-.5)*1.5))*smoothstep(.2,.48,n+.3*(1.-r));
        if(diffuseColor.a<.004)discard;`,
      // round as a cloud is
      facing: 'float n0=fb(vPuff*1.1+vSeed.yz*5.)*.6+fb(vPuff*3.1+vSeed.zy*9.)*.4;vec3 v=normalize(eye-vWorld);vec3 a=normalize(cross(vec3(0.,1.,0.),v));normal=normalize(v*.55+a*vPuff.x*.7+vec3(0.,1.,0.)*(vPuff.y*.45+(n0-.5)*2.2+.6));',
      light: 'float lit=texture2D(shade,placeOf(vWorld).xy/boxM+.5).r;reflectedLight.directDiffuse*=sunBack*mix(.25,1.,lit);reflectedLight.indirectDiffuse*=2.;',
    },
    { transparent: true, depthWrite: false },
  )

export class Powder {
  readonly mesh: THREE.InstancedMesh
  private readonly puff: THREE.InstancedBufferAttribute
  private readonly m4 = new THREE.Matrix4()
  private next = FIRST_S
  private since = 0
  private tries = 0
  private slide: THREE.Vector3[] = []

  constructor(
    private readonly c: KitContext,
    private readonly top: { x: number; y: number; z: number },
  ) {
    const g = new THREE.PlaneGeometry(1, 1)
    this.puff = new THREE.InstancedBufferAttribute(new Float32Array((PLUME + SLIDE) * 4), 4)
    g.setAttribute('puff', this.puff)
    this.mesh = new THREE.InstancedMesh(g, material(c.u), PLUME + SLIDE)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 5
  }

  /** `m` how far up the way the climber is, `heading` the way they look, `seconds` still under Reduce Motion. */
  update(at: { x: number; y: number; z: number; m: number; heading: number; seconds: number }): void {
    const seen = smooth(PLUME_TO_M[1], PLUME_TO_M[0], at.m)
    for (let k = 0; k < PLUME; k++) {
      const t = (k / PLUME + (at.seconds * PLUME_MPS) / PLUME_LONG_M) % 1
      const s = pick(k, 61)
      const far = t * PLUME_LONG_M
      // the wind's from the west, nearly always
      this.put(k, this.top.x + 12 + far, this.top.y - far * 0.12 + (s - 0.5) * 60 * t, this.top.z + 4 + far * 0.1 + (pick(k, 62) - 0.5) * 50 * t, 34 + 230 * t ** 0.8, seen * 0.62 * smooth(0, 0.06, t) * (1 - t) ** 1.3, k)
    }
    this.fall(at)
    this.puff.needsUpdate = this.mesh.instanceMatrix.needsUpdate = true
  }

  private put(i: number, x: number, y: number, z: number, size: number, thick: number, seed: number): void {
    this.mesh.setMatrixAt(i, this.m4.makeTranslation(x, z, -y))
    this.puff.setXYZW(i, thick, pick(seed, 63), pick(seed, 64), size)
  }

  private fall(at: { x: number; y: number; z: number; heading: number; seconds: number }): void {
    if (at.seconds > this.next && !this.slide.length) {
      const face = this.find(at)
      if (face) [this.slide, this.since] = [face, at.seconds]
    }
    const age = at.seconds - this.since
    if (this.slide.length && (age > LASTS_S || age < 0)) {
      this.slide = []
      this.next = at.seconds + EVERY_S * (0.7 + 0.6 * pick(++this.tries, 65))
    }
    for (let k = 0; k < SLIDE; k++) {
      const i = PLUME + k
      if (!this.slide.length) {
        this.put(i, at.x, at.y, at.z, 0, 0, k)
        continue
      }
      // the front runs ahead, and what it throws up hangs behind it
      const u = k / (SLIDE - 1)
      const front = 1 - (1 - Math.min(1, age / 17)) ** 1.6
      const along = front * (0.12 + 0.88 * u) * (this.slide.length - 1)
      const a = this.slide[Math.floor(along)]!
      const b = this.slide[Math.min(this.slide.length - 1, Math.floor(along) + 1)]!
      const t = along % 1
      const size = 42 + 110 * smooth(0, 16, age) * (0.5 + 0.8 * u) * (0.7 + 0.6 * pick(k, 66))
      this.put(i, a.x + (b.x - a.x) * t + (pick(k, 67) - 0.5) * size * 0.7, a.y + (b.y - a.y) * t + (pick(k, 68) - 0.5) * size * 0.7, a.z + (b.z - a.z) * t + size * 0.3 + age * 0.5, size, 1.15 * smooth(0, 1.5, age) * smooth(LASTS_S, 14, age), k + 40)
    }
  }

  /** A steep face ahead, in plain sight and long enough, looked for once a frame till there's one. */
  private find(at: { x: number; y: number; z: number; heading: number }): THREE.Vector3[] | null {
    const n = ++this.tries
    const turn = at.heading + (pick(n, 71) - 0.5) * LOOK
    const far = NEAR_M + (FAR_M - NEAR_M) * pick(n, 72)
    let [x, y] = [at.x + Math.sin(turn) * far, at.y + Math.cos(turn) * far]
    const ground = (a: number, b: number) => this.c.groundAt(a, b)
    const first = ground(x, y)
    if (first === null || first < at.z + 120 || first > at.z + far * HIGH) return null
    for (let k = 1; k < 12; k++) {
      const z = ground(at.x + ((x - at.x) * k) / 12.5, at.y + ((y - at.y) * k) / 12.5)
      if (z === null || z > at.z + ((first + 40 - at.z) * k) / 12.5) return null
    }
    const out: THREE.Vector3[] = []
    for (let k = 0; k < STEPS; k++) {
      const z = ground(x, y)
      const [e, w, no, s] = [ground(x + 25, y), ground(x - 25, y), ground(x, y + 25), ground(x, y - 25)]
      if (z === null || e === null || w === null || no === null || s === null) return null
      out.push(new THREE.Vector3(x, y, z))
      const [dx, dy] = [(w - e) / 50, (s - no) / 50]
      const steep = Math.hypot(dx, dy)
      if (k === 0 && steep < STEEP) return null
      if (steep < 0.12) break
      x += (dx / steep) * STEP_M
      y += (dy / steep) * STEP_M
    }
    return out[0]!.z - out[out.length - 1]!.z > LEAST_DROP_M ? out : null
  }

  dispose(): void {
    this.mesh.geometry.dispose()
    ;(this.mesh.material as THREE.Material).dispose()
    this.mesh.dispose()
  }
}
