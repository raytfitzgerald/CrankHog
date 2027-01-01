import { clamp, noise, smooth } from '@core/nature'
import { RIVER_FROM_M } from '@core/nature/rustback'
import * as THREE from 'three'
import { countryMaterial, COUNTRY_PLACE, type CountryUniforms } from '../country-shaders'
import type { GroundUniforms } from '../ground-material'

// The look of Rustback Canyon's ground: striped sandstone with its scars,
// streaks and joints, wherever it's steep, and red sand, gravel and dunes
// wherever it lies flat. The walls (rock-scene.ts) and the ground share it, so
// where one goes into the other doesn't show.

const BED_M = 0.1
const BEDS = 4096
const ROWS = 32

/** The beds of rock from the bottom up, `ROWS` ways of laying them: their colours (as square roots, to keep the dark ones), and how hard each is. */
function bedPicture(): THREE.DataTexture {
  const px = new Uint8Array(BEDS * ROWS * 4)
  const [brick, rust, orange, cream, maroon] = [[0.44, 0.112, 0.036], [0.6, 0.185, 0.056], [0.74, 0.29, 0.1], [0.82, 0.55, 0.32], [0.24, 0.055, 0.028]] as const
  const c = [0, 0, 0]
  const mix = (to: readonly number[], t: number) => {
    for (let k = 0; k < 3; k++) c[k] = c[k]! + (to[k]! - c[k]!) * t
  }
  for (let r = 0; r < ROWS; r++) {
    for (let i = 0; i < BEDS; i++) {
      // the same beds all through, thicker, thinner and gone in turn from row to row
      const s = i * BED_M + 14 * (noise(i * 0.004, r * 0.35) - 0.5)
      const w = noise(s / 31, 2 + r * 0.09)
      for (let k = 0; k < 3; k++) c[k] = brick[k]!
      mix(rust, smooth(0.2, 0.5, w))
      mix(orange, smooth(0.45, 0.8, w))
      const n = noise(s / 7.3, 9 + r * 0.16)
      mix(cream, smooth(0.66, 0.8, n) * 0.66)
      mix(maroon, smooth(0.32, 0.16, n) * 0.46)
      const m = noise(s / 1.9, 5 + r * 0.2)
      const f = noise(s / 0.62, 8 + r * 0.3)
      const k1 = (0.84 + 0.32 * m) * (0.9 + 0.25 * f)
      for (let k = 0; k < 3; k++) c[k] = c[k]! * k1
      mix(cream, smooth(0.8, 0.86, noise(s / 3.1 + 7, r * 0.33)) * 0.5)
      const o = (r * BEDS + i) * 4
      for (let k = 0; k < 3; k++) px[o + k] = Math.round(Math.sqrt(clamp(c[k]!)) * 255)
      px[o + 3] = Math.round(clamp(0.45 * n + 0.35 * m + 0.2 * f) * 255)
    }
  }
  const t = new THREE.DataTexture(px, BEDS, ROWS, THREE.RGBAFormat)
  t.wrapS = THREE.RepeatWrapping
  t.wrapT = THREE.MirroredRepeatWrapping
  t.magFilter = THREE.LinearFilter
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}

export interface Strata {
  beds: { value: THREE.Texture }
  /** What covers the ground (core/nature/rustback/country.ts `cover`): sand, green, rock fallen near a wall, and the river's height. */
  cover: { value: THREE.Texture | null }
  /** The light the sunlit rock across the way throws back. */
  bounce: { value: THREE.Color }
  [name: string]: { value: unknown }
}
export const strata = (): Strata => ({ beds: { value: bedPicture() }, cover: { value: null }, bounce: { value: new THREE.Color('#d8804a') } })

/**
 * `rockFace`: X is the place from above, u metres along the face, H its height, N which way it faces, `fresh` 0 to 1 how
 * lately it broke, `worn` 1 for rock smoothed by water. `rise` is how far it stands out there, m, for the light.
 */
