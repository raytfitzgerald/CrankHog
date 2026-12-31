import { BED_STEP_M, BED_TOP_M, BRISTLEFERN } from '@core/nature/bristlefern'
import { STACKS } from '@core/nature/bristlefern-shape'
import * as THREE from 'three'
import { HAZE, NOISE } from '../country-shaders'
import { coastShader, SHOWN, type CoastUniforms } from './light'

// The cold sea, out to the horizon. How deep it is comes from the picture of
// what covers the ground: green over the shallows, breakers rolling in to the
// shingle, and white water round the cliffs' feet and the stacks. It mirrors
// the sky's colours, never the land a second time.

/** To the horizon and past it, m. */
const SEA_M = 65_000

const VERTEX = /* glsl */ `varying vec3 vWorld;void main(){vWorld=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}`

/** What the sky is in a mirror: enough of skyDome's colours to match it. */
export const SKY_IN_IT = /* glsl */ `
uniform vec3 top,mid,horizon,sunCol,sunLight,skyLight;uniform float seconds,low;
vec3 skyIn(vec3 r){
  float y=max(r.y,0.);
  vec3 s=mix(horizon,mid,smoothstep(0.,.22,y));s=mix(s,top,smoothstep(.16,.8,y));
  return s+sunCol*pow(max(dot(r,toSun),0.),10.)*mix(.06,.42,low);
}`

