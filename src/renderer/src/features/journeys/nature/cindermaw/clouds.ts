import * as THREE from 'three'
import { HAZE, NOISE } from '../country-shaders'
import { islandShader, SHOWN, type AllUniforms } from './light'

// Heaped white clouds over the sea, as an island like this makes for itself.
// Each is one card with its shape and shade worked out in the shader, in a
// ring far enough off that a card is all it takes.

const COUNT = 34
const NEAR_M = 9_000
const FAR_M = 34_000

const VERTEX = /* glsl */ `
attribute vec4 at;attribute vec3 form;
uniform vec3 eye;varying vec2 vUv;varying vec3 vWorld,vRight,vTo;varying vec2 vSeed;varying float vShown;
void main(){
  vec3 w=(modelMatrix*vec4(at.xyz,1.)).xyz,to=eye-w;to.y=0.;to=normalize(to);
  vec3 right=vec3(to.z,0.,-to.x);
  vUv=vec2(position.x*2.,position.y+.5);vRight=right;vTo=to;vSeed=vec2(at.w,form.z);vShown=1.;
  vWorld=w+right*position.x*form.x+vec3(0.,1.,0.)*(position.y+.5)*form.y;
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
  // however far off, it's never cut away
  gl_Position.z=min(gl_Position.z,gl_Position.w*.999999);
}`

const FRAGMENT = /* glsl */ `
${NOISE}${HAZE}
uniform vec3 sunLight,skyLight,cloud,cloudShade,horizon;uniform float low;
varying vec2 vUv;varying vec3 vWorld,vRight,vTo;varying vec2 vSeed;
// how much cloud there is at a place on the card: heaps on a flat bottom
float heaps(vec2 p){
  float x=p.x*vSeed.y;
  float top=(.35+.75*fb(vec2(x*.55+vSeed.x,vSeed.x*.7)))*(1.-pow(abs(p.x),2.6));
  float h=top-p.y;
  return h*1.5+(fb(vec2(x*1.15,p.y*2.1)+vSeed.x)-.5)*.75+(ns(vec2(x*3.4,p.y*6.2)+vSeed.x)-.5)*.17;
}
void main(){
  float e=heaps(vUv);
  float floor2=smoothstep(.0,.12,vUv.y+(fb(vec2(vUv.x*vSeed.y*1.4,3.+vSeed.x))-.5)*.10);
  float al=smoothstep(.10,.34,e)*floor2*smoothstep(1.,.86,abs(vUv.x));
  if(al<.01)discard;
  // lit from the sun's side: less cloud that way is more light
  vec2 s=vec2(dot(toSun,vRight),max(toSun.y,.18));s=normalize(s)*.085;
  float open=clamp((e-heaps(vUv+s))*2.6+.45,0.,1.);
  float lit=open*(.45+.55*smoothstep(.0,.55,vUv.y));
  vec3 shade=mix(skyLight*.36+vec3(.02),cloudShade*1.05,low),bright=mix(sunLight*.30+skyLight*.18,cloud*1.45,low);
  vec3 c=mix(shade,bright,lit);
  // through the edge toward the sun
  c+=sunLight*.10*pow(max(dot(-vTo,toSun),0.),6.)*(1.-smoothstep(.2,.6,e));
  float d=length(vWorld-eye);
  c=mix(c,horizon*.95,(1.-exp(-d/42000.))*.75);
  gl_FragColor=vec4(c,al*.96);${SHOWN}
}`

export function islandClouds(u: AllUniforms): THREE.Mesh {
  const dice = (k: number) => Math.abs((Math.sin(k * 78.233 + 1.7) * 43758.5453) % 1)
  // the furthest first, so nearer ones go over them
  const all = Array.from({ length: COUNT }, (_, i) => {
    const far = Math.sqrt(dice(i)) * (FAR_M - NEAR_M) + NEAR_M
    const a = ((i + dice(i + 50) * 0.8) / COUNT) * Math.PI * 2 * 7
    const wide = (0.16 + 0.2 * dice(i + 90)) * far
    return { far, a, wide, high: wide * (0.3 + 0.24 * dice(i + 130)), base: 900 + 650 * dice(i + 170), seed: dice(i + 210) * 29 }
  }).sort((p, q) => q.far - p.far)
  const g = new THREE.InstancedBufferGeometry()
  const card = new THREE.PlaneGeometry(1, 1)
  g.setAttribute('position', card.getAttribute('position'))
  g.setIndex(card.getIndex())
  g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(all.flatMap((c) => [Math.sin(c.a) * c.far, c.base, Math.cos(c.a) * c.far, c.seed])), 4))
  g.setAttribute('form', new THREE.InstancedBufferAttribute(new Float32Array(all.flatMap((c) => [c.wide, c.high, 1.6 + dice(c.seed) * 1.6])), 3))
  g.instanceCount = COUNT
  const m = new THREE.Mesh(g, islandShader(u, VERTEX, FRAGMENT, { transparent: true, depthWrite: false, side: THREE.DoubleSide }))
  m.frustumCulled = false
  // over the sky (5), under the lakes (6)
  m.renderOrder = 5.5
  return m
}