export const DESERT = /* glsl */ `
  uniform sampler2D beds,plain;uniform vec3 bounce;
  vec4 pl(vec2 p){return texture2D(plain,p/32.);}
  vec3 lean(vec3 N,vec3 w,float h){
    vec3 a=dFdx(w),b=dFdy(w),r1=cross(b,N),r2=cross(N,a);float det=dot(a,r1);
    vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);float m=abs(det),l=length(g);
    float high=smoothstep(.12,.5,toSun.y);g*=mix(.5,1.,high)*min(1.,mix(.5,1.1,high)*m/max(l,1e-9));return normalize(m*N-g);}
  vec3 rockFace(vec2 X,float u,float H,vec3 N,float dist,float fresh,float worn,out float rise){
    vec2 F=vec2(u,H);float close=exp(-dist/55.),mid=exp(-dist/520.);
    vec4 q1=pl(X/70.),q2=pl(F/vec2(9.,5.)),q3=pl(X/260.+11.),q4=pl(X/93.+5.);
    float n1=q1.b,n2=q2.b;
    float dip=H+2.5*(q4.r-.5)+3.*(n1-.5)-34.*(pl(X/250.+41.).r-.5);
    // sets of fine lines, each set leaning its own way
    float set=floor(dip/3.4+n1),way=(fract(sin(set*12.99)*437.58)-.5)*1.1,tl=dip+u*way*.35;
    float fine=pl(vec2(tl/.16+n2*1.5,set*7.3)).r;
    vec4 bed=texture2D(beds,vec2((dip+(n2-.5)*6.)/${(BED_M * BEDS).toFixed(1)},q3.a*2.6+.3));
    vec3 c=bed.rgb*bed.rgb;
    c*=mix(1.,.72+.56*fine,mid);
    // not one rock all the way along: deep red here, buff there, and stretches with hardly a stripe
    float wide=1.-worn;
    vec4 q5=pl(F/vec2(120.,60.)+31.);
    c=mix(c,mix(vec3(.50,.125,.042),vec3(.66,.27,.11),smoothstep(.35,.65,q5.b))*(.86+.2*fine),wide*smoothstep(.50,.62,pl(X/150.+23.).b)*.70);
    c*=mix(vec3(1.),mix(vec3(.88,.74,.68),vec3(1.10,1.28,1.42),smoothstep(.36,.64,q3.b)),wide*.85);
    // scars where a slab came off lately, paler and clean
    float sc=pl(F/vec2(34.,27.)+50.).b,scar=smoothstep(.58,.66,sc+(fresh-.5)*.12)*wide;
    c=mix(c,vec3(.74,.33,.15)*(.88+.24*fine),scar*.55);
    float under=smoothstep(-.18,-.5,N.y)*wide;
    if(under>0.){
      // the underside of an overhang: clean curved slabs, damp streaks running in from the lip
      float s1=fract(pl(X/vec2(21.,15.)+70.).b*7.);
      vec3 o=mix(vec3(.50,.150,.055),vec3(.70,.30,.13),.35*s1+.65*smoothstep(.3,.7,pl(X/33.+60.).b));
      o*=.80+.30*smoothstep(0.,.18,s1);
      o=mix(o,vec3(.11,.045,.032),smoothstep(.56,.72,pl(vec2(X.y/3.2+n2*1.5,X.x/42.)).b)*.62);
      c=mix(c,o,under);
    }
    // dark streaks down from the ledges, pale salts beneath them
    vec4 q6=pl(vec2(u/2.6+n2*1.2,H/75.));float st2=pl(vec2(u/.8+n2*2.,H/24.)).r;
    float streak=smoothstep(.52,.72,q6.b*.8+st2*.25)*(1.-.75*worn)*smoothstep(.40,.60,q5.a)*(1.-scar)*(1.-under);
    c=mix(c,vec3(.085,.036,.026),streak*.60);
    c=mix(c,vec3(.80,.55,.36),smoothstep(.64,.8,pl(vec2(u/3.9+9.,H/60.)).b)*.30);
    // cracks up and down, and along between the beds
    float jt=abs(pl(vec2(u/11.+.25*n2,H/80.)+7.).b-.5);
    float crack=wide*smoothstep(-.22,-.04,N.y)*smoothstep(.007+fwidth(jt)*.8,0.,jt)*smoothstep(900.,150.,dist)*smoothstep(.42,.62,q5.r)*(.35+.65*smoothstep(.4,.6,q2.a));
    float bc=smoothstep(.06+fwidth(dip/4.3),0.,abs(fract(dip/4.3+n2*.25)-.5))*(1.-under)*mid*(1.-.6*worn);
    c*=1.-.50*crack-.30*bc;
    float g=0.;
    if(dist<170.){
      vec4 q7=pl(F*9.),q8=pl(F*vec2(31.,47.));g=q7.r*.6+q8.r*.4;
      c*=mix(1.,.80+.40*g,close);
      c*=mix(1.,.84+.32*pl(vec2(tl/.045,set*3.)).r,close);
    }
    rise=(bed.a*.55+fine*.10*mid)*(1.-under*.8)+n2*.9-crack*.16-bc*.20-scar*.25*wide+g*.05*close;
    return c;
  }
  /** Sand and what lies on it. \`dune\` 0 to 1, \`green\` how near the river keeps it, \`fall\` how near a wall's foot. */
  vec3 desertFloor(vec2 X,float dist,float dune,float green,float fall,out float rise){
    float close=exp(-dist/55.);
    vec4 a=pl(X/3.1),b=pl(X/70.),d=pl(X/19.+4.);
    float n3=a.b,n1=b.b;
    vec3 c=mix(vec3(.47,.160,.062),vec3(.66,.28,.125),n1*.55+n3*.45);
    c=mix(c,vec3(.62,.36,.20),smoothstep(.55,.72,pl(X/210.+9.).b)*(1.-dune)*.6);
    c*=.80+.36*n3;
    // a crust of small dark stones between the open sand
    float crust=smoothstep(.46,.60,d.a+(n3-.5)*.3)*(1.-dune);
    c=mix(c,vec3(.27,.095,.050)*(.7+.6*a.g),crust*.55);
    // bare rock coming through it
    float slab=smoothstep(.60,.66,pl(X/41.+17.).b+(n3-.5)*.1)*(1.-dune)*(1.-green);
    c=mix(c,vec3(.68,.31,.15)*(.75+.5*pl(vec2(X.x+X.y*.4,X.y*.2)/2.3).b),slab*.6);
    c=mix(c,mix(vec3(.30,.17,.085),vec3(.23,.19,.075),n3)*(.75+.5*a.g),green*.75*smoothstep(.25,.55,n1*.5+d.b*.5));
    // brush too far off to stand up on its own
    float brush=smoothstep(.55,.70,pl(X/9.).r*.55+d.b*.5)*smoothstep(120.,420.,dist)*(1.-.92*dune);
    c=mix(c,vec3(.15,.145,.075),brush*.62);
    vec2 r1=vec2(X.x*.8+X.y*.6+2.6*pl(X/6.).b*2.,0.);
    float far=smoothstep(170.,60.,dist),wave=sin(r1.x*7.5);
    // the wind's ripples, every one steeper on one side
    float rip=dune*far*(wave+.28*sin(r1.x*15.+1.1));
    c*=1.+.11*rip;
    float p=0.;
    if(dist<150.){
      vec4 g=pl(X*5.),h=pl(X*14.);p=smoothstep(.66,.80,g.r)*(1.-dune);
      c*=mix(1.,.78+.44*h.r,close);
      c=mix(c,vec3(.24,.070,.034)*(.6+.9*h.g),p*close*.6);
    }
    rise=n3*.30+crust*.03+slab*.08+rip*.022+p*.012*close;
    rise*=mix(1.,.45,dune);
    return c;
  }`

