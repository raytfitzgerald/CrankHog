import * as THREE from 'three'
import { BED_STEP_M, BED_TOP_M, CINDERMAW, POOL } from '@core/nature/cindermaw'
import { FALLS_AT } from '@core/nature/cindermaw-shape'
import { HAZE, NOISE } from '../country-shaders'
import { islandShader, SHOWN, type AllUniforms } from './light'

// The sea round the island, out to the horizon, and the pool under the falls.
// How deep it is comes from the picture of what covers the ground, so the
// shallows are turquoise over black sand and foam runs along the beaches. It
// mirrors the sky's colours, never the land a second time: that's what made the
// Tuskhorn Loop's lakes slow.

/** To the horizon and past it, m. */
const SEA_M = 65_000

const VERTEX = /* glsl */ `varying vec3 vWorld;void main(){vWorld=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}`

/** What the sky is in a mirror: enough of skyDome's colours to match it. */
const SKY_IN_IT = /* glsl */ `
uniform vec3 top,mid,horizon,sunCol,sunLight,skyLight;uniform float seconds,low;
vec3 skyIn(vec3 r){
  float y=max(r.y,0.);
  vec3 s=mix(horizon,mid,smoothstep(0.,.22,y));s=mix(s,top,smoothstep(.16,.8,y));
  return s+sunCol*pow(max(dot(r,toSun),0.),10.)*mix(.10,.42,low);
}`

const SEA = /* glsl */ `
${NOISE}${HAZE}${SKY_IN_IT}
varying vec3 vWorld;uniform sampler2D cover;const float boxM=${CINDERMAW.boxM.toFixed(1)};
void main(){
  vec3 v=eye-vWorld;float d=length(v);v/=d;vec2 P=vWorld.xz-frame.xz;float t=seconds;
  vec2 q=vec2(P.x,-P.y)/boxM+.5;
  float bed=texture2D(cover,q).a*${(255 * BED_STEP_M).toFixed(1)}-${BED_TOP_M.toFixed(1)};
  float deep=step(max(abs(q.x-.5),abs(q.y-.5)),.498)*step(bed,${(255 * BED_STEP_M - BED_TOP_M - 0.4).toFixed(1)});
  bed=mix(45.,bed+smoothstep(12.,20.,bed)*(bed-12.)*2.,deep);
  float swell=sin(dot(P,vec2(.043,.021))-t*.8)*.5+sin(dot(P,vec2(-.018,.049))-t*.62)*.5;
  float dep=bed+(fb(P/14.)-.5)*1.3*smoothstep(0.,3.,bed)+swell*.22;
  float l1=exp(-d/1500.),l2=exp(-d/260.),l3=exp(-d/60.);
  vec2 g=vec2(0.);
  {vec2 p=P/23.+t*vec2(.021,.013);float e=.12,a=fb(p);g+=(vec2(fb(p+vec2(e,0.)),fb(p+vec2(0.,e)))-a)*(.3+.7*l1);}
  if(l2>.02){vec2 p=P*vec2(.27,.31)+4.-t*vec2(.11,.16);float a=fb(p);g+=(vec2(fb(p+vec2(.1,0.)),fb(p+vec2(0.,.1)))-a)*.95*l2;}
  if(l3>.02){vec2 p=P*1.3+t*vec2(.7,-.5);float a=ns(p);g+=(vec2(ns(p+vec2(.3,0.)),ns(p+vec2(0.,.3)))-a)*.55*l3;}
  vec3 N=normalize(vec3(-g.x,1.,-g.y));
  // seen low across it, what shows is the waves' near faces: they mirror the sky well up from the horizon, and less of it
  float low2=smoothstep(30.,600.,d);
  float nv=max(dot(N,v),0.)+.16*low2;
  float F=.02+.98*pow(1.-min(nv,1.),5.);
  float D=max(dep,.02),path=D*(1.+1./max(v.y,.25));
  vec3 L=sunLight*max(toSun.y,.05)*.30+skyLight*.33;
  vec3 sand=mix(vec3(.12,.118,.115),mix(vec3(.52,.47,.36),vec3(.13,.15,.10),smoothstep(.55,.68,fb(P/31.+3.))*.85),smoothstep(.7,2.4,D));
  if(D<5.&&d<220.){float w=1.-abs(2.*ns(P*.55+g*2.+t*.25)-1.);sand*=1.+(pow(w,5.)*1.6-.25)*(1.-d/220.)*smoothstep(.1,.8,D)*smoothstep(5.,2.,D);}
  const vec3 ab=vec3(.42,.062,.045);
  vec3 body=sand*L*exp(-ab*path)+mix(vec3(.010,.16,.19),vec3(.004,.040,.105),smoothstep(4.,45.,D))*L*(1.-exp(-ab.y*path*1.7));
  vec3 r=reflect(-v,N);r.y=abs(r.y)+.34*low2;
  vec3 c=mix(body,skyIn(normalize(r)),F);
  float s=max(dot(r,toSun),0.),sp=pow(s,900.)*22.+pow(s,140.)*1.2;
  sp*=mix(step(.6,ns(P*vec2(2.1,2.3)+t*vec2(.4,.3))),.4,smoothstep(60.,400.,d));
  c+=sunLight*min(sp,mix(9.,1.6,smoothstep(120.,500.,d)))*.16;
  // foam: at the sand's edge, and in lines that come in to it
  if(D<4.){
    float sh=dep+(fb(P/6.)-.5)*1.1,ed=smoothstep(.55,0.,sh);
    float w1=sin(dep*3.3-fb(P/22.)*7.+t*.55);
    float ln=smoothstep(.80,.98,w1)*smoothstep(2.7,.6,dep)*smoothstep(.35,.6,fb(P/19.+2.));
    float tx=smoothstep(.38,.62,fb(P*1.1+t*.06)+.12*ed);
    float fo=max(ed*(.35+.65*tx),ln*tx)*mix(1.,.6,smoothstep(200.,1500.,d));
    c=mix(c,vec3(.86,.9,.9)*(sunLight*max(toSun.y,.12)*.26+skyLight*.30),clamp(fo,0.,1.)*.92);
  }
  gl_FragColor=vec4(hazed(c,vWorld),1.);${SHOWN}
}`

