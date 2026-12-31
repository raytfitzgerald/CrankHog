import { noise } from '@core/nature'
import { RIVER } from '@core/nature/bristlefern-river'
import * as THREE from 'three'
import { HAZE, NOISE } from '../country-shaders'
import { coastShader, SHOWN, type CoastUniforms } from './light'
import type { PuffSpot } from './flames'

// The river the road follows out of the forest, and the horseshoe it comes
// over. What moves is in the shaders.

const VERTEX = /* glsl */ `varying vec3 vWorld;varying vec2 vRun;void main(){vRun=uv;vWorld=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}`

const HEAD = `${NOISE}${HAZE}
varying vec3 vWorld;varying vec2 vRun;uniform vec3 sunLight,skyLight,horizon,mid;uniform float seconds;`

const FALLING = /* glsl */ `
${HEAD}
void main(){
  float x=vRun.x,y=vRun.y,t=seconds,fall=sqrt(max(y,0.)*4.+1.)*2.4-t*7.;
  float a=fb(vec2(x*1.7+fb(vec2(x*.6,y*.05))*2.,fall*.32)),b=fb(vec2(x*5.,fall*.8+3.));
  float e=smoothstep(0.,.8,1.-abs(x)/7.5+(a-.5)*.9),al=e*smoothstep(.22,.5,a*.55+b*.5+.12);
  vec3 L=sunLight*(.08+.14*max(toSun.y,0.))+skyLight*.30;
  gl_FragColor=vec4(hazed(mix(vec3(.46,.57,.60),vec3(.96,.98,.98),smoothstep(.3,.65,a*.6+b*.5))*L,vWorld),al*.96);${SHOWN}
}`

const RUNNING = /* glsl */ `
${HEAD}
void main(){
  float t=seconds;vec2 r=vec2(vRun.x,vRun.y-t*2.6);vec3 v=normalize(eye-vWorld);
  float n=fb(vec2(r.x*.55+fb(vRun*.12)*2.,r.y*.16)),n2=fb(vec2(r.x*2.2,r.y*.7)+n*2.);
  float foam=smoothstep(.52,.66,n*.6+n2*.5+.06*smoothstep(4.,8.,abs(vRun.x)));
  vec3 L=sunLight*max(toSun.y,.05)*.28+skyLight*.32;
  vec3 N=normalize(vec3((n-.5)*.7,1.,(n2-.5)*.7));
  vec3 c=mix(vec3(.030,.085,.070),vec3(.085,.15,.11),n2)*L;
  c=mix(c,mix(horizon,mid,smoothstep(0.,.5,abs(reflect(-v,N).y))),.04+.6*pow(1.-max(dot(N,v),0.),4.));
  c=mix(c,vec3(.80,.86,.85)*L,foam);
  gl_FragColor=vec4(hazed(c,vWorld),1.);${SHOWN}
}`

/** Its lip and its foot: where the river drops the most. */
function drop(): { top: readonly [number, number, number]; foot: readonly [number, number, number] } {
  let k = 1
  const down = (i: number) => RIVER[i - 1]![2] - RIVER[i]![2]
  for (let i = 2; i < 200; i++) if (down(i) > down(k)) k = i
  let [i0, i1] = [k, k]
  while (down(i0 - 1) > 1) i0--
  while (down(i1 + 1) > 1) i1++
  return { top: RIVER[i0 - 1]!, foot: RIVER[i1 + 1]! }
}

/** The four threads of it: how far along the rim, half its width, how far it falls, and which part of the noise it wears. */
const THREADS = [[0, 7.5, 1, 0], [-15, 2.4, 0.96, 3], [17, 1.8, 0.93, 8], [25, 1.2, 0.9, 11]] as const

function ribbon(at: number[], uv: number[], idx: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeBoundingSphere()
  return g
}

export function waterfall(u: CoastUniforms): THREE.Mesh {
  const { top, foot } = drop()
  const l = Math.hypot(foot[0] - top[0], foot[1] - top[1])
  const [ux, uy] = [(foot[0] - top[0]) / l, (foot[1] - top[1]) / l]
  const at: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  const steps = 32
  for (const [off, wide, far, seed] of THREADS) {
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const z = top[2] - (top[2] - foot[2] + 2) * Math.pow(t, 1.5) * far
      const out = l * (0.25 + 0.75 * Math.sqrt(t)) * 0.9 + 2.5
      for (const s of [-1, -0.5, 0, 0.5, 1]) {
        const across = off + s * wide * (0.8 + 0.5 * t)
        const k = at.length / 3
        at.push(top[0] + ux * out - uy * across, z + (1 - s * s) * 0.6, -(top[1] + uy * out + ux * across))
        uv.push(s * 7.5, top[2] - z + seed * 31)
        if (i < steps && s < 1) idx.push(k, k + 1, k + 5, k + 1, k + 6, k + 5)
      }
    }
  }
  const mesh = new THREE.Mesh(ribbon(at, uv, idx), coastShader(u, VERTEX, FALLING, { transparent: true, depthWrite: false, side: THREE.DoubleSide }))
  mesh.renderOrder = 7
  return mesh
}

/** The spray at its foot. */
export function spray(): PuffSpot[] {
  const { top, foot } = drop()
  const l = Math.hypot(foot[0] - top[0], foot[1] - top[1])
  const [ux, uy] = [(foot[0] - top[0]) / l, (foot[1] - top[1]) / l]
  return Array.from({ length: 16 }, (_, i) => {
    const a = noise(i * 3.1, 1.5) * 12
    const r = noise(i * 5.3, 4.5) * 26
    const out = 6 + r * 0.8
    const [x, y] = [foot[0] + ux * out + Math.cos(a) * r * 0.5, foot[1] + uy * out + Math.sin(a) * r * 0.5]
    return { x, y: foot[2] + 3 + noise(i * 2.7, 8.5) * 14, z: -y, size: 18 + 22 * noise(i * 1.9, 2.5) }
  })
}

const RIVER_CHUNK = 40

/** The river in lengths of about 1.4 km, so only what's in view is drawn. */
export function river(u: CoastUniforms): THREE.Mesh[] {
  const m = coastShader(u, VERTEX, RUNNING, { side: THREE.DoubleSide })
  const all: THREE.Mesh[] = []
  for (let from = 0; from < RIVER.length - 1; from += RIVER_CHUNK) {
    const at: number[] = []
    const uv: number[] = []
    const idx: number[] = []
    let run = false
    for (let i = from; i <= Math.min(from + RIVER_CHUNK, RIVER.length - 1); i++) {
      const [a, b] = [RIVER[Math.max(0, i - 1)]!, RIVER[Math.min(RIVER.length - 1, i + 1)]!]
      const here = RIVER[i]!
      // where it falls, the waterfall is all there is
      if (Math.abs(a[2] - b[2]) > 6) {
        run = false
        continue
      }
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      const k = at.length / 3
      for (const s of [-9, -3, 3, 9]) {
        at.push(here[0] - ((b[1] - a[1]) / l) * s, here[2] - 0.35, -(here[1] + ((b[0] - a[0]) / l) * s))
        uv.push(s, i * 36)
      }
      if (run) for (let e = 0; e < 3; e++) idx.push(k - 4 + e, k + e, k - 3 + e, k - 3 + e, k + e, k + 1 + e)
      run = true
    }
    if (!idx.length) continue
    const mesh = new THREE.Mesh(ribbon(at, uv, idx), m)
    mesh.renderOrder = 2
    all.push(mesh)
  }
  return all
}