/** The river's height at a place, as `cover` keeps it, m; far under everything away from it. */
export const RIVER_LEVEL = `float riverAt(vec4 cv){return cv.a<.004?-999.:${RIVER_FROM_M}.+cv.a*255.*.25;}`

export const LIT = /* glsl */ `
  reflectedLight.directDiffuse*=gSun*sunBack*deep;
  reflectedLight.indirectDiffuse*=.30+.70*gOpen;
  // lit rock and sand all round it
  reflectedLight.indirectDiffuse+=diffuseColor.rgb*bounce*(.55+.35*(1.-N.y))*(1.45-.75*gOpen);`

/** What a shader needs for the ground's own look and light. */
export const HEAD = `uniform sampler2D shade,hollows,cover;uniform float boxM,sunBack,bare;uniform vec3 deep;float gSun=1.,gOpen=1.;${COUNTRY_PLACE}${DESERT}${RIVER_LEVEL}`

/** The ground: sand, and the same striped rock wherever it's steep. */
export const desertGround = (shared: CountryUniforms, u: GroundUniforms, s: Strata, mirror: boolean): THREE.MeshLambertMaterial =>
  countryMaterial(shared, {
    name: mirror ? 'desert-mirror' : 'desert',
    uniforms: { ...u, ...s },
    vertexHead: 'attribute vec4 about;varying float vRoad;varying vec3 vFace;',
    vertex: /* glsl */ `
      vRoad=about.x;vFace=normal;
      {vec4 w0=modelMatrix*vec4(position,1.);transformed.y+=about.z*smoothstep(.75,1.,length(w0.xz-eye.xz)/about.w);}`,
    head: `varying float vRoad;varying vec3 vFace;${HEAD}`,
    facing: /* glsl */ `
      vec3 at=placeOf(vWorld);float dist=length(vWorld-eye);
      vec4 A=texture2D(shade,at.xy/boxM+.5),cv=texture2D(cover,at.xy/boxM+.5);
      vec2 gn=A.ba*2.-1.;vec3 broad=vec3(gn.x,sqrt(max(.02,1.-dot(gn,gn))),-gn.y);
      vec3 N=normalize(mix(normalize(vFace),broad,smoothstep(260.,800.,dist)));
      float gully=(A.g*255.-128.)/127.,hollow=(texture2D(hollows,at.xy/boxM+.5).r*255.-128.)/127.;
      float rise=0.,r2=0.,steep=smoothstep(.80,.62,N.y+(pl(at.xy/7.).b-.5)*.2)*(1.-cv.r);
      vec3 all=vec3(0.);
      if(steep<1.)all=desertFloor(at.xy,dist,cv.r,cv.g,cv.b,rise);
      if(steep>0.){
        float u=abs(N.x)>abs(N.z)?at.y:at.x;
        all=mix(all,rockFace(at.xy,u,at.z,N,dist,.3,0.,r2),steep);rise=mix(rise,r2,steep);
      }
      // wet sand by the river, and stones under it
      float wet=riverAt(cv);
      if(wet>0.){float n=pl(at.xy/2.3).b;all=mix(all,vec3(.55,.33,.19)*(.8+.4*n),smoothstep(2.6,1.,at.z-wet+(n-.5)*1.6)*.7);all*=mix(1.,.52,smoothstep(.75,.1,at.z-wet+(n-.5)*.5));}
      // dust along the road's edge
      all=mix(all,vec3(.60,.27,.13)*(.8+.4*pl(at.xy*1.7).b),smoothstep(6.,2.6,vRoad)*.45*(1.-cv.r));
      all=mix(all,vec3(.30,.30,.31)*(.7+.5*pl(at.xy/3.1).b),bare);
      diffuseColor.rgb=all;
      // a slope that's turned from a low sun has none of it, however its shadow falls
      gSun=A.r*smoothstep(-.02,.12,dot(normalize(vFace),toSun));
      gOpen=(1.-clamp(hollow,0.,1.)*.4)*(1.-clamp(gully*1.2,0.,1.)*.4);
      N=lean(N,vWorld,rise*exp(-dist/420.));normal=N;`,
    light: LIT,
  })

