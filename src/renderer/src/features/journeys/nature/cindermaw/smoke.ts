import * as THREE from 'three'
import { PLACES } from '@core/nature/cindermaw-places'
import { CONE, FALLS, FALLS_AT, LAVA_LAKE } from '@core/nature/cindermaw-shape'
import { HAZE, NOISE } from '../country-shaders'
import { islandShader, SHOWN, type AllUniforms } from './light'

// The crater's smoke, the steam out of the old lava, and the mist where the
// falls land. All of it is one draw of soft round cards that turn to the
// camera: each rises, spreads and thins out over its life, worked out from the
// clock alone, so Reduce Motion holds it where it is.

/** Where the wind takes it, m a metre up. */
const WIND = [0.75, 0.35] as const

interface Column {
  at: readonly [x: number, y: number, z: number]
  /** How wide it starts, how high it goes, how far apart its cards are born, s of its life. */
  wide: number
  high: number
  cards: number
  lifeS: number
  /** How much of what's behind it goes: 0 to 1. */
  thick: number
  /** How far off it's still drawn, m. */
  reach: number
  /** How much lava lights it from below, how grey it is, and how much the wind has of it. */
  hot: number
  grey: number
  lean: number
}

const { x: fx, y: fy, ox, oy } = FALLS_AT

const COLUMNS: readonly Column[] = [
  { at: [CONE.x - 30, CONE.y + 40, LAVA_LAKE.z - 20], wide: 95, high: 1500, cards: 34, lifeS: 150, thick: 0.62, reach: 60_000, hot: 1, grey: 0.72, lean: 1 },
  { at: [fx - ox * 21, fy - oy * 21, FALLS.z - 3], wide: 13, high: 30, cards: 9, lifeS: 14, thick: 0.34, reach: 1200, hot: 0, grey: 1, lean: 0.4 },
  ...PLACES.vents.map(
    ([x, y, z, size]): Column => ({ at: [x, y, z - 0.5], wide: 1.1 * size, high: 17 * size, cards: 8, lifeS: 9 + size * 2, thick: 0.5, reach: 1100, hot: 0, grey: 0.95, lean: 0.8 }),
  ),
]

const VERTEX = /* glsl */ `
attribute vec3 at;attribute vec4 how;attribute vec4 air;attribute vec2 born;
uniform float seconds;uniform vec3 eye;uniform vec4 frame;
varying vec2 vUv;varying vec3 vWorld,vRight,vUp,vTo;varying float vThick,vAge,vSeed;varying vec2 vTint;
void main(){
  float u=fract(born.x+seconds/air.x),h=how.y*u;
  vec3 c=at;c.y+=h;
  c.xz+=vec2(${WIND[0].toFixed(2)},${(-WIND[1]).toFixed(2)})*h*pow(u,.45)*air.w;
  float r=how.x*(.75+how.y/how.x*u*.155+u*.5)*(.8+.45*born.y);
  // apart from the middle, more so the higher it is
  float a=born.y*40.;c.xz+=vec2(sin(a),cos(a))*r*.38*(.4+u);
  vec3 w=(modelMatrix*vec4(c,1.)).xyz,to=eye-w;float d=length(to);to/=d;
  vec3 right=normalize(cross(vec3(0.,1.,0.),to)),up=cross(to,right);
  float shown=smoothstep(1.,.75,d/how.w);
  // one that's about to be ridden through goes, rather than filling the picture
  shown*=smoothstep(.7,1.7,d/r);
  vUv=position.xy*2.;vRight=right;vUp=up;vTo=to;vAge=u;vSeed=born.y;vTint=air.yz;
  vThick=how.z*smoothstep(0.,.07,u)*pow(1.-u,.8)*shown;
  vWorld=w+(right*position.x+up*position.y)*2.*r*step(.003,vThick);
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}`

const FRAGMENT = /* glsl */ `
${NOISE}${HAZE}
uniform vec3 sunLight,skyLight;uniform float seconds,glow,low;
varying vec2 vUv;varying vec3 vWorld,vRight,vUp,vTo;varying float vThick,vAge,vSeed;varying vec2 vTint;
void main(){
  float r2=dot(vUv,vUv);if(r2>1.)discard;
  vec2 q=vUv*2.6+vSeed*31.;
  float a=fb(q),b=ns(q*2.7+vAge*3.);
  float body=1.-sqrt(r2);
  float al=smoothstep(.0,.55,body+(a-.5)*.95+(b-.5)*.22)*smoothstep(0.,.25,body)*vThick;
  if(al<.004)discard;
  vec3 n=normalize(vRight*(vUv.x+(a-.5)*1.1)+vUp*(vUv.y+(b-.5)*1.1)+vTo*sqrt(1.-r2)*.8);
  float lit=pow(dot(n,toSun)*.5+.5,1.4);
  // under a low sun the sky's own light on it is amber too, or it turns rose
  vec3 sky=mix(skyLight,vec3(dot(skyLight,vec3(.33)))*vec3(1.05,.95,.78),low);
  vec3 c=(sunLight*lit*.235+sky*(.24+.08*n.y))*vTint.y;
  c+=vec3(1.,.33,.07)*vTint.x*glow*exp(-vAge*17.)*(.9-.5*n.y);
  gl_FragColor=vec4(hazed(c,vWorld),al);${SHOWN}
}`

export function islandSmoke(u: AllUniforms): THREE.Mesh {
  const at: number[] = []
  const how: number[] = []
  const air: number[] = []
  const born: number[] = []
  COLUMNS.forEach((c, k) => {
    for (let i = 0; i < c.cards; i++) {
      at.push(c.at[0], c.at[2], -c.at[1])
      how.push(c.wide, c.high, c.thick, c.reach)
      air.push(c.lifeS, c.hot, c.grey, c.lean)
      born.push((i + 0.37 * k) / c.cards, (Math.sin(i * 12.9 + k * 4.1) * 43758.5) % 1 * 0.5 + 0.5)
    }
  })
  const g = new THREE.InstancedBufferGeometry()
  const card = new THREE.PlaneGeometry(1, 1)
  g.setAttribute('position', card.getAttribute('position'))
  g.setIndex(card.getIndex())
  g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(at), 3))
  g.setAttribute('how', new THREE.InstancedBufferAttribute(new Float32Array(how), 4))
  g.setAttribute('air', new THREE.InstancedBufferAttribute(new Float32Array(air), 4))
  g.setAttribute('born', new THREE.InstancedBufferAttribute(new Float32Array(born), 2))
  g.instanceCount = born.length / 2
  const m = new THREE.Mesh(g, islandShader(u, VERTEX, FRAGMENT, { transparent: true, depthWrite: false, side: THREE.DoubleSide }))
  m.frustumCulled = false
  m.renderOrder = 8
  return m
}