const POOL_WATER = /* glsl */ `
${NOISE}${HAZE}${SKY_IN_IT}
varying vec3 vWorld;
const vec2 AT=vec2(${POOL.x.toFixed(1)},${(-POOL.y).toFixed(1)}),FOOT=vec2(${(FALLS_AT.x - FALLS_AT.ox * 21).toFixed(1)},${(-(FALLS_AT.y - FALLS_AT.oy * 21)).toFixed(1)});
void main(){
  vec3 v=eye-vWorld;float d=length(v);v/=d;vec2 P=vWorld.xz-frame.xz;float t=seconds;
  float D=2.6*smoothstep(1.08,.4,length(P-AT)/${POOL.r.toFixed(1)}),off=length(P-FOOT);
  vec2 out2=(P-FOOT)/max(off,.1);
  float stir=exp(-off/11.);
  vec2 p=P*.9-out2*t*.8;float a=ns(p);
  vec2 g=(vec2(ns(p+vec2(.3,0.)),ns(p+vec2(0.,.3)))-a)*(.12+.8*stir);
  vec3 N=normalize(vec3(-g.x,1.,-g.y));
  float F=.02+.98*pow(1.-max(dot(N,v),0.),5.);
  vec3 L=sunLight*max(toSun.y,.05)*.20+skyLight*.30;
  vec3 body=mix(vec3(.05,.055,.045),vec3(.012,.07,.06),smoothstep(.2,2.,D))*L;
  vec3 r=reflect(-v,N);
  // most of what it mirrors is the wall and the jungle over it
  vec3 c=mix(body,mix(vec3(.028,.045,.018)*L,skyIn(r),smoothstep(.55,.85,r.y)),F);
  float fo=smoothstep(.42,.72,ns(P*1.1-out2*t*1.1)*.5+stir*1.15);
  c=mix(c,vec3(.85,.9,.9)*L*1.1,fo*.9);
  gl_FragColor=vec4(hazed(c,vWorld),1.);${SHOWN}
}`

function flat(radii: readonly number[], round: number): THREE.BufferGeometry {
  const at: number[] = [0, 0, 0]
  const idx: number[] = []
  radii.forEach((r, k) => {
    for (let i = 0; i < round; i++) {
      const a = (i / round) * Math.PI * 2
      at.push(Math.sin(a) * r, 0, Math.cos(a) * r)
      const j = (i + 1) % round
      const here = 1 + k * round
      if (k === 0) idx.push(0, here + i, here + j)
      else idx.push(here - round + i, here + i, here + j, here - round + i, here + j, here - round + j)
    }
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  g.setIndex(idx)
  return g
}

/** The sea and the falls' pool. */
export function islandWater(u: AllUniforms): THREE.Mesh[] {
  const half = CINDERMAW.boxM / 2
  const sea = new THREE.Mesh(flat([half * 0.5, half, half * 2, SEA_M * 0.4, SEA_M], 72), islandShader(u, VERTEX, SEA))
  sea.frustumCulled = false
  const pool = new THREE.Mesh(flat([POOL.r * 0.5, POOL.r * 1.15], 28), islandShader(u, VERTEX, POOL_WATER))
  pool.position.set(POOL.x, POOL.z, -POOL.y)
  // after the ground, which hides most of them
  sea.renderOrder = 2
  pool.renderOrder = 2
  return [sea, pool]
}