const SEA = /* glsl */ `
${NOISE}${HAZE}${SKY_IN_IT}
varying vec3 vWorld;uniform sampler2D cover;uniform vec4 rocks[${STACKS.length}];const float boxM=${BRISTLEFERN.boxM.toFixed(1)};
void main(){
  vec3 v=eye-vWorld;float d=length(v);v/=d;vec2 P=vWorld.xz-frame.xz;float t=seconds;
  vec2 q=vec2(P.x,-P.y)/boxM+.5;
  float bed=texture2D(cover,q).a*${(255 * BED_STEP_M).toFixed(1)}-${BED_TOP_M.toFixed(1)};
  float inside=step(max(abs(q.x-.5),abs(q.y-.5)),.498)*step(bed,${(255 * BED_STEP_M - BED_TOP_M - 0.4).toFixed(1)});
  bed=mix(45.,bed+smoothstep(12.,20.,bed)*(bed-12.)*2.,inside);
  // the swell comes in from the west
  float run=dot(P,vec2(.94,.34)),wob=fb(P/90.)*26.;
  float swell=sin((run-wob)*.105-t*.85)*.6+sin(dot(P,vec2(.021,.049))-t*.62)*.4;
  float dep=bed+(fb(P/14.)-.5)*1.3*smoothstep(0.,3.,bed)+swell*.28;
  float l1=exp(-d/1800.),l2=exp(-d/300.),l3=exp(-d/60.);
  vec2 g=vec2(.94,.34)*cos((run-wob)*.105-t*.85)*.075*exp(-d/2600.);
  {vec2 p=P/25.+t*vec2(.026,.013);float e=.12,a=fb(p);g+=(vec2(fb(p+vec2(e,0.)),fb(p+vec2(0.,e)))-a)*(.4+.8*l1);}
  if(l2>.02){vec2 p=P*vec2(.25,.29)+4.-t*vec2(.13,.16);float a=fb(p);g+=(vec2(fb(p+vec2(.1,0.)),fb(p+vec2(0.,.1)))-a)*1.15*l2;}
  if(l3>.02){vec2 p=P*1.2+t*vec2(.7,-.5);float a=ns(p);g+=(vec2(ns(p+vec2(.3,0.)),ns(p+vec2(0.,.3)))-a)*.55*l3;}
  vec3 N=normalize(vec3(-g.x,1.,-g.y));
  // seen low across it, what shows is the waves' near faces: they mirror the sky well up from the horizon, and less of it
  float flat2=smoothstep(30.,600.,d);
  float nv=max(dot(N,v),0.)+.16*flat2;
  float F=.02+.98*pow(1.-min(nv,1.),5.);
  float D=max(dep,.02),path=D*(1.+1./max(v.y,.25));
  vec3 L=sunLight*max(toSun.y,.05)*.30+skyLight*.33;
  vec3 sand=mix(vec3(.13,.12,.10),mix(vec3(.30,.28,.21),vec3(.045,.06,.035),smoothstep(.45,.62,fb(P/21.+3.))*.9),smoothstep(.5,2.4,D));
  const vec3 ab=vec3(.40,.095,.085);
  vec3 body=sand*L*exp(-ab*path)+mix(vec3(.012,.105,.105),vec3(.005,.036,.058),smoothstep(2.,26.,D))*L*(1.-exp(-ab.y*path*1.5));
  // light through the backs of the waves
  body+=vec3(.01,.075,.06)*L*smoothstep(.35,1.,swell)*l1;
  vec3 r=reflect(-v,N);r.y=abs(r.y)+.30*flat2;r=normalize(r);
  vec3 c=mix(body,skyIn(r),F);
  float s=max(dot(r,toSun),0.),sp=pow(s,900.)*20.+pow(s,90.)*.55;
  // sparkles near by, a soft lane of light far off; it gives way evenly, or the lane would have edges
  sp*=mix(smoothstep(.56,.8,ns(P*vec2(2.1,2.3)+t*vec2(.4,.3)))*1.1,.05+.42*smoothstep(.3,.7,fb(P*vec2(.16,.3)+t*.03)),smoothstep(25.,220.,d));
  float most=mix(5.,.9,smoothstep(40.,320.,d));
  c+=sunLight*(sp*most/(sp+most))*.115;
  // the lane a low sun lays across the water
  float lane=pow(max(dot(normalize(-v.xz),normalize(toSun.xz)),0.),mix(60.,220.,smoothstep(80.,2500.,d)));
  c+=sunCol*lane*low*(.12+.75*smoothstep(.34,.66,fb(P*vec2(.2,.11)*(.35+.65*l2)+t*.05)))*smoothstep(4.,60.,d);
  // white water: breakers rolling in, lace behind them, and foam round the rocks
  float lace=smoothstep(.36,.62,fb(P*.62+t*vec2(.05,.03))),lines=0.,fo=0.;
  if(D<11.){
    float w1=sin(dep*1.25-fb(P/26.)*6.+t*.55);
    lines=smoothstep(.72,.99,w1)*smoothstep(8.5,3.5,dep)*smoothstep(.34,.56,fb(P/31.+2.));
    float back=smoothstep(-.4,.8,w1)*smoothstep(7.,1.5,dep)*.55;
    float edge=smoothstep(1.7,0.,dep+(fb(P/6.)-.5)*1.5);
    fo=max(max(edge*(.4+.6*lace),lines*(.55+.45*lace)),back*smoothstep(.5,.72,fb(P*.45+t*.04)));
  }
  float round2=0.;
  for(int i=0;i<${STACKS.length};i++){vec2 e=P-rocks[i].xy;float k=rocks[i].z+15.;if(abs(e.x)<k&&abs(e.y)<k)round2=max(round2,smoothstep(rocks[i].z+13.,rocks[i].z+1.,length(e)+(fb(P/7.)-.5)*13.+sin(t*.8+rocks[i].x)*1.5));}
  fo=max(fo,round2*(.35+.65*lace));
  // whitecaps out on the open water
  fo=max(fo,smoothstep(.66,.78,fb(P/vec2(17.,31.)+t*vec2(.05,.01)))*smoothstep(.45,.7,fb(P/160.+5.))*lace*.7*step(6.,D));
  c=mix(c,vec3(.84,.89,.9)*(sunLight*max(toSun.y,.12)*.27+skyLight*.31),clamp(fo,0.,1.)*mix(.94,.6,smoothstep(300.,2500.,d)));
  gl_FragColor=vec4(hazed(c,vWorld),1.);${SHOWN}
}`

function disc(radii: readonly number[], round: number): THREE.BufferGeometry {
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

export function coastSea(u: CoastUniforms): THREE.Mesh {
  const half = BRISTLEFERN.boxM / 2
  const rocks = { value: STACKS.map(([x, y, r]) => new THREE.Vector4(x, -y, r, 0)) }
  const sea = new THREE.Mesh(disc([half * 0.5, half, half * 2, SEA_M * 0.4, SEA_M], 72), coastShader({ ...u, rocks }, VERTEX, SEA))
  sea.frustumCulled = false
  // after the ground, which hides most of it
  sea.renderOrder = 2
  return sea
}