/** The walls: `about` is open sky, sun, how fresh the face is, and how high up its wall it is. */
export const wallMaterial = (shared: CountryUniforms, s: Strata): THREE.MeshLambertMaterial =>
  countryMaterial(shared, {
    name: 'rustback-wall',
    uniforms: { ...s },
    vertexHead: 'attribute vec4 about;attribute float along;varying vec4 vAbout;varying float vAlong;varying vec3 vFace;',
    vertex: 'vAbout=about;vAlong=along;vFace=normal;',
    head: `varying vec4 vAbout;varying float vAlong;varying vec3 vFace;${HEAD}`,
    facing: /* glsl */ `
      vec3 at=placeOf(vWorld);float dist=length(vWorld-eye);
      vec3 N=normalize(vFace),flat3=cross(dFdx(vWorld),dFdy(vWorld));
      flat3*=sign(dot(flat3,eye-vWorld));float behind=dot(N,normalize(flat3));
      float rise=0.,r2=0.,n=pl(at.xy/3.1).b;
      // vAlong is under zero where water has smoothed it
      float worn=step(vAlong,-.5),steep=smoothstep(.74,.44,N.y+(n-.5)*.2);
      // the back of a bank isn't there: it's the ground past it that shows
      if(behind<-.35&&vAbout.z<.5)discard;
      vec3 all=vec3(0.);
      if(steep>0.)all=rockFace(at.xy,abs(vAlong),at.z,N,dist,vAbout.z,worn,rise);
      if(steep<1.){all=mix(desertFloor(at.xy,dist,0.,0.,1.,r2),all,steep);rise=mix(r2,rise,steep);}
      all=mix(all,vec3(.30,.30,.31)*(.7+.5*n),bare);
      diffuseColor.rgb=all;
      // the lip of a ledge has the sun of the flat above it, but its face may be turned away
      gSun=smoothstep(0.,.92,vAbout.y)*smoothstep(-.35,-.05,dot(normalize(flat3),toSun));gOpen=vAbout.x;
      N=lean(N,vWorld,rise*exp(-dist/420.));normal=N;`,
    light: LIT,
  }, { side: THREE.DoubleSide })

