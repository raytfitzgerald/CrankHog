import * as THREE from 'three'
import { overLava, type WalkSpot } from '@core/nature'
import { countryMaterial, HAZE, NOISE, type CountryUniforms } from '../country-shaders'
import type { ExtrasFrame } from '../kits'
import { BASALT } from './basalt'
import { lavaNow, SLAB_M } from './lava-now'
import { islandShader, SHOWN, type AllUniforms } from './light'

// What the lava does for a rider going over it: slabs of cooled rock come up ahead of the wheels and go down again
// behind, and embers rise round them. Both go by where the rider is on the way over (lava-ride.ts), so under Reduce
// Motion there's nothing here that moves by itself: the embers hold still.

/** A slab this often along the way, m, seen this far ahead and behind. */
const EVERY_M = 2
const AHEAD_M = 44
const BEHIND_M = 26
/** How far to the rider's side of the way the wheels run (TileMap's RIDER_LINE_M). */
const LINE_M = 1
const MOST = (Math.ceil((AHEAD_M + BEHIND_M) / EVERY_M) + 1) * 3

const rand = (n: number): number => {
  const s = Math.sin(n * 127.1) * 43758.5453
  return s - Math.floor(s)
}
const ease = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** One slab, 1 m from its middle to its edge: a broken-edged flat stone with a worn rim, its top at 0. */
function slab(): THREE.BufferGeometry {
  const SIDES = 11
  const rings: [r: number, y: number][] = [
    [0, 0.015],
    [0.55, 0.02],
    [0.88, 0],
    [1, -0.07],
    [1.04, -0.3],
    [0.8, -1.1],
  ]
  const at: number[] = []
  const index: number[] = []
  rings.forEach(([r, y], j) => {
    for (let i = 0; i < SIDES; i++) {
      const a = ((i + (rand(i + 3) - 0.5) * 0.55) / SIDES) * Math.PI * 2
      const out = r * (0.74 + 0.4 * rand(i + 40)) * (1 + (rand(i * 7 + j) - 0.5) * 0.08)
      at.push(Math.sin(a) * out, y + (j > 0 && j < 4 ? (rand(i * 3 + j * 11) - 0.5) * 0.05 : 0), Math.cos(a) * out)
      if (j === 0) continue
      const [p, q] = [(j - 1) * SIDES + i, (j - 1) * SIDES + ((i + 1) % SIDES)]
      index.push(p, p + SIDES, q, q, p + SIDES, q + SIDES)
    }
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  g.setIndex(index)
  // each face flat, as broken rock is
  const flat = g.toNonIndexed()
  flat.computeVertexNormals()
  return flat
}

export class LavaSlabs {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.MeshLambertMaterial>
  /** East, height, south and turn; then its size and how it tips. */
  private readonly at = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(THREE.DynamicDrawUsage)
  private readonly how = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(THREE.DynamicDrawUsage)

  constructor(shared: CountryUniforms) {
    const shape = slab()
    const g = new THREE.InstancedBufferGeometry()
    g.setAttribute('position', shape.getAttribute('position'))
    g.setAttribute('normal', shape.getAttribute('normal'))
    g.setAttribute('slabAt', this.at)
    g.setAttribute('slabHow', this.how)
    g.instanceCount = 0
    const m = countryMaterial(shared, {
      name: 'island-slab',
      vertexHead: `attribute vec4 slabAt,slabHow;varying vec3 vTone;varying float vUp;
        vec3 slabTurn(vec3 p){float c=cos(slabAt.w),s=sin(slabAt.w);p=vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x);
          p.xy=mat2(1.,-slabHow.y,slabHow.y,1.)*p.xy;p.zy=mat2(1.,-slabHow.z,slabHow.z,1.)*p.zy;return p;}`,
      vertexNormal: 'objectNormal=slabTurn(objectNormal);',
      vertex: 'float wide=.82+.36*fract(slabAt.w*3.7);vUp=transformed.y+slabHow.w;transformed=slabTurn(transformed*vec3(slabHow.x*wide,1.,slabHow.x/wide))+slabAt.xyz;vTone=vec3(.62,.58,.56);',
      head: 'varying vec3 vTone;varying float vUp;',
      // dry black rock: no moss grows out here
      facing: BASALT.replace('step(vTone.r,vTone.g*1.02)', '0.'),
      light: /* glsl */ `
        // hot where it sits in the lava, and in a few cracks
        {vec2 P=(vWorld-frame.xyz).xz;float crack=smoothstep(.035,.0,abs(fb(P*1.9)-.5))*smoothstep(.45,.6,fb(P*.7+3.));
        totalEmissiveRadiance+=vec3(3.4,.62,.06)*(smoothstep(.15,.0,vUp)*(.3+.7*smoothstep(.07,.0,vUp))+crack*.5);}`,
    })
    this.mesh = new THREE.Mesh(g, m)
    this.mesh.frustumCulled = false
    this.mesh.receiveShadow = true
    this.mesh.visible = false
  }

  update(): void {
    const { way, m } = lavaNow
    let n = 0
    if (way) {
      for (let row = Math.ceil((m - BEHIND_M) / EVERY_M); row * EVERY_M < m + AHEAD_M; row++) {
        const on = way.at(row * EVERY_M)
        if (!on) continue
        const off = row * EVERY_M - m
        // up out of the lava well before the wheels get there, and gone soon after
        const up = ease(AHEAD_M, 17, off) * ease(-BEHIND_M, -7, off)
        if (up <= 0) continue
        n = this.lay(n, on, LINE_M + (rand(row) - 0.5) * 0.5, 1.5 + rand(row + 9) * 0.35, row, up)
        if (rand(row + 70) > 0.42) n = this.lay(n, on, LINE_M + 2.3 + rand(row + 21) * 1.3, 0.5 + rand(row + 31) * 0.6, row + 0.3, up)
        if (rand(row + 90) > 0.42) n = this.lay(n, on, LINE_M - 2.3 - rand(row + 41) * 1.3, 0.5 + rand(row + 51) * 0.6, row + 0.6, up)
      }
    }
    this.mesh.geometry.instanceCount = n
    this.mesh.visible = n > 0
    if (n > 0) this.at.needsUpdate = this.how.needsUpdate = true
  }

  /** One slab beside the way at `side` metres to its right, `up` of the way out of the lava. */
  private lay(n: number, on: WalkSpot, side: number, size: number, seed: number, up: number): number {
    const x = on.x + Math.cos(on.heading) * side
    const y = on.y - Math.sin(on.heading) * side
    if (n >= MOST || !overLava(x, y)) return n
    const lava = lavaNow.ground(x, y)
    const tip = (1 - up) * 0.55
    // the ones it's ridden on are up at the wheels, and the ones beside it float in the lava
    const top = Math.abs(side - LINE_M) > 1 ? lava + 0.08 + rand(seed + 5) * 0.1 : on.z + SLAB_M - rand(seed + 5) * 0.015
    const z = top - (1 - up) * 1.3
    this.at.setXYZW(n, x, z, -y, rand(seed + 1) * 6.28)
    this.how.setXYZW(n, size, (rand(seed + 2) - 0.5) * (0.03 + tip), (rand(seed + 3) - 0.5) * (0.03 + tip), z - lava)
    return n + 1
  }
}

/** How many embers, how far round the rider, m, and how high they go. */
const EMBERS = 420
const ROUND_M = 34
const HIGH_M = 9

const EMBER_VERTEX = /* glsl */ `
attribute vec4 born;
uniform float seconds,much;uniform vec3 eye,middle;uniform vec4 frame;
varying vec2 vUv;varying float vHot;varying vec3 vWorld;
void main(){
  float life=2.6+born.w*3.4,u=fract(born.z+seconds/life),n=floor(born.z+seconds/life);
  // each stays where it was born as the rider goes by, and is born again somewhere round them
  vec2 at=fract(born.xy+vec2(sin(n*12.9+born.w*40.),cos(n*7.3+born.w*60.))*.5)*${ROUND_M.toFixed(1)};
  vec2 off=mod(at-middle.xz+${(ROUND_M / 2).toFixed(1)},${ROUND_M.toFixed(1)})-${(ROUND_M / 2).toFixed(1)};
  vec3 c=vec3(middle.x+off.x,middle.y-.2+u*${HIGH_M.toFixed(1)}*(.35+.65*born.w),middle.z+off.y);
  c.xz+=vec2(sin(seconds*1.7+born.w*50.),cos(seconds*1.3+born.x*50.))*.35*u;
  vec3 w=(modelMatrix*vec4(c,1.)).xyz,to=normalize(eye-w);float d=length(eye-w);
  vec3 right=normalize(cross(vec3(0.,1.,0.),to)),up=cross(to,right);
  float edge=smoothstep(.5,.36,length(off)/${ROUND_M.toFixed(1)});
  vHot=smoothstep(0.,.08,u)*pow(1.-u,1.5)*edge*smoothstep(born.y-.15,born.y+.05,much)*smoothstep(.8,2.4,d);
  float r=(.022+.045*born.w*born.w)*max(1.,d/14.);
  vUv=position.xy*2.;vWorld=w+(right*position.x+up*position.y)*2.*r*step(.004,vHot);
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}`

const EMBER_FRAGMENT = /* glsl */ `
${NOISE}${HAZE}
varying vec2 vUv;varying float vHot;varying vec3 vWorld;
void main(){
  float r=dot(vUv,vUv);if(r>1.)discard;
  float k=pow(1.-r,1.6)*vHot;
  gl_FragColor=vec4(mix(vec3(3.4,.8,.08),vec3(6.,3.2,.9),k)*k,k);${SHOWN}
}`

/** Embers off the lava: a few while the power's held beside it, and more over it. */
export function lavaEmbers(u: AllUniforms): { mesh: THREE.Mesh; update: (f: ExtrasFrame) => void } {
  const g = new THREE.InstancedBufferGeometry()
  const card = new THREE.PlaneGeometry(1, 1)
  g.setAttribute('position', card.getAttribute('position'))
  g.setIndex(card.getIndex())
  g.setAttribute('born', new THREE.InstancedBufferAttribute(Float32Array.from({ length: EMBERS * 4 }, (_, i) => rand(i * 1.37 + 5)), 4))
  g.instanceCount = EMBERS
  const middle = { value: new THREE.Vector3() }
  const much = { value: 0 }
  const m = islandShader({ ...u, middle, much } as AllUniforms, EMBER_VERTEX, EMBER_FRAGMENT, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  const mesh = new THREE.Mesh(g, m)
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.renderOrder = 9
  return {
    mesh,
    update: (f) => {
      const { way, hold, over, x, y, z } = lavaNow
      much.value = Math.max(hold * 0.5, over)
      mesh.visible = much.value > 0.02
      // round the camera until the rider's place is known
      if (way) middle.value.set(x, z, -y)
      else middle.value.set(f.x, f.z - 1.6, -f.y)
    },
  }
}
