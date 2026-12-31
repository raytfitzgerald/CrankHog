import type * as THREE from 'three'
import type { CountryLook } from '@core/nature'
import { countryMaterial, COUNTRY_PLACE, type CountryUniforms } from './country-shaders'

// The look of the ground: dry autumn grass and red low plants, scree under the
// walls, banded and cracked rock, woods seen from far off, and snow that lies
// in the hollows and on the ledges and slides off the walls.

export interface GroundUniforms {
  [name: string]: { value: unknown }
  snowM: { value: number }
  tundra: { value: number }
  grassA: { value: THREE.Color }
  grassB: { value: THREE.Color }
}

export function groundLook(u: GroundUniforms, look: CountryLook): void {
  u.snowM.value = look.snowM
  u.tundra.value = look.tundra
  u.grassA.value.set(look.grass[0])
  u.grassB.value.set(look.grass[1])
}

/** `about`: how far the road and the nearest lake are, what the coarser square adds, and how far off it has to be that by. */
export const groundMaterial = (shared: CountryUniforms, u: GroundUniforms): THREE.MeshLambertMaterial =>
  countryMaterial(shared, {
    name: 'ground',
    uniforms: u,
    vertexHead: 'attribute vec4 about;varying vec2 vAbout;varying vec3 vFace;',
    vertex: `
      vAbout=about.xy;vFace=normal;
      {vec4 w0=modelMatrix*vec4(position,1.);transformed.y+=about.z*smoothstep(.75,1.,length(w0.xz-eye.xz)/about.w);}`,
    head: /* glsl */ `
      varying vec2 vAbout;varying vec3 vFace;
      uniform sampler2D shade,hollows;uniform float boxM,snowM,tundra,sunBack,bare;uniform vec3 grassA,grassB;
      float gSun=1.,gOpen=1.;
      ${COUNTRY_PLACE}
      vec2 dX,dY;
      // steep faces are looked up on the side they show: which side changes from one pixel to the next, so how fine to look is said
      vec4 face(vec2 p,vec2 by){return textureGrad(noise,p/by/32.,dX/by/32.,dY/by/32.);}`,
    facing: /* glsl */ `
      vec3 at=placeOf(vWorld);vec2 P=at.xy;float H=at.z;
      float dist=length(vWorld-eye);
      vec4 A=texture2D(shade,P/boxM+.5);
      // the way the grid has it facing, once the squares are too coarse to say
      vec2 gn=A.ba*2.-1.;vec3 broad=vec3(gn.x,sqrt(max(.02,1.-dot(gn,gn))),-gn.y);
      vec3 N=normalize(mix(normalize(vFace),broad,smoothstep(260.,800.,dist)));
      float slope=1.-N.y;
      // over 0 down in a gully, under it out on a rib
      float gully=(A.g*255.-128.)/127.;
      float n1=fb(P/310.),n2=fb(P/47.+7.),n3=fb(P/6.3),n4=ns(P/.9);
      bool ew=abs(N.x)>abs(N.z);
      vec2 F=ew?vec2(P.y,H):vec2(P.x,H);
      {vec3 a=dFdx(vWorld),b=dFdy(vWorld);dX=ew?vec2(-a.z,a.y):vec2(a.x,a.y);dY=ew?vec2(-b.z,b.y):vec2(b.x,b.y);}
      float wall=smoothstep(.12,.4,slope);
      float r1=face(F,vec2(17.,26.)).b,r2=face(F,vec2(3.1,4.6)).b,r3=face(F,vec2(.45)).r;
      n3=mix(n3,r2,wall);n4=mix(n4,r3,wall);
      float close=exp(-dist/260.);
      // beds of rock, tilted and broken, clearest on the walls
      float tl=H*.62+.52*P.x-.38*P.y+n1*260.+n2*110.;
      float band=ns(vec2(tl/71.,n1*3.))*.6+ns(vec2(tl/31.,n2*4.))*.28+ns(vec2(tl/3.7,1.))*.12*exp(-dist/220.);
      float joint=face(F,vec2(9.,38.)).a,slab=face(F,vec2(70.,120.)).a;
      vec3 rock=mix(vec3(.075,.08,.092),vec3(.33,.31,.285),smoothstep(.25,.75,band*.34+slab*.46+n2*.22-gully*.22));
      rock=mix(rock,rock*vec3(1.22,.97,.76),smoothstep(.42,.7,face(F,vec2(55.,90.)).b)*.75);
      rock*=.60+.55*joint+.35*(r1-.45)+.45*(r2-.45)*exp(-dist/900.);
      float crack=smoothstep(.045,.0,abs(joint-.47))*.55+smoothstep(.05,.0,abs(r1-.5))*.35+smoothstep(.05,.0,abs(r2-.47))*.4*exp(-dist/300.);
      rock*=1.-crack*.7;
      float rocky=smoothstep(.19,.36,slope+(n2-.5)*.16);
      vec3 scree=mix(vec3(.25,.245,.24),vec3(.40,.385,.365),n3)*(.8+.4*n4*close+.2*(1.-close));
      float screeAt=smoothstep(.08,.2,slope+(n1-.5)*.12)*smoothstep(1500.,1900.,H+n1*500.-150.);
      vec3 grass=mix(grassA,grassB,smoothstep(.3,.7,n1*.6+n2*.5));
      grass*=.45+.85*n3;
      grass*=mix(1.,.55+.9*ns(P*9.)*(.5+ns2(P*23.)),close*.8);
      grass=mix(grass,vec3(.20,.165,.085),smoothstep(.52,.72,fb2(P/2.6))*.45);
      grass=mix(grass,grass*(.7+.6*n4),close);
      float low=smoothstep(.48,.62,fb2(P/23.)*.6+n1*.4)*tundra;
      grass=mix(grass,mix(vec3(.26,.055,.03),vec3(.36,.14,.035),n3)*(.7+.6*n4),low*.75);
      float high=smoothstep(2150.,2550.,H+(n2-.5)*300.);
      grass=mix(grass,vec3(.27,.25,.19)*(.7+.5*n3),high*.8);
      // woods too far off for trees of their own: dark and mottled
      float wood=smoothstep(2060.,1880.,H+(n1-.5)*380.)*smoothstep(.50,.36,slope)*smoothstep(.36,.50,n1*.55+n2*.45)*smoothstep(60.,200.,vAbout.x)*smoothstep(900.,1700.,dist);
      vec3 g=mix(grass,scree,screeAt*.85);
      g=mix(g,vec3(.030,.052,.030)*(.7+.9*ns(P/11.)),wood*.93);
      g=mix(g,rock,rocky*(1.-wood*.6));
      float shore=1.-smoothstep(3.,16.,vAbout.y+(n2-.5)*14.);
      g=mix(g,mix(vec3(.30,.29,.265),vec3(.46,.44,.40),n3)*(.75+.5*n4*close),shore);
      // snow
      float line=snowM-430.*smoothstep(220.,1300.,vAbout.x)*smoothstep(60.,600.,vAbout.y)*mix(.3,1.,smoothstep(.04,.15,slope));
      float hollow=(texture2D(hollows,P/boxM+.5).r*255.-128.)/127.;
      float hs=H+min(hollow*760.+gully*260.,430.)+(n1-.5)*620.+(n2-.5)*300.+N.z*-170.;
      float hold=1.-smoothstep(.30,.56,slope-hollow*.2-gully*.34-(n3-.5)*.14-(band-.5)*.42);
      float snow=smoothstep(line+60.,line+150.,hs)*hold*smoothstep(3.,14.,vAbout.x+n3*8.-2.)*smoothstep(250.,1100.,vAbout.y+n2*160.);
      vec2 fl=vec2(F.x/24.+n2*1.2,F.y/420.+n1*4.);
      float flute=ns(fl)*.6+ns2(vec2(F.x/9.+n2,F.y/160.))*.4;
      float up=smoothstep(line+60.,line+700.,hs);
      // the big tops are white nearly all over
      float top=smoothstep(2700.,3700.,H+(n1-.5)*500.);
      snow=max(snow,up*(1.-smoothstep(.47+.27*up+.12*top,.57+.28*up+.13*top,slope+(flute-.5)*.26-(band-.5)*.22-hollow*.14-gully*.36)));
      // a dusting on the ledges and in the cracks of what's too steep to hold more
      snow=max(snow,up*rocky*smoothstep(.62,.82,band*.5+(1.-joint)*.3+n2*.2+gully*.35-slope*.12)*.85);
      // the wind keeps the sharp ribs bare
      snow*=1.-smoothstep(.16,.42,-gully+(joint-.5)*.5+(n3-.5)*.3)*smoothstep(.26,.42,slope)*(.95-.6*top);
      snow*=smoothstep(line-420.,line-160.,H);
      snow=smoothstep(.36,.60,snow+((n3-.5)*.55+(n4-.5)*.35)*(1.-abs(snow*2.-1.)*.6));
      float drift=face(F,vec2(34.,58.)).a,serac=face(F,vec2(60.,21.)).b;
      vec3 sn=mix(vec3(.70,.77,.87),vec3(.90,.92,.945),smoothstep(.30,.66,drift*.6+flute*.4));
      sn=mix(sn,vec3(.42,.60,.78),smoothstep(.55,.68,serac)*smoothstep(.10,.26,slope)*smoothstep(.70,.45,slope)*.55);
      float ice=snow*smoothstep(.12,.28,slope)*smoothstep(.05,.3,hollow)*smoothstep(.5,.62,ns(vec2(H/17.+n2*3.,n1*4.)));
      sn=mix(sn,vec3(.55,.73,.88),ice*.35);
      vec3 all=mix(g,sn,snow);
      all=mix(all,vec3(.30,.30,.31)*(.45+.7*n3+.35*(n2-.5))*(.8+.3*band),bare);
      diffuseColor.rgb=all;
      gSun=A.r*(1.-max(gully,0.)*.25);
      // the less sky a place sees the darker its shade, and snow shows it most
      gOpen=(1.-clamp(hollow,0.,1.)*.35)*(1.-clamp(gully*1.3,0.,1.)*.42)*(1.+max(-gully,0.)*.2)*mix(1.,mix(.78,.84,snow),smoothstep(.02,.2,slope));
      // the small shapes, lit
      float bs=mix(.9,.38,snow)*mix(.35,1.,rocky);
      // (each at a size of its own: one that grew with the distance would smear into streaks)
      vec2 g1=(vec2(fb((P+vec2(2.2,0.))/6.6),fb((P+vec2(0.,2.2))/6.6))-fb(P/6.6))*exp(-dist/1500.);
      // taller than they're wide, as rock splits
      vec2 by=vec2(17.,46.);float f0=face(F,by).a;
      vec2 g2=vec2(face(F+vec2(4.3,0.),by).a-f0,(face(F+vec2(0.,11.5),by).a-f0)*.4);
      by=vec2(5.3,14.);f0=face(F,by).b;
      g2+=vec2(face(F+vec2(1.3,0.),by).b-f0,(face(F+vec2(0.,3.5),by).b-f0)*.4)*exp(-dist/700.);
      N=normalize(N+(ew?vec3(0.,-g2.y,g2.x):vec3(-g2.x,-g2.y,0.))*wall*bs*2.6);
      N=normalize(N+(ew?vec3(0.,0.,1.):vec3(1.,0.,0.))*(ns(fl+vec2(.12,0.))-ns(fl-vec2(.12,0.)))*snow*smoothstep(.1,.4,slope)*2.);
      float bed=(ns(vec2(tl/41.,n1*3.+n2*2.))-ns(vec2((tl+8.)/41.,n1*3.+n2*2.)))*.6;
      N=normalize(N+vec3(-g1.x,0.,g1.y)*bs*(1.-wall)*2.4+vec3(0.,bed*rocky*(1.-snow)*.6*smoothstep(.35,.7,n2),0.));
      normal=N;`,
    light: 'reflectedLight.directDiffuse*=gSun*sunBack;reflectedLight.indirectDiffuse*=gOpen;',
  })