/** The road: sun-bleached asphalt, white edges, a yellow dash down the middle, and red dust blown over it. */
export const desertRoad = (shared: CountryUniforms, s: Strata): THREE.MeshLambertMaterial =>
  countryMaterial(shared, {
    name: 'rustback-road',
    uniforms: { ...s },
    vertexHead: 'varying vec2 vRoad;',
    vertex: 'vRoad=uv;',
    vertexEnd: 'gl_Position.z-=.024*max(0.,1.-12./max(gl_Position.w,.01));',
    head: `varying vec2 vRoad;${HEAD}`,
    facing: /* glsl */ `
      vec3 at=placeOf(vWorld);vec3 N=normalize(vNormal);
      float e=abs(vRoad.x)+(ns(vRoad*vec2(1.,.3))-.5)*.14;
      if(e+(ns2(vRoad*24.)-.5)*.3>2.72)discard;
      vec4 cv=texture2D(cover,at.xy/boxM+.5);
      float px=fwidth(vRoad.x),n=fb(vRoad*vec2(.9,.12));
      vec3 c=vec3(.215,.190,.175)*(.74+.32*ns(vRoad*38.)+.42*n);
      // mended cracks
      float y=vRoad.y/11.,own=fract(sin(floor(y)*12.99)*437.58);
      float over=abs((fract(y)-.2-.6*own)*11.+(ns(vec2(vRoad.x*1.3,floor(y)*7.3))-.5)*1.3),along=abs(vRoad.x-1.15*sign(own-.5)+(ns2(vec2(vRoad.y*.45,3.5))-.5)*.9);
      float seam=max(smoothstep(.035+px,.01,over)*step(.62,own)*smoothstep(.1,.3,ns(vec2(vRoad.x*.8,floor(y)*3.1))),smoothstep(.035+px,.01,along)*step(.68,fract(sin(floor(vRoad.y/47.)*78.23)*437.58))*smoothstep(0.,.12,fract(vRoad.y/47.))*smoothstep(1.,.88,fract(vRoad.y/47.)));
      c*=1.-.32*seam*smoothstep(60.,12.,length(vWorld-eye));
      float wear=.5+.5*smoothstep(.2,.42,ns2(vRoad*vec2(14.,5.)));
      float edge=smoothstep(.055+px,.045-min(px,.04),abs(abs(vRoad.x)-2.32))*min(1.,.1/max(px,.001));
      c=mix(c,vec3(.70,.66,.58),edge*wear*.85);
      float dash=smoothstep(.06+px,.05-min(px,.045),abs(vRoad.x))*min(1.,.11/max(px,.001))*step(fract(vRoad.y/9.),.38);
      c=mix(c,vec3(.72,.40,.06),dash*wear*.92);
      float dust=smoothstep(1.7,2.65,e+(fb(vRoad*vec2(.7,.18))-.5)*2.1)+cv.r*smoothstep(.52,.72,fb2(vRoad*vec2(.5,.09)+7.))*.8;
      c=mix(c,vec3(.55,.215,.092)*(.7+.6*ns2(vRoad*21.)),clamp(dust,0.,1.)*.86);
      diffuseColor.rgb=mix(c,vec3(.16),bare*.5);
      gSun=texture2D(shade,at.xy/boxM+.5).r;gOpen=1.-clamp((texture2D(hollows,at.xy/boxM+.5).r*255.-128.)/127.,0.,1.)*.4;`,
    light: LIT,
  })
