import * as THREE from 'three'
import type { Ribbon } from '@core/nature/cindermaw-find'
import { PLACES } from '@core/nature/cindermaw-places'
import { FALLS_AT } from '@core/nature/cindermaw-shape'
import { HAZE, NOISE } from '../country-shaders'
import { islandShader, SHOWN, type AllUniforms } from './light'

// What comes down a wall on the island: the jungle's falls, and lava into the
// crater's lake. Each is a ribbon from cindermaw-places.ts, and all of what
// moves is in its shader.

const VERTEX = /* glsl */ `attribute float wide;varying vec3 vWorld;varying vec2 vUv;varying float vWide;
void main(){vUv=uv;vWide=wide;vWorld=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}`

/** `u` runs from -1 to 1 across, `v` is metres down it. */
function ribbons(all: readonly Ribbon[], across: (r: Ribbon, i: number) => readonly [number, number], spread: number, bulge: number): THREE.BufferGeometry {
  const at: number[] = []
  const uv: number[] = []
  const wide: number[] = []
  const idx: number[] = []
  const SIDES = [-1, -0.5, 0, 0.5, 1]
  for (const ribbon of all) {
    let down = 0
    ribbon.line.forEach((p, i) => {
      const was = ribbon.line[i - 1]
      if (was) down += Math.hypot(p[0] - was[0], p[1] - was[1], p[2] - was[2])
      const [ax, ay] = across(ribbon, i)
      const w = (ribbon.wide / 2) * (1 + spread * (i / (ribbon.line.length - 1)))
      for (const s of SIDES) {
        at.push(p[0] + ax * s * w, p[2] + (1 - s * s) * bulge, -(p[1] + ay * s * w))
        uv.push(s, down)
        wide.push(w * 2)
      }
      if (!i) return
      const k = at.length / 3 - SIDES.length * 2
      for (let j = 0; j < SIDES.length - 1; j++) idx.push(k + j, k + j + SIDES.length, k + j + 1, k + j + 1, k + j + SIDES.length, k + j + SIDES.length + 1)
    })
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setAttribute('wide', new THREE.Float32BufferAttribute(wide, 1))
  g.setIndex(idx)
  g.computeBoundingSphere()
  return g
}

const WATER = /* glsl */ `
${NOISE}${HAZE}
varying vec3 vWorld;varying vec2 vUv;varying float vWide;uniform vec3 sunLight,skyLight;uniform float seconds;
void main(){
  float x=vUv.x*vWide*.5,y=vUv.y,t=seconds;
  // it falls faster the further it's come, in threads that part and meet
  float fall=sqrt(y*4.+1.)*6.-t*17.;
  float a=ns(vec2(x*1.5+vWide*3.,fall*.16)),b=ns2(vec2(x*4.2,fall*.42+3.)),k=fb(vec2(x*.6+vWide,fall*.07));
  float edge=1.-smoothstep(.45,1.,abs(vUv.x)+(a-.5)*.55);
  float al=edge*smoothstep(.22,.55,a*.5+k*.45+b*.22)*smoothstep(0.,1.5,y);
  vec3 L=sunLight*(.10+.12*max(toSun.y,0.))+skyLight*.28;
  vec3 c=mix(vec3(.55,.68,.72),vec3(.97),smoothstep(.35,.7,b*.5+a*.5))*L;
  gl_FragColor=vec4(hazed(c,vWorld),min(al*1.25,.95));${SHOWN}
}`

const LAVA = /* glsl */ `
${NOISE}${HAZE}
varying vec3 vWorld;varying vec2 vUv;varying float vWide;uniform float seconds,glow;uniform vec3 sunLight,skyLight;
void main(){
  float x=vUv.x*vWide*.5,y=vUv.y-seconds*1.1;
  float a=fb(vec2(x*.35+vWide,y*.09)),b=ns(vec2(x*1.1,y*.28));
  float hot=(1.-abs(vUv.x))*1.15+(a-.5)*1.3+(b-.5)*.55;
  if(hot<.12)discard;
  float h=smoothstep(.2,.95,hot);
  vec3 crust=vec3(.035,.03,.028)*(sunLight*.12+skyLight*.3);
  vec3 c=mix(crust,mix(vec3(.10,.012,.002),vec3(4.4,1.25,.17),h*h)*glow*1.25,smoothstep(.12,.42,hot));
  gl_FragColor=vec4(hazed(c,vWorld),1.);${SHOWN}
}`

export function islandFalls(u: AllUniforms): THREE.Mesh[] {
  const along = [FALLS_AT.oy, -FALLS_AT.ox] as const
  const water = new THREE.Mesh(
    ribbons(PLACES.falls, () => along, 0.7, 0),
    islandShader(u, VERTEX, WATER, { transparent: true, side: THREE.DoubleSide, depthWrite: false }),
  )
  water.renderOrder = 7
  const lava = new THREE.Mesh(
    ribbons(
      PLACES.lavaFalls,
      ({ line }, i) => {
        const [a, b] = [line[Math.max(0, i - 2)]!, line[Math.min(line.length - 1, i + 2)]!]
        const l = Math.hypot(b[0] - a[0], b[1] - a[1])
        return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]
      },
      0.35,
      0.8,
    ),
    islandShader(u, VERTEX, LAVA, { side: THREE.DoubleSide }),
  )
  lava.renderOrder = 2
  return [water, lava]
}