/** The road: worn asphalt with a white line down each edge. `uv` is metres across and metres along. */
export const roadMaterial = (shared: CountryUniforms): THREE.MeshLambertMaterial =>
  countryMaterial(shared, {
    name: 'road',
    vertexHead: 'varying vec2 vRoad;',
    vertex: 'vRoad=uv;',
    // a little nearer than it is, more so far off, where the ground's squares are too coarse to leave it lying on top
    vertexEnd: 'gl_Position.z-=.024*max(0.,1.-12./max(gl_Position.w,.01));',
    head: /* glsl */ `
      varying vec2 vRoad;uniform sampler2D shade;uniform float boxM,sunBack,bare;${COUNTRY_PLACE}`,
    colour: /* glsl */ `
      // worn into gravel at the edge, crumbs of it lying in the grass
      float e=abs(vRoad.x)+(ns(vRoad*vec2(1.,.3))-.5)*.12;
      if(e+(ns2(vRoad*24.)-.5)*.3>2.7)discard;
      vec3 c=vec3(.115,.117,.122)*(.72+.35*ns(vRoad*38.)+.45*fb(vRoad*vec2(.9,.12)));
      float px=fwidth(vRoad.x);
      float line=smoothstep(.06+px,.05-min(px,.04),abs(abs(vRoad.x)-2.3))*(.55+.45*smoothstep(.2,.4,ns2(vRoad*vec2(14.,5.))))*min(1.,.11/max(px,.001));
      c=mix(c,vec3(.72,.72,.69),line*.85);
      c=mix(c,vec3(.25,.215,.155)*(.6+.8*ns2(vRoad*31.)),smoothstep(2.42,2.6,e));
      diffuseColor.rgb=mix(c,vec3(.16),bare*.5);`,
    light: 'reflectedLight.directDiffuse*=texture2D(shade,placeOf(vWorld).xy/boxM+.5).r*sunBack;',
  })
