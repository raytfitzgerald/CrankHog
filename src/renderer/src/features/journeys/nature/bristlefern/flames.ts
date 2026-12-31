import * as THREE from 'three'
import { HAZE, NOISE } from '../country-shaders'
import { coastShader, SHOWN, type CoastUniforms } from './light'

// Fire, smoke and the falls' spray: soft pictures that turn to the camera, all
// of a kind in one draw. They hold still under Reduce Motion, as `seconds` does.

export type Puff = 'fire' | 'smoke' | 'spray'

export interface PuffSpot {
  x: number
  y: number
  z: number
  /** How wide it is, m. A fire is twice as tall as it's wide, smoke four times. */
  size: number
}

const VERTEX = /* glsl */ `
attribute vec4 spot;uniform float tall,lift;varying vec2 vUv;varying vec3 vWorld;varying float vSeed;uniform vec3 eye;
void main(){
  vUv=uv;vSeed=fract(spot.x*.37+spot.z*.61)*40.;
  vec3 w=(modelMatrix*vec4(spot.xyz,1.)).xyz,v=eye-w;vec2 f=normalize(v.xz+1e-4);
  vec3 r=vec3(f.y,0.,-f.x);
  vWorld=w+r*position.x*spot.w+vec3(0.,1.,0.)*(position.y+lift)*spot.w*tall;
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}`

const HEAD = `${NOISE}${HAZE}
varying vec2 vUv;varying vec3 vWorld;varying float vSeed;uniform vec3 sunLight,skyLight;uniform float seconds,fire;`

const PICTURE: Readonly<Record<Puff, string>> = {
  // a flame in the lower middle of its square, and the glow round it
  fire: /* glsl */ `
    float x=(vUv.x-.5)*4.,y=vUv.y*2.-.35,t=seconds;
    float a=fb(vec2(x*2.4+vSeed,y*1.5-t*1.9)),b=ns(vec2(x*5.+vSeed,y*3.-t*3.4));
    float w=.42*(1.-y*.62)*smoothstep(-.12,.12,y);
    float f=smoothstep(0.,.30,w-abs(x+(a-.5)*y*1.1)+(b-.5)*.22*y)*smoothstep(1.45,.35,y+(b-.5)*.5);
    float halo=exp(-(x*x*1.1+(y-.4)*(y-.4)*2.2)*1.9)*.33*smoothstep(0.,.1,vUv.y)*smoothstep(1.,.75,vUv.y)*smoothstep(.5,.3,abs(vUv.x-.5));
    vec3 c=(mix(vec3(1.9,.34,.04),vec3(3.2,1.9,.6),smoothstep(.25,.95,f))*f+vec3(1.,.42,.12)*halo)*fire;
    gl_FragColor=vec4(c*exp(-length(vWorld-eye)/hazeM),0.);`,
  smoke: /* glsl */ `
    float x=(vUv.x-.5)*2.,y=vUv.y,t=seconds;
    x-=y*y*.55;
    float a=fb(vec2(x*1.6+vSeed,y*5.-t*.35)),b=fb(vec2(x*4.+vSeed,y*12.-t*.7));
    float w=.10+.42*y,s=smoothstep(w,w*.2,abs(x+(a-.5)*.5*y))*smoothstep(0.,.08,y)*smoothstep(1.,.35,y)*(.35+.9*b);
    gl_FragColor=vec4(hazed(vec3(.34,.33,.31)*(sunLight*.16+skyLight*.34),vWorld),s*.42);`,
  spray: /* glsl */ `
    vec2 p=vUv*2.-1.;float t=seconds;
    float a=fb(p*1.3+vSeed+vec2(t*.05,-t*.12)),r=length(p*vec2(1.,1.15));
    gl_FragColor=vec4(hazed(vec3(.80,.86,.86)*(sunLight*.13+skyLight*.30),vWorld),smoothstep(1.,.1,r+(a-.5)*.9)*.17);`,
}

const TALL: Readonly<Record<Puff, readonly [tall: number, lift: number]>> = { fire: [2, 0.33], smoke: [4, 0.5], spray: [1, 0] }

export function puffs(u: CoastUniforms, kind: Puff, spots: readonly PuffSpot[]): THREE.Mesh {
  const g = new THREE.InstancedBufferGeometry()
  const quad = new THREE.PlaneGeometry(1, 1)
  g.setAttribute('position', quad.getAttribute('position'))
  g.setAttribute('uv', quad.getAttribute('uv'))
  g.setIndex(quad.getIndex())
  g.setAttribute('spot', new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap((s) => [s.x, s.y, s.z, s.size])), 4))
  g.instanceCount = spots.length
  const box = new THREE.Box3()
  for (const s of spots) box.expandByPoint(new THREE.Vector3(s.x, s.y, s.z))
  g.boundingSphere = box.getBoundingSphere(new THREE.Sphere())
  g.boundingSphere.radius += Math.max(...spots.map((s) => s.size)) * 4
  const [tall, lift] = TALL[kind]
  const m = coastShader({ ...u, tall: { value: tall }, lift: { value: lift } }, VERTEX, `${HEAD}void main(){${PICTURE[kind]}${SHOWN}}`, {
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    ...(kind === 'fire' && { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }),
  })
  const mesh = new THREE.Mesh(g, m)
  mesh.renderOrder = kind === 'fire' ? 9 : 8
  return mesh
}
